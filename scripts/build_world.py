"""Build an editable Tiled map and deduplicated ground tiles. Requires Pillow."""
import json
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parents[1] / "public/assets/village"
rng = random.Random(92)
W, H, T = 1120, 672, 16
ground = Image.new("RGB", (W, H), "#a9bb64")
draw = ImageDraw.Draw(ground)
# Broad tonal patches and short, hand-clustered grass strokes.
for _ in range(300):
    x, y = rng.randrange(W), rng.randrange(H)
    w, h = rng.randrange(15, 70), rng.randrange(5, 25)
    draw.ellipse((x-w, y-h, x+w, y+h), fill=rng.choice(["#a5b961","#aabc65","#afbf6a","#a7ba62"]))
for _ in range(20800):
    x, y = rng.randrange(W), rng.randrange(H)
    color = rng.choice(["#b6c770","#a0b55a","#9daf58","#b7c870","#bcca75"])
    draw.line((x,y,x+rng.randint(1,3),y),fill=color)
    if rng.random() < .32:
        draw.line((x-1,y-2,x,y),fill=color)

paths = [
    ([(-20,295),(110,277),(195,246),(250,234),(340,243),(454,214),(532,206),(638,230),(722,232),(836,247),(917,249),(1140,291)], 34),
    ([(193,208),(197,246),(234,300),(278,348),(337,376),(404,400),(480,417),(550,419),(635,397),(706,354),(773,298),(850,249),(855,210)], 43),
    ([(463,169),(453,216),(471,250),(499,276),(535,294),(548,384)], 29),
    ([(-20,489),(94,469),(171,456),(229,454),(294,422),(337,377)], 33),
    ([(550,420),(574,456),(599,497),(594,541),(620,596),(689,650),(715,690)], 45),
    ([(633,400),(697,422),(752,460),(823,482),(908,490),(992,484),(1140,452)], 35),
    ([(690,651),(758,643),(822,608),(856,559),(912,493)], 28),
    ([(174,421),(171,457)], 25),
    ([(912,452),(909,491)], 27),
    ([(464,208),(457,174)], 25),
    ([(685,137),(683,148),(672,176),(642,226)], 19)]
mask = Image.new("L",(W,H))
md = ImageDraw.Draw(mask)
def rounded_path(points):
    samples = []
    for i in range(len(points)-1):
        a,b,c,d=points[max(0,i-1)],points[i],points[i+1],points[min(i+2,len(points)-1)]
        for j in range(10):
            t=j/10
            samples.append(tuple(round(.5*(2*b[k]+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t**3)) for k in (0,1)))
    return samples+[points[-1]]
for points,width in paths:
    curve=rounded_path(points)
    for x,y in curve:
        r=width//2
        md.ellipse((x-r,y-r,x+r,y+r),fill=255)
md.ellipse((390,320,710,460),fill=255)
ground.paste("#829550",mask=mask.filter(ImageFilter.MaxFilter(11)))
ground.paste("#c2a878",mask=mask.filter(ImageFilter.MaxFilter(5)))
road=Image.new("RGB",(W,H),"#d5b887")
rd=ImageDraw.Draw(road)
for y in range(0,H,6):
    x=rng.randrange(-17,-1)
    while x<W:
        width=rng.randrange(8,19)
        rd.rounded_rectangle((x,y,x+width-2,y+4),radius=1,fill=rng.choice(["#e7cb98","#e2c592","#e6ca99","#ddbf8d","#eacf9f","#dcbd8b"]))
        if rng.random()<.5:
            rd.line((x+2,y,x+width-4,y),fill="#efd6a6")
        x+=width
ground.paste(road,mask=mask)
for _ in range(540):
    x,y=rng.randrange(W),rng.randrange(H)
    if mask.getpixel((x,y)): continue
    for j in range(rng.randrange(2,6)):
        a,b=x+rng.randint(-6,6),y+rng.randint(-3,3)
        draw.line((a-1,b-1,a,b+1,a+2,b-1),fill="#81994d")
        if rng.random()<.28: draw.rectangle((a,b-2,a+1,b-1), fill=rng.choice(["#fff0a5","#e8a168","#f2e5bc"]))
# A tiny rangoli drawn into the paving at the gathering place.
for r in (22,16,8):
    draw.polygon([(552+round(math.cos(i*math.pi/4)*r),425+round(math.sin(i*math.pi/4)*r*.53)) for i in range(8)],outline="#f7dfb2")
for i in range(8):
    a=i*math.pi/4
    x,y=552+int(17*math.cos(a)),425+int(9*math.sin(a))
    draw.line((x-2,y,x,y-1,x+2,y,x,y+1,x-2,y),fill="#bd855b")
tiles, known, gids=[],{},[]
for y in range(0,H,T):
    for x in range(0,W,T):
        tile=ground.crop((x,y,x+T,y+T))
        key=tile.tobytes()
        if key not in known:
            tiles.append(tile)
            known[key]=len(tiles)
        gids.append(known[key])
cols=64
sheet=Image.new("RGB",(cols*T,math.ceil(len(tiles)/cols)*T))
for i,tile in enumerate(tiles): sheet.paste(tile,((i%cols)*T,(i//cols)*T))
sheet.save(root/"terrain.png",optimize=True)
layers=[{"id":1,"name":"Ground","type":"tilelayer","visible":True,"opacity":1,"x":0,"y":0,"width":W//T,"height":H//T,"data":gids}]
groups={}
uid=0
def obj(layer,name,kind,x,y,w=0,h=0,**props):
    global uid
    uid+=1
    entry={"id":uid,"name":name,"type":kind,"x":x,"y":y,"width":w,"height":h,"rotation":0,"visible":True}
    entry["properties"]=[{"name":k,"type":"string" if isinstance(v,str) else "float","value":v} for k,v in props.items()]
    groups.setdefault(layer,[]).append(entry)

def item(key,x,y,width,solid=(),layer="Decoration",label="",target=""):
    obj(layer,key,key,x,y,displayWidth=width,label=label,target=target)
    if solid:
        offset_x,offset_y,w,h=solid
        obj("Collision",key,"solid",x+offset_x,y+offset_y,w,h)

homes=[("home","My Residence",193,207,150),("about","Story House",463,174,143),
       ("projects","Innovation Workshop",855,210,160),("skills","Developer Workshop",170,429,155),
       ("experience","Career Office",913,464,148),("contact","Village Post Office",695,628,154),
       ("chai","Chai Pe Charcha Chowk",548,371,157)]
for key,label,x,y,w in homes:
    item(key,x,y,w,(-w*.45,-w*.55,w*.9,w*.55),"Buildings",label,key)
    obj("Entrances",key,"entrance",x,y+17)
item("temple",685,137,85,(-30,-45,60,45))
item("banyan",421,348,150,(-28,-26,56,26))
item("pond",321,605,172,(-75,-89,150,83))
for x,y,w in [(85,130,105),(310,114,87),(589,88,91),(774,119,78),(1030,161,138),(67,370,111),(991,355,115),(414,539,82),(781,385,75),(86,625,123),(516,645,97),(1043,634,125)]:
    item("mango",x,y,w,(-w*.16,-w*.14,w*.32,w*.14))
# A layered tree line continues past the edges of the map.
for x in range(-30,1180,60):
    y=rng.randrange(20,70)
    item(rng.choice(["mango","banyan"]),x+rng.randrange(-10,11),y,rng.randrange(75,118),(-12,-12,24,12))
for x,y,w in [(340,451,43),(669,375,47),(500,468,41),(243,231,33),(779,250,34)]:
    item("bench",x,y,w,(-w*.46,-12,w*.92,12))
for x,y in [(298,248),(735,248),(410,416),(701,451),(245,464),(842,516),(644,642),(602,180)]:
    item("lantern",x,y,17,(-4,-6,8,7))
for x,y in [(90,215),(120,215),(268,192),(298,192),(363,169),(393,169),(931,212),(961,212),(76,434),(106,434),(986,468),(1016,468),(597,629),(627,629),(395,602),(425,602)]:
    item("fence",x,y,32,(-15,-6,30,6))
for x,y in [(108,222),(279,207),(378,175),(535,178),(754,213),(959,225),(84,438),(249,430),(829,470),(1000,480),(605,640),(789,634),(401,360),(459,343),(657,348),(450,517),(245,560),(379,582),(768,393),(82,348),(1022,345),(565,100)]:
    item("flowers",x,y,rng.randrange(23,39),(-7,-6,14,6))
item("cat",572,382,16)
item("dog",809,487,18)
for name,x,y,w in [("cart",318,212,45),("cart",992,450,42),("pots",493,379,24),("pots",788,214,22),
                    ("wall",323,183,41),("wall",365,183,41),("wall",1000,412,41),
                    ("flowerbed",344,201,54),("flowerbed",595,179,49),("flowerbed",99,456,51),
                    ("flowerbed",761,372,48),("flowerbed",397,471,48),("flowerbed",755,632,52),
                    ("flowerbed",413,181,42),("flowerbed",924,231,45),("stones",262,584,39),
                    ("stones",370,592,30),("stones",1018,330,35),("stones",622,92,35)]:
    item(name,x,y,w,(-w*.40,-w*.15,w*.8,w*.15))
for cx,cy,spread,count in [(48,194,49,20),(319,148,37,13),(589,116,39,15),(1021,194,48,20),
                          (76,370,33,14),(420,344,25,9),(990,362,39,17),(82,578,43,22),
                          (305,594,66,18),(443,536,32,14),(557,630,35,13),(1020,603,52,25)]:
    for j in range(count):
        x,y=cx+rng.randint(-spread,spread),cy+rng.randint(-17,16)
        if not(0<x<W and 0<y<H) or mask.getpixel((x,y)): continue
        name=rng.choice(["grasses","grasses","shrub","flowerbed","stones"])
        w=rng.randint(11,22) if name=="grasses" else rng.randint(15,30)
        item(name,x,y,w)
for name,x,y in [("chaiwala",516,383),("github",656,385),("linkedin",626,430),("twitter",452,414),("photographer",369,509),("aaji",499,472),("artisan",265,344),("gardener",785,293),("neighbor",689,431)]:
    obj("Villagers",name,"npc",x,y)
for i,(name,objects) in enumerate(groups.items(),2):
    layers.append({"id":i,"type":"objectgroup","name":name,"opacity":1,"visible":True,"x":0,"y":0,"draworder":"topdown","objects":objects})
data={"type":"map","version":"1.10","tiledversion":"1.11.2","orientation":"orthogonal","renderorder":"right-down","infinite":False,"width":W//T,"height":H//T,"tilewidth":T,"tileheight":T,"nextlayerid":len(layers)+1,"nextobjectid":uid+1,"layers":layers,
      "tilesets":[{"firstgid":1,"name":"terrain","tilewidth":T,"tileheight":T,"tilecount":len(tiles),"columns":cols,"spacing":0,"margin":0,"image":"terrain.png","imagewidth":sheet.width,"imageheight":sheet.height}]}
(root/"mohalla.tmj").write_text(json.dumps(data,separators=(",",":")))
