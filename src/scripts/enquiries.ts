import { attributionKeys, captureAttribution, campaignWhatsAppUrl, sourceWhatsAppUrl } from "./attribution";

const attribution = captureAttribution(location.search, () => sessionStorage);

document.addEventListener("click", (event) => {
  const link = event.target instanceof Element
    ? event.target.closest<HTMLAnchorElement>("a[href]")
    : null;
  const button = !link && event.target instanceof Element
    ? event.target.closest<HTMLButtonElement>("button[data-event]")
    : null;
  const control = link || button;
  if (!control) return;
  const isWhatsApp = !!link && /^https:\/\/(?:wa\.me|api\.whatsapp\.com)\//i.test(link.href);
  const isCall = !!link && link.href.startsWith("tel:");
  const events = new Set<string>();
  if (isWhatsApp) events.add("whatsapp_click");
  if (isWhatsApp && link?.dataset.qualificationContinue !== undefined) events.add("qualification_whatsapp_continue");
  if (isCall) events.add("call_click");
  if (control.dataset.event) events.add(control.dataset.event);

  if (isWhatsApp && link) {
    try {
      const campaignUrl = campaignWhatsAppUrl(link.href, attribution.utm_campaign);
      link.href = sourceWhatsAppUrl(campaignUrl, link.dataset.sourceSection || "", [
        link.dataset.sector || "", link.dataset.plotSize || "", link.dataset.budgetRange || "",
      ]);
    } catch {}
  }

  const parameters = {
    ...Object.fromEntries(attributionKeys.map((key) => [key, attribution[key] || null])),
    page: location.pathname,
    source_section: control.dataset.sourceSection || control.dataset.ctaLocation || control.closest("section")?.id || "content",
    cta_label: (control.dataset.ctaLabel || control.textContent || "").trim().replace(/\s+/g, " ").slice(0, 100),
    project_phase: control.closest<HTMLElement>("[data-project-phase]")?.dataset.projectPhase || "unspecified",
    sector: control.dataset.sector || null,
    plot_size: control.dataset.plotSize || null,
    budget_range: control.dataset.budgetRange || null,
    lead_intent: control.dataset.leadIntent || null,
    preferred_sector: control.dataset.preferredSector || null,
  };
  const analytics = window as typeof window & {
    dataLayer?: { push: (value: unknown) => void };
  };
  for (const name of events) {
    try { (analytics.dataLayer ||= []).push({ event: name, ...parameters }); } catch {}
    window.dispatchEvent(new CustomEvent(`faisaltown:${name}`, { detail: parameters }));
  }
});
