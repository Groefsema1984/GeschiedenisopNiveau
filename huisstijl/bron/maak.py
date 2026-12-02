import os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
S=os.path.dirname(os.path.abspath(__file__))+'/..'
OUT=sys.argv[1]; os.makedirs(OUT+'/logo',exist_ok=True)
F={w:TTFont(f'{S}/fonts/mont{w}.ttf') for w in (700,800)}

def tekstpad(txt,w,size,x0,y0,spacing=0):
    f=F[w]; gs=f.getGlyphSet(); cmap=f.getBestCmap(); upm=f['head'].unitsPerEm; sc=size/upm
    hm=f['hmtx']; d=[]; x=x0
    kern={}
    for ch in txt:
        g=cmap.get(ord(ch)); 
        if g is None: continue
        pen=SVGPathPen(gs); tp=TransformPen(pen,(sc,0,0,-sc,x,y0)); gs[g].draw(tp)
        s=pen.getCommands()
        if s: d.append(s)
        x+=hm[g][0]*sc+spacing
    return ' '.join(d), x-spacing-x0

NAVY='#0C1D48'
DEFS='''<defs>
<linearGradient id="gw" x1="0" x2="1"><stop offset="0" stop-color="#F26B1D"/><stop offset=".55" stop-color="#F28C28"/><stop offset="1" stop-color="#F7C948"/></linearGradient>
<linearGradient id="gt" x1="0" x2="1"><stop offset="0" stop-color="#1A8FB8"/><stop offset="1" stop-color="#2FD3B8"/></linearGradient>
<linearGradient id="gp" x1="0" x2="1"><stop offset="0" stop-color="#5A3FC0"/><stop offset="1" stop-color="#A770F0"/></linearGradient>
<linearGradient id="gi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#18337F"/><stop offset="1" stop-color="#0C1D48"/></linearGradient>
</defs>'''
GOLF='''<g fill="none" stroke-linecap="round">
<g stroke="url(#gw)" stroke-width="1.6" opacity=".55"><path d="M0 150 C60 150 80 60 140 75 S220 125 270 85 S330 45 360 40"/><path d="M0 142 C60 142 82 48 142 63 S222 115 272 75 S332 35 360 30"/><path d="M0 134 C60 134 84 36 144 51 S224 105 274 65 S334 25 360 20"/></g>
<path d="M0 175 C60 175 90 95 150 108 S230 150 280 112 S340 70 372 60" stroke="url(#gp)" stroke-width="14"/>
<path d="M0 160 C60 160 86 80 146 94 S226 138 276 98 S336 56 368 46" stroke="url(#gt)" stroke-width="14"/>
<path d="M0 145 C60 145 82 64 142 79 S222 124 272 84 S330 42 352 34" stroke="url(#gw)" stroke-width="16"/>
</g><polygon points="340,14 396,10 372,62" fill="url(#gw)"/>'''
RASTER='<g stroke="#fff" stroke-opacity=".07" stroke-width="1"><path d="M0 16H64M0 32H64M0 48H64M16 0V64M32 0V64M48 0V64"/></g>'
def icoon_inhoud(rond=True, veilig=False):
    r=' rx="15"' if rond else ''
    if veilig:  # maskable: inhoud binnen 80% veilige zone
        g='<g transform="translate(32 32) scale(.72) translate(-32 -32)">'+'<svg x="5" y="11" width="54" height="42" viewBox="0 0 400 200">'+GOLF+'</svg></g>'
    else:
        g='<svg x="5" y="11" width="54" height="42" viewBox="0 0 400 200">'+GOLF+'</svg>'
    return f'<rect width="64" height="64"{r} fill="url(#gi)"/>'+RASTER+g
def svg(vb,inner,w=None,h=None):
    wh=f' width="{w}" height="{h}"' if w else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"{wh}>'+DEFS+inner+'</svg>\n'

open(OUT+'/logo/icoon.svg','w').write(svg('0 0 64 64',icoon_inhoud()))
open(OUT+'/logo/icoon-vierkant.svg','w').write(svg('0 0 64 64',icoon_inhoud(rond=False)))
open(OUT+'/logo/icoon-maskable.svg','w').write(svg('0 0 64 64',icoon_inhoud(rond=False,veilig=True)))
open(OUT+'/logo/golfpijl.svg','w').write(svg('0 0 400 200',GOLF))

NL='<path d="M68.7 121.9 62.3 121.5 60.9 120.8 59.5 118.0 59.7 116.9 62.4 113.4 62.4 111.8 64.2 107.7 64.4 106.0 63.6 104.8 58.7 102.9 56.9 101.2 56.1 99.7 55.3 99.2 51.0 100.3 48.5 99.5 45.5 96.6 44.4 92.1 43.7 91.4 41.4 94.1 38.9 94.2 38.3 93.8 38.0 92.1 36.6 90.5 33.4 93.5 32.2 93.4 29.9 91.2 28.3 91.9 26.8 93.2 27.4 95.8 26.6 96.2 24.8 96.0 17.0 92.5 12.3 94.0 8.9 92.2 6.2 92.1 4.4 90.7 2.6 88.4 3.9 86.8 5.1 86.3 10.2 86.0 13.9 87.0 20.6 92.0 24.0 91.3 23.1 89.9 19.0 88.0 17.0 86.0 21.6 85.4 20.4 82.8 15.5 77.0 19.1 69.2 22.4 66.5 26.7 60.6 29.5 55.8 31.5 50.2 34.5 34.6 36.9 29.0 39.9 30.4 44.4 28.2 52.2 22.4 54.4 17.4 56.7 15.2 65.6 10.6 70.4 9.3 90.1 7.8 94.0 12.7 96.4 13.8 100.0 14.6 99.8 26.6 97.8 31.4 96.2 37.3 95.7 41.3 95.2 42.1 88.3 42.0 87.4 42.8 87.2 43.6 87.6 44.6 86.8 46.4 87.1 47.8 88.3 49.2 90.5 50.2 94.0 50.1 95.8 52.8 95.3 57.6 94.3 60.2 91.1 63.1 87.7 65.5 87.5 67.4 89.7 69.8 89.6 70.3 88.1 72.7 82.3 75.1 79.9 74.9 78.1 76.4 76.6 75.2 73.2 74.0 69.0 76.0 67.5 77.3 67.5 79.0 71.2 84.3 71.2 86.0 73.9 90.6 74.0 92.2 73.2 96.3 70.8 101.8 71.0 103.7 72.4 104.4 72.2 105.1 67.3 109.6 65.5 109.4 65.2 110.0 66.1 112.0 69.0 113.4 70.2 115.3 68.7 121.9ZM22.7 94.9 21.4 98.3 18.0 100.8 14.3 102.5 12.5 102.3 10.6 100.5 8.6 99.7 6.0 99.2 3.2 101.1 2.2 100.9 0.7 99.0 0.0 95.3 2.0 94.6 6.3 94.4 9.5 95.7 13.8 96.3 17.2 94.5 19.8 96.0 22.7 94.9ZM77.5 4.9 73.9 6.3 73.0 6.0 73.2 5.6 76.4 4.7 77.5 4.9ZM67.1 7.1 61.9 7.7 59.9 6.8 61.3 6.5 65.7 6.4 67.1 7.1ZM45.7 13.5 40.9 16.6 40.5 16.1 43.6 13.4 45.7 13.5ZM51.4 10.2 48.9 10.5 47.8 9.9 53.7 8.2 58.0 7.9 51.4 10.2ZM39.9 23.6 37.3 26.6 35.4 25.0 36.1 22.7 39.9 18.8 39.9 23.6ZM15.5 80.0 18.1 82.3 18.8 83.8 15.6 84.7 12.2 81.9 9.9 82.6 9.1 81.3 9.1 80.4 11.4 79.7 15.5 80.0ZM87.9 1.8 85.6 2.0 86.2 0.9 88.5 0.0 89.7 0.0 87.9 1.8Z"/>'
open(OUT+'/logo/kaart-nederland.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 121.9" fill="#0C1D48">'+NL+'</svg>\n')

# vak: (naam, kleur op donker, kleur op licht)
VAKKEN={'algemeen':(None,None,None),'rekenen':('REKENEN','#F28C28','#C8651A'),'taal':('TAAL','#22B8A7','#127F76'),
 'engels':('ENGELS','#A98BF0','#6544B8'),'topo':('TOPO','#F7C948','#9A6B00'),'geschiedenis':('GESCHIEDENIS','#E39A6B','#8A4B2A'),
 'woordjes':('WOORDJES','#7FB0E6','#2F6FB3'),'onderwijs':('ONDERWIJS','#C9D2EA','#596278')}
for key,(vak,cd,cl) in VAKKEN.items():
    for thema in ('licht','donker'):  # licht = witte tekst (voor donkere achtergrond)
        naamkleur='#FFFFFF' if thema=='licht' else NAVY
        vakkleur=cd if thema=='licht' else cl
        rand='<rect x=".5" y=".5" width="63" height="63" rx="14.5" fill="none" stroke="#fff" stroke-opacity=".18"/>' if thema=='licht' else ''
        ico=f'<svg x="0" y="0" width="64" height="64" viewBox="0 0 64 64">{icoon_inhoud()}{rand}</svg>'
        x0=80
        if vak:
            pv,wv=tekstpad(vak,700,13,x0,24,spacing=2.1)
            pn,wn=tekstpad('Op Niveau',800,30,x0-1,55)
            tekst=f'<path fill="{vakkleur}" d="{pv}"/><path fill="{naamkleur}" d="{pn}"/>'
        else:
            pn,wn=tekstpad('Op Niveau',800,32,x0-1,44); wv=0
            tekst=f'<path fill="{naamkleur}" d="{pn}"/>'
        W=int(x0+max(wv,wn)+4)
        achter=''
        if key=='topo':
            kl,op=('#5B7BD6','.42') if thema=='licht' else (vakkleur,'.16')
            achter=f'<svg x="{W-62}" y="-2" width="58" height="70" viewBox="0 0 100 121.9" fill="{kl}" opacity="{op}">{NL}</svg>'
        open(f'{OUT}/logo/woordmerk-{key}-{thema}.svg','w').write(svg(f'0 0 {W} 64',achter+ico+tekst,W,64))
print('ok')
open(OUT+'/logo/draad.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 14" preserveAspectRatio="none"><g fill="none" stroke-width="2.2" vector-effect="non-scaling-stroke"><path d="M0 4 C300 12 600 0 1200 6" stroke="#F28C28"/><path d="M0 7 C300 13 600 3 1200 9" stroke="#F7C948"/><path d="M0 10 C300 15 600 6 1200 12" stroke="#22B8A7"/><path d="M0 13 C300 16 600 9 1200 14" stroke="#7B55D6"/></g></svg>\n')
