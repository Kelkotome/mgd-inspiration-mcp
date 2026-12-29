"""Made Bad Designs: build data.json and pictures for R2. python3 -I scripts/build_bad_designs.py <picks.json> <picture dir> <out dir>
picks.json = rows from bad-design-examples.xlsx; pictures are <ID>.img. Writes data.json, p/ (picture), c/ (1080x1350 post card), o/ (1200x630 link preview)."""
import sys; sys.path.append('/Users/eugeneleow/Library/Python/3.9/lib/python/site-packages')
from PIL import Image,ImageOps,ImageDraw,ImageFont,ImageFilter,ImageEnhance
import json,os,re,unicodedata
from concurrent.futures import ThreadPoolExecutor
PK,IM,OUT=sys.argv[1:4]
SKIP='bd-1111 bd-1783 bd-2683 bd-2623 bd-137 bd-1896 bd-1136 bd-1094 bd-1181 bd-430 bd-2164'.split()
FIRST='bd-539 bd-1983 bd-446 bd-556 bd-2597 bd-544 bd-735 bd-2389 bd-158 bd-39 bd-1382 bd-555 bd-826 bd-796 bd-329 bd-1042 bd-160 bd-174 bd-894 bd-983 bd-2008 bd-2740 bd-838 bd-272'.split()
KIND={'Typos and copy':'typos','Confusing signs':'confusing-signs','Products, places and forms':'products-and-places','Screens and software':'screens','Kerning and spacing':'type-and-kerning','Misleading charts':'charts'}
for k in 'pco': os.makedirs(f'{OUT}/{k}',exist_ok=True)
HN='/System/Library/Fonts/HelveticaNeue.ttc'; AU='/System/Library/Fonts/Supplemental/Arial Unicode.ttf'
def font(sz,bold=False,s=''): return ImageFont.truetype(AU,sz) if any(ord(c)>0x2fff for c in s) else ImageFont.truetype(HN,sz,index=1 if bold else 0)
def slug(s): return re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFKD',s.replace("'",'').replace('’','').replace('¢',' cents')).encode('ascii','ignore').decode().lower()).strip('-')[:70].strip('-')
def wrap(d,s,f,w):
    o,l=[],''
    for q in s.split():
        t=(l+' '+q).strip()
        if l and d.textlength(t,font=f)>w: o.append(l); l=q
        else: l=t
    return o+[l]
def place(cv,im,box,plain=False):  # plain: our own drawings get their own background color instead of a blur
    x0,y0,W,H=box; a,b=max(W/im.width,H/im.height),min(W/im.width,H/im.height)
    if a/b>1.25:
        bg=ImageOps.fit(im,(W,H)).filter(ImageFilter.GaussianBlur(28)); cv.paste(Image.new('RGB',(W,H),im.getpixel((4,4))) if plain else ImageEnhance.Brightness(bg).enhance(.55),(x0,y0)); r=im.resize((max(1,round(im.width*b)),max(1,round(im.height*b))),Image.LANCZOS); cv.paste(r,(x0+(W-r.width)//2,y0+(H-r.height)//2))
    else: cv.paste(ImageOps.fit(im,(W,H),Image.LANCZOS),(x0,y0))
def fitline(d,s,sz,w,**k):
    while sz>14:
        f=font(sz,s=s,**k)
        if d.textlength(s,font=f)<=w: return f
        sz-=1
    return font(14,s=s)
DK=(23,24,27)
def make(r):
    f=f'{IM}/{r["ID"]}.img'
    try: im=ImageOps.exif_transpose(Image.open(f)); im.load()
    except Exception: return None
    if im.mode in('RGBA','LA','P'): im=im.convert('RGBA'); bg=Image.new('RGB',im.size,'white'); bg.paste(im,mask=im.split()[3]); im=bg
    im=im.convert('RGB')
    if im.width<240 or im.height<90: return None
    s=slug(r['Title']); p=im.copy(); p.thumbnail((960,1200)); p.save(f'{OUT}/p/{s}.webp',quality=82)
    by=r['Creator'] or 'Unknown creator'; cr=by if r.get('Article') else f'Photo: {by} on {r["Library"]}, {r["Licence"]}'
    c=Image.new('RGB',(1080,1350),DK); d=ImageDraw.Draw(c); ft,fb=font(62,True),font(35); T,Bd=wrap(d,r['Title'],ft,940),wrap(d,r['What is wrong'],fb,940); ph=1350-(len(T)*70+len(Bd)*47+190)
    place(c,im,(0,0,1080,ph),'Article' in r); y=ph+38
    for l in T: d.text((70,y),l,font=ft,fill='white'); y+=70
    y+=10
    for l in Bd: d.text((70,y),l,font=fb,fill=(212,214,218)); y+=47
    d.text((70,1350-52),cr,font=fitline(d,cr,26,600),fill=(166,170,178),anchor='ls'); d.text((1010,1350-52),'madegooddesigns.com',font=font(27,True),fill='white',anchor='rs'); c.save(f'{OUT}/c/{s}.jpg',quality=86,optimize=True)
    c=Image.new('RGB',(1200,630),DK); d=ImageDraw.Draw(c); ft=fitline(d,r['Title'],50,1100,bold=True); place(c,im,(0,0,1200,490),'Article' in r)
    d.text((50,555),r['Title'],font=ft,fill='white',anchor='ls'); d.text((50,602),cr,font=fitline(d,cr,23,760),fill=(166,170,178),anchor='ls'); d.text((1150,602),'Made Bad Designs',font=font(26,True),fill='white',anchor='rs'); c.save(f'{OUT}/o/{s}.jpg',quality=84,optimize=True)
    return dict(s=s,t=r['Title'],w=r['What is wrong'],k=KIND[r['Type of mistake']],by=by,lic=r['Licence'],lu=r['Licence page'] or '',src=r['Source page'],lib=r['Library'],iw=p.width,ih=p.height,**({'art':r['Article']} if r.get('Article') else {}))
# our own article cases come first: scripts/bad_design_articles.json, pictures <ID>.img in the same folder as the others
AR=[dict({'Licence':'','Licence page':'','Source page':'','Library':'','Creator':'Picture made by Made Good Designs'},**r) for r in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bad_design_articles.json')))]
P=[r for r in json.load(open(PK)) if r['ID'] not in SKIP]; P.sort(key=lambda r:FIRST.index(r['ID']) if r['ID'] in FIRST else 99); P=AR+P
with ThreadPoolExecutor(3) as e: D=[x for x in e.map(make,P) if x]
assert len({d['s'] for d in D})==len(D),'two examples share an address'
json.dump(D,open(f'{OUT}/data.json','w'),ensure_ascii=False,separators=(',',':')); print(len(D),'examples',sum(os.path.getsize(f'{OUT}/{k}/{f}') for k in 'pco' for f in os.listdir(f'{OUT}/{k}'))//1000,'KB')
