const test = require("node:test");
const assert = require("node:assert/strict");
const { classifyCommentIntent, stripNoise } = require("./assignment-utils.cjs");

test("explicit assignment commands work when sent as standalone commands", () => {
  assert.equal(classifyCommentIntent("/assign"), "assign");
  assert.equal(classifyCommentIntent("  /assign  "), "assign");
  assert.equal(classifyCommentIntent("/unassign"), "unassign");
});

test("negation continues across a line break", () => {
  assert.equal(classifyCommentIntent("I can take this issue, but don't\nassign me yet."), "none");
  assert.equal(classifyCommentIntent("I can take this issue, but do not\nassign me yet."), "none");
  assert.equal(classifyCommentIntent("I can't run tests.\nI can take this issue."), "assign");
});

test("possessive apostrophes do not start quoted spans", () => {
  assert.equal(
    classifyCommentIntent("The contributors' consensus is that I'll take this issue."),
    "assign"
  );
  assert.equal(stripNoise("The contributors' notes are ready."), "The contributors' notes are ready.");
});

test("a negated request does not cancel a positive request in another clause", () => {
  assert.equal(classifyCommentIntent("I can't fix another file, but I can take this issue."), "assign");
  assert.equal(classifyCommentIntent("I don't want to take this issue."), "none");
});

test("a later explicit withdrawal cancels an earlier assignment offer", () => {
  assert.equal(classifyCommentIntent("I can take this issue, but don't assign me yet."), "none");
  assert.equal(classifyCommentIntent("I'll work on this. Actually, don't assign me."), "none");
  assert.equal(classifyCommentIntent("I don't want to fix another file, but I can take this issue."), "assign");
});

test("standalone commands cannot be assembled across separate lines", () => {
  assert.equal(classifyCommentIntent("/\nassign"), "none");
  assert.equal(classifyCommentIntent("/\nunassign"), "none");
});

test("quote scanning handles malformed quotes and measurement marks", () => {
  assert.equal(stripNoise('A 13" screen is fine.'), 'A 13" screen is fine.');
  assert.equal(classifyCommentIntent('The docs say "please take this issue" but I can take this issue.'), "assign");
  const adversarial = '"'.repeat(20000) + ' unmatched quote';
  assert.doesNotThrow(() => stripNoise(adversarial));
});

test("quoted command examples do not trigger assignment", () => {
  assert.equal(classifyCommentIntent('The docs say "/assign".'), "none");
  assert.equal(classifyCommentIntent("Please don't run '/assign' here."), "none");
  assert.equal(classifyCommentIntent("The phrase “can I take this issue” is an example."), "none");
});

test("commands embedded in prose do not trigger assignment", () => {
  assert.equal(classifyCommentIntent("I saw /assign in the docs."), "none");
  assert.equal(classifyCommentIntent("Please don't use /assign on this issue."), "none");
  assert.equal(classifyCommentIntent("The command /unassign is documented here."), "none");
});

test("first-person claims still trigger assignment", () => {
  assert.equal(classifyCommentIntent("Can I take this issue?"), "assign");
  assert.equal(classifyCommentIntent("I'll work on this."), "assign");
});

test("code and quoted reply noise are ignored", () => {
  assert.equal(stripNoise("Example: `/assign`\n> /assign"), "Example:");
  assert.equal(classifyCommentIntent("Example: `/assign`\n> Can I take this issue?"), "none");
});


test("measurement marks do not consume standalone assignment commands", () => {
  assert.equal(classifyCommentIntent('The screen is 13".\n/assign\nI will test on a 15" screen.'), "assign");
  assert.equal(classifyCommentIntent('The screen is 13".\n/unassign\nI will test on a 15" screen.'), "unassign");
});

test("unrelated test limitations do not cancel a separate assignment claim", () => {
  assert.equal(classifyCommentIntent("I can't run the tests yet, but I can take this issue."), "assign");
  assert.equal(classifyCommentIntent("I cannot run the tests locally, but I can take this issue."), "assign");
  assert.equal(classifyCommentIntent("I don't want to take this issue."), "none");
  assert.equal(classifyCommentIntent("I don't want to fix the typo in another file, but I can take this issue."), "assign");
});
