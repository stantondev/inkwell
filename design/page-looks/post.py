# out of the renderer and into the site: the wide pictures, and for the names in PHONE the phone's too (when something in its middle changed).
# PHONE=kitchen python3 post.py <dir> <web looks dir> [names]
import sys,os,subprocess;from PIL import Image,ImageFilter,ImageEnhance;import numpy as np
src,out=sys.argv[1],sys.argv[2];only=sys.argv[3].split(',') if len(sys.argv)>3 else None;phone=os.environ.get('PHONE','').split(',')
SIDES={'zine':(.0385,.9615),'fresh':(.62,.38)};FLAT=('desktop','zine','atlas')
def clean(im,n,v):
  a=np.asarray(im).astype(np.int16);m=np.asarray(im.filter(ImageFilter.MedianFilter(3))).astype(np.int16)
  d=np.abs(a-m).max(2);b=a.copy();k=d>18;b[k]=m[k];im=Image.fromarray(b.astype(np.uint8))
  sm=im.filter(ImageFilter.GaussianBlur(1.1));e=np.abs(np.asarray(im).astype(np.int16)-np.asarray(sm).astype(np.int16)).max(2);t=np.clip((e-5)/9,0,1)[...,None];im=Image.fromarray((np.asarray(im)*t+np.asarray(sm)*(1-t)).astype(np.uint8))
  if n=='fresh' and v=='day': x=np.asarray(im).astype(float);im=Image.fromarray(np.clip(x*255/236,0,255).astype(np.uint8))
  return ImageEnhance.Color(im).enhance(1.06)
def save(im,name,q):
  im.save(out+'/t.png');o=f'{out}/{name}.webp';subprocess.run(['cwebp','-quiet',*q,out+'/t.png','-o',o],check=True);os.remove(out+'/t.png');return os.path.getsize(o)//1024
for n in ['fresh','kitchen','bedroom','green','train','shore','catalog','roses','record','desktop','zine','atlas']:
  if only and n not in only: continue
  for v in ['day','night']:
    f=f'{src}/{n}-{v}.png' if n not in FLAT else f'dr/{n}-{v}.png'
    if not os.path.exists(f): print('no',f);continue
    im=Image.open(f).convert('RGB');flat=n in FLAT
    if not flat: im=clean(im,n,v)
    q=['-lossless','-m','6'] if n=='desktop' else ['-q','80','-m','6']
    if n!='desktop' and im.width>2100: im=im.resize((2080,800),Image.LANCZOS)
    kb=save(im,f'{n}-{v}-wide',q)
    # the phone's picture is the middle of this one
    pk=''
    if n in phone:
      xl,_=SIDES.get(n,(.5,.5));w=im.width/2;x=round(xl*w);p=im.crop((x,0,x+round(w),im.height)).resize((936,720),Image.LANCZOS);pk=save(p,f'{n}-{v}',['-q','86','-m','6'])
    print(n,v,im.size,kb,'KB wide',pk,'KB phone')
