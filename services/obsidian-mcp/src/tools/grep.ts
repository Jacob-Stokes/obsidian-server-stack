import { z } from "zod";
import type { ToolContext } from "../lib/vault.js";

// Text search shaped like the Grep tool agents already know: a regex
// pattern, files-only output by default, line numbers and optional context
// in content mode, and head_limit/offset paging. Files come most recently
// modified first. Tag, frontmatter and path queries live in obsidian_find_notes.

// Long single-line paragraphs are common in notes, so lines are only cut when
// very long, and a cut line says how to read the rest.
const MAX_LINE = 2000;

export const GrepInput = z.object({
  pattern: z.string().min(1).max(1000).describe("Regex matched against each line, ripgrep-style: e.g. 'log.*Error', 'status:\\s*(draft|active)', '\\[\\[catalog'. Escape special characters to match them literally. (?i) is accepted."),
  path: z.string().optional().describe("Vault folder or note to search in. Omit for the whole vault."),
  glob: z.string().optional().describe("Only search files whose name (or path, if the glob has a /) matches, e.g. '2026-*.md' or 'Homelab/**/*.md'."),
  output_mode: z.enum(["files", "content", "count"]).default("files")
    .describe("files: paths of matching notes (default). content: matching lines as 'line:text', context lines as 'line-text'. count: matches per note."),
  context: z.number().int().min(0).max(10).default(0).describe("content mode: lines to show before and after each match."),
  case_sensitive: z.boolean().default(false).describe("Searches ignore case unless this is true."),
  head_limit: z.number().int().positive().max(500).optional()
    .describe("Maximum entries returned: files, notes for count, or lines for content. Defaults: 50 files or counts, 100 content lines."),
  offset: z.number().int().min(0).default(0).describe("Skip this many entries; a reply with more results says which offset to use next."),
});
export type GrepInput = z.infer<typeof GrepInput>;

export const GREP_TOOL = {
  name: "obsidian_grep",
  description: "Search note text with a regex, like ripgrep or the Grep tool. Returns matching note paths by default; output_mode=content shows matching lines with line numbers (add context for surrounding lines), count shows matches per note. Matching lines are not the whole note: to answer from a note, read it with obsidian_get_note, or offset/limit around a line number. When the reply has 'more', further results exist.",
  inputSchema: GrepInput,
};

const clip = (text: string, n: number) =>
  text.length > MAX_LINE
    ? `${text.slice(0, MAX_LINE)} [line cut at ${MAX_LINE} of ${text.length} chars; obsidian_get_note offset=${n} limit=1 for all of it]`
    : text;

export async function handleGrep(ctx: ToolContext, input: GrepInput) {
  const params = new URLSearchParams({
    pattern: input.pattern,
    case: String(input.case_sensitive),
    context: String(input.output_mode === "content" ? input.context : 0),
  });
  if (input.path?.toLowerCase().endsWith(".md")) {
    // A single note: search its folder, limited to that file.
    const notePath = ctx.policy.assertRead(input.path);
    const folder = notePath.includes("/") ? notePath.slice(0, notePath.lastIndexOf("/")) : "";
    if (folder) params.set("path", folder);
    params.set("glob", notePath.includes("/") ? notePath : notePath);
  } else {
    if (input.path) params.set("path", ctx.policy.assertBrowse(input.path));
    if (input.glob) params.set("glob", input.glob);
  }
  const res = await ctx.client.get(`/grep?${params}`);
  const results = (Array.isArray(res?.results) ? res.results : []).filter((item: any) => ctx.policy.canRead(item.path));
  const page = (total: number, shown: number, unit: string) => {
    const left = total - input.offset - shown;
    return left > 0 ? { more: `${left} more ${unit} not shown; call again with offset=${input.offset + shown}` } : {};
  };

  if (input.output_mode === "files") {
    const limit = input.head_limit ?? 50;
    const files = results.slice(input.offset, input.offset + limit).map((item: any) => item.path);
    return { total: results.length, files, ...page(results.length, files.length, "files") };
  }
  if (input.output_mode === "count") {
    const limit = input.head_limit ?? 50;
    const slice = results.slice(input.offset, input.offset + limit);
    const counts = Object.fromEntries(slice.map((item: any) => [item.path, item.count]));
    return {
      total: results.length,
      matches: results.reduce((sum: number, item: any) => sum + item.count, 0),
      counts,
      ...page(results.length, slice.length, "notes"),
    };
  }

  // content: page over output lines across notes, grouped by note.
  const limit = input.head_limit ?? 100;
  const flat: Array<[string, string]> = [];
  for (const item of results) {
    let prev = 0;
    for (const line of item.lines) {
      if (prev && line.n > prev + 1) flat.push([item.path, "--"]);
      flat.push([item.path, `${line.n}${line.match ? ":" : "-"}${clip(line.text, line.n)}`]);
      prev = line.n;
    }
  }
  const slice = flat.slice(input.offset, input.offset + limit);
  const grouped: Record<string, string[]> = {};
  for (const [notePath, text] of slice) (grouped[notePath] ??= []).push(text);
  return {
    total_files: results.length,
    total_lines: flat.length,
    matches: grouped,
    ...page(flat.length, slice.length, "lines"),
  };
}
