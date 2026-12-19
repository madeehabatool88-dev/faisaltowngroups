import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { stripTypeScriptTypes } from "node:module";

function element(dataset = {}) {
  const handlers = {};
  const attributes = {};
  return {
    dataset, hidden: false,
    setAttribute(key, value) { attributes[key] = value; },
    getAttribute(key) { return attributes[key] ?? null; },
    addEventListener(type, handler) { handlers[type] = handler; },
    trigger(type, event = {}) { handlers[type]?.(event); },
  };
}

const source = stripTypeScriptTypes(fs.readFileSync(new URL("../src/scripts/ft2-landing.ts", import.meta.url), "utf8"));

test("sector map selector shows one layout and keeps selection accessible", () => {
  const buttons = [..."OPQRSTW"].map(letter => {
    const button = element({ sectorMap: letter });
    button.setAttribute("aria-pressed", String(letter === "T"));
    return button;
  });
  const panels = buttons.map(button => element({ sectorMapPanel: button.dataset.sectorMap }));
  const controls = Object.assign(element(), { hidden: true, querySelectorAll: () => buttons });
  const switcher = { querySelector: () => controls, querySelectorAll: () => panels };
  const document = { querySelector: selector => selector === "[data-sector-map-switcher]" ? switcher : null };
  vm.runInNewContext(source, { document });
  assert.equal(controls.hidden, false);
  assert.deepEqual(panels.filter(panel => !panel.hidden).map(panel => panel.dataset.sectorMapPanel), ["T"]);
  buttons[0].trigger("click");
  assert.deepEqual(panels.filter(panel => !panel.hidden).map(panel => panel.dataset.sectorMapPanel), ["O"]);
  assert.equal(buttons[0].getAttribute("aria-pressed"), "true");
  assert.equal(buttons[5].getAttribute("aria-pressed"), "false");
  buttons[6].trigger("click");
  assert.deepEqual(panels.filter(panel => !panel.hidden).map(panel => panel.dataset.sectorMapPanel), ["W"]);
});

test("mobile menu closes on Escape and restores focus", () => {
  let focused = false;
  const summary = { focus() { focused = true; } };
  const menu = Object.assign(element(), { open: true, querySelectorAll: () => [], querySelector: () => summary });
  const document = { querySelector: selector => selector === "[data-mobile-menu]" ? menu : null };
  vm.runInNewContext(source, { document });
  menu.trigger("keydown", { key: "Escape" });
  assert.equal(menu.open, false);
  assert.equal(focused, true);
});
