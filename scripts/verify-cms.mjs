import fs from 'node:fs';
import assert from 'node:assert/strict';
import yaml from 'js-yaml';
import {normalizeProject, parseProjectBody, rowFields} from '../src/data/projectBulk.ts';
import {normalizeArticle} from '../src/data/articleBulk.ts';
const config=yaml.load(fs.readFileSync('.pages.yml','utf8'));
let count=0;
function checkFields(data,fields,context){
 for(const [key,value] of Object.entries(data)){
  const field=fields?.find(f=>f.name===key);assert(field,`${context}.${key} is not editable in Pages CMS`);
  if(field.type==='select'&&typeof value==='string')assert(field.options.values.includes(value),`${context}.${key} value missing from CMS choices`);
  if(value&&typeof value==='object'&&!Array.isArray(value))checkFields(value,field.fields,context+'.'+key);
 }
}
function checkItems(items){for(const item of items){if(item.items)checkItems(item.items);if(item.format!=='json')continue;const files=item.type==='collection'?fs.readdirSync(item.path).filter(n=>n.endsWith('.json')).map(n=>item.path+'/'+n):[item.path];for(const file of files){checkFields(JSON.parse(fs.readFileSync(file)),item.fields,file);count++;}}}
checkItems(config.content);
for(const file of fs.readdirSync('src/content/projects')){
 const data=JSON.parse(fs.readFileSync('src/content/projects/'+file));assert.equal(typeof data.body,'string');
 for(const key of Object.keys(rowFields)){assert.equal(typeof data[key+'Text'],'string');assert(!(key in data),'Stale duplicate array: '+file+' '+key);}
 const edited=normalizeProject({...data,body:'## Edited heading\n\nFirst paragraph.\n\nSecond paragraph.',faqsText:'First question? | First answer.\nSecond question? | Second answer.',linksText:'Master plan | /articles/faisal-town-ii-master-plan/'});
 assert.equal(edited.sections[0].paragraphs.length,2);assert.equal(edited.faqs.length,2);assert.equal(edited.links.length,1);
 const cleared=normalizeProject({...data,body:'',faqsText:'',linksText:''});assert.equal(cleared.sections.length+cleared.faqs.length+cleared.links.length,0);
}
const article=JSON.parse(fs.readFileSync('src/content/articles/faisal-town-ii-master-plan.json'));
assert.equal(normalizeArticle({...article,faqsText:'Question? | Answer.'}).faqs.length,1);
assert.equal(normalizeArticle({...article,faqsText:''}).faqs.length,0);
for(const file of fs.readdirSync('src/content/legal')){const data=JSON.parse(fs.readFileSync('src/content/legal/'+file));assert.equal(typeof data.body,'string');assert.equal(parseProjectBody('').length,0);assert(!('sections' in data));}
const html=fs.readFileSync('dist/index.html','utf8');
const offer=JSON.parse(fs.readFileSync('src/content/homepage/featured-offer.json'));
const controls=JSON.parse(fs.readFileSync('src/content/homepage/controls.json'));
const fact=offer.factsText.split(/\r?\n/).map(line=>line.split(line.includes('\t')?'\t':'|').map(cell=>cell.trim())).find(cells=>/discounted(?:\s+listed)?\s+price/i.test(cells[1]||''));
const escape=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
// The homepage focuses residential pricing on Sector T and uses one map preview at a time.
const sectorT=JSON.parse(fs.readFileSync('src/content/projects/faisal-town-sector-t.json'));
const firstPrice=sectorT.priceTableRowsText.split(/\r?\n/)[0].split('|')[3].trim();
const amount=Number(firstPrice.replace(/[^0-9.]/g,''));
assert(html.includes('<strong>PKR '+(amount/100000).toFixed(2)+' Lac</strong>'),'Landing reference price missing');
for(const id of ['phase-2','about-phase-2','prices','interactive-map','sector-maps','commercial-investor','phase-2-resale','faqs','contact','approval-status','enquire'])
 assert(html.includes('id="'+id+'"'),'Landing section missing: '+id);
for(const section of ['hero','pricing','resale_buyer','resale_seller','site_visit','mobile_bar','commercial_enquiry'])
 assert(html.includes('data-source-section="'+section+'"'),'Enquiry source missing: '+section);
const hero=html.slice(html.indexOf('class="ft-hero"'),html.indexOf('id="about-phase-2"'));
assert(hero.includes('Faisal Town Phase 2 Investment Opportunities') && hero.includes('Explore residential plots in the Model Blocks and other sectors near Islamabad.') && hero.includes('Faisal Town Phase 2 Prices') && hero.includes('/assets/illustrations/supplied-graded-plots.webp'),'Investor hero missing');
const priceSection=html.slice(html.indexOf('id="prices"'),html.indexOf('id="interactive-map"'));
assert(priceSection.includes('Faisal Town 2 Prices') && priceSection.includes('Sector T full-payment reference prices') && priceSection.includes('Check Availability &amp; Price'),'Sector T price list missing');
assert.equal((priceSection.match(/data-source-section="pricing"/g)||[]).length,1,'Use one price-table enquiry');
assert.equal((html.match(/data-qualification-trigger/g)||[]).length,2,'Use the panel only for the two primary CTAs');
for(const marker of ['data-qualification-dialog','data-qualification-continue','data-qualification-info','data-qualification-skip'])
 assert(html.includes(marker),'Qualification panel missing: '+marker);
for(const marker of ['Compare prices by sector','data-shortlist-picker','data-rate-tab','What the complete quote should show','Compare Sector T and P options','Price comparison guide','data-commercial-calculator','Print / save estimate','/faisal-town-phase-2-price-comparison/'])
 assert(!html.includes(marker),'Removed homepage feature remains: '+marker);
const mapSection=html.slice(html.indexOf('id="interactive-map"'),html.indexOf('id="sector-maps"'));
assert.equal((mapSection.match(/<iframe/g)||[]).length,1,'One interactive map should be embedded');
assert(mapSection.includes('href="https://faisaltownmaps.com/" target="_blank"'),'New-tab map link missing');
assert(!mapSection.includes('href="/faisal-town-'),'Sector links should use the preview selector');
const sectorPaths=['faisal-town-o-block','faisal-town-p-block','faisal-town-q-block','faisal-town-r-block','faisal-town-sector-s','faisal-town-sector-t','faisal-town-ring-road-block'];
let previous=-1;
for(const [index,slug] of sectorPaths.entries()){
 const letter='OPQRSTW'[index], position=html.indexOf('data-sector-map="'+letter+'"');
 assert(position>previous,'Sector selector order missing: '+letter);previous=position;
 assert(html.includes('data-sector-map-panel="'+letter+'"') && html.includes('href="/'+slug+'/"'),'Sector preview or guide missing: '+letter);
 const plan='/assets/plans/previews/sector-'+letter.toLowerCase()+'-ft-ii.webp';
 assert(html.includes('src="'+plan+'"') && fs.existsSync('public'+plan),'Sector layout image missing: '+letter);
}
assert(html.includes('Shared W / X layout preview'),'Shared plan must be labelled');
assert(html.includes('Commercial Plot Opportunities') && html.includes('ft-commercial-table') && html.includes('PKR 127,000'),'Commercial rates missing');
assert(html.includes('data-callback-form') && html.includes('name="phone"') && html.includes('data-callback-status'),'Callback form missing');
for(const file of ['submit.php','inbox.php','lib.php','.htaccess'])
 assert(fs.existsSync('dist/callback/'+file),'Callback receiver file missing: '+file);
assert(html.includes('Public notices have listed Phase 2 as unauthorized') && html.includes('Final approval has not been verified'),'Approval disclosure missing');
assert(html.includes('How can I check the current NOC or approval status?') && html.includes('href="https://rda.gop.pk/private-housing-schemes/"'),'Authority verification guidance missing');
const commercialHtml=fs.readFileSync('dist/faisal-town-commercial-sectors/index.html','utf8');
for (const marker of ['id="commercial-calculator"','data-commercial-calculator','data-terms=','data-quote','data-print','id="rate-list"','href="/#prices"','href="/commercial-rate-summary.pdf"','https://rda.gop.pk/ihs'])
 assert(commercialHtml.includes(marker),'Commercial detail page feature missing: '+marker);
assert(!commercialHtml.includes('___') && !commercialHtml.includes('%5F%5F%5F'),'Commercial page contains blank WhatsApp prompts');
assert.equal(fs.readFileSync('dist/commercial-rate-summary.pdf').subarray(0,5).toString(),'%PDF-','Commercial PDF missing');
const paidHtml=fs.readFileSync('dist/lp/ft2-plots/index.html','utf8');
assert(paidHtml.includes('content="noindex,follow"'),'Paid landing should be noindex');
assert(!paidHtml.includes('src="https://faisaltownmaps.com/"'),'Paid page should link to the map');
assert(paidHtml.includes('Get Available Plots on WhatsApp'),'Paid direct WhatsApp CTA missing');
console.log('PASS: investor hero, Sector T pricing, sector previews, commercial rates and enquiry paths verified.');

const sectorFixture = {...article, sectorsText: 'Sector Q | Cash | Details | /faisal-town-q-block/'};
assert.equal(normalizeArticle(sectorFixture).sectors.length,1);
assert.equal(normalizeArticle({...article,sectorsText:''}).sectors.length,0);
assert.equal(normalizeArticle({...article,sectorsText:'Sector Q | Cash | Details | /faisal-town-q-block/'}).sectors[0].title,'Sector Q');
assert.throws(()=>normalizeArticle({...article,sectorsText:'Sector Q | Cash | Missing link'}));
assert.throws(()=>normalizeArticle({...article,sectorsText:'Sector Q | Cash | Details | javascript:alert(1)'}));
const planHtml=fs.readFileSync('dist/articles/faisal-town-ii-master-plan/index.html','utf8');
// Editorial links may be changed or cleared in CMS.
assert(planHtml.includes('rel="canonical"'));
const locationHtml=fs.readFileSync('dist/faisal-town-islamabad-map-location/index.html','utf8');
const locationData=JSON.parse(fs.readFileSync('src/content/projects/faisal-town-islamabad-map-location.json'));
assert.equal(locationHtml.includes('<figure class="clean-hero-figure'), locationData.showMainImage !== false && Boolean(locationData.image));
assert.equal(normalizeProject({...locationData,sectionLinksText:''}).sectionLinks.length,0);
assert.equal(normalizeProject({...locationData,sectionLinksText:'Example | Open guide | /faisal-town-phase-1/'}).sectionLinks[0].label,'Open guide');
assert(locationHtml.includes('rel="canonical"'));
console.log('PASS: sector-card edits, clearing and malformed rows; authority links; canonicals; location layout.');

// The homepage must consume the same bulk content exposed by Pages CMS.
const presentation=JSON.parse(fs.readFileSync('src/content/homepage/presentation.json'));
const cells=line=>line.split(line.includes('\t')?'\t':'|').map(value=>value.trim());
for(const line of presentation.navigationText.split(/\r?\n/).filter(Boolean)) {
 const [label,href]=cells(line);assert(html.includes('href="'+escape(href)+'"')&&html.includes(escape(label)), 'Homepage navigation missing: '+label);
}

for(const match of html.matchAll(/<img[^>]+src="([^"]+)"/g)) {
 assert(!/unsplash|placeholder\.com/.test(match[1]),'Sample image left on homepage');
 if(match[1].startsWith('/assets/'))assert(fs.existsSync('public'+match[1]),'Missing homepage asset '+match[1]);
}
console.log('PASS: homepage navigation and local image assets verified.');

// Editorial investment guide must render a comparison and avoid booking prompts.
const investmentHtml=fs.readFileSync('dist/articles/best-property-investment-in-pakistan/index.html','utf8');
for(const marker of ['<table>','scope="col"','scope="row"','August 2026','rel="canonical"','https://rda.gop.pk/downloads/'])
 assert(investmentHtml.includes(marker),'Investment guide missing: '+marker);
for(const marker of ['data-cta-location="article-bottom"','data-cta-location="content-hero" href="https://wa.me/','class="mobile-sticky-cta"'])
 assert(!investmentHtml.includes(marker),'Editorial guide contains booking prompt: '+marker);
assert(fs.readFileSync('dist/sitemap.xml','utf8').includes('/articles/best-property-investment-in-pakistan/'));
console.log('PASS: investment guide, comparison table, source links and sitemap verified.');
