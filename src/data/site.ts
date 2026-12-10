import siteSettings from "./site.json";

export const site = siteSettings;

export const whatsappLink = (query: string, phone = site.phoneWhatsApp) =>
  `https://wa.me/${phone}?text=${encodeURIComponent(`Website: ${site.domain}\nQuery: ${query}`)}`;
