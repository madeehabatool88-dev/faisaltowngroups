import { whatsappLink } from "../data/site";
import { campaignWhatsAppUrl, captureAttribution } from "./attribution";
import { matchBudgetSize, validContactNumber, quoteMessage } from "./ft2-quote";

const attribution = captureAttribution(location.search, () => sessionStorage);

const form = document.querySelector<HTMLFormElement>("#ft-quote-form");
const fields = form?.querySelector<HTMLFieldSetElement>("fieldset");
const size = form?.querySelector<HTMLSelectElement>('[name="plotSize"]');
const phone = form?.querySelector<HTMLInputElement>('[name="phone"]');
const nameField = form?.querySelector<HTMLInputElement>('[name="customerName"]');
const quoteLink = document.querySelector<HTMLAnchorElement>("#ft-quote-link");
const budgetSummary = document.querySelector<HTMLElement>("[data-budget-summary]");
let budget = "";
let context = "";

function clearBudget() {
  budget = "";
  context = "";
  if (budgetSummary) budgetSummary.hidden = true;
  document.querySelectorAll<HTMLButtonElement>("[data-budget]").forEach(button => button.setAttribute("aria-pressed", "false"));
}

function goToQuote() {
  document.querySelector("#quote")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center" });
  nameField?.focus({ preventScroll: true });
}

if (form && fields && size && phone && nameField && quoteLink) {
  fields.disabled = false;
  const budgetButtons = document.querySelector<HTMLElement>("[data-budget-buttons]");
  if (budgetButtons) budgetButtons.hidden = false;
  // Track the clean link only. The visitor's details never enter analytics link URLs.
  quoteLink.addEventListener("click", event => event.preventDefault());
  document.querySelectorAll<HTMLButtonElement>("[data-rate-tab]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.rateTab;
      document.querySelectorAll<HTMLButtonElement>("[data-rate-tab]").forEach(tab => tab.setAttribute("aria-pressed", String(tab === button)));
      document.querySelectorAll<HTMLElement>("[data-rate-panel]").forEach(panel => { panel.hidden = panel.dataset.ratePanel !== id; });
    });
  });
  const tabs = document.querySelector<HTMLElement>("[data-rate-tabs]");
  if (tabs) {
    tabs.hidden = false;
    document.querySelectorAll<HTMLElement>("[data-rate-panel]").forEach(panel => { panel.hidden = panel.dataset.ratePanel !== "standard"; });
  }
  document.querySelectorAll<HTMLButtonElement>("[data-select-size]").forEach(link => {
    link.addEventListener("click", event => {
      event.preventDefault();
      clearBudget();
      context = link.dataset.selectContext || "";
      if (Array.from(size.options).some(option => option.value === link.dataset.selectSize)) size.value = link.dataset.selectSize || "";
      goToQuote();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-budget]").forEach(button => {
    button.addEventListener("click", () => {
      clearBudget();
      budget = button.dataset.budget || "";
      button.setAttribute("aria-pressed", "true");
      const panel = Array.from(document.querySelectorAll<HTMLElement>("[data-rate-panel]")).find(item => !item.hidden);
      const options = panel ? Array.from(panel.querySelectorAll<HTMLButtonElement>("[data-select-size]"))
        .map(item => ({ size: item.dataset.selectSize || "", price: Number(item.dataset.selectPrice) })) : [];
      size.value = matchBudgetSize(budget, options) || "Not sure yet";
      context = panel?.dataset.rateContext || "";
      if (budgetSummary) {
        const label = budgetSummary.querySelector("span");
        if (label) label.textContent = "Selected budget · " + budget;
        budgetSummary.hidden = false;
      }
      goToQuote();
    });
  });
  document.querySelector("[data-clear-budget]")?.addEventListener("click", clearBudget);
  size.addEventListener("change", () => { context = ""; });
  phone.addEventListener("input", () => phone.setCustomValidity(""));
  nameField.addEventListener("input", () => nameField.setCustomValidity(""));
  form.addEventListener("submit", event => {
    event.preventDefault();
    const name = nameField.value.trim();
    const number = phone.value.trim();
    nameField.setCustomValidity(name ? "" : "Please enter your name.");
    phone.setCustomValidity(validContactNumber(number) ? "" : "Please enter a valid phone number.");
    if (!form.reportValidity()) return;
    const message = quoteMessage({ name, number, size: size.value, budget, context });
    quoteLink.dataset.plotSize = size.value;
    quoteLink.dataset.budgetRange = budget;
    quoteLink.dataset.sector = context;
    quoteLink.click();
    window.location.assign(campaignWhatsAppUrl(whatsappLink(message), attribution.utm_campaign));
  });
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
    mapCaption.textContent = letter === "W" ? "W / X layout preview. Confirm the exact Sector W plot and location before committing." : "Sector " + letter + " layout preview. Confirm the exact plot location before committing.";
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
const mapPanel = document.querySelector<HTMLDetailsElement>(".ft-live-map");
const frame = mapPanel?.querySelector<HTMLIFrameElement>("iframe");
mapPanel?.addEventListener("toggle", () => {
  if (mapPanel.open && frame && !frame.getAttribute("src") && frame.dataset.mapSrc) frame.src = frame.dataset.mapSrc;
});
