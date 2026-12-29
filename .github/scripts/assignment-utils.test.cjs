const test = require("node:test");
const assert = require("node:assert/strict");
const { classifyCommentIntent, stripNoise } = require("./assignment-utils.cjs");

test("explicit assignment commands work when sent as standalone commands", () => {
  assert.equal(classifyCommentIntent("/assign"), "assign");
  assert.equal(classifyCommentIntent("  /assign  "), "assign");
  assert.equal(classifyCommentIntent("/unassign"), "unassign");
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
