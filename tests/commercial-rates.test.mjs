import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseCommercialRates, estimateCommercial, commercialQuoteMessage } from "../src/data/commercialRates.ts";

const page = JSON.parse(fs.readFileSync(new URL("../src/content/projects/faisal-town-commercial-sectors.json", import.meta.url)));
const rates = parseCommercialRates(page.priceTableRowsText);

test("commercial rates preserve available plot types and reject malformed data", () => {
  assert.equal(rates.length, 20);
  assert.equal(rates.find(row => row.category === "Commercial Markaz" && row.plotType === "Non-Corner").rate, 132000);
  assert.equal(rates.filter(row => row.category === "Hospital").length, 1);
  assert.throws(() => parseCommercialRates("Example | G | Corner | unknown"));
  assert.throws(() => parseCommercialRates("Example | G | Corner | PKR 10 / sq. yd.\nExample | G | Corner | PKR 10 / sq. yd."));
});

test("estimates separate plot payments, registration and discounts", () => {
  assert.deepEqual(estimateCommercial(115000, 100, "installments", page.commercialTerms), {
    base: 11500000, premium: 0, discounted: 11500000, upfront: 2875000, remaining: 8625000, monthly: 179688, registration: 60000, subtotal: 11560000
  });
  assert.equal(estimateCommercial(115000, 100, "lump", page.commercialTerms).discounted, 9775000);
  const half = estimateCommercial(115000, 100, "half", page.commercialTerms);
  assert.equal(half.discounted, 10810000);
  assert.equal(half.upfront, 5405000);
  assert.equal(half.monthly, null);
  const boulevard = estimateCommercial(115000, 100, "installments", page.commercialTerms, true);
  assert.equal(boulevard.premium, 575000);
  assert.equal(boulevard.discounted, 12075000);
  assert.equal(boulevard.upfront, 3018750);
  assert.equal(boulevard.subtotal, 12135000);
  for (const area of [0, -1, NaN, Infinity, 1000001]) assert.equal(estimateCommercial(115000, area, "lump", page.commercialTerms), null);
  assert.equal(estimateCommercial(115000, 100, "invalid", page.commercialTerms), null);
  assert.equal(estimateCommercial(115000, 100, "__proto__", page.commercialTerms), null);
});

test("quote includes selections and no blanks", () => {
  const query = commercialQuoteMessage(rates[0], 100, "half", page.commercialTerms);
  assert.match(query, /Commercial Shopping Center/);
  assert.match(query, /100 sq. yd./);
  assert.match(query, /6% discount/);
  assert.doesNotMatch(query, /___/);
  assert.match(commercialQuoteMessage(rates[0], 100, "half", page.commercialTerms, true), /boulevard-facing premium: 5%/);
});

test("calculator updates selected rates and disables invalid quotes", async () => {
  const { stripTypeScriptTypes } = await import("node:module");
  const vm = await import("node:vm");
  const source = fs.readFileSync(new URL("../src/scripts/commercial-calculator.ts", import.meta.url), "utf8")
    .replace(/^import .*;\n/gm, "");
  const helpers = await import("../src/data/commercialRates.ts");
  const elements = {};
  const make = (value = "") => ({
    value, hidden: false, textContent: "", dataset: {}, handlers: {}, attributes: {},
    addEventListener(name, fn) { this.handlers[name] = fn; },
    setAttribute(name, val) { this.attributes[name] = val; },
    removeAttribute(name) { delete this.attributes[name]; if (name === "href") delete this.href; },
    replaceChildren(...options) { this.options = options; this.value = options[0]?.value || ""; },
    trigger(name) { this.handlers[name]?.(); },
    get valueAsNumber() { return this.value === "" ? NaN : Number(this.value); },
  });
  for (const name of ["category", "plot-type", "area", "payment", "boulevard", "estimate", "result", "quote", "print", "error",
    "base", "unit-rate", "premium-row", "premium", "total", "upfront", "remaining-row", "remaining", "registration", "subtotal", "monthly-row", "monthly", "selection", "calculator-controls"]) elements[name] = make();
  elements.category.value = "Commercial Shopping Center";
  elements["plot-type"].value = "Non-Corner";
  elements.area.value = "100";
  elements.payment.value = "installments";
  const calculator = {
    dataset: { rates: JSON.stringify(rates), terms: JSON.stringify(page.commercialTerms) },
    querySelector(selector) { return elements[selector.slice(6, -1)]; }
  };
  vm.runInNewContext(stripTypeScriptTypes(source), {
    document: { querySelector: () => calculator },
    Option: function(label, value) { this.label = label; this.value = value; },
    window: { print() {} }, ...helpers, whatsappLink: query => "https://wa.me/test?text=" + encodeURIComponent(query)
  });
  assert.match(elements.quote.href, /Commercial%20Shopping%20Center/);
  assert.match(elements["unit-rate"].textContent, /115,000/);
  assert.match(elements.total.textContent, /11,500,000/);
  assert.match(elements.remaining.textContent, /8,625,000/);
  assert.equal(elements["remaining-row"].hidden, false);
  elements.boulevard.checked = true;
  elements.boulevard.trigger("change");
  assert.match(elements.total.textContent, /12,075,000/);
  assert.equal(elements["premium-row"].hidden, false);
  assert.match(elements.quote.href, /boulevard-facing%20premium/);
  elements.boulevard.checked = false;
  elements.boulevard.trigger("change");
  elements.category.value = "Hospital";
  elements.category.trigger("change");
  assert.equal(elements["plot-type"].value, "Corner");
  assert.equal(elements["plot-type"].options.length, 1);
  assert.match(elements["unit-rate"].textContent, /22,500/);
  elements.payment.value = "lump";
  elements.payment.trigger("change");
  assert.equal(elements["monthly-row"].hidden, true);
  assert.equal(elements["remaining-row"].hidden, true);
  assert.match(elements.quote.href, /Hospital/);
  elements.area.value = "";
  elements.area.trigger("input");
  assert.equal(elements.result.hidden, true);
  assert.equal(elements.error.hidden, false);
  assert.equal(elements.quote.href, undefined);
  elements.area.value = "200";
  elements.area.trigger("input");
  assert.equal(elements.result.hidden, false);
  assert.match(elements.quote.href, /200%20sq/);
});
