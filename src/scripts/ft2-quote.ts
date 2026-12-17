export function quoteMessage(details: { size?: string; budget?: string; context?: string } = {}): string {
  const preferences = [
    ...(details.size ? ["Plot size: " + details.size] : []),
    ...(details.budget ? ["Budget: " + details.budget] : []),
    ...(details.context ? ["Sector: " + details.context] : []),
  ];
  return [
    "Assalamu Alaikum. I am interested in Faisal Town Phase 2 full-payment or resale plots.",
    ...(preferences.length ? ["", ...preferences] : []),
    "",
    "Please share currently available options, plot numbers and complete prices.",
  ].join("\n");
}
