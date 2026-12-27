import numpy as np, cv2
from PIL import Image, ImageFilter, ImageDraw
OUT='/home/user/longfire/assets/scenes/'
# Vaka: the long hall by firelight, cut to a phone
im=Image.open('/home/user/art2/cut/hall.png').convert('RGB'); w,h=im.size; print(w,h); q=im.crop((int(w*.5-360),0,int(w*.5+360),h)).resize((720,1500),Image.LANCZOS); q.save(OUT+'vaka.webp',quality=82,method=6)
# a hill, a long way off: night sky, the fells, a dark snow hill and one small light
P='/mnt/project-files/art/places/'; sky=Image.open(P+'birch-sky.png').convert('RGB'); far=Image.open(P+'hall-far.png').convert('RGBA'); print(sky.size, far.size)
W,H=720,1500; s=sky.resize((W,int(sky.height*W/sky.width)),Image.LANCZOS); bg=Image.new('RGB',(W,H),(38,30,66)); sk=sky.resize((int(sky.width*760/sky.height),760),Image.LANCZOS) if sky.height<sky.width*1.2 else s; bg.paste(sk.crop(((sk.width-W)//2,0,(sk.width-W)//2+W,min(760,sk.height))),(0,0)); t=np.array(bg).astype(np.float32); yy=np.clip((np.arange(H)-150)/330,0,1)[:,None,None]; night=np.array([92,62,122])*np.clip((np.arange(H)[:,None,None]-300)/460,0,1)+np.array([42,34,78])*(1-np.clip((np.arange(H)[:,None,None]-300)/460,0,1)); t=t*(1-yy)+night*yy; bg=Image.fromarray(t.clip(0,255).astype(np.uint8))
f=far.resize((1900,int(far.height*1900/far.width)),Image.LANCZOS); a=np.array(f).astype(np.float32); a[...,:3]=a[...,:3]*.42+np.array([40,34,84])*.5; f=Image.fromarray(a.clip(0,255).astype(np.uint8)); bg.paste(f,(-520,760-f.height+52),f)
d=ImageDraw.Draw(bg); x=np.arange(W+1); hill=lambda base,amp,ph: [(int(i),int(base-amp*np.sin(i/W*np.pi*.9+ph))) for i in x]
for base,amp,ph,col in ((800,40,.3,(58,50,104)),(980,130,.9,(44,37,84)),(1230,190,.15,(30,24,58))): d.polygon(hill(base,amp,ph)+[(W,H),(0,H)],fill=col)
b=bg.filter(ImageFilter.GaussianBlur(1.6)); g=np.array(b).astype(np.float32); Y,X=np.mgrid[0:H,0:W]; lx,ly=486,748
for r,k in ((70,.30),(22,.5),(6,.8),(2.4,1.5)): g+= (np.exp(-((X-lx)**2+(Y-ly)**2)/(2*r*r))*k)[...,None]*np.array([255,190,96])
Image.fromarray(g.clip(0,255).astype(np.uint8)).save(OUT+'hill.webp',quality=82,method=6)
o=Image.new('RGB',(1000,1000)); o.paste(Image.open(OUT+'vaka.webp').resize((480,1000)),(0,0)); o.paste(Image.open(OUT+'hill.webp').resize((480,1000)),(500,0)); o.save('/tmp/backs.png')
