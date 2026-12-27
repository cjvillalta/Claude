# st.sh <prefix> <stage> [gap]
cd /home/user/tools && STAGE=$2 GAP=${3:-800} timeout 50 node play.mjs http://127.0.0.1:8123/longfire/index.html /tmp/$1 390 844 /tmp/stage.js 2>&1 | grep -v AudioContext; python3 - $1 <<'PY'
import sys,os
from PIL import Image
p=sys.argv[1]; ims=[Image.open(f'/tmp/{p}-{i}.png').convert('RGB') for i in range(1,7) if os.path.exists(f'/tmp/{p}-{i}.png')]
w,h=ims[0].size; s=.5; o=Image.new('RGB',(int(w*s)*3+20,int(h*s)*2+10))
for i,im in enumerate(ims): q=im.resize((int(w*s),int(h*s)),Image.LANCZOS); o.paste(q,((i%3)*(q.width+10),(i//3)*(q.height+10)))
o.save(f'/tmp/{p}.png')
PY
