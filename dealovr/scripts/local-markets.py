"""Rebuild the US market directory from Census CBP/ZBP public-use files.
Run from dealovr with python3 scripts/local-markets.py [download-cache].
"""
import csv
import io
import json
from collections import Counter, defaultdict
from pathlib import Path
import sys
import urllib.request
import zipfile

cache = Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/dealovr-census')
cache.mkdir(parents=True,exist_ok=True)
def rows(year, name):
    file = cache / (name + '.zip')
    if not file.exists():
        urllib.request.urlretrieve(f'https://www2.census.gov/programs-surveys/cbp/datasets/{year}/{file.name}', file)
    with zipfile.ZipFile(file) as z:
        with z.open(next(n for n in z.namelist() if n.lower().endswith(('.txt','.csv')))) as source:
            yield from csv.DictReader(io.TextIOWrapper(source, encoding='latin1'))

fips = dict(zip("01 02 04 05 06 08 09 10 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56".split(),
                "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(), strict=True))
sectors = set("561720 561730 722511 811111 621210 624410 812310 238220 541211 812910 713940 561710 811192".split())
def summary():
    return dict(est=0,previous=0,jobs=0,mix=Counter())
states = {code:summary() for code in fips.values()}
for year in [2022,2023]:
    for row in rows(year, f'cbp{year%100}st'):
        code = fips.get(row['fipstate'])
        if not code or row['lfo']!='-': continue
        st = states[code]
        if row['naics']=='------':
            if year==2022: st['previous']=int(row['est'])
            else: st.update(est=int(row['est']), jobs=int(row['emp']))
        elif year==2023 and row['naics'] in sectors:
            st['mix'][row['naics']]=int(row['est'])

# Select three postal markets per state by published employer locations, plus existing catalog cities.
rank = defaultdict(Counter)
zips = {}
for r in rows(2023,'zbp23totals'):
    key = r['stabbr'],r['city']
    if key[0] not in states or not key[1]: continue
    rank[key[0]][key[1]]+=int(r['est'])
    zips[r['zip']] = (key,int(r['est']),int(r['emp']))
extra = {'FL':['TAMPA','JACKSONVILLE'],'GA':['SAVANNAH'],'AZ':['MESA'],'TX':['FORT WORTH','SAN ANTONIO'],
         'CO':['BOULDER'],'CA':['SACRAMENTO'],'NY':['BUFFALO','ALBANY']}
cities = {}
for code,market in rank.items():
    for name in set(extra.get(code,[])) | {k for k,v in market.most_common(3)}:
        label = name.title().replace('Saint ','St. ').replace('Kailua Kona','Kailua-Kona')
        cities[code,name] = dict(**summary(),name=label,code=code,zips=[])
for zipid,(key,n,jobs) in zips.items():
    if key in cities:
        c=cities[key]
        c['est']+=n
        c['jobs']+=jobs
        c['zips'].append(dict(zip=zipid,est=n))
# Compare the same set of 2023 ZIPs across years. Missing ZIPs are excluded from both sides of the comparison.
counts={r['zip']:int(r['est']) for r in rows(2022,'zbp22totals')}
for c in cities.values():
    c['previous']=sum(counts.get(z['zip'],0) for z in c['zips'])
    c['comparable']=sum(z['est'] for z in c['zips'] if z['zip'] in counts)
    c['zipCount']=len(c['zips'])
    c['zips']=sorted(c['zips'],key=lambda z:-z['est'])[:5]
for r in rows(2023,'zbp23detail'):
    if r['naics'] not in sectors or r['zip'] not in zips: continue
    key=zips[r['zip']][0]
    if key in cities: cities[key]['mix'][r['naics']]+=int(r['est'])
assert len(states)==50 and all(x['jobs'] and x['est'] and x['previous'] and x['mix'] for x in [*states.values(),*cities.values()])
print(len(states),len(cities),min(len(c['mix']) for c in cities.values()))
Path('core/local-data.json').write_text(json.dumps(dict(states=states,cities=[cities[k] for k in sorted(cities)]),sort_keys=True,separators=(',',':'))+'\n')
