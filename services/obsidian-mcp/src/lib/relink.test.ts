import test from "node:test";
import assert from "node:assert/strict";
import { planRelinks } from "./relink.js";

const PATHS = [
  "Homelab/Services/grimmory.md",
  "Homelab/Services/zotero.md",
  "Projects/AcademicSystem/zotero.md",
  "Projects/deck/high-level-plan.md",
  "Projects/deck/README.md",
  "Notes/index.md",
  "Home.md",
];
function relink(content: string, moves: Array<{ from: string; to: string }>, source = "Notes/index.md", extra: string[] = []) {
  const plan = planRelinks([{ path: source, content }], [...PATHS, ...extra], moves);
  return { text: plan.edits[0]?.after ?? content, plan };
}
const MOVE = [{ from: "Homelab/Services/grimmory.md", to: "Homelab/Apps/grimmory.md" }];

test("bare-name links that still resolve are left exactly as written", () => {
  const { text, plan } = relink("See [[grimmory]] and [[Grimmory|books]].", MOVE);
  assert.equal(text, "See [[grimmory]] and [[Grimmory|books]].");
  assert.equal(plan.links, 0);
});

test("full and partial paths are rewritten in the same style, keeping heading, alias and embed", () => {
  const src = "[[Homelab/Services/grimmory]] [[Services/grimmory#Deploy|deploy]] ![[Homelab/Services/grimmory.md]]";
  const { text, plan } = relink(src, MOVE);
  assert.equal(text, "[[Homelab/Apps/grimmory]] [[Apps/grimmory#Deploy|deploy]] ![[Homelab/Apps/grimmory.md]]");
  assert.equal(plan.links, 3);
});

test("matching ignores case like Obsidian", () => {
  assert.equal(relink("[[homelab/services/GRIMMORY]]", MOVE).text, "[[Homelab/Apps/grimmory]]");
});

test("a rename keeps bare-name links bare", () => {
  const { text } = relink("[[grimmory|books]] [[grimmory#^abc]]", [{ from: "Homelab/Services/grimmory.md", to: "Homelab/Services/books.md" }]);
  assert.equal(text, "[[books|books]] [[books#^abc]]");
});

test("a bare name is lengthened when the new name would be ambiguous", () => {
  const { text } = relink("[[high-level-plan]]", [{ from: "Projects/deck/high-level-plan.md", to: "Projects/deck/zotero.md" }]);
  assert.equal(text, "[[deck/zotero]]");
});

test("links that were already ambiguous are left alone and counted", () => {
  const { text, plan } = relink("[[zotero]]", [{ from: "Homelab/Services/zotero.md", to: "Homelab/Apps/zotero.md" }]);
  assert.equal(text, "[[zotero]]");
  assert.equal(plan.ambiguous, 1);
});

test("code blocks, inline code and comments are not touched", () => {
  const src = "```\n[[Homelab/Services/grimmory]]\n```\n`[[Services/grimmory]]` <!-- [[Services/grimmory]] --> %%[[Services/grimmory]]%%\n[[Services/grimmory]]";
  const { text } = relink(src, MOVE);
  assert.equal(text, src.replace(/\[\[Services\/grimmory\]\]$/, "[[Apps/grimmory]]"));
});

test("frontmatter links and escaped table pipes are updated", () => {
  const src = '---\nrelated: "[[Services/grimmory]]"\n---\n| a | [[Services/grimmory\\|books]] |';
  assert.equal(relink(src, MOVE).text, '---\nrelated: "[[Apps/grimmory]]"\n---\n| a | [[Apps/grimmory\\|books]] |');
});

test("relative markdown links stay relative, encoded, with anchors kept", () => {
  const src = "[g](../Homelab/Services/grimmory.md#Deploy) [h](<../Home.md>) [web](https://x.y/Services/grimmory.md)";
  const { text } = relink(src, [...MOVE, { from: "Home.md", to: "Start Here.md" }]);
  assert.equal(text, "[g](../Homelab/Apps/grimmory.md#Deploy) [h](<../Start Here.md>) [web](https://x.y/Services/grimmory.md)");
});

test("the moved note's own relative links are fixed", () => {
  const plan = planRelinks([{ path: "Projects/deck/README.md", content: "[plan](./high-level-plan.md) [[high-level-plan]]" }], PATHS,
    [{ from: "Projects/deck/README.md", to: "Projects/deck/docs/README.md" }]);
  assert.equal(plan.edits[0].pathAfter, "Projects/deck/docs/README.md");
  assert.equal(plan.edits[0].after, "[plan](../high-level-plan.md) [[high-level-plan]]");
});

test("several moves in one batch are planned together", () => {
  const src = "[[Homelab/Services/grimmory]] [[Projects/deck/high-level-plan]]";
  const { text, plan } = relink(src, [...MOVE, { from: "Projects/deck/high-level-plan.md", to: "Projects/deck/architecture/high-level-plan.md" }]);
  assert.equal(text, "[[Homelab/Apps/grimmory]] [[Projects/deck/architecture/high-level-plan]]");
  assert.equal(plan.links, 2);
});

test("broken links and attachments are ignored", () => {
  const src = "[[Nowhere/missing]] ![[diagram.png]]";
  assert.equal(relink(src, MOVE).plan.edits.length, 0);
});
