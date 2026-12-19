import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { stripTypeScriptTypes } from "node:module";

function element(dataset = {}) {
  const handlers = {};
  const attributes = {};
  return {
    dataset, style: {}, hidden: false, disabled: false, textContent: "",
    classList: { toggle() {}, add() {}, remove() {} },
    setAttribute(key, value) { attributes[key] = value; },
    getAttribute(key) { return attributes[key] ?? null; },
    removeAttribute(key) { delete attributes[key]; },
    addEventListener(type, handler) { handlers[type] = handler; },
    trigger(type, event = {}) { handlers[type]?.(event); },
  };
}

test("sector prices and map controls respond to selections", () => {
  const buttons = ["O", "P", "T", "W"].map(letter => {
    const button = element({ rateTab: letter });
    button.setAttribute("aria-pressed", String(letter === "T"));
    return button;
  });
  const panels = buttons.map(button => element({ ratePanel: button.dataset.rateTab }));
  const tabs = element();
  tabs.querySelectorAll = () => buttons;
  const sectorButtons = element();
  const sectors = ["O", "W"].map(letter => element({
    mapSector: letter, mapName: letter === "W" ? "Ring Road Block" : "Model Block",
    mapImage: "/plans/" + letter + ".webp", mapHref: "/" + letter + "/", mapPdf: "/" + letter + ".pdf",
  }));
  const mapImage = element();
  const mapTitle = element();
  const mapCaption = element();
  const mapGuide = element();
  const mapPlan = element();
  const mapEnlarge = element();
  const mapEnquiry = element();
  const viewport = Object.assign(element(), { offsetWidth: 400, clientWidth: 400, clientHeight: 300, scrollLeft: 0, scrollTop: 0 });
  const image = element();
  const surface = Object.assign(element(), { offsetWidth: 400, offsetHeight: 300, querySelector: () => image });
  const controls = element(), zoomIn = element(), zoomOut = element(), reset = element(), label = element();
  const lookup = {
    "#ft-map-image": mapImage, "#ft-map-title": mapTitle, "#ft-map-caption": mapCaption,
    "#ft-map-guide": mapGuide, "#ft-map-plan": mapPlan, "#ft-map-enlarge": mapEnlarge,
    "#ft-map-enquiry": mapEnquiry, "[data-sector-buttons]": sectorButtons, "[data-rate-tabs]": tabs,
    "[data-plan-viewer]": { dataset: {}, querySelector: selector => ({
      "[data-plan-viewport]": viewport, "[data-plan-surface]": surface,
      "[data-plan-controls]": controls, "[data-zoom-in]": zoomIn, "[data-zoom-out]": zoomOut,
      "[data-zoom-reset]": reset, "[data-zoom-label]": label,
    })[selector] },
  };
  const document = {
    querySelector: selector => lookup[selector] ?? null,
    querySelectorAll: selector => selector === "[data-map-sector]" ? sectors : panels,
  };
  const source = fs.readFileSync(new URL("../src/scripts/ft2-landing.ts", import.meta.url), "utf8")
    .replace(/^import .*;\n/gm, "");
  vm.runInNewContext(stripTypeScriptTypes(source), { document, whatsappLink: text => "https://wa.me/test?text=" + encodeURIComponent(text) });
  assert.equal(panels[2].hidden, false);
  assert.equal(panels[0].hidden, true);
  buttons[1].trigger("click");
  assert.equal(panels[1].hidden, false);
  assert.equal(panels[2].hidden, true);
  sectors[1].trigger("click", { preventDefault() {} });
  assert.match(mapTitle.textContent, /Sector W/);
  assert.equal(mapImage.src, "/plans/W.webp");
  assert.equal(mapGuide.href, "/W/");
  assert.match(mapEnquiry.href, /Sector%20W/);
  assert.equal(label.textContent, "100%");
  zoomIn.trigger("click");
  assert.equal(label.textContent, "150%");
  assert.equal(surface.style.width, "150%");
  reset.trigger("click");
  assert.equal(label.textContent, "100%");
  assert.equal(zoomOut.disabled, true);
});

test("enquiry selections prepare WhatsApp without personal details", async () => {
  const { quoteMessage } = await import("../src/scripts/ft2-quote.ts");
  const topic = Object.assign(element(), { selectedOptions: [{ value: "main_plot", dataset: { query: "Residential enquiry", budgetEnabled: "true" } }] });
  const budget = Object.assign(element(), { value: "Under PKR 50 Lac" });
  const walkthrough = Object.assign(element(), { checked: true });
  const budgetLabel = element(), walkthroughLabel = element(), fields = element(), link = element();
  const controls = {
    "[data-enquiry-fields]": fields, "[data-enquiry-topic]": topic, "[data-enquiry-budget]": budget,
    "[data-enquiry-budget-label]": budgetLabel, "[data-enquiry-walkthrough]": walkthrough,
    "[data-enquiry-walkthrough-label]": walkthroughLabel, "[data-enquiry-link]": link,
  };
  const picker = { querySelector: selector => controls[selector] };
  const document = {
    querySelector: selector => selector === "[data-enquiry-picker]" ? picker : null,
    querySelectorAll: () => [],
  };
  const source = fs.readFileSync(new URL("../src/scripts/ft2-landing.ts", import.meta.url), "utf8")
    .replace(/^import .*;\n/gm, "");
  vm.runInNewContext(stripTypeScriptTypes(source), { document, quoteMessage,
    whatsappLink: message => "https://wa.me/test?text=" + encodeURIComponent(message) });
  assert.equal(fields.hidden, false);
  assert.match(decodeURIComponent(link.href), /Budget: Under PKR 50 Lac/);
  assert.match(decodeURIComponent(link.href), /site or video walkthrough/);
  topic.selectedOptions = [{ value: "resale_seller", dataset: { query: "Seller enquiry", budgetEnabled: "false" } }];
  topic.trigger("change");
  assert.equal(budgetLabel.hidden, true);
  assert.equal(walkthroughLabel.hidden, true);
  assert.equal(link.dataset.sourceSection, "resale_seller");
  assert.equal(link.dataset.event, "resale_seller");
  assert.doesNotMatch(decodeURIComponent(link.href), /Budget:|walkthrough/);
});

test("hero budget and sector selections build a contextual plot shortlist link", async () => {
  const budget = Object.assign(element(), { value: "PKR 50–75 Lac" });
  const sector = Object.assign(element(), {
    value: "P",
    selectedOptions: [{ dataset: { context: "Sector P · The Caladan" } }],
  });
  const link = element();
  const controls = {
    "[data-shortlist-budget]": budget,
    "[data-shortlist-sector]": sector,
    "[data-shortlist-link]": link,
  };
  const shortlist = { querySelector: selector => controls[selector] };
  const document = {
    querySelector: selector => selector === "[data-shortlist-picker]" ? shortlist : null,
    querySelectorAll: () => [],
  };
  const { quoteMessage } = await import("../src/scripts/ft2-quote.ts");
  const source = fs.readFileSync(new URL("../src/scripts/ft2-landing.ts", import.meta.url), "utf8")
    .replace(/^import .*;\n/gm, "");
  vm.runInNewContext(stripTypeScriptTypes(source), { document, quoteMessage,
    whatsappLink: message => "https://wa.me/test?text=" + encodeURIComponent(message) });

  const message = decodeURIComponent(link.href);
  assert.match(message, /Budget: PKR 50–75 Lac/);
  assert.match(message, /Sector: Sector P · The Caladan/);
  assert.match(message, /up to 3 currently available plot options/);
  assert.equal(link.dataset.sourceSection, "hero_shortlist");
  assert.equal(link.dataset.budgetRange, "PKR 50–75 Lac");
  assert.equal(link.dataset.sector, "Sector P · The Caladan");

  budget.value = "";
  budget.trigger("change");
  assert.equal(link.dataset.budgetRange, undefined);
  assert.match(decodeURIComponent(link.href), /Sector: Sector P · The Caladan/);
});
