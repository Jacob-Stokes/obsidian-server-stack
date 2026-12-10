import path from "node:path";
import { listMarkdownPaths, runBounded, sha256, writeNoteContent, type ToolContext } from "./vault.js";

// Keep links pointing at the same notes when notes move, the way Obsidian's
// "Automatically update internal links" does inside the app.
//
// The rule is: every link that resolved to a note before the move must resolve
// to that note (at its new path) afterwards. Links that already do are left
// exactly as written. Links that don't are rewritten in the style they were
// written in: a bare name stays a bare name, a partial path keeps its number
// of folders, a full path stays full, a relative Markdown link stays relative.
// A shorter form is lengthened only when it would match more than one note.
// Links whose target was already ambiguous are left alone and counted.
// Code blocks, inline code and comments are never touched.

export type NoteMove = { from: string; to: string };
export type RelinkEdit = { pathBefore: string; pathAfter: string; before: string; after: string; links: number };
export type RelinkPlan = { edits: RelinkEdit[]; links: number; ambiguous: number };

const ATTACHMENT = /\.(png|jpe?g|gif|svg|webp|bmp|avif|pdf|canvas|base|mp3|mp4|webm|mov|m4a|wav|ogg|flac|excalidraw|txt|csv|json|html?)$/i;
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;

const stripMd = (value: string) => (value.toLowerCase().endsWith(".md") ? value.slice(0, -3) : value);

/** Every trailing run of path segments (without .md), lowercased, mapped to the notes it names. */
class NoteIndex {
  private bySuffix = new Map<string, string[]>();
  private exact = new Map<string, string>();
  constructor(paths: Iterable<string>) {
    for (const notePath of paths) {
      const key = stripMd(notePath).toLowerCase();
      this.exact.set(key, notePath);
      const segments = key.split("/");
      for (let k = 1; k <= segments.length; k++) {
        const suffix = segments.slice(-k).join("/");
        const list = this.bySuffix.get(suffix);
        if (list) list.push(notePath);
        else this.bySuffix.set(suffix, [notePath]);
      }
    }
  }
  /** A vault path, "ambiguous", or null when nothing matches. */
  resolve(rawTarget: string, sourcePath: string, kind: "wiki" | "markdown"): string | "ambiguous" | null {
    return this.resolveDetail(rawTarget, sourcePath, kind).path;
  }
  resolveDetail(rawTarget: string, sourcePath: string, kind: "wiki" | "markdown"): { path: string | "ambiguous" | null; viaRelative: boolean; viaFull: boolean } {
    const found = (p: string | "ambiguous" | null, viaRelative = false, viaFull = false) => ({ path: p, viaRelative, viaFull });
    let target = rawTarget.trim();
    if (!target || ATTACHMENT.test(target)) return found(null);
    const rooted = target.startsWith("/");
    target = stripMd(target.replace(/^\/+/, "")).toLowerCase();
    const relative = target.startsWith("./") || target.startsWith("../");
    const sourceDir = path.posix.dirname(sourcePath);
    if (relative || (kind === "markdown" && !rooted)) {
      const joined = path.posix.normalize(path.posix.join(sourceDir === "." ? "" : sourceDir, target)).toLowerCase();
      const hit = this.exact.get(joined);
      if (hit) return found(hit, true);
      if (relative) return found(null);
    }
    const full = this.exact.get(target);
    if (full) return found(full, false, true);
    const candidates = this.bySuffix.get(target) ?? [];
    if (candidates.length === 1) return found(candidates[0]);
    return found(candidates.length > 1 ? "ambiguous" : null);
  }
  candidates(rawTarget: string): string[] {
    return this.bySuffix.get(stripMd(rawTarget.trim().replace(/^\/+/, "")).toLowerCase()) ?? [];
  }
}

/** Ranges of text where links are not real links: fenced code, inline code, HTML and %% comments. */
function maskedRanges(text: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  const add = (re: RegExp) => {
    for (const m of text.matchAll(re)) ranges.push([m.index!, m.index! + m[0].length]);
  };
  add(/^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^[ \t]*\1[^\n]*$|(?![\s\S]))/gm);
  add(/<!--[\s\S]*?-->/g);
  add(/%%[\s\S]*?%%/g);
  add(/(`+)(?!`)[^\n]*?\1/g);
  return ranges;
}
const inside = (ranges: Array<[number, number]>, start: number, end: number) =>
  ranges.some(([a, b]) => start < b && end > a);

type Found = { start: number; end: number; kind: "wiki" | "markdown"; target: string; rebuild: (newTarget: string) => string };

function findLinks(text: string): Found[] {
  const masked = maskedRanges(text);
  const found: Found[] = [];
  for (const m of text.matchAll(/(!?)\[\[([^\[\]\n]+?)\]\]/g)) {
    const start = m.index!, end = start + m[0].length;
    if (inside(masked, start, end)) continue;
    const embed = m[1];
    const inner = m[2];
    const pipe = inner.indexOf("|");
    let targetPart = pipe === -1 ? inner : inner.slice(0, pipe);
    let rest = pipe === -1 ? "" : inner.slice(pipe);
    if (targetPart.endsWith("\\")) { // table cells escape the alias pipe as \|
      targetPart = targetPart.slice(0, -1);
      rest = "\\" + rest;
    }
    const hash = targetPart.indexOf("#");
    const target = hash === -1 ? targetPart : targetPart.slice(0, hash);
    const anchor = hash === -1 ? "" : targetPart.slice(hash);
    if (!target.trim()) continue;
    found.push({ start, end, kind: "wiki", target, rebuild: (t) => `${embed}[[${t}${anchor}${rest}]]` });
  }
  for (const m of text.matchAll(/(!?)\[([^\]\n]*)\]\((<[^>\n]+>|[^)\s]+)((?:\s+"[^"\n]*")?)\)/g)) {
    const start = m.index!, end = start + m[0].length;
    if (inside(masked, start, end)) continue;
    const [, embed, label, rawTarget, title] = m;
    const angled = rawTarget.startsWith("<");
    const raw = angled ? rawTarget.slice(1, -1) : rawTarget;
    if (SCHEME.test(raw) || raw.startsWith("#")) continue;
    const hash = raw.indexOf("#");
    const encodedTarget = hash === -1 ? raw : raw.slice(0, hash);
    const anchor = hash === -1 ? "" : raw.slice(hash);
    let target: string;
    try { target = decodeURIComponent(encodedTarget); } catch { target = encodedTarget; }
    if (!target.trim()) continue;
    found.push({
      start, end, kind: "markdown", target,
      rebuild: (t) => {
        const written = angled ? `<${t}${anchor}>` : `${encodeURI(t)}${anchor}`;
        return `${embed}[${label}](${written}${title})`;
      },
    });
  }
  return found.sort((a, b) => a.start - b.start);
}

/** The new link target, in the original's style, that resolves to `dest` after the move. */
function formatTarget(link: Found, dest: string, sourceAfter: string, after: NoteIndex, viaRelative: boolean, viaFull: boolean): string | null {
  const original = link.target.trim();
  const ext = (value: string) => (original.toLowerCase().endsWith(".md") ? `${value}.md` : value);
  const destNoMd = dest.slice(0, -3);
  const sourceDir = path.posix.dirname(sourceAfter);
  let rel = path.posix.relative(sourceDir === "." ? "" : sourceDir, destNoMd);
  if (original.startsWith("./") && !rel.startsWith(".")) rel = `./${rel}`;
  const segments = destNoMd.split("/");
  const written = stripMd(original.replace(/^\/+/, "")).split("/").filter((s) => s && s !== "." && s !== "..").length;
  const suffixes: string[] = [];
  for (let k = Math.min(Math.max(written, 1), segments.length); k <= segments.length; k++) {
    suffixes.push(segments.slice(-k).join("/"));
  }
  const tries = original.startsWith("/") ? [`/${destNoMd}`]
    : viaRelative ? [rel, ...suffixes]
    : viaFull && written > 1 ? [destNoMd]
    : suffixes;
  for (const candidate of tries) {
    if (after.resolve(ext(candidate), sourceAfter, link.kind) === dest) return ext(candidate);
  }
  return null;
}

/** Plan the edits that keep every resolvable link pointing at the same note after `moves`. */
export function planRelinks(notes: Array<{ path: string; content: string }>, allPaths: string[], moves: NoteMove[]): RelinkPlan {
  const moved = new Map(moves.map((m) => [m.from, m.to]));
  const movedLower = new Set(moves.map((m) => m.from.toLowerCase()));
  const before = new NoteIndex(allPaths);
  const after = new NoteIndex(allPaths.map((p) => moved.get(p) ?? p));
  const edits: RelinkEdit[] = [];
  let links = 0, ambiguous = 0;

  for (const note of notes) {
    const sourceAfter = moved.get(note.path) ?? note.path;
    let out = "", cursor = 0, changed = 0;
    for (const link of findLinks(note.content)) {
      const { path: target, viaRelative, viaFull } = before.resolveDetail(link.target, note.path, link.kind);
      if (target === "ambiguous") {
        if (before.candidates(link.target).some((c) => movedLower.has(c.toLowerCase()))) ambiguous++;
        continue;
      }
      if (!target) continue;
      const dest = moved.get(target) ?? target;
      if (after.resolve(link.target, sourceAfter, link.kind) === dest) continue;
      const replacement = formatTarget(link, dest, sourceAfter, after, viaRelative, viaFull);
      if (!replacement) { ambiguous++; continue; }
      out += note.content.slice(cursor, link.start) + link.rebuild(replacement);
      cursor = link.end;
      changed++;
    }
    if (!changed) continue;
    out += note.content.slice(cursor);
    edits.push({ pathBefore: note.path, pathAfter: sourceAfter, before: note.content, after: out, links: changed });
    links += changed;
  }
  return { edits, links, ambiguous };
}

/** Read every readable note, for planning. Paths and contents are as they are before any move. */
export async function readVault(ctx: ToolContext): Promise<{ paths: string[]; notes: Array<{ path: string; content: string }> }> {
  const listed = await listMarkdownPaths(ctx, "", { limit: 1_000_000 });
  const notes: Array<{ path: string; content: string }> = [];
  for (let i = 0; i < listed.paths.length; i += 400) {
    const bulk = await ctx.client.post("/bulk/read", { paths: listed.paths.slice(i, i + 400) });
    for (const item of Array.isArray(bulk?.results) ? bulk.results : []) {
      if (typeof item?.path === "string" && typeof item?.content === "string") notes.push({ path: item.path, content: item.content });
    }
  }
  return { paths: listed.paths, notes };
}

/** Write planned edits. Each is checked against the note's content before the move, so a concurrent edit is never overwritten. */
export async function applyRelinks(ctx: ToolContext, plan: RelinkPlan) {
  const results = await runBounded(plan.edits, 4, (edit) =>
    writeNoteContent(ctx, edit.pathAfter, edit.after, { overwrite: true, expectedHash: sha256(edit.before) }),
  );
  const failed = results.filter((r) => !r.ok).map((r) => ({ path: (r.item as RelinkEdit).pathAfter, error: r.error }));
  const updatedLinks = results.filter((r) => r.ok).reduce((sum, r) => sum + (r.item as RelinkEdit).links, 0);
  return {
    links_updated: updatedLinks,
    notes_updated: results.length - failed.length,
    ...(plan.ambiguous ? { links_ambiguous: plan.ambiguous } : {}),
    ...(failed.length ? { links_failed: failed } : {}),
  };
}

/** Dry-run summary: which notes would change and how many links in each. */
export function describePlan(plan: RelinkPlan) {
  return {
    links_to_update: plan.links,
    notes: plan.edits.map((e) => ({ path: e.pathAfter, links: e.links })),
    ...(plan.ambiguous ? { links_ambiguous: plan.ambiguous } : {}),
  };
}

/** Exported for the whole-vault invariant check. */
export { NoteIndex, findLinks };
