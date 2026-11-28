import test from "node:test";
import assert from "node:assert";
import { parseExpenseTranscript } from "../src/utils/voiceParser.js";

test("parseExpenseTranscript extracts amount, category, and title", () => {
  const result = parseExpenseTranscript("Spent 1200 rupees on dinner with friends");
  assert.strictEqual(result.amount, "1200.00");
  assert.strictEqual(result.category, "Food & Dining");
  assert(result.title.length > 0);
});

test("parseExpenseTranscript handles grocery keyword", () => {
  const result = parseExpenseTranscript("Paid 450 on blinkit groceries");
  assert.strictEqual(result.amount, "450.00");
  assert.strictEqual(result.category, "Groceries");
});

test("parseExpenseTranscript handles participant hint", () => {
  const result = parseExpenseTranscript("Paid 2000 for cab between 4 friends");
  assert.strictEqual(result.amount, "2000.00");
  assert.strictEqual(result.participantCountHint, 4);
});
