import test from "node:test";
import assert from "node:assert/strict";
import { matchBudgetSize, validContactNumber, quoteMessage } from "../src/scripts/ft2-quote.ts";

test("budget suggestions use the active schedule and respect boundaries", () => {
  const options = [
    { size: "5.56 Marla", price: 3_380_000 },
    { size: "8 Marla", price: 4_650_000 },
    { size: "10.89 Marla", price: 6_150_000 },
    { size: "14.22 Marla", price: 7_690_000 },
    { size: "1 Kanal", price: 10_390_000 },
    { size: "2 Kanal", price: 19_990_000 },
  ];
  assert.equal(matchBudgetSize("Under PKR 50 Lac", options), "5.56 Marla");
  assert.equal(matchBudgetSize("PKR 50–75 Lac", options), "10.89 Marla");
  assert.equal(matchBudgetSize("PKR 75 Lac–1 Crore", options), "14.22 Marla");
  assert.equal(matchBudgetSize("PKR 1–1.5 Crore", options), "1 Kanal");
  assert.equal(matchBudgetSize("PKR 1.5 Crore+", options), "2 Kanal");
  assert.equal(matchBudgetSize("PKR 50–75 Lac", [{ size: "8 Marla", price: 5_890_000 }]), "8 Marla");
  assert.equal(matchBudgetSize("Unknown", options), "");
  assert.equal(matchBudgetSize("Under PKR 50 Lac", [{ size: "8 Marla", price: 5_890_000 }]), "");
});

test("contact validation accepts local and international formats", () => {
  assert.equal(validContactNumber("+92 300 1234567"), true);
  assert.equal(validContactNumber("0300-1234567"), true);
  assert.equal(validContactNumber("+44 (20) 1234 5678"), true);
  assert.equal(validContactNumber("abc"), false);
  assert.equal(validContactNumber("123"), false);
});

test("quote includes selected context and the visitor's WhatsApp details", () => {
  const message = quoteMessage({ name: "Test Buyer", number: "+92 300 1234567", size: "8 Marla", budget: "Under PKR 50 Lac", context: "Sector W" });
  for (const value of ["Test Buyer", "+92 300 1234567", "8 Marla", "Under PKR 50 Lac", "Sector W"]) assert(message.includes(value));
  assert(!quoteMessage({ name: "A", number: "1234567", size: "Not sure yet", budget: "", context: "" }).includes("Preferred sector:"));
});
