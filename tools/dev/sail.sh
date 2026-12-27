# sail.sh <prefix> <stage> [gaps] [look]
cd /home/user/tools && rm -f /tmp/$1-*.png; STAGE=$2 GAPS=${3:-250,350,500,700,700,700,500,500} LOOK=$4 timeout 55 node play.mjs http://127.0.0.1:8123/longfire/index.html /tmp/$1 390 844 /tmp/sail.js 2>&1 | grep -v AudioContext; python3 - $1 <<'PY'
import sys,os,glob
from PIL import Image
p=sys.argv[1]; fs=sorted(glob.glob(f'/tmp/{p}-*.png'),key=lambda f:int(f.rsplit('-',1)[1][:-4])); ims=[Image.open(f).convert('RGB') for f in fs]
w,h=ims[0].size; s=.5; n=4; o=Image.new('RGB',((int(w*s)+8)*n,(int(h*s)+8)*((len(ims)+n-1)//n)))
for i,im in enumerate(ims): q=im.resize((int(w*s),int(h*s)),Image.LANCZOS); o.paste(q,((i%n)*(q.width+8),(i//n)*(q.height+8)))
o.save(f'/tmp/{p}.png'); print(len(ims),o.size)
PY
