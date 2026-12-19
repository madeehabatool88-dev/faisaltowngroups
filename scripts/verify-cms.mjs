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
// The landing page uses published schedules directly and keeps map and enquiry paths visible.
const w=JSON.parse(fs.readFileSync('src/content/projects/faisal-town-sector-t.json'));
const firstPrice=w.priceTableRowsText.split(/\r?\n/)[0].split('|')[3].trim();
const amount=Number(firstPrice.replace(/[^0-9.]/g,''));
assert(html.includes('<strong>PKR '+(amount/100000).toFixed(2)+' Lac</strong>'),'Landing reference price missing');
const sectorPaths=['faisal-town-o-block','faisal-town-p-block','faisal-town-q-block','faisal-town-r-block','faisal-town-sector-s','faisal-town-sector-t','faisal-town-ring-road-block'];
let previous=-1;
for(const [index,slug] of sectorPaths.entries()){
 const letter='OPQRSTW'[index];
 const position=html.indexOf('data-rate-tab="'+letter+'"');
 assert(position>previous,'Sector order or rate selector missing: '+letter);previous=position;
 assert(html.includes('href="/'+slug+'/"'),'Sector guide missing: '+slug);
 assert(html.includes('data-rate-panel="'+letter+'"'),'Sector schedule missing: '+letter);
 if (['O','Q','R','S'].includes(letter)) {
  const panel=html.split('data-rate-panel="'+letter+'"')[1].split('data-rate-panel=')[0];
  assert(!panel.includes('5.56 Marla'),'Unconfirmed smaller size listed in Sector '+letter);
  assert(panel.includes('8 Marla'),'Listed starting size missing in Sector '+letter);
 }
}
const wPanel=html.split('data-rate-panel="W"')[1].split('id="interactive-map"')[0];
assert(!wPanel.includes('class="ft-table"') && wPanel.includes('prices remain unverified'),'Conflicting Sector W rates should be withheld');
for(const id of ['phase-2','prices','interactive-map','phase-2-resale','faqs','contact','approval-status','price-guide'])
 assert(html.includes('id="'+id+'"'),'Landing section missing: '+id);
for(const section of ['main_plot','resale_buyer','resale_seller','site_visit','price_table','budgets','mobile_bar'])
 assert(html.includes('data-source-section="'+section+'"'),'Enquiry source missing: '+section);
for(const marker of ['src="/assets/illustrations/supplied-graded-plots.webp"','Open interactive map in a new tab','href="https://faisaltownmaps.com/" target="_blank"','src="https://faisaltownmaps.com/"'])
 assert(html.includes(marker),'Landing feature missing: '+marker);
const mapSection=html.slice(html.indexOf('id="interactive-map"'),html.indexOf('id="buyer-checks"'));
assert.equal((mapSection.match(/<iframe/g)||[]).length,1,'One interactive map should be embedded');
for(const marker of ['data-plan-viewer','ft-master-preview','ft-map-figure'])
 assert(!mapSection.includes(marker),'Duplicate map preview remains: '+marker);
const hero=html.slice(html.indexOf('class="ft-hero"'),html.indexOf('id="prices"'));
assert(!hero.includes('ft-hero-warning') && !hero.includes('ft-quick-rates') && !hero.includes('data-shortlist-picker'),'Hero should stay focused');
assert(html.includes('id="approval-status"') && html.indexOf('id="approval-status"') > html.indexOf('id="interactive-map"'),'Approval details should remain in the buyer section');
assert(!html.includes('id="ft-quote-form"') && !html.includes('name="customerName"'),'Personal detail form should be absent');
assert(html.includes('href="/faisal-town-phase-2-price-comparison/"'),'Price comparison article missing');
assert(html.includes('PKR 41.90 Lac'),'Sector P reference missing');
assert(html.includes('Residential installments are unavailable through our team') && html.includes('full-payment or owner-resale options'),'Installment guidance missing');
assert(html.includes('Public notices have listed Phase 2 as unauthorized'),'Approval warning missing');
assert(html.includes('An application has been reported as in process') && html.includes('Final approval has not been verified'),'NOC status qualification missing');
assert(html.includes('How can I check the current NOC or approval status?') && html.includes('href="https://rda.gop.pk/private-housing-schemes/"'),'Authority verification guidance missing');
for (const marker of ['data-callback-form','action="/callback/submit.php"','name="phone"','data-callback-status','aria-label="Sector guides"','sector_price_select'])
 assert(html.includes(marker),'Callback or sector guidance missing: '+marker);
for (const file of ['submit.php','inbox.php','lib.php','.htaccess'])
 assert(fs.existsSync('dist/callback/'+file),'Callback receiver file missing: '+file);
assert(html.includes('View Sector P rate sheet'),'Source sheet missing');
for (const marker of ['data-shortlist-picker','id="commercial-investor"','href="/faisal-town-commercial-sectors/"','Commercial &amp; investor plots','Website reviewed','data-commercial-calculator','data-boulevard','data-premium-row','data-remaining-row','Commercial plots only','Ask for verified Sector W rate sheet','data-remaining'])
 assert(html.includes(marker),'Homepage commercial entry missing: '+marker);
assert(!html.includes('ft-mobile-per') && !html.includes(' / Marla</small>'),'Duplicate per-Marla labels remain');
assert(html.includes('name="website" tabindex="-1" aria-hidden="true"') && html.includes('class="ft-callback-trap" hidden aria-hidden="true"'),'Honeypot must be hidden');
assert(html.indexOf('id="interactive-map"') < html.indexOf('id="commercial-investor"'),'Map should precede commercial calculator');
assert.equal((html.match(/data-commercial-calculator/g)||[]).length,1,'Only one calculator should be rendered');
for (const marker of ['data-unit-rate','data-enquiry-topic','data-enquiry-budget','data-enquiry-walkthrough','data-enquiry-link'])
 assert(html.includes(marker),'Homepage interaction missing: '+marker);
const commercialHtml=fs.readFileSync('dist/faisal-town-commercial-sectors/index.html','utf8');
for (const marker of ['id="commercial-calculator"','data-commercial-calculator','data-terms=','data-quote','data-print','id="rate-list"','href="/#prices"','href="/commercial-rate-summary.pdf"','https://rda.gop.pk/ihs'])
 assert(commercialHtml.includes(marker),'Commercial page feature missing: '+marker);
assert(!commercialHtml.includes('___') && !commercialHtml.includes('%5F%5F%5F'),'Commercial page contains blank WhatsApp prompts');
assert(!commercialHtml.includes('name="customerName"') && !commercialHtml.includes('type="tel"'),'Commercial page should not gate enquiries');
assert.equal(fs.readFileSync('dist/commercial-rate-summary.pdf').subarray(0,5).toString(),'%PDF-','Commercial PDF missing');
const paidHtml=fs.readFileSync('dist/lp/ft2-plots/index.html','utf8');
assert(paidHtml.includes('content="noindex,follow"'),'Paid landing should be noindex');
for(const item of ['Sell My Faisal Town Plot','/faisal-town-phase-1/','/faisal-town-commercial-sectors/'])
 assert(!paidHtml.includes(item),'Paid landing contains unrelated navigation: '+item);
assert(paidHtml.includes('data-source-section="site_visit"'),'Paid visit enquiry missing');
assert(!paidHtml.includes('src="https://faisaltownmaps.com/"'),'Paid page should keep external map navigation outside the page');
assert(!paidHtml.includes('id="ft-quote-form"') && paidHtml.includes('Get available plots on WhatsApp'),'Paid direct WhatsApp CTA missing');
console.log('PASS: '+count+' JSON entries exposed; landing prices, sector order, map and enquiry sources verified.');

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
