import siteSettings from "./site.json";

export const site = siteSettings;

export const officeDirectionsUrl = (() => {
  try {
    const url = new URL(site.googleMapsUrl);
    const hosts = ["google.com", "www.google.com", "maps.google.com", "maps.app.goo.gl", "goo.gl"];
    return url.protocol === "https:" && hosts.includes(url.hostname) ? url.href : "";
  } catch { return ""; }
})();

export const whatsappLink = (query: string, phone = site.phoneWhatsApp) =>
  `https://wa.me/${phone}?text=${encodeURIComponent(`Website: ${site.domain}\nQuery: ${query}`)}`;
