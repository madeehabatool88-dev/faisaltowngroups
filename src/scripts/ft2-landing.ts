import { whatsappLink } from "../data/site";
import { quoteMessage } from "./ft2-quote";

const mobileMenu = document.querySelector<HTMLDetailsElement>("[data-mobile-menu]");
if (mobileMenu) {
  mobileMenu.querySelectorAll("a").forEach(link => link.addEventListener("click", () => { mobileMenu.open = false; }));
  mobileMenu.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      mobileMenu.open = false;
      mobileMenu.querySelector("summary")?.focus();
    }
  });
}

const shortlist = document.querySelector<HTMLElement>("[data-shortlist-picker]");
if (shortlist) {
  const budget = shortlist.querySelector<HTMLSelectElement>("[data-shortlist-budget]")!;
  const sector = shortlist.querySelector<HTMLSelectElement>("[data-shortlist-sector]")!;
  const link = shortlist.querySelector<HTMLAnchorElement>("[data-shortlist-link]")!;
  const updateShortlist = () => {
    const context = sector.selectedOptions[0]?.dataset.context || "";
    link.href = whatsappLink(quoteMessage({
      budget: budget.value || undefined,
      context: context || undefined,
      maxOptions: 3,
    }));
    link.dataset.sourceSection = "hero_shortlist";
    link.dataset.event = "quote_enquiry_click";
    if (budget.value) link.dataset.budgetRange = budget.value;
    else delete link.dataset.budgetRange;
    if (context) link.dataset.sector = context;
    else delete link.dataset.sector;
  };
  budget.addEventListener("change", updateShortlist);
  sector.addEventListener("change", updateShortlist);
  updateShortlist();
}

const picker = document.querySelector<HTMLElement>("[data-enquiry-picker]");
if (picker) {
  const fields = picker.querySelector<HTMLElement>("[data-enquiry-fields]")!;
  const topic = picker.querySelector<HTMLSelectElement>("[data-enquiry-topic]")!;
  const budget = picker.querySelector<HTMLSelectElement>("[data-enquiry-budget]")!;
  const budgetLabel = picker.querySelector<HTMLElement>("[data-enquiry-budget-label]")!;
  const walkthrough = picker.querySelector<HTMLInputElement>("[data-enquiry-walkthrough]")!;
  const walkthroughLabel = picker.querySelector<HTMLElement>("[data-enquiry-walkthrough-label]")!;
  const link = picker.querySelector<HTMLAnchorElement>("[data-enquiry-link]")!;
  const update = () => {
    const choice = topic.selectedOptions[0];
    if (!choice) return;
    const acceptsBudget = choice.dataset.budgetEnabled === "true";
    budgetLabel.hidden = !acceptsBudget;
    const acceptsWalkthrough = choice.value !== "resale_seller" && choice.value !== "site_visit";
    walkthroughLabel.hidden = !acceptsWalkthrough;
    const query = choice.dataset.query || quoteMessage();
    link.href = whatsappLink(query
      + (acceptsBudget && budget.value ? "\nBudget: " + budget.value : "")
      + (acceptsWalkthrough && walkthrough.checked ? "\nI would also like a site or video walkthrough." : ""));
    link.dataset.sourceSection = choice.value;
    link.dataset.event = choice.value === "resale_buyer" || choice.value === "resale_seller" ? choice.value
      : choice.value === "site_visit" ? "site_visit_click" : "quote_enquiry_click";
    if (acceptsBudget && budget.value) link.dataset.budgetRange = budget.value;
    else delete link.dataset.budgetRange;
  };
  topic.addEventListener("change", update);
  budget.addEventListener("change", update);
  walkthrough.addEventListener("change", update);
  update();
  fields.hidden = false;
}

const mapButtons = document.querySelectorAll<HTMLAnchorElement>("[data-map-sector]");
const mapImage = document.querySelector<HTMLImageElement>("#ft-map-image");
const mapTitle = document.querySelector<HTMLElement>("#ft-map-title");
const mapCaption = document.querySelector<HTMLElement>("#ft-map-caption");
const mapGuide = document.querySelector<HTMLAnchorElement>("#ft-map-guide");
const mapPlan = document.querySelector<HTMLAnchorElement>("#ft-map-plan");
const mapEnlarge = document.querySelector<HTMLAnchorElement>("#ft-map-enlarge");
const mapEnquiry = document.querySelector<HTMLAnchorElement>("#ft-map-enquiry");
const sectorButtons = document.querySelector<HTMLElement>("[data-sector-buttons]");
if (mapImage && mapTitle && mapCaption && mapEnquiry && sectorButtons) {
  sectorButtons.hidden = false;
  mapButtons.forEach(button => button.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const letter = button.dataset.mapSector || "";
    const label = button.dataset.mapName || "";
    mapButtons.forEach(item => { if (item === button) item.setAttribute("aria-current", "true"); else item.removeAttribute("aria-current"); });
    mapTitle.textContent = "Sector " + letter + " · " + label;
    const availability = button.dataset.mapCaption || "Confirm the exact plot location before committing.";
    mapCaption.textContent = (letter === "W" ? "W / X" : "Sector " + letter) + " layout preview. " + availability;
    if (button.dataset.mapSrcset) {
      mapImage.srcset = button.dataset.mapSrcset;
      mapImage.sizes = "(max-width: 900px) 92vw, 58vw";
    } else {
      mapImage.removeAttribute("srcset");
      mapImage.removeAttribute("sizes");
    }
    mapImage.src = button.dataset.mapImage || mapImage.src;
    mapImage.alt = letter === "W" ? "Sector W and X layout preview" : "Sector " + letter + " layout preview";
    if (mapGuide) mapGuide.href = button.dataset.mapHref || mapGuide.href;
    if (mapPlan) mapPlan.href = button.dataset.mapPdf || mapPlan.href;
    if (mapEnlarge) {
      mapEnlarge.href = button.dataset.mapPdf || mapEnlarge.href;
      mapEnlarge.setAttribute("aria-label", "Open detailed Sector " + letter + " plan");
    }
    mapEnquiry.href = whatsappLink("Assalamu Alaikum. Please share current Sector " + letter + " plot options, marked locations and complete prices.");
    mapEnquiry.dataset.sector = "Sector " + letter;
  }));
}

const tabs = document.querySelector<HTMLElement>("[data-rate-tabs]");
if (tabs) {
  const buttons = Array.from(tabs.querySelectorAll<HTMLButtonElement>("[data-rate-tab]"));
  const panels = Array.from(document.querySelectorAll<HTMLElement>("[data-rate-panel]"));
  const selectRate = (id: string) => {
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.rateTab === id)));
    panels.forEach(panel => { panel.hidden = panel.dataset.ratePanel !== id; });
  };
  buttons.forEach(button => button.addEventListener("click", () => selectRate(button.dataset.rateTab || "")));
  const initial = buttons.find(button => button.getAttribute("aria-pressed") === "true") || buttons[0];
  if (initial?.dataset.rateTab) {
    selectRate(initial.dataset.rateTab);
    tabs.hidden = false;
  }
}

const viewer = document.querySelector<HTMLElement>("[data-plan-viewer]");
const viewport = viewer?.querySelector<HTMLElement>("[data-plan-viewport]");
const surface = viewer?.querySelector<HTMLElement>("[data-plan-surface]");
const controls = viewer?.querySelector<HTMLElement>("[data-plan-controls]");
const zoomIn = viewer?.querySelector<HTMLButtonElement>("[data-zoom-in]");
const zoomOut = viewer?.querySelector<HTMLButtonElement>("[data-zoom-out]");
const resetZoom = viewer?.querySelector<HTMLButtonElement>("[data-zoom-reset]");
const zoomLabel = viewer?.querySelector<HTMLElement>("[data-zoom-label]");
const planImage = surface?.querySelector<HTMLImageElement>("img");
if (viewer && viewport && surface && controls && zoomIn && zoomOut && resetZoom && zoomLabel) {
  let zoom = 1;
  const setZoom = (next: number) => {
    const oldWidth = surface.offsetWidth;
    const oldHeight = surface.offsetHeight;
    const centerX = (viewport.scrollLeft + viewport.clientWidth / 2) / Math.max(oldWidth, 1);
    const centerY = (viewport.scrollTop + viewport.clientHeight / 2) / Math.max(oldHeight, 1);
    zoom = Math.max(1, Math.min(4, next));
    surface.style.width = zoom * 100 + "%";
    surface.style.height = zoom * 100 + "%";
    if (planImage) planImage.sizes = "(max-width: 760px) " + Math.round(95 * zoom) + "vw, " + Math.round(800 * zoom) + "px";
    viewer.dataset.zoomed = String(zoom > 1);
    viewport.classList.toggle("is-zoomed", zoom > 1);
    zoomLabel.textContent = Math.round(zoom * 100) + "%";
    zoomIn.disabled = zoom >= 4;
    zoomOut.disabled = zoom <= 1;
    resetZoom.disabled = zoom <= 1;
    viewport.scrollLeft = zoom === 1 ? 0 : centerX * surface.offsetWidth - viewport.clientWidth / 2;
    viewport.scrollTop = zoom === 1 ? 0 : centerY * surface.offsetHeight - viewport.clientHeight / 2;
  };
  controls.hidden = false;
  setZoom(1);
  zoomIn.addEventListener("click", () => setZoom(zoom + .5));
  zoomOut.addEventListener("click", () => setZoom(zoom - .5));
  resetZoom.addEventListener("click", () => setZoom(1));
  let drag: { x: number; y: number; left: number; top: number; pointer: number } | undefined;
  viewport.addEventListener("pointerdown", event => {
    if (zoom <= 1 || event.pointerType !== "mouse" || event.button !== 0) return;
    drag = { x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop, pointer: event.pointerId };
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add("is-dragging");
    event.preventDefault();
  });
  viewport.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.pointer) return;
    viewport.scrollLeft = drag.left - (event.clientX - drag.x);
    viewport.scrollTop = drag.top - (event.clientY - drag.y);
  });
  const endDrag = () => { drag = undefined; viewport.classList.remove("is-dragging"); };
  viewport.addEventListener("pointerup", endDrag);
  viewport.addEventListener("pointercancel", endDrag);
  viewport.addEventListener("lostpointercapture", endDrag);
}
