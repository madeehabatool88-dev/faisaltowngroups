export type CommercialRate = {
  category: string;
  floors: string;
  plotType: "Corner" | "Non-Corner";
  rate: number;
};
export type PaymentOption = "installments" | "lump" | "half";
export type CommercialTerms = {
  downPercent: number;
  months: number;
  lumpDiscountPercent: number;
  partialPaymentPercent: number;
  partialDiscountPercent: number;
  registrationFee: number;
  boulevardPremiumPercent: number;
};

export function validateCommercialTerms(terms: CommercialTerms) {
  if (!terms || ![terms.downPercent, terms.lumpDiscountPercent, terms.partialPaymentPercent, terms.partialDiscountPercent, terms.boulevardPremiumPercent]
    .every(value => Number.isFinite(value) && value >= 0 && value <= 100)
    || !Number.isSafeInteger(terms.months) || terms.months <= 0
    || !Number.isSafeInteger(terms.registrationFee) || terms.registrationFee < 0) throw new Error("Invalid commercial payment terms");
  return terms;
}

export function paymentLabels(terms: CommercialTerms): Record<PaymentOption, string> {
  return {
    installments: terms.downPercent + "% down + " + terms.months + " months",
    lump: "Lump sum · " + terms.lumpDiscountPercent + "% discount",
    half: terms.partialPaymentPercent + "% at application · " + terms.partialDiscountPercent + "% discount",
  };
}

export function parseCommercialRates(text: string): CommercialRate[] {
  const seen = new Set<string>();
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (!lines.length) throw new Error("Commercial rate schedule is empty");
  return lines.map(line => {
    const columns = line.split(line.includes("\t") ? "\t" : "|").map(value => value.trim());
    if (columns.length !== 5) throw new Error("Commercial rate rows need five columns: " + line);
    const [category, floors, plotType, price] = columns;
    const match = /^PKR\s+([\d,]+)\s*\/\s*sq\.\s*yd\.?$/i.exec(price || "");
    const rate = match ? Number(match[1].replace(/,/g, "")) : NaN;
    if (!category || !floors || (plotType !== "Corner" && plotType !== "Non-Corner") || !Number.isSafeInteger(rate) || rate <= 0) {
      throw new Error("Invalid commercial rate row: " + line);
    }
    const key = category + "|" + plotType;
    if (seen.has(key)) throw new Error("Duplicate commercial rate: " + key);
    seen.add(key);
    return { category, floors, plotType, rate };
  });
}

export function estimateCommercial(rate: number, area: number, payment: PaymentOption, terms: CommercialTerms, boulevard = false) {
  if (!Number.isSafeInteger(rate) || rate <= 0 || !Number.isFinite(area) || area < .01 || area > 1000000 || !Object.hasOwn(paymentLabels(terms), payment)) return null;
  const base = Math.round(rate * area);
  if (!Number.isSafeInteger(base)) return null;
  const premium = boulevard ? Math.round(base * terms.boulevardPremiumPercent / 100) : 0;
  const adjusted = base + premium;
  const discount = payment === "lump" ? terms.lumpDiscountPercent : payment === "half" ? terms.partialDiscountPercent : 0;
  const discounted = Math.round(adjusted * (1 - discount / 100));
  const upfront = payment === "installments" ? Math.round(adjusted * terms.downPercent / 100) : payment === "half" ? Math.round(discounted * terms.partialPaymentPercent / 100) : discounted;
  const remaining = payment === "installments" ? discounted - upfront : null;
  const monthly = remaining === null ? null : Math.round(remaining / terms.months);
  return { base, premium, discounted, upfront, remaining, monthly, registration: terms.registrationFee, subtotal: discounted + terms.registrationFee };
}

export const formatPkr = (amount: number) => "PKR " + new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 }).format(amount);

export function commercialQuoteMessage(rate: CommercialRate, area: number, payment: PaymentOption, terms: CommercialTerms, boulevard = false) {
  const estimate = estimateCommercial(rate.rate, area, payment, terms, boulevard);
  if (!estimate) return "";
  return [
    "Assalamu Alaikum. Please confirm the current terms and approval status for this Faisal Town Phase 2 commercial plot enquiry.",
    "Category: " + rate.category,
    "Plot type: " + rate.plotType,
    "Area: " + area + " sq. yd.",
    ...(boulevard ? ["Listed boulevard-facing premium: " + terms.boulevardPremiumPercent + "%"] : []),
    "Payment option: " + paymentLabels(terms)[payment],
    "Reference plot estimate: " + formatPkr(estimate.discounted),
    "Please share a marked location and an itemized written quote, including fees."
  ].join("\n");
}
