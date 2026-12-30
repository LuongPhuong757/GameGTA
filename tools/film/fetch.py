"""Fetches from Poly Haven (CC0) what the opening film is dressed with, into out/ph, each
asset in a folder of its own. Only pictures, .hdr and .gltf with its .bin: nothing that runs.
usage: python3 -I tools/film/fetch.py OUT  hdri:4k:name  model:2k:name  texture:2k:name ..."""
import sys, os, json, urllib.request, concurrent.futures as cf
OUT, *WANT = sys.argv[1:]
def get(url, to=None):
    r = urllib.request.Request(url,headers={'User-Agent':'asset-fetch/1.0'}); b = urllib.request.urlopen(r,timeout=90).read()
    if to is None: return json.loads(b)
    os.makedirs(os.path.dirname(to),exist_ok=True); open(to,'wb').write(b); return len(b)
jobs = []
for w in WANT:
    kind, res, name = w.split(':'); home = f'{OUT}/{name}'
    if os.path.exists(home+'/done'): continue
    try: f = get('https://api.polyhaven.com/files/'+name)
    except Exception as e: print('no',name,e); continue
    if kind == 'hdri': jobs.append((name,f['hdri'][res]['hdr']['url'],f'{home}/{name}.hdr'))
    elif kind == 'model':
        g = f['gltf'].get(res) or f['gltf'][sorted(f['gltf'])[0]]; g = g['gltf']; jobs.append((name,g['url'],f'{home}/{name}.gltf'))
        for path,x in g['include'].items():
            if '..' in path or path.startswith('/'): raise SystemExit('odd path '+path)
            jobs.append((name,x['url'],f'{home}/{path}'))
    else:
        for k,short in (('Diffuse','color'),('nor_gl','normal'),('Rough','rough'),('Displacement','height')):
            if k in f: jobs.append((name,f[k][res]['jpg']['url'],f'{home}/{short}.jpg'))
bad = set()
def one(j):
    for _ in range(3):
        try: return j[0], get(j[1],j[2])
        except Exception as e: err = e
    bad.add(j[0]); print('failed',j[2],err); return j[0],0
total = 0
with cf.ThreadPoolExecutor(6) as ex:
    for n,b in ex.map(one,jobs): total += b
for n in {j[0] for j in jobs}-bad: open(f'{OUT}/{n}/done','w').close()
print(len(jobs),'files',round(total/1e6),'MB')
