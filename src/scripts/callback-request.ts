import { attributionKeys, captureAttribution } from "./attribution";

const form = document.querySelector<HTMLFormElement>("[data-callback-form]");
const status = document.querySelector<HTMLElement>("[data-callback-status]");
const submit = form?.querySelector<HTMLButtonElement>("button[type=submit]");

if (form && status && submit && typeof fetch === "function" && typeof FormData === "function" && typeof AbortController === "function") {
  const attribution = captureAttribution(location.search, () => sessionStorage);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    const body = new FormData(form);
    for (const key of attributionKeys) if (attribution[key]) body.set(key, attribution[key]);
    submit.disabled = true;
    form.setAttribute("aria-busy", "true");
    status.dataset.state = "pending";
    status.textContent = "Sending your callback request…";
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(form.action, {
        method: "POST", body, credentials: "same-origin",
        headers: { Accept: "application/json" }, signal: controller.signal,
      });
      const result = await response.json() as { ok?: boolean; created?: boolean; message?: string };
      if (!response.ok || !result.ok) {
        status.dataset.state = "error";
        status.textContent = result.message || "We couldn’t send the request. Please try again or call us.";
        return;
      }
      form.reset();
      status.dataset.state = "success";
      status.textContent = "Your callback request was received.";
      if (result.created) {
        const parameters = {
          ...Object.fromEntries(attributionKeys.map(key => [key, attribution[key] || null])),
          page: location.pathname, source_section: "pricing_callback", project_phase: "phase_2",
        };
        const analytics = window as typeof window & { dataLayer?: { push: (value: unknown) => void } };
        try { (analytics.dataLayer ||= []).push({ event: "callback_request", ...parameters }); } catch {}
        try { window.dispatchEvent(new CustomEvent("faisaltown:callback_request", { detail: parameters })); } catch {}
      }
    } catch {
      status.dataset.state = "error";
      status.textContent = "We couldn’t confirm the request. Please try again or call us.";
    } finally {
      window.clearTimeout(timeout);
      submit.disabled = false;
      form.removeAttribute("aria-busy");
    }
  });
}
