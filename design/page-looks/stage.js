import * as THREE from 'three';
import {WebGLPathTracer,GradientEquirectTexture,DenoiseMaterial} from 'three-gpu-pathtracer';
import * as K from './kit.js';
const q=new URLSearchParams(location.search),name=q.get('s'),N=+q.get('n'),v=q.get('v'),SC=+(q.get('k')||1);
try{
const mod=await import(`./scenes/${name}.js`);
const F=[Math.round((mod.W||1170)*SC),Math.round((mod.H||900)*SC)],[xl,xr]=(q.get('x')||'0,0').split(',').map(Number),W=Math.round(F[0]*(1+xl+xr)),H=F[1];const wide=xl+xr>0;
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});r.setPixelRatio(1);r.setSize(W,H);document.body.append(r.domElement);
r.toneMapping=mod.tone??THREE.NeutralToneMapping;r.toneMappingExposure=1;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,F[0]/F[1],.1,200);
await mod.default({scene,cam,r,night:v==='night',wide,K,THREE,GradientEquirectTexture});
if(wide)cam.setViewOffset(F[0],F[1],-Math.round(xl*F[0]),0,W,H);cam.updateMatrixWorld();scene.updateMatrixWorld(true);
const pt=new WebGLPathTracer(r);pt.bounces=mod.bounces||6;pt.transmissiveBounces=8;pt.filterGlossyFactor=.6;pt.renderScale=1;pt.tiles.set(3,3);pt.dynamicLowRes=false;pt.rasterizeScene=false;pt.minSamples=1;pt.fadeDuration=0;
await pt.setScene(scene,cam);
while(pt.samples<N){pt.renderSample();await new Promise(r=>setTimeout(r,0))}
if(!q.get('raw')){const {FullScreenQuad}=await import('three/addons/postprocessing/Pass.js');const f=new FullScreenQuad(new DenoiseMaterial({map:pt.target.texture,sigma:+(q.get('sg')||4),threshold:.045,kSigma:1}));f.material.transparent=false;f.material.blending=THREE.NoBlending;r.setRenderTarget(null);r.autoClear=true;f.render(r)}
if(r.getContext().isContextLost())throw new Error("context lost");window.__done=r.domElement.toDataURL('image/png');
}catch(e){console.error(e.stack||e);window.__done='fail '+(e.stack||e)}
