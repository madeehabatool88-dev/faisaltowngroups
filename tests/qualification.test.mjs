import test from "node:test";
import assert from "node:assert/strict";
import { qualificationIntents, qualificationSizes, qualificationSectors, qualificationMessage } from "../src/scripts/qualification-data.ts";
import { readFileSync } from "node:fs";
const site = JSON.parse(readFileSync(new URL("../src/data/site.json", import.meta.url), "utf8"));

test("qualification options cover buyers, sellers, and information", () => {
  assert.deepEqual(qualificationIntents.map(item => item.value), [
    "full_payment_buyer", "resale_buyer", "resale_seller", "information",
  ]);
  assert(qualificationSizes.includes("Other / Not Sure"));
  assert(qualificationSectors.some(item => item.value === "W" && item.label.includes("Ring Road")));
  assert(qualificationSectors.some(item => item.value === "Open to Available Options"));
});

test("each enquiry is correctly encoded for the configured WhatsApp number", () => {
  for (const [intent, expected] of [
    ["full_payment_buyer", "full-payment plot"],
    ["resale_buyer", "resale plot/file"],
    ["resale_seller", "want to discuss selling it"],
  ]) {
    const message = qualificationMessage(intent, "8 Marla", "T");
    const url = new URL("https://wa.me/" + site.phoneWhatsApp + "?text=" + encodeURIComponent("Website: " + site.domain + "\nQuery: " + message));
    assert.equal(url.hostname, "wa.me");
    assert.equal(url.pathname, "/" + site.phoneWhatsApp);
    assert(url.searchParams.get("text").includes(expected));
    assert(url.searchParams.get("text").includes("8 Marla"));
    assert(url.searchParams.get("text").includes("Sector: T") || url.searchParams.get("text").includes("sector: T"));
    assert(url.searchParams.get("text").includes("https://www.faisaltowngroups.com/"));
  }
});

test("unknown inputs are replaced with safe options", () => {
  const message = qualificationMessage("resale_seller", "private phone 123", "private address");
  assert(message.includes("Other / Not Sure"));
  assert(message.includes("Open to Available Options"));
  assert(!message.includes("private"));
});
