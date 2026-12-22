import { whatsappLink } from "../data/site";
import { attributionKeys, captureAttribution } from "./attribution";
import { qualificationIntents, qualificationMessage, type BuyerIntent, type QualificationIntent } from "./qualification-data";

const dialog = document.querySelector<HTMLDialogElement>("[data-qualification-dialog]");
const triggers = Array.from(document.querySelectorAll<HTMLAnchorElement>("[data-qualification-trigger]"));

if (dialog && typeof dialog.showModal === "function" && triggers.length) {
  const heading = dialog.querySelector<HTMLElement>("#qualification-title")!;
  const close = dialog.querySelector<HTMLButtonElement>("[data-qualification-close]")!;
  const choices = Array.from(dialog.querySelectorAll<HTMLInputElement>('input[name="qualification_intent"]'));
  const details = dialog.querySelector<HTMLElement>("[data-qualification-details]")!;
  const info = dialog.querySelector<HTMLElement>("[data-qualification-info]")!;
  const size = dialog.querySelector<HTMLSelectElement>("[data-qualification-size]")!;
  const sector = dialog.querySelector<HTMLSelectElement>("[data-qualification-sector]")!;
  const sizeLabel = dialog.querySelector<HTMLElement>("[data-qualification-size-label]")!;
  const sectorLabel = dialog.querySelector<HTMLElement>("[data-qualification-sector-label]")!;
  const proceed = dialog.querySelector<HTMLAnchorElement>("[data-qualification-continue]")!;
  const skip = dialog.querySelector<HTMLAnchorElement>("[data-qualification-skip]")!;
  const attribution = captureAttribution(location.search, () => sessionStorage);
  let opener: HTMLAnchorElement | null = null;
  let intent: QualificationIntent | null = null;
  let source = "hero";
  let navigating = false;

  const track = (event: string) => {
    const parameters = {
      ...Object.fromEntries(attributionKeys.map(key => [key, attribution[key] || null])),
      page: location.pathname, project_phase: "phase_2", source_section: source,
      lead_intent: intent, plot_size: null, preferred_sector: null,
    };
    const analytics = window as typeof window & { dataLayer?: { push: (value: unknown) => void } };
    try { (analytics.dataLayer ||= []).push({ event, ...parameters }); } catch {}
    try { window.dispatchEvent(new CustomEvent("faisaltown:" + event, { detail: parameters })); } catch {}
  };

  const updateLink = () => {
    if (!intent || intent === "information") return;
    proceed.href = whatsappLink(qualificationMessage(intent as BuyerIntent, size.value, sector.value));
    proceed.dataset.sourceSection = source;
    proceed.dataset.event = source === "pricing" ? "price_enquiry_click" : "quote_enquiry_click";
    proceed.dataset.leadIntent = intent;
    proceed.dataset.plotSize = size.value;
    proceed.dataset.preferredSector = sector.value;
    proceed.dataset.sector = sector.value;
  };

  const updateIntent = (value: QualificationIntent) => {
    if (intent === value) return;
    intent = value;
    const seller = intent === "resale_seller";
    sizeLabel.textContent = seller ? "Plot/File Size" : "Preferred Plot Size";
    sectorLabel.textContent = seller ? "Sector of Existing Plot" : "Preferred Sector";
    details.hidden = intent === "information";
    info.hidden = intent !== "information";
    updateLink();
    track("qualification_intent_select");
  };

  for (const trigger of triggers) {
    trigger.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      try { dialog.showModal(); } catch { return; }
      event.preventDefault();
      event.stopPropagation();
      opener = trigger;
      source = trigger.dataset.sourceSection === "pricing" ? "pricing" : "hero";
      intent = null;
      navigating = false;
      choices.forEach(choice => { choice.checked = false; });
      size.value = "Other / Not Sure";
      sector.value = "Open to Available Options";
      details.hidden = true;
      info.hidden = true;
      skip.href = trigger.href;
      skip.dataset.sourceSection = source;
      skip.dataset.event = source === "pricing" ? "price_enquiry_click" : "quote_enquiry_click";
      skip.dataset.ctaLabel = "Skip and contact us on WhatsApp";
      document.documentElement.classList.add("ft-qualification-open");
      heading.focus();
      track("qualification_open");
    });
  }
  choices.forEach(choice => choice.addEventListener("change", () => {
    if (choice.checked && qualificationIntents.some(item => item.value === choice.value)) {
      updateIntent(choice.value as QualificationIntent);
    }
  }));
  size.addEventListener("change", updateLink);
  sector.addEventListener("change", updateLink);
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.querySelectorAll<HTMLAnchorElement>("[data-qualification-navigate]").forEach(link => {
    link.addEventListener("click", () => {
      navigating = true;
      dialog.close();
      const target = document.querySelector<HTMLElement>(link.getAttribute("href") || "");
      if (target) {
        target.setAttribute("tabindex", "-1");
        requestAnimationFrame(() => target.focus({ preventScroll: true }));
      }
    });
  });
  dialog.addEventListener("close", () => {
    document.documentElement.classList.remove("ft-qualification-open");
    if (!navigating) opener?.focus();
  });
  window.addEventListener("pageshow", event => { if (event.persisted && dialog.open) dialog.close(); });
}
