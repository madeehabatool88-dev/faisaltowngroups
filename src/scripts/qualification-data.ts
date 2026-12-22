export const qualificationIntents = [
  { value: "full_payment_buyer", label: "Buy a Full-Payment Plot" },
  { value: "resale_buyer", label: "Buy a Resale Plot / File" },
  { value: "resale_seller", label: "Sell My Existing Plot / File" },
  { value: "information", label: "Just Checking Prices / Installments" },
] as const;

export const qualificationSizes = [
  "5.56 Marla", "8 Marla", "10.89 Marla", "14.22 Marla", "1 Kanal", "Other / Not Sure",
] as const;

export const qualificationSectors = [
  { value: "O", label: "Sector O" }, { value: "P", label: "Sector P" },
  { value: "Q", label: "Sector Q" }, { value: "R", label: "Sector R" },
  { value: "S", label: "Sector S" }, { value: "T", label: "Sector T" },
  { value: "W", label: "Sector W / Ring Road Block" },
  { value: "Overseas", label: "Overseas" },
  { value: "Open to Available Options", label: "Open to Available Options" },
] as const;

export type QualificationIntent = typeof qualificationIntents[number]["value"];
export type BuyerIntent = Exclude<QualificationIntent, "information">;

export function qualificationMessage(intent: BuyerIntent, size: string, sector: string): string {
  const safeSize = qualificationSizes.some(item => item === size) ? size : "Other / Not Sure";
  const safeSector = qualificationSectors.some(item => item.value === sector) ? sector : "Open to Available Options";
  if (intent === "resale_seller") return [
    "Assalamu Alaikum. I own a Faisal Town Phase 2 plot/file and want to discuss selling it.",
    "", "Plot size: " + safeSize, "Sector: " + safeSector, "",
    "Please guide me about the resale process and current market options.",
  ].join("\n");
  if (intent === "resale_buyer") return [
    "Assalamu Alaikum. I am interested in buying a Faisal Town Phase 2 resale plot/file.",
    "", "Preferred size: " + safeSize, "Preferred sector: " + safeSector, "",
    "Please share currently available resale options and prices.",
  ].join("\n");
  return [
    "Assalamu Alaikum. I want to buy a full-payment plot in Faisal Town Phase 2.",
    "", "Preferred size: " + safeSize, "Preferred sector: " + safeSector, "",
    "Please share available plot numbers, current prices and total payable amounts.",
  ].join("\n");
}
