// Budget boundaries use PKR and the selected published schedule.
const ranges: Record<string, [number, number]> = {
  "Under PKR 50 Lac": [0, 5_000_000],
  "PKR 50–75 Lac": [5_000_000, 7_500_000],
  "PKR 75 Lac–1 Crore": [7_500_000, 10_000_000],
  "PKR 1–1.5 Crore": [10_000_000, 15_000_000],
  "PKR 1.5 Crore+": [15_000_000, Infinity],
};

export function matchBudgetSize(budget: string, options: { size: string; price: number }[]): string {
  const range = ranges[budget];
  if (!range) return "";
  return options.find(option => Number.isFinite(option.price) && option.price >= range[0] && option.price < range[1])?.size || "";
}

export function validContactNumber(number: string): boolean {
  const digits = number.replace(/\D/g, "");
  return /^[+\d\s().-]+$/.test(number) && digits.length >= 7 && digits.length <= 15;
}

export function quoteMessage(details: { name: string; number: string; size: string; budget: string; context: string }): string {
  return [
    "Assalamu Alaikum. I am interested in Faisal Town Phase 2 plots.",
    "Name: " + details.name,
    "Phone / WhatsApp: " + details.number,
    "Preferred plot size: " + details.size,
    "Buying preference: Full Payment / Resale",
    ...(details.budget ? ["Budget: " + details.budget] : []),
    ...(details.context ? ["Preferred sector: " + details.context] : []),
    "",
    "Please share currently available options and their complete prices.",
  ].join("\n");
}
