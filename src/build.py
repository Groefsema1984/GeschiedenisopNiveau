# Geschiedenis op Niveau © 2026 Op Niveau · bouwt index.html uit src/ (zelfde opzet als src/build.py van Rekenen op Niveau)
import os,sys,json,glob,hashlib,re
d=os.path.dirname(os.path.abspath(__file__))
r=lambda f:open(os.path.join(d,f),encoding='utf-8').read()
# volgorde: kern, vraagmodel, engine, dan de vragenbanken (b*) en leerdoelen (l*), dan de schermen
basis=['opnapp.js','opnkop.js','master.js','core.js','sociaal.js','vraag.js','adaptief.js','grafiek.js']
inhoud_alle=sorted(glob.glob(os.path.join(d,'inhoud','*.js')))
# De regiocanons (g6*-bestanden, samen ongeveer 8 MB) gaan NIET in de app-bundel: elke regio krijgt een eigen bestand
# regio/<naam>.<hash>.js dat de app pas laadt als een regio gekozen is (regioLaad in regio.js). In de bundel staat alleen
# REGIO_LAAD: per regio het bestand en het aantal uitgewerkte vensters. Bestanden die dezelfde regio's aanraken (de ene neemt
# lessen over van de andere) komen samen in één regiobestand, in de gewone volgorde.
regiobron=[f for f in inhoud_alle if os.path.basename(f).startswith('g6')]
inhoud=[f for f in inhoud_alle if f not in regiobron]
_ids={f:set(re.findall(r"REGIO\['([^']+)'\]",open(f,encoding='utf-8').read())) for f in regiobron}
_groep=[]
for f in regiobron:
  samen=[g for g in _groep if g['ids']&_ids[f]]
  nieuw={'f':[f],'ids':set(_ids[f])}
  for g in samen: nieuw['f']+=g['f']; nieuw['ids']|=g['ids']; _groep.remove(g)
  _groep.append(nieuw)
import subprocess
_tel=json.loads(subprocess.run(['node',os.path.join(d,'..','tools','regiotel.js'),os.path.join(d,'inhoud','g5-regio.js')]+regiobron,capture_output=True,text=True,check=True).stdout)
_regiojs={}; _laad={}
for g in _groep:
  g['f']=sorted(g['f']); t='\n'.join(open(f,encoding='utf-8').read() for f in g['f'])
  nm='regio/%s.%s.js'%(os.path.basename(g['f'][0])[:-3],hashlib.sha1(t.encode('utf-8')).hexdigest()[:10])
  _regiojs[nm]=t
  for i in g['ids']: t2=_tel.get(i,[0,'']); _laad[i]=[nm,t2[0]]+([t2[1]] if t2[1] else [])
app=['didactiek.js','hulpstand.js','opdracht.js','ui.js','overtik.js','gezin.js','school.js','installeren.js','jong.js','vroeger.js','kwaliteit.js','herhalen.js','motivatie.js','toets.js','flits.js','misconcepties.js','uitspraak.js','aoede.js','steun.js','docent.js','ouders.js','oudergrafiek.js','oefentoets.js','films.js','kijkvraag.js','meting.js','dev.js','contact.js','tijdlijn.js','regio.js','voorpagina.js','terug.js','opnvak.js']
_inh=[open(f,encoding='utf-8').read()+('\nconst REGIO_LAAD = %s;'%json.dumps(_laad,sort_keys=True,ensure_ascii=False) if os.path.basename(f)=='g5-regio.js' else '') for f in inhoud]
js='\n'.join([r(f) for f in basis]+_inh+[r(f) for f in app])
css=r('app-basis.css')+'\n'+r('app.css')+'\n'+r('huisstijl-app.css')
shell=r('shell.html').replace('/*CSS*/',css)
url=os.environ.get('ENDPOINT','')
if url: js=re.sub(r'const TON_SERVER = "[^"]*";','const TON_SERVER = "%s";'%url,js,count=1)   # andere server: ENDPOINT=https://script.google.com/... python3 src/build.py
# vakwoordenlijst (keuring 16, 17-12): alle woorden van 4+ letters uit de app; de nakijkmotor gebruikt hem om te zien of een tikfout
# een ander bestaand vakwoord maakt (orkaan/orgaan) en of extra woorden bij een vrije verbetering echte woorden zijn
assert "'/*VAKWOORDEN*/'" in js, 'vraag.js: /*VAKWOORDEN*/ niet gevonden'
import unicodedata
# zonder commentaar: voorbeelden in commentaar (ook tikfouten) zijn geen vakwoorden
_zc=re.sub(r'/\*[\s\S]*?\*/','',re.sub(r'\nconst REGIO_LAAD = [^\n]*','',js)+'\n'+'\n'.join(_regiojs.values()));   # ook de woorden uit de regiobestanden
_zc=re.sub(r'(?<![:\'"\\\w/])//[^\n]*','',_zc)
_vw=sorted({''.join(c for c in unicodedata.normalize('NFD',t.lower()) if not unicodedata.combining(c)) for t in re.findall(r'[A-Za-zÀ-ÖØ-öø-ÿ]{4,}',_zc)})
js=js.replace("'/*VAKWOORDEN*/'",json.dumps(' '.join(_vw),ensure_ascii=False),1)
# echte Nederlandse woorden (OpenTaal, tools/bron/opentaal-woorden.txt.gz) op één letter afstand van een woord uit de app
# (erbij, eraf, anders of twee omgedraaid; zelfde eerste letter). Een tikfout die zo'n woord oplevert telt niet goed (kurk/kruk).
assert "'/*ECHTWOORDEN*/'" in js, 'vraag.js: /*ECHTWOORDEN*/ niet gevonden'
import gzip
_nl=set(gzip.open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','tools','bron','opentaal-woorden.txt.gz'),'rt',encoding='utf-8').read().split('\n'))
_nl={w for w in _nl if re.fullmatch(r'[a-z]+',w)}   # alleen woorden zonder accent of trema (taël en señor niet als tael/senor)
_vws=set(_vw); _ab='abcdefghijklmnopqrstuvwxyz'
def _buren(w):
  for i in range(len(w)+1):
    for c in _ab: yield w[:i]+c+w[i:]
    if i<len(w):
      yield w[:i]+w[i+1:]
      for c in _ab: yield w[:i]+c+w[i+1:]
    if i<len(w)-1: yield w[:i]+w[i+1]+w[i]+w[i+2:]
_echt={x for v in _vws for x in _buren(v) if len(x)==len(v) and x in _nl and x not in _vws and x[:1]==v[:1]}   # alleen letter anders of omgedraaid
# ook een echt woord dat met een d/t-wissel aan het eind uit een woord van de app komt, als het zelf in de app staat (hard/hart, keuring 21-12)
_echt=sorted(_echt|{v[:-1]+('t' if v[-1]=='d' else 'd') for v in _vws if len(v)>=4 and v[-1] in 'dt' and v[:-1]+('t' if v[-1]=='d' else 'd') in _nl})
js=js.replace("'/*ECHTWOORDEN*/'",json.dumps(' '.join(_echt),ensure_ascii=False),1)
# keuring 16 T2 (27-12): een letter erbij of eraf die een ander bestaand woord maakt (helpen/helen, kopen/knopen, kerk/klerk) telt niet als
# tikfout, behalve een buiging: -s, -e of -n erbij of eraf aan het eind (feit/feite niet, maar wel staat/staats, rode/roden)
def _buiging(x,v): k,l=(x,v) if len(x)>len(v) else (v,x); return k[:-1]==l and k[-1] in 'sen'
_plus=sorted({x for v in _vws for x in _buren(v) if abs(len(x)-len(v))==1 and len(v)>=4 and x in _nl and x not in _vws and x[:1]==v[:1] and not _buiging(x,v)})
assert "'/*ECHTPLUS*/'" in js, 'vraag.js: /*ECHTPLUS*/ niet gevonden'
js=js.replace("'/*ECHTPLUS*/'",json.dumps(' '.join(_plus),ensure_ascii=False),1)
# namen: woorden met een hoofdletter midden in een zin (na een kleine letter of komma en een spatie), zonder commentaar
assert "'/*NAAMWOORDEN*/'" in js, 'vraag.js: /*NAAMWOORDEN*/ niet gevonden'
_z=lambda t:''.join(c for c in unicodedata.normalize('NFD',t.lower()) if not unicodedata.combining(c))
_klein={_z(t) for t in re.findall(r'(?<= )[a-zà-ÿ]{3,}(?=[ ,.;:?!])',_zc)}   # ook als gewoon woord in de app (klomp, grot): geen naamdeel
_namen=lambda t:{_z(x) for x in re.findall(r'(?<=[a-zà-ÿ,] )[A-ZÀ-ÖØ-Þ][a-zà-ÿ]{2,}',t)}
# alleen namen die in minstens twee bestanden staan: een naam uit één regioverhaal (Goch, John Godden) is geen naam die een kind
# met Van Gogh of de Gouden Eeuw verwart (keuring 21-12)
_per={}
for _t in [r(f) for f in basis]+[open(f,encoding='utf-8').read() for f in inhoud_alle]+[r(f) for f in app]:
  _t=re.sub(r'/\*[\s\S]*?\*/','',_t); _t=re.sub(r'(?<![:\'"\\\w/])//[^\n]*','',_t)
  for _w in _namen(_t): _per[_w]=_per.get(_w,0)+1
_nw=sorted({w for w in _namen(_zc)-_klein if _per.get(w,0)>=2 and not re.search(r'(s|se|sche)$',w)})   # geen bijvoeglijke naamwoorden (europees, franse)
js=js.replace("'/*NAAMWOORDEN*/'",json.dumps(' '.join(_nw),ensure_ascii=False),1)
bouw=hashlib.sha1((shell+js).encode('utf-8')).hexdigest()[:10]
js=js.replace("const BOUW = '/*BOUW*/';","const BOUW = '%s';"%bouw)
# De app-code staat in een los bestand met de bouwcode in de naam (app.<bouw>.js). Voordeel op trage Chromebooks:
# de browser bewaart de gecompileerde code van een los script (niet van een script in de pagina), de service worker
# kan het bestand altijd direct uit de cache geven (de naam verandert bij elke nieuwe versie) en bij een nieuwe
# versie hoeft alleen de kleine index.html opnieuw gecontroleerd te worden.
naam='app.%s.js'%bouw
out=shell.replace('<script>\n/*JS*/\n','<script src="%s"></script>\n<script>\n'%naam,1)
assert naam in out, 'shell.html: <script> met /*JS*/ niet gevonden'
dest=sys.argv[1] if len(sys.argv)>1 else os.path.join(d,'..','index.html')
map_=os.path.dirname(os.path.abspath(dest))
for oud in glob.glob(os.path.join(map_,'app.*.js')):
    if re.fullmatch(r'app\.[0-9a-f]{10}\.js',os.path.basename(oud)) and os.path.basename(oud)!=naam: os.remove(oud)
open(os.path.join(map_,naam),'w',encoding='utf-8').write(js)
os.makedirs(os.path.join(map_,'regio'),exist_ok=True)
for oud in glob.glob(os.path.join(map_,'regio','*.js')):
    if 'regio/'+os.path.basename(oud) not in _regiojs: os.remove(oud)
for nm,t in _regiojs.items(): open(os.path.join(map_,nm),'w',encoding='utf-8').write(t)
open(dest,'w',encoding='utf-8').write(out); print(dest,len(out),naam,len(js))
