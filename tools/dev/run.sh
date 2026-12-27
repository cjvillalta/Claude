# run.sh <prefix> <script> [columns]
cd /home/user/tools && rm -f /tmp/$1-*.png; timeout 55 node play.mjs http://127.0.0.1:8123/longfire/index.html /tmp/$1 ${W:-390} ${H:-844} $2 2>&1 | grep -v AudioContext | head -20; python3 - $1 ${3:-4} <<'PY'
import sys,os,glob
from PIL import Image
p,n=sys.argv[1],int(sys.argv[2]); fs=sorted(glob.glob(f'/tmp/{p}-*.png'),key=lambda f:int(f.rsplit('-',1)[1][:-4])); ims=[Image.open(f).convert('RGB') for f in fs]
w,h=ims[0].size; s=.5; o=Image.new('RGB',((int(w*s)+8)*n,(int(h*s)+8)*((len(ims)+n-1)//n)))
for i,im in enumerate(ims): q=im.resize((int(w*s),int(h*s)),Image.LANCZOS); o.paste(q,((i%n)*(q.width+8),(i//n)*(q.height+8)))
o.save(f'/tmp/{p}.png'); print(len(ims),o.size)
PY
