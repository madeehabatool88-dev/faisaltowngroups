import type { APIRoute } from "astro";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import commercial from "../content/projects/faisal-town-commercial-sectors.json";
import { parseCommercialRates, validateCommercialTerms } from "../data/commercialRates";

export const prerender = true;

export const GET: APIRoute = async () => {
  const document = await PDFDocument.create();
  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(.14, .19, .16);
  const green = rgb(.16, .33, .26);
  const rates = parseCommercialRates(commercial.priceTableRowsText);
  const terms = validateCommercialTerms(commercial.commercialTerms);
  const ascii = (text: string) => text.replace(/[–—]/g, "-").replace(/[^\x20-\x7E]/g, "?");
  let page = document.addPage([595, 842]);
  const draw = (text: string, x: number, y: number, size = 10, strong = false) => {
    page.drawText(ascii(text), { x, y, size, font: strong ? bold : regular, color: strong ? green : ink });
  };
  const wrap = (text: string, maxWidth: number, size: number) => {
    const lines: string[] = [];
    let line = "";
    for (const word of ascii(text).split(/\s+/)) {
      const next = line ? line + " " + word : word;
      if (line && regular.widthOfTextAtSize(next, size) > maxWidth) { lines.push(line); line = word; }
      else line = next;
    }
    if (line) lines.push(line);
    return lines;
  };
  const header = () => {
    draw("Faisal Town Phase 2 commercial rate summary", 36, 800, 17, true);
    draw("Independent website summary | Schedule effective " + commercial.scheduleEffective, 36, 779, 10);
    draw("Current rates, availability and approval have not been independently confirmed.", 36, 761, 10);
    draw("RDA listed Phase II in its August 2026 unauthorized or illegal schemes notice.", 36, 744, 10);
    draw("Check current RDA records before paying. rda.gop.pk/ihs", 36, 728, 10);
    draw("Category", 36, 696, 10, true);
    draw("Floors", 320, 696, 10, true);
    draw("Plot type", 385, 696, 10, true);
    draw("PKR / sq. yd.", 470, 696, 10, true);
  };
  header();
  let y = 676;
  for (const row of rates) {
    if (y < 220) {
      draw("FaisalTown Groups | faisaltowngroups.com", 36, 38, 10, true);
      page = document.addPage([595, 842]);
      header();
      y = 676;
    }
    let size = 9;
    while (size > 6 && regular.widthOfTextAtSize(ascii(row.category), size) > 275) size -= .5;
    draw(row.category, 36, y, size);
    draw(row.floors, 320, y, 9);
    draw(row.plotType, 385, y, 9);
    draw(row.rate.toLocaleString("en-US"), 470, y, 9);
    y -= 20;
  }
  y -= 10;
  draw("Listed terms: " + terms.downPercent + "% down and " + terms.months + " monthly installments.", 36, y, 10);
  draw(terms.lumpDiscountPercent + "% lump-sum discount or " + terms.partialDiscountPercent + "% discount with " + terms.partialPaymentPercent + "% at application.", 36, y - 16, 10);
  y -= 32;
  for (const line of wrap(commercial.rateConditions, 520, 10)) { draw(line, 36, y, 10); y -= 15; }
  draw("Confirm terms and fees for the selected plot in writing.", 36, y - 4, 10);
  draw("FaisalTown Groups | faisaltowngroups.com", 36, 38, 10, true);
  document.setTitle("Faisal Town Phase 2 commercial rate summary");
  const bytes = await document.save();
  return new Response(new Uint8Array(bytes), { headers: {
    "Content-Type": "application/pdf",
    "Content-Disposition": 'attachment; filename="faisal-town-phase-2-commercial-rate-summary.pdf"',
  } });
};
