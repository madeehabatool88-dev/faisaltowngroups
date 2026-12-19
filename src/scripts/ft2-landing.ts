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
    const query = quoteMessage({
      budget: budget.value || undefined,
      context: context || undefined,
      maxOptions: 3,
    });
    link.href = whatsappLink(query + (sector.value === "W" ? "\nPlease include the verified Sector W rate sheet and its effective date." : ""));
    link.dataset.sourceSection = "price_shortlist";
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
