import { z } from "zod";
import { extractTags, splitFrontmatter } from "../lib/markdown.js";
import { listMarkdownPaths, normalizeTag, type ToolContext } from "../lib/vault.js";

export const SearchNotesInput = z.object({
  mode: z.enum(["path", "tag", "frontmatter"]).describe("path: notes whose path contains query. tag: notes with tag query. frontmatter: notes with frontmatter_field (equal to frontmatter_value if given)."),
  query: z.string().default("").describe("Path text or tag name. Not used for frontmatter."),
  path: z.string().optional().describe("Limit search to a vault subtree."),
  case_sensitive: z.boolean().default(false),
  frontmatter_field: z.string().optional().describe("Required for mode=frontmatter."),
  frontmatter_value: z.string().optional().describe("Optional string representation to compare; omit to find notes containing the field."),
  max_results: z.number().int().positive().max(500).default(50),
  max_scan: z.number().int().positive().max(5000).default(1000).describe("Maximum notes inspected for path/tag/frontmatter modes."),
});
export type SearchNotesInput = z.infer<typeof SearchNotesInput>;

export const SEARCH_NOTES_TOOL = {
  name: "obsidian_find_notes",
  description: "Find notes by path, tag, or frontmatter field and value. For text in notes use obsidian_grep.",
  inputSchema: SearchNotesInput,
};

export async function handleSearchNotes(ctx: ToolContext, input: SearchNotesInput) {
  if (["path", "tag"].includes(input.mode) && !input.query) {
    throw new Error(`query is required for mode=${input.mode}`);
  }
  if (input.mode === "frontmatter" && !input.frontmatter_field) {
    throw new Error("frontmatter_field is required for mode=frontmatter");
  }

  const listed = await listMarkdownPaths(ctx, input.path ?? "", { limit: input.max_scan });
  if (input.mode === "path") {
    const needle = input.case_sensitive ? input.query : input.query.toLocaleLowerCase();
    const matches = listed.paths.filter((candidate) =>
      (input.case_sensitive ? candidate : candidate.toLocaleLowerCase()).includes(needle),
    );
    return {
      mode: input.mode,
      query: input.query,
      scanned: listed.paths.length,
      scanTruncated: listed.truncated,
      total: matches.length,
      truncated: matches.length > input.max_results,
      results: matches.slice(0, input.max_results).map((notePath) => ({ path: notePath })),
    };
  }

  const bulk = await ctx.client.post("/bulk/read", {
    paths: listed.paths,
    frontmatterOnly: input.mode === "frontmatter",
  });
  const results: any[] = [];
  let unreadable = 0;
  const wantedTag = input.mode === "tag" ? normalizeTag(input.query) : "";
  for (const item of Array.isArray(bulk?.results) ? bulk.results : []) {
    if (typeof item?.content !== "string") continue;
    // One note with malformed frontmatter must not fail the whole search.
    try {
    if (input.mode === "tag") {
      const tags = extractTags(item.content).all;
      if (tags.some((tag) => tag.toLocaleLowerCase() === wantedTag.toLocaleLowerCase())) {
        results.push({ path: item.path, tags });
      }
    } else {
      const frontmatter = splitFrontmatter(item.content).data;
      const field = input.frontmatter_field!;
      if (!(field in frontmatter)) continue;
      const value = frontmatter[field];
      if (input.frontmatter_value !== undefined && String(value) !== input.frontmatter_value) continue;
      results.push({ path: item.path, field, value });
    }
    } catch {
      unreadable++;
      continue;
    }
    if (results.length >= input.max_results) break;
  }
  return {
    mode: input.mode,
    query: input.query || undefined,
    path: input.path,
    scanned: listed.paths.length,
    scanTruncated: listed.truncated,
    count: results.length,
    ...(unreadable ? { skipped_unparseable_frontmatter: unreadable } : {}),
    results,
  };
}
