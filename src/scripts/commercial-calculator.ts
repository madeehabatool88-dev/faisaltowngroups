import { commercialQuoteMessage, estimateCommercial, formatPkr, paymentLabels, type CommercialRate, type CommercialTerms, type PaymentOption } from "../data/commercialRates";
import { whatsappLink } from "../data/site";

const calculator = document.querySelector<HTMLElement>("[data-commercial-calculator]");
if (calculator) {
  const rates: CommercialRate[] = JSON.parse(calculator.dataset.rates || "[]");
  const terms: CommercialTerms = JSON.parse(calculator.dataset.terms || "{}");
  const category = calculator.querySelector<HTMLSelectElement>("[data-category]")!;
  const plotType = calculator.querySelector<HTMLSelectElement>("[data-plot-type]")!;
  const area = calculator.querySelector<HTMLInputElement>("[data-area]")!;
  const payment = calculator.querySelector<HTMLSelectElement>("[data-payment]")!;
  const boulevard = calculator.querySelector<HTMLInputElement>("[data-boulevard]")!;
  const output = calculator.querySelector<HTMLElement>("[data-estimate]")!;
  const result = calculator.querySelector<HTMLElement>("[data-result]")!;
  const quote = calculator.querySelector<HTMLAnchorElement>("[data-quote]")!;
  const print = calculator.querySelector<HTMLButtonElement>("[data-print]")!;
  const error = calculator.querySelector<HTMLElement>("[data-error]")!;
  const typeOptions = () => {
    const previous = plotType.value;
    const choices = rates.filter(row => row.category === category.value);
    plotType.replaceChildren(...choices.map(row => new Option(row.plotType, row.plotType)));
    if (choices.some(row => row.plotType === previous)) plotType.value = previous;
  };
  const update = () => {
    const rate = rates.find(row => row.category === category.value && row.plotType === plotType.value);
    const size = area.valueAsNumber;
    const option = payment.value as PaymentOption;
    const estimate = rate && estimateCommercial(rate.rate, size, option, terms, boulevard.checked);
    result.hidden = !estimate;
    error.hidden = Boolean(estimate);
    if (!rate || !estimate) {
      quote.removeAttribute("href");
      quote.setAttribute("aria-disabled", "true");
      output.textContent = "Enter a valid area to calculate an estimate.";
      return;
    }
    quote.removeAttribute("aria-disabled");
    quote.href = whatsappLink(commercialQuoteMessage(rate, size, option, terms, boulevard.checked), calculator.dataset.phone);
    calculator.querySelector<HTMLElement>("[data-unit-rate]")!.textContent = formatPkr(rate.rate);
    calculator.querySelector<HTMLElement>("[data-base]")!.textContent = formatPkr(estimate.base);
    calculator.querySelector<HTMLElement>("[data-premium-row]")!.hidden = !boulevard.checked;
    calculator.querySelector<HTMLElement>("[data-premium]")!.textContent = formatPkr(estimate.premium);
    calculator.querySelector<HTMLElement>("[data-total]")!.textContent = formatPkr(estimate.discounted);
    calculator.querySelector<HTMLElement>("[data-upfront]")!.textContent = formatPkr(estimate.upfront);
    calculator.querySelector<HTMLElement>("[data-remaining-row]")!.hidden = estimate.remaining === null;
    calculator.querySelector<HTMLElement>("[data-remaining]")!.textContent = estimate.remaining === null ? "" : formatPkr(estimate.remaining);
    calculator.querySelector<HTMLElement>("[data-registration]")!.textContent = formatPkr(estimate.registration);
    calculator.querySelector<HTMLElement>("[data-subtotal]")!.textContent = formatPkr(estimate.subtotal);
    calculator.querySelector<HTMLElement>("[data-monthly-row]")!.hidden = estimate.monthly === null;
    calculator.querySelector<HTMLElement>("[data-monthly]")!.textContent = estimate.monthly === null ? "" : formatPkr(estimate.monthly);
    calculator.querySelector<HTMLElement>("[data-selection]")!.textContent = [rate.category, rate.plotType, size + " sq. yd.", paymentLabels(terms)[option]].join(" · ");
    output.textContent = "Reference estimate updated.";
  };
  category.addEventListener("change", () => { typeOptions(); update(); });
  plotType.addEventListener("change", update);
  area.addEventListener("input", update);
  payment.addEventListener("change", update);
  boulevard.addEventListener("change", update);
  print.addEventListener("click", () => window.print());
  typeOptions();
  update();
  calculator.querySelector<HTMLElement>("[data-calculator-controls]")!.hidden = false;
}
