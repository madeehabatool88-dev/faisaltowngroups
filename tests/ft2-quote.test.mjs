import test from "node:test";
import assert from "node:assert/strict";
import { quoteMessage } from "../src/scripts/ft2-quote.ts";

test("the default enquiry is ready to send without personal details", () => {
  const message = quoteMessage();
  assert.match(message, /Faisal Town Phase 2/);
  assert.match(message, /complete prices/);
  assert.doesNotMatch(message, /Name:|Phone|\[|___/);
});

test("a price or budget enquiry includes only the selected context", () => {
  const message = quoteMessage({ size: "5.56 Marla (25 x 50 ft)", budget: "Under PKR 50 Lac", context: "Sector W" });
  for (const value of ["5.56 Marla", "Under PKR 50 Lac", "Sector W"]) assert(message.includes(value));
  assert.doesNotMatch(quoteMessage({ size: "8 Marla" }), /Budget:|Sector:/);
});
