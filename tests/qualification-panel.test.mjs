import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { stripTypeScriptTypes } from "node:module";
import { qualificationIntents, qualificationMessage } from "../src/scripts/qualification-data.ts";
import { attributionKeys, captureAttribution } from "../src/scripts/attribution.ts";

function element(dataset = {}) {
  const listeners = {};
  return {
    dataset, hidden: false, checked: false, value: "", attributes: {},
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    fire(type, event = {}) { for (const fn of listeners[type] || []) fn({ target: this, ...event }); },
    setAttribute(key, value) { this.attributes[key] = value; },
    getAttribute(key) { return this.attributes[key] ?? null; },
    focus() { this.focused = true; },
  };
}

function setup() {
  const nodes = Object.fromEntries(["heading","close","details","info","size","sector","sizeLabel","sectorLabel","proceed","skip","prices","map"].map(key => [key, element()]));
  nodes.prices.setAttribute("href", "#prices");
  nodes.map.setAttribute("href", "#interactive-map");
  const choices = qualificationIntents.map(item => Object.assign(element(), { value: item.value }));
  const dialog = Object.assign(element(), {
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; this.fire("close"); },
    getBoundingClientRect() { return {left:0,right:100,top:0,bottom:100}; },
    querySelector(selector) {
      return nodes[({
        "#qualification-title":"heading", "[data-qualification-close]":"close",
        "[data-qualification-details]":"details", "[data-qualification-info]":"info",
        "[data-qualification-size]":"size", "[data-qualification-sector]":"sector",
        "[data-qualification-size-label]":"sizeLabel", "[data-qualification-sector-label]":"sectorLabel",
        "[data-qualification-continue]":"proceed", "[data-qualification-skip]":"skip",
      })[selector]];
    },
    querySelectorAll(selector) { return selector.startsWith("input") ? choices : [nodes.prices,nodes.map]; },
  });
  const triggers = ["hero","pricing"].map(sourceSection => Object.assign(element({sourceSection}), {href:"https://wa.me/923286123456?text=Default"}));
  const classes = new Set();
  const document = {
    documentElement: {classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}},
    querySelector(selector) {
      if (selector === "[data-qualification-dialog]") return dialog;
      return selector === "#prices" ? nodes.prices : nodes.map;
    },
    querySelectorAll() { return triggers; },
  };
  const values = new Map();
  const sessionStorage = {getItem:k=>values.get(k) ?? null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
  const dataLayer = [];
  const window = {dataLayer,dispatchEvent(){},addEventListener(){}};
  const source = fs.readFileSync("src/scripts/qualification.ts","utf8").replace(/^import[^\n]*\n/gm,"");
  vm.runInNewContext(stripTypeScriptTypes(source), {
    document, window, sessionStorage, location:{search:"?utm_campaign=qa",pathname:"/"},
    attributionKeys, captureAttribution, qualificationIntents, qualificationMessage,
    whatsappLink: message => "https://wa.me/923286123456?text=" + encodeURIComponent(message),
    CustomEvent: class {}, requestAnimationFrame: fn => fn(),
  });
  const open = index => {
    const state = {prevented:false,stopped:false};
    triggers[index].fire("click", {button:0,preventDefault(){state.prevented=true;},stopPropagation(){state.stopped=true;}});
    return state;
  };
  const choose = value => {
    choices.forEach(c => { c.checked = c.value === value; });
    choices.find(c => c.checked).fire("change");
  };
  return {nodes,choices,dialog,triggers,classes,dataLayer,open,choose};
}

test("both primary CTAs open a panel without counting a WhatsApp click", () => {
  const s = setup();
  for (const [i,source] of ["hero","pricing"].entries()) {
    assert.deepEqual(s.open(i), {prevented:true,stopped:true});
    assert.equal(s.dialog.open,true);
    assert.equal(s.dataLayer.at(-1).event,"qualification_open");
    assert.equal(s.dataLayer.at(-1).source_section,source);
    assert.equal(s.dataLayer.at(-1).utm_campaign,"qa");
    assert.equal(s.dataLayer.some(e=>e.event==="whatsapp_click"),false);
    s.nodes.close.fire("click");
    assert.equal(s.dialog.open,false);
    assert.equal(s.triggers[i].focused,true);
    assert.equal(s.classes.size,0);
  }
});

test("buyer and seller choices prepare the right contextual links and information stays on site", () => {
  const s = setup();
  s.open(1);
  for (const [intent,phrase] of [["full_payment_buyer","full-payment plot"],["resale_buyer","resale plot/file"],["resale_seller","discuss selling it"]]) {
    s.choose(intent);
    s.nodes.size.value = "8 Marla";
    s.nodes.sector.value = "T";
    s.nodes.size.fire("change");
    s.nodes.sector.fire("change");
    const message = new URL(s.nodes.proceed.href).searchParams.get("text");
    assert(message.includes(phrase) && message.includes("8 Marla") && message.includes("T"));
    assert.equal(s.nodes.proceed.dataset.leadIntent,intent);
    assert.equal(s.nodes.proceed.dataset.sourceSection,"pricing");
    assert.equal(s.nodes.proceed.dataset.event,"price_enquiry_click");
    assert.equal(s.nodes.sizeLabel.textContent,intent==="resale_seller"?"Plot/File Size":"Preferred Plot Size");
    assert.equal(s.dataLayer.at(-1).event,"qualification_intent_select");
    assert.equal(s.dataLayer.at(-1).lead_intent,intent);
  }
  s.choose("information");
  assert.equal(s.nodes.info.hidden,false);
  assert.equal(s.nodes.details.hidden,true);
  s.nodes.prices.fire("click");
  assert.equal(s.dialog.open,false);
  assert.equal(s.nodes.prices.focused,true);
  s.open(0);
  assert.equal(s.nodes.details.hidden,true);
  assert.equal(s.choices.some(c=>c.checked),false);
});

test("modified clicks retain the direct WhatsApp fallback", () => {
  const s = setup();
  let prevented = false;
  s.triggers[0].fire("click", {button:0,ctrlKey:true,preventDefault(){prevented=true;},stopPropagation(){}});
  assert.equal(prevented,false);
  assert.equal(s.dialog.open,false);
  assert.equal(s.dataLayer.length,0);
});
