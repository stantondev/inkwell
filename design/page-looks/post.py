# clean, sharpen and save each picture; uses the final render when there is one
import os,sys,subprocess;from PIL import Image,ImageFilter,ImageEnhance;import numpy as np
D='./img/';q=[]
for n in ['roses','record','green','train','fresh','catalog','kitchen','shore','bedroom']:
  for v in ['day','night']: q.append((n,v))
q+=[('juniper','day'),('cat','day')]
for n,v in q:
  f=f'fin/{n}-{v}.png';fin=os.path.exists(f);f=f if fin else f'out/{n}-{v}.png'
  im=Image.open(f).convert('RGB');a=np.asarray(im).astype(np.int16);m=np.asarray(im.filter(ImageFilter.MedianFilter(3))).astype(np.int16)
  d=np.abs(a-m).max(2);b=a.copy();k=d>18;b[k]=m[k];im=Image.fromarray(b.astype(np.uint8))
  sm=im.filter(ImageFilter.GaussianBlur(1.1));e=np.abs(np.asarray(im).astype(np.int16)-np.asarray(sm).astype(np.int16)).max(2);t=np.clip((e-5)/9,0,1)[...,None];im=Image.fromarray((np.asarray(im)*t+np.asarray(sm)*(1-t)).astype(np.uint8))
  if n=='fresh' and v=='day': x=np.asarray(im).astype(float);im=Image.fromarray(np.clip(x*255/236,0,255).astype(np.uint8))
  im=ImageEnhance.Color(im).enhance(1.06);im=im.resize((640,640) if n=='juniper' else (640,470) if n=='cat' else (936,720),Image.LANCZOS)
  if n in('juniper','cat'):
    w=(41,41) if n=='juniper' else (76,56);p=im.resize(w,Image.LANCZOS).quantize(20,dither=Image.Dither.NONE);p.save(D+n+'-px.png')
  im.save('t.png');o=D+(n if n in('juniper','cat') else f'{n}-{v}')+'.webp';subprocess.run(['cwebp','-quiet','-q','86','-m','6','t.png','-o',o],check=True);print(n,v,'final' if fin else 'draft',os.path.getsize(o)//1024,'KB')
