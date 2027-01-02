import json, re, collections
from pathlib import Path
a=json.load(open('ftg-corner/map-corners.json'))
norm=lambda x: re.sub(r'^0+(?=\d)','', re.sub(r'[-\s]','',str(x).upper()))
compact=lambda x: re.sub(r'[^A-Z0-9]','',str(x).upper())
groups=collections.defaultdict(list); blocked=set()
for sector,num,typ,size,corner,review,ident,conflict,former in a['rows']:
 if sector=='Unconfirmed' or not re.match(r'^\d',num): continue
 sectors=[sector]
 m=re.fullmatch(r'([A-Y]|OE|LD)\d',sector)
 if m: sectors.append(m[1])
 for area in sectors:
  group=f'{compact(area)}|{norm(num)}'
  groups[group+'|'+typ].append((size,corner,review,ident))
  if conflict: blocked.add(f'{compact(area)}|{norm(conflict)}'); blocked.add(group)
  for old in former: blocked.add(f'{compact(area)}|{norm(old)}')
result={}
for key, rows in groups.items():
 if key.rsplit('|',1)[0] in blocked: continue
 if len(rows)==1:
  size,corner,review,ident=rows[0]
  if corner and not review: result[key]={'size':size,'id':ident}
 elif all(x[0] for x in rows):
  counts=collections.Counter(x[0] for x in rows)
  options={size:ident for size,corner,review,ident in rows if corner and not review and counts[size]==1}
  if options: result[key]={'sizes':options}
build={'source':a['source'],'sourceCommit':a['sourceCommit'],'asOf':a['asOf'],'aliases':{compact(k):compact(v) for k,v in a['aliases'].items() if v and v!='Unconfirmed'},'candidates':result}
Path('ftg-corner/corner-index.json').write_text(json.dumps(build,separators=(',',':')))
print('Unique safe lookup keys',len(result),'bytes',Path('ftg-corner/corner-index.json').stat().st_size)
print('Sample',list(result.items())[:4])
