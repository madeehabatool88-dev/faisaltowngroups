import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { stripTypeScriptTypes } from "node:module";

const source = fs.readFileSync(new URL("../src/scripts/callback-request.ts", import.meta.url), "utf8")
  .replace(/^import .*;\n/gm, "");

function fixture(response) {
  let onSubmit;
  let reset = false;
  let sent;
  const submit = { disabled: false };
  const status = { dataset: {}, textContent: "" };
  const form = {
    action: "https://www.faisaltowngroups.com/callback/submit.php",
    querySelector: () => submit,
    addEventListener: (_, handler) => { onSubmit = handler; },
    setAttribute() {}, removeAttribute() {},
    reset() { reset = true; },
  };
  class FormData {
    constructor() { this.fields = { phone: "+923286123456", name: "Private Name" }; }
    set(key, value) { this.fields[key] = value; }
  }
  const window = {
    setTimeout: () => 1, clearTimeout() {}, dataLayer: [], dispatchEvent() {},
  };
  vm.runInNewContext(stripTypeScriptTypes(source), {
    document: { querySelector: selector => selector === "[data-callback-form]" ? form : status },
    location: { search: "", pathname: "/" }, sessionStorage: {},
    attributionKeys: ["utm_campaign"], captureAttribution: () => ({ utm_campaign: "Phase 2" }),
    FormData, AbortController, CustomEvent: class {},
    window,
    fetch: async (_, options) => { sent = options.body.fields; return response; },
  });
  return { submit: () => onSubmit({ preventDefault() {} }), status, button: submit, window,
    get reset() { return reset; }, get sent() { return sent; } };
}

test("confirmed callback emits a context-only event and clears the form", async () => {
  const f = fixture({ ok: true, json: async () => ({ ok: true, created: true }) });
  await f.submit();
  assert.equal(f.sent.utm_campaign, "Phase 2");
  assert.equal(f.status.dataset.state, "success");
  assert.equal(f.reset, true);
  assert.equal(f.button.disabled, false);
  assert.equal(f.window.dataLayer[0].event, "callback_request");
  assert(!JSON.stringify(f.window.dataLayer).includes("Private Name"));
  assert(!JSON.stringify(f.window.dataLayer).includes("+923286123456"));
});

test("a deduplicated callback is acknowledged without a second lead event", async () => {
  const f = fixture({ ok: true, json: async () => ({ ok: true, created: false }) });
  await f.submit();
  assert.equal(f.status.dataset.state, "success");
  assert.equal(f.window.dataLayer.length, 0);
});

test("rejected callback retains the form and does not count a lead", async () => {
  const f = fixture({ ok: false, json: async () => ({ ok: false, message: "Please check the number." }) });
  await f.submit();
  assert.equal(f.status.dataset.state, "error");
  assert.equal(f.status.textContent, "Please check the number.");
  assert.equal(f.reset, false);
  assert.equal(f.window.dataLayer.length, 0);
});
