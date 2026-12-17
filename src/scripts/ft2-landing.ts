import { whatsappLink } from "../data/site";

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

const tabs = document.querySelector<HTMLElement>("[data-rate-tabs]");
if (tabs) {
  const buttons = Array.from(tabs.querySelectorAll<HTMLButtonElement>("[data-rate-tab]"));
  const panels = Array.from(document.querySelectorAll<HTMLElement>("[data-rate-panel]"));
  const selectRate = (id: string) => {
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.rateTab === id)));
    panels.forEach(panel => { panel.hidden = panel.dataset.ratePanel !== id; });
  };
  buttons.forEach(button => button.addEventListener("click", () => selectRate(button.dataset.rateTab || "")));
  if (buttons[0]?.dataset.rateTab) {
    selectRate(buttons[0].dataset.rateTab);
    tabs.hidden = false;
  }
}
