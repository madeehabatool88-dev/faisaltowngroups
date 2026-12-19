export function quoteMessage(details: {
  size?: string;
  budget?: string;
  context?: string;
  referencePrice?: string;
  maxOptions?: number;
} = {}): string {
  const preferences = [
    ...(details.size ? ["Plot size: " + details.size] : []),
    ...(details.budget ? ["Budget: " + details.budget] : []),
    ...(details.context ? ["Sector: " + details.context] : []),
    ...(details.referencePrice ? ["Published reference price: " + details.referencePrice] : []),
  ];
  const request = details.maxOptions
    ? `Please share up to ${details.maxOptions} currently available plot options with plot numbers, marked locations and an itemized total. If fewer are available, please share the options available.`
    : "Please share currently available options, plot numbers and complete prices.";
  return [
    "Assalamu Alaikum. I am interested in Faisal Town Phase 2 full-payment or resale plots.",
    ...(preferences.length ? ["", ...preferences] : []),
    "",
    request,
  ].join("\n");
}
