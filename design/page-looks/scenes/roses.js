export default ({scene,cam,K,night})=>{const {T,add,grp,mat,cyl,glow,area,sky,tube,box,lathe,land,lit}=K;
sky(scene,night?'#2a1838':'#b0607a',night?'#0a0510':'#3a1424',night?.9:.85);K.setCam(cam,27,[0,2.0,11],[0,1.72,0]);
const stone=mat(night?'#4a3b48':'#7a6069',{roughness:.9});
// gothic wall with a pointed opening
const arch=(p,w,h,k)=>{p.moveTo(-w,-1);p.lineTo(-w,h);p.quadraticCurveTo(-w*.96,h+k*.72,0,h+k);p.quadraticCurveTo(w*.96,h+k*.72,w,h);p.lineTo(w,-1);p.lineTo(-w,-1);return p};
const wall=new T.Shape();wall.moveTo(-6,-1);wall.lineTo(6,-1);wall.lineTo(6,7);wall.lineTo(-6,7);wall.lineTo(-6,-1);wall.holes.push(arch(new T.Path(),1.45,1.9,1.9));
add(scene,new T.ExtrudeGeometry(wall,{depth:.5,bevelEnabled:true,bevelSize:.1,bevelThickness:.12,bevelSegments:3,curveSegments:40}),mat(night?'#2c1c2b':'#553240',{roughness:.95}),[0,0,-1.3]);
const ring=(w,h,k,t,z)=>{const s=arch(new T.Shape(),w,h,k);s.holes.push(arch(new T.Path(),w-t,h,k-t*1.35));return add(scene,new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,curveSegments:40}),stone,[0,0,z])};
ring(1.66,1.9,2.16,.2,-.72);ring(1.36,1.9,1.78,.08,-1.0);
[-.68,.68].forEach(x=>{const s=arch(new T.Shape(),.66,1.35,1.0);s.holes.push(arch(new T.Path(),.59,1.35,.9));add(scene,new T.ExtrudeGeometry(s,{depth:.1,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,curveSegments:30}),stone,[x,0,-1])});
add(scene,new T.TorusGeometry(.42,.045,14,60),stone,[0,2.74,-.95]);for(let i=0;i<4;i++)add(scene,new T.TorusGeometry(.17,.03,10,40),stone,[Math.cos(i*Math.PI/2+.785)*.2,2.74+Math.sin(i*Math.PI/2+.785)*.2,-.95]);
const sk=land(night?{sky:['#120a2a','#3b1d52','#7c3560'],stars:150,sun:[860,300,74,'#ffe2c8'],disc:'#fff1dd',ridges:[[.66,60,'#4a2350','#2a1236',1.2,1],[.78,60,'#24102e','#12071a',1.6,1]]}:{sky:['#51214f','#b23f5f','#ffab7d','#ffd9a6'],sun:[860,470,80,'#ffd9a0'],ridges:[[.66,60,'#a4465f','#6b2a4c',1.2,1],[.78,60,'#57203e','#2b0f24',1.6,1]]});
add(scene,new T.PlaneGeometry(9,5.8),lit(sk,night?.9:1.1),[0,2.2,-4]);
add(scene,box(14,.5,3.6,.06),mat(night?'#3b2a36':'#6b4a55',{roughness:.6}),[0,-.27,.8]);
// candles with real wax
const candle=(x,h,z,r=.16)=>{const wax=mat('#f3e3d3',{roughness:.45,sheen:.4});const g=grp(scene,[x,0,z]);add(g,lathe([[0,.05],[r*1.02,.05],[r,.1],[r*.98,h*.5],[r*1.01,h-.05],[r*.92,h],[r*.6,h-.05],[0,h-.07]]),wax);[[.4,.32],[2.1,.5],[4.2,.24]].forEach(([a,l])=>add(g,tube([[Math.cos(a)*r*.93,h-.02,Math.sin(a)*r*.93],[Math.cos(a)*r*1.05,h-l*.5,Math.sin(a)*r*1.05],[Math.cos(a)*r*1.02,h-l,Math.sin(a)*r*1.02]],t=>.022+t*t*.02,20,10),wax));
add(g,cyl(r*1.9,r*1.5,.05),mat('#8a6a35',{metalness:1,roughness:.35}),[0,.03,0]);add(g,cyl(.012,.012,.13,8),mat('#1a1010'),[0,h,0]);
add(g,lathe([[0,0],[.055,.05],[.066,.11],[.045,.2],[.018,.3],[0,.37]]),glow('#ffb04a',night?26:17),[0,h+.05,0]);add(g,lathe([[0,0],[.025,.03],[.03,.08],[0,.16]]),glow('#fff4d0',30),[0,h+.06,.045]);
const l=new T.PointLight('#ff9a4a',night?7:3.5,0,2);l.position.set(0,h+.32,.62);g.add(l)};
candle(-2.75,2.05,.1,.19);candle(-2.15,1.4,.5,.16);candle(2.8,1.7,.2,.18);candle(2.2,2.3,-.1,.17);
// roses
const geo=K.roseGeo(9),red=(c)=>mat(c,{roughness:.6,side:T.DoubleSide,sheen:.9,sheenColor:new T.Color('#ff5a78'),sheenRoughness:.45});
const leafM=mat('#24502f',{roughness:.5,side:T.DoubleSide,clearcoat:.25}),lg=K.leafGeo(.8,.27,{bend:.55,fold:.35});
[[-3.35,.42,1.5,.86,-.5,'#9c0d2a'],[-2.35,.34,1.95,.76,-.2,'#c01535'],[-1.4,.24,2.2,.6,-.05,'#8a0a24'],[-.62,.14,2.35,.44,0,'#b81433'],[3.35,.42,1.5,.86,.5,'#a80f2d'],[2.36,.34,1.95,.74,.2,'#8f0b26'],[1.42,.24,2.2,.6,.05,'#c01535'],[.66,.14,2.35,.42,0,'#960c28']].forEach(([x,y,z,s,ry,c],i)=>{const g=grp(scene,[x,y,z],[.85,ry*1.1,-ry*.5]);add(g,geo,red(c),[0,-.3*s,0],[0,i*1.7,0],s*1.02);for(let k=0;k<4;k++)add(g,lg,leafM,[0,-.2*s,0],[1.25,k*1.57+i,0],s*1.5)});
if(night){area(scene,'#8f7bff',3,3,3,[1,5,-3],[0,1,1])}else area(scene,'#ffb08a',9,3,3,[2,5,-3],[0,1,1]);area(scene,night?'#ff9d7a':'#ffd9cc',night?3.2:6,6,3,[-2,5,8],[0,1,0]);};
