// The three flat Looks, drawn on a canvas: a pixel desktop, a photocopied eye, an engraved star chart.
const FLAT=(()=>{
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]};
const rnd=s=>()=>(s=(s*16807)%2147483647,(s-1)/2147483646);
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function desktop(night,xl=0,xr=0){const W=195,H=150,A=-Math.round(W*xl),Z=W+Math.round(W*xr),M=(a,n)=>((a%n)+n)%n,[c,x]=mk(Z-A,H),B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 const im=x.createImageData(Z-A,H),put=(i,j,p)=>{const k=(j*(Z-A)+i-A)*4;im.data[k]=p[0];im.data[k+1]=p[1];im.data[k+2]=p[2];im.data[k+3]=255};
 const dz=(pal,t,i,j)=>{const f=Math.max(0,Math.min(.9999,t))*(pal.length-1),n=Math.floor(f);return pal[f-n>(B[(j%4)*4+M(i,4)]+.5)/16?n+1:n]};
 const sky=(night?['#0b1038','#1b1f63','#3a2f86','#7a4aa0','#d0709c','#ffb08a']:['#2a6fc9','#4f9be0','#86c4ee','#c0e4f2','#fff0c4','#ffd08a']).map(hex),far=(night?['#5a3f8c','#33286b']:['#7fa9c9','#5b8bb0']).map(hex),mid=(night?['#3a2a70','#1d1a4d']:['#5aa07a','#33785a']).map(hex),near=(night?['#1f2a58','#0f1438']:['#8cc45a','#3f8a3c']).map(hex),sea=(night?['#d0709c','#5a3f8c','#241f5e']:['#c0e4f2','#5aa9d6','#2a6fc9']).map(hex),sun=hex(night?'#fff3d6':'#fffbe8');
 const r1=i=>66-14*Math.abs(Math.sin(i*.031+1))-7*Math.sin(i*.083)-3*Math.sin(i*.21),r2=i=>80-9*Math.sin(i*.024+4)-4*Math.sin(i*.07+1)-2*Math.sin(i*.19),r3=i=>118+9*Math.sin(i*.021+2.2)+3*Math.sin(i*.06);
 const cx=97,cy=night?53:56;
 for(let j=0;j<H;j++)for(let i=A;i<Z;i++){let p=dz(sky,j/84,i,j);const d=Math.hypot(i-cx,j-cy);if(d<12)p=sun;else if(d<24&&(B[(j%4)*4+M(i,4)]/16)>.35+(d-12)/14)p=dz(sky,Math.min(1,j/84+.35),i,j);if(night&&j<56&&M(i*7919+j*104729,487)===0)p=[255,255,255];
  if(!night){for(const [a,b,s] of [[34,56,.9],[176,52,.8],[-48,38,1.25],[-84,58,.7],[232,34,1.15],[272,56,.75]]){const u=(i-a)/s,v=(j-b)/s;if(v<4&&(Math.hypot(u,v)<7||Math.hypot(u+9,v-1)<5||Math.hypot(u-9,v-1)<5.500))p=v>1?hex('#d6ecf6'):[255,255,255]}}
  if(j>r1(i))p=dz(far,(j-r1(i))/26,i,j);if(j>r2(i))p=dz(mid,(j-r2(i))/16,i,j);if(j>88){p=dz(sea,(j-88)/34,i,j);const w=5+(j-88)*.5;if(Math.abs(i-cx+Math.sin(j*1.7)*2.5)<w&&(j*3+Math.floor(i/5))%4<2)p=sun}
  if(xl+xr&&!0){const t=(X,Y,k)=>{const u=Math.abs(i-X),v=Y-j;return v>=0&&v<k&&u<(k-v)*.42-(v%4)*.7+.6||v<0&&v>-3&&u<1};for(const [X,k] of [[-86,15],[-77,20],[-66,13],[-30,11],[238,17],[249,22],[259,14],[284,18]]){const Y=Math.round(r3(X))+1;if(t(X,Y-2,k))p=(M(i+j,3)&&i>=X?near[0]:near[1]).map(q=>q*.72)}
   for(const [X,Y] of [[215,104],[-52,108]]){const u=i-X,v=Y-j;if(v>=2&&v<13&&u>=1&&u<=(13-v)*.8)p=night?[255,214,170]:[255,255,255];if(v>=4&&v<11&&u<=-1&&u>=-(11-v)*.7)p=night?[214,150,170]:[235,244,250];if(v>=2&&v<14&&u===0)p=[90,60,50];if(v>=0&&v<2&&Math.abs(u)<6-(1-v))p=[197,56,74]}}
  if(j>r3(i))p=dz(near,(j-r3(i))/22,i,j);put(i,j,p)}
 x.putImageData(im,0,0);return c}
function icon(k){const [c,x]=mk(20,20),R=(f,...a)=>{x.fillStyle=f;x.fillRect(...a)},K='#101225';
 if(k==='Journal'){R(K,3,1,14,18);R('#c5384a',4,2,12,16);R('#8c1f35',4,2,3,16);R('#fff6dc',8,4,7,5);R('#c9b98f',9,5,5,1);R('#c9b98f',9,7,4,1);R('#ffd35a',12,2,2,9);R('#ffd35a',12,11,1,1)}
 if(k==='Letters'){R(K,1,4,18,13);R('#fff6dc',2,5,16,11);for(let i=0;i<8;i++){R('#d9a45a',2+i,5+i,1,1);R('#d9a45a',17-i,5+i,1,1)}R('#c5384a',8,10,4,4);R('#8c1f35',9,13,3,1);R('#ff8a94',8,10,2,1)}
 if(k==='Music'){R(K,6,2,12,4);R(K,6,2,2,13);R(K,16,2,2,11);R('#4f6be0',7,3,10,2);R(K,2,12,6,6);R(K,12,10,6,6);R('#4f6be0',3,13,4,4);R('#4f6be0',13,11,4,4);R('#a9bcff',3,13,2,1);R('#a9bcff',13,11,2,1)}
 if(k==='Photos'){R(K,1,3,18,14);R('#fff',2,4,16,12);R('#7fc4ee',3,5,14,10);R('#ffe27a',12,6,3,3);for(let i=0;i<6;i++)R('#3f9a56',3+i,14-Math.min(i,5-i)*2,1,15-(14-Math.min(i,5-i)*2));for(let i=0;i<9;i++)R('#2c7a45',8+i,14-Math.min(i,8-i),1,1+Math.min(i,8-i))}
 return c.toDataURL()}
function torn(x,w,y0,amp,seed,up){const r=rnd(seed);const p=[];let a=0;for(let i=0;i<=w;i+=5){a=a*.86+(r()-.5)*amp;p.push([i,y0+a+(r()-.5)*2.2])}return p}
function eye(night,xl=0,xr=0,pin){const W=1170,H=900;if(xl+xr){const V=Math.round(W*(1+xl+xr)),[C,X]=mk(V,H),L=W*xl;X.drawImage(one(night,V,L,false,pin),0,0);return C}return one(night,W,0,true)}
function one(night,W,L,single,pin){const H=900,[c,x]=mk(W,H),r=rnd(7);const pk=night?'#d81e6b':'#ff3f86',pa=night?'#16161a':'#efeee9',ik=night?'#f4f2ec':'#121214',wh=night?'#26262c':'#fff';
 x.fillStyle=pk;x.fillRect(0,0,W,H);
 // copier grain
 for(let i=0;i<5200*W/1170;i++){x.globalAlpha=r()*.12;x.fillStyle=i%2?'#000':'#fff';x.fillRect(r()*W,r()*H*.8,1+r()*2.4,1+r()*2.4)}x.globalAlpha=1;
 const sheet=(y,amp,s,fill,edge)=>{const p=torn(x,W,y,amp,s);x.save();x.shadowColor='#0006';x.shadowBlur=26;x.shadowOffsetY=-6;const go=d=>{x.beginPath();x.moveTo(0,H);p.forEach(([a,b],i)=>x.lineTo(a,b+d+(d?Math.sin(i*1.9)*2.500:0)));x.lineTo(W,H);x.closePath()};go(0);x.fillStyle=edge;x.fill();x.restore();go(9);x.fillStyle=fill;x.fill()};
 // the eye, shaded in grey, then turned into halftone dots
 const draw=(FW,ox)=>{x.save();x.translate(ox,0);const W=FW;
 const cx=585,cy=372,ew=410,[g,q]=mk(W,H);q.fillStyle='#fff';q.fillRect(0,0,W,H);
 const al=(k,m=1)=>{k.beginPath();k.moveTo(cx-ew*m,cy+34);k.bezierCurveTo(cx-ew*.62*m,cy-196*m,cx+ew*.42*m,cy-250*m,cx+ew*m,cy-8);k.bezierCurveTo(cx+ew*.5*m,cy+176*m,cx-ew*.48*m,cy+190*m,cx-ew*m,cy+34);k.closePath()};
 q.save();al(q);q.clip();let G=q.createRadialGradient(cx-20,cy+20,90,cx,cy,ew);G.addColorStop(0,'#fff');G.addColorStop(.55,'#f1f1f1');G.addColorStop(1,'#8b8b8b');q.fillStyle=G;q.fillRect(0,0,W,H);
 const R=158,iy=cy-12;G=q.createRadialGradient(cx,iy,30,cx,iy,R);G.addColorStop(0,'#3a3a3a');G.addColorStop(.42,'#a5a5a5');G.addColorStop(.8,'#8a8a8a');G.addColorStop(1,'#111');q.fillStyle=G;q.beginPath();q.arc(cx,iy,R,0,7);q.fill();
 for(let i=0;i<230;i++){const a=i/230*6.283,l=.52+r()*.42;q.strokeStyle=r()>.5?'#fff':'#222';q.globalAlpha=.25+r()*.35;q.lineWidth=1.5+r()*3;q.beginPath();q.moveTo(cx+Math.cos(a)*R*.42,iy+Math.sin(a)*R*.42);q.lineTo(cx+Math.cos(a+.05)*R*l,iy+Math.sin(a+.05)*R*l);q.stroke()}q.globalAlpha=1;q.fillStyle='#000';q.beginPath();q.arc(cx,iy,66,0,7);q.fill();
 G=q.createLinearGradient(0,cy-210,0,cy-40);G.addColorStop(0,'#000c');G.addColorStop(1,'#0000');q.fillStyle=G;q.fillRect(0,0,W,cy-40);q.fillStyle='#fff';q.beginPath();q.ellipse(cx+50,iy-56,27,34,.5,0,7);q.fill();q.beginPath();q.arc(cx-44,iy+58,12,0,7);q.fill();q.restore();
 const D=q.getImageData(0,0,W,H).data;x.save();al(x);x.fillStyle=night?'#efece4':'#fff';x.fill();x.clip();x.fillStyle='#121214';const S=9.500,co=Math.cos(.4),si=Math.sin(.4);for(let a=-120;a<150;a++)for(let b=-120;b<150;b++){const X=(a*co-b*si)*S+W/2,Y=(a*si+b*co)*S+H/2;if(X<100||Y<100||X>W-100||Y>H-200)continue;const v=1-D[((Y|0)*W+(X|0))*4]/255;if(v<.03)continue;x.beginPath();x.arc(X,Y,Math.sqrt(v)*S*.68,0,7);x.fill()}x.restore();
 // lids and lashes: tapered strokes that start on the lid
 const bz=t=>{const u=1-t,P=[[cx-ew,cy+34],[cx-ew*.62,cy-196],[cx+ew*.42,cy-250],[cx+ew,cy-8]];const f=k=>u*u*u*P[0][k]+3*u*u*t*P[1][k]+3*u*t*t*P[2][k]+t*t*t*P[3][k];return [f(0),f(1)]};
 x.fillStyle='#121214';const stroke=(pts,w)=>{const L=[],Q=[];pts.forEach((p,i)=>{const n=pts[Math.min(i+1,pts.length-1)],m=pts[Math.max(i-1,0)],a=Math.atan2(n[1]-m[1],n[0]-m[0])+1.571,k=w(i/(pts.length-1));L.push([p[0]+Math.cos(a)*k,p[1]+Math.sin(a)*k]);Q.unshift([p[0]-Math.cos(a)*k,p[1]-Math.sin(a)*k])});x.beginPath();L.concat(Q).forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.fill()};
 stroke(Array.from({length:60},(_,i)=>bz(i/59)),t=>5+13*Math.sin(Math.PI*Math.pow(t,1.15)));
 const lo=t=>{const u=1-t,P=[[cx+ew,cy-8],[cx+ew*.5,cy+176],[cx-ew*.48,cy+190],[cx-ew,cy+34]];const f=k=>u*u*u*P[0][k]+3*u*u*t*P[1][k]+3*u*t*t*P[2][k]+t*t*t*P[3][k];return [f(0),f(1)]};stroke(Array.from({length:60},(_,i)=>lo(i/59)),t=>2.500+3*Math.sin(Math.PI*t));
 for(let i=0;i<13;i++){const t=.1+i*.066,p=bz(t),d=bz(t+.01),a=Math.atan2(d[1]-p[1],d[0]-p[0])-1.571+(t-.46)*.95,l=92+44*Math.sin(Math.PI*t)+(i%2?0:18);stroke(Array.from({length:14},(_,k)=>{const s=k/13,b=a+(t-.42)*.75*s;return [p[0]+Math.cos(b)*l*s,p[1]+Math.sin(b)*l*s]}),s=>8.500*(1-s)+.6)}
 for(let i=0;i<9;i++){const t=.16+i*.082,p=lo(t),a=1.571-(t-.5)*1.5*-1;stroke(Array.from({length:8},(_,k)=>[p[0]+Math.cos(a)*44*k/7,p[1]+Math.sin(a)*44*k/7]),s=>4.500*(1-s)+.4)}
 x.restore()};draw(1170,L);if(!single)cutouts(x,L,night,pin);
 sheet(606,9,11,wh,night?'#4a4a52':'#fff');sheet(662,8,23,'#121214','#fff');
 return c}
// Things cut out of magazines, run through the copier and stuck down: shaded in grey, then turned into dots like the eye.
function cutouts(x,L,night,pin){const at={daisy:[-812,238,.12],tape:[-300,214,-.1],star:[-654,494,-.2],pin:[-292,492,.05]};const wh=night?'#efece4':'#fff',ink='#121214';
 const put=([X,Y,rot],sc,sil,shade,lines,edge=15)=>{const S=640,[c,q]=mk(S,S);q.fillStyle='#fff';q.fillRect(0,0,S,S);q.translate(S/2,S/2);q.save();sil(q);q.clip();shade(q);q.restore();const D=q.getImageData(0,0,S,S).data;
  x.save();x.translate(L+X,Y);x.rotate(rot);x.scale(sc,sc);x.lineJoin=x.lineCap='round';
  // the scissors leave a little white all round; the paper lies flat, so its shadow is short
  x.save();x.shadowColor='#0007';x.shadowBlur=12;x.shadowOffsetY=6;x.shadowOffsetX=2;sil(x);x.lineWidth=edge*2;x.strokeStyle=wh;x.fillStyle=wh;x.stroke();x.fill();x.shadowColor='#0000';x.stroke();x.fill();x.restore();
  x.save();sil(x);x.clip();x.fillStyle=ink;const G=5.6/sc,co=Math.cos(.4-rot),si=Math.sin(.4-rot),n=Math.ceil(S/G);for(let a=-n;a<n;a++)for(let b=-n;b<n;b++){const u=(a*co-b*si)*G,v=(a*si+b*co)*G,i=u+S/2|0,j=v+S/2|0;if(i<0||j<0||i>=S||j>=S)continue;const k=1-D[(j*S+i)*4]/255;if(k<.03)continue;x.beginPath();x.arc(u,v,Math.sqrt(k)*G*.7,0,7);x.fill()}x.restore();
  x.strokeStyle=ink;x.lineWidth=5;sil(x);x.stroke();lines?.(x);x.restore()};
 const rr=(k,X,Y,W,H,R)=>{k.beginPath();k.roundRect(X,Y,W,H,R)};
 const lin=(q,a,b,A,B,st)=>{const g=q.createLinearGradient(a,b,A,B);st.forEach((h,i)=>g.addColorStop(i/(st.length-1),h));return g};
 // a cassette
 put(at.tape,1.2,k=>rr(k,-190,-120,380,240,20),q=>{q.fillStyle=lin(q,0,-120,60,120,['#3c3c3c','#1b1b1b']);q.fillRect(-190,-120,380,240);
  rr(q,-162,-96,324,142,12);q.fillStyle='#f6f6f6';q.fill();q.fillStyle='#c9c9c9';q.fillRect(-162,-52,324,12);q.fillRect(-162,-32,324,5);
  rr(q,-104,-20,208,58,29);q.fillStyle='#111';q.fill();rr(q,-38,-9,76,36,5);q.fillStyle=lin(q,-38,0,38,0,['#8d8d8d','#e2e2e2','#777']);q.fill();
  [-70,70].forEach(X=>{q.fillStyle='#fff';q.beginPath();q.arc(X,9,21,0,7);q.fill();q.fillStyle='#111';q.beginPath();q.arc(X,9,12,0,7);q.fill();q.strokeStyle='#fff';q.lineWidth=5;for(let i=0;i<6;i++){const a=i*Math.PI/3+.3;q.beginPath();q.moveTo(X+Math.cos(a)*20,9+Math.sin(a)*20);q.lineTo(X+Math.cos(a)*10,9+Math.sin(a)*10);q.stroke()}});
  q.beginPath();q.moveTo(-122,120);q.lineTo(-104,66);q.lineTo(104,66);q.lineTo(122,120);q.closePath();q.fillStyle='#555';q.fill();q.strokeStyle='#0a0a0a';q.lineWidth=4;q.stroke();[-66,66].forEach(X=>{q.fillStyle='#0a0a0a';q.beginPath();q.arc(X,98,9,0,7);q.fill()});[[-172,-102],[172,-102],[-172,102],[172,102]].forEach(([a,b])=>{q.fillStyle='#d5d5d5';q.beginPath();q.arc(a,b,7,0,7);q.fill()})},k=>{k.strokeStyle=ink;k.fillStyle=ink;k.lineWidth=4;rr(k,-162,-96,324,142,12);k.stroke();rr(k,-104,-20,208,58,29);k.stroke();k.lineWidth=2.4;[-70,-50].forEach(Y=>{k.beginPath();k.moveTo(-162,Y+18);k.lineTo(162,Y+18);k.stroke()});
   k.lineWidth=5;k.beginPath();k.moveTo(-140,-70);k.bezierCurveTo(-104,-92,-84,-58,-52,-74);k.bezierCurveTo(-18,-90,0,-60,34,-74);k.bezierCurveTo(50,-80,62,-70,74,-73);k.stroke();
   [-70,70].forEach(X=>{k.fillStyle=wh;k.beginPath();k.arc(X,9,21,0,7);k.fill();k.lineWidth=3.5;k.stroke();k.fillStyle=ink;k.beginPath();k.arc(X,9,11.5,0,7);k.fill();k.strokeStyle=wh;k.lineWidth=5;for(let i=0;i<6;i++){const a=i*Math.PI/3+.3;k.beginPath();k.moveTo(X+Math.cos(a)*15,9+Math.sin(a)*15);k.lineTo(X+Math.cos(a)*7,9+Math.sin(a)*7);k.stroke()}k.strokeStyle=ink});
   k.fillStyle=wh;[[-172,-102],[172,-102],[-172,102],[172,102]].forEach(([a,b])=>{k.beginPath();k.arc(a,b,7,0,7);k.fill();k.lineWidth=2.5;k.beginPath();k.moveTo(a-4,b-3);k.lineTo(a+4,b+3);k.stroke()});
   k.strokeStyle=wh;k.lineWidth=2.4;k.beginPath();k.moveTo(-120,117);k.lineTo(-103,66);k.lineTo(103,66);k.lineTo(120,117);k.stroke();k.fillStyle=wh;[-66,66].forEach(X=>{k.beginPath();k.arc(X,97,8,0,7);k.stroke()});[-24,24].forEach(X=>k.fillRect(X-6,92,12,10))});
 // a daisy
 const pet=k=>{k.beginPath();for(let i=0;i<=360;i+=2){const a=i*Math.PI/180,R=118+62*Math.pow(Math.abs(Math.cos(a*6.5)),.62);k[i?'lineTo':'moveTo'](Math.cos(a)*R,Math.sin(a)*R)}k.closePath()};
 put(at.daisy,1.1,pet,q=>{q.fillStyle='#fff';q.fillRect(-300,-300,600,600);for(let i=0;i<13;i++){const a=(i*2)*Math.PI/13;q.save();q.rotate(a);q.fillStyle=lin(q,50,0,180,0,['#555','#dcdcdc','#ffffff','#f1f1f1']);q.beginPath();q.moveTo(30,0);q.bezierCurveTo(80,-46,168,-44,184,0);q.bezierCurveTo(168,44,80,46,30,0);q.fill();q.strokeStyle='#4a4a4a';q.lineWidth=3;q.stroke();q.strokeStyle='#bbb';q.lineWidth=2;[-9,9].forEach(d=>{q.beginPath();q.moveTo(66,d*.6);q.quadraticCurveTo(120,d*1.5,158,d);q.stroke()});q.restore()}
  const g=q.createRadialGradient(-16,-18,6,0,0,62);g.addColorStop(0,'#9a9a9a');g.addColorStop(.6,'#5a5a5a');g.addColorStop(1,'#111');q.fillStyle=g;q.beginPath();q.arc(0,0,60,0,7);q.fill();for(let i=0;i<70;i++){const a=i*2.4,d=6.6*Math.sqrt(i);q.fillStyle=i%2?'#d8d8d8':'#1a1a1a';q.beginPath();q.arc(Math.cos(a)*d,Math.sin(a)*d,3,0,7);q.fill()}},k=>{k.strokeStyle=ink;k.fillStyle=ink;for(let i=0;i<13;i++){k.save();k.rotate(i*2*Math.PI/13+Math.PI/13);k.lineWidth=3.4;k.beginPath();k.moveTo(56,0);k.lineTo(120,0);k.stroke();k.restore();k.save();k.rotate(i*2*Math.PI/13);k.lineWidth=2;[-10,0,10].forEach(d=>{k.beginPath();k.moveTo(64,d*.5);k.quadraticCurveTo(100,d*1.3,d?138:150,d*.9);k.stroke()});k.restore()}k.lineWidth=4;k.beginPath();k.arc(0,0,58,0,7);k.stroke()});
 // a star and a bolt
 const star=k=>{k.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,R=i%2?46:104;k[i?'lineTo':'moveTo'](Math.cos(a)*R,Math.sin(a)*R)}k.closePath()};
 put(at.star,.66,star,q=>{q.fillStyle=lin(q,-70,-90,70,100,['#ffffff','#b5b5b5','#2a2a2a']);q.fillRect(-120,-120,240,240)},null,14);
 // the safety pin (scenes/pin.js), really pushed through: its sharp side goes under the paper and comes back up
 {const [X,Y,rot]=at.pin,w=432,h=w*pin.height/pin.width,K=3,[c,q]=mk(w*K,Math.round(h*K));q.drawImage(pin,0,0,w*K,h*K);
  const a=.24,b=.56,mid=h*.62;q.globalCompositeOperation='destination-out';q.fillStyle='#000';q.fillRect(a*w*K,mid*K,(b-a)*w*K,h*K);q.globalCompositeOperation='source-over';
  const im=q.getImageData(0,0,c.width,c.height),d=im.data,on=[255,254,250],ofn=night?[239,236,228]:[255,255,255];
  for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){const k=(j*c.width+i)*4;if(!d[k+3])continue;const g=Math.max(0,Math.min(1,(d[k]/255-.6)*2.5+.5)),u=i*.92+j*.39,v=j*.92-i*.39,G=4.6*K,t=.5+.24*(Math.cos(u*6.283/G)+Math.cos(v*6.283/G)),lit=g>.04+t*.92;d[k]=lit?ofn[0]:18;d[k+1]=lit?ofn[1]:18;d[k+2]=lit?ofn[2]:20}
  q.putImageData(im,0,0);
  x.save();x.translate(L+X,Y);x.rotate(rot);x.translate(-w/2,-h/2);
  // the paper rides up a little over the wire
  const ya=mid+h*.17;x.save();x.lineCap='round';[['#ffffff40',-4,6,5],['#0000002e',7,7,5]].forEach(([c,dy,lw,bl])=>{x.filter=`blur(${bl}px)`;x.strokeStyle=c;x.lineWidth=lw;x.beginPath();x.moveTo(a*w+12,ya+dy);x.lineTo(b*w-12,ya+dy);x.stroke()});x.restore();
  // ink all round it, then the pin with its short shadow
  const [o,oq]=mk(c.width+24,c.height+24);for(let i=0;i<16;i++)oq.drawImage(c,12+Math.cos(i*.3927)*7,12+Math.sin(i*.3927)*7);oq.globalCompositeOperation='source-in';oq.fillStyle='#121214';oq.fillRect(0,0,o.width,o.height);
  x.save();x.shadowColor='#0008';x.shadowBlur=9;x.shadowOffsetX=3;x.shadowOffsetY=9;x.drawImage(o,-12/K,-12/K,o.width/K,o.height/K);x.restore();x.drawImage(o,-12/K,-12/K,o.width/K,o.height/K);x.drawImage(c,0,0,w,h);
  // the two holes it goes through
  [[a,1],[b,-1]].forEach(([p,s])=>{x.fillStyle='#121214';x.beginPath();x.ellipse(p*w+s*1.5,ya,3.4,8.5,0,0,7);x.fill();x.strokeStyle='#121214';x.lineWidth=1.6;x.lineCap='round';[-.6,.7].forEach(t=>{x.beginPath();x.moveTo(p*w+s*4.5,ya+t*7);x.lineTo(p*w+s*9.5,ya+t*13);x.stroke()})});x.restore()}
}
function atlas(night,xl=0,xr=0){const W=1170,H=900,VL=-Math.round(W*xl),VR=W+Math.round(W*xr),wide=xl+xr>0,[c,x]=mk(VR-VL,H),r=rnd(21);x.translate(-VL,0);const line=night?'#f6ead6':'#223064',ac=night?'#ff9f8a':'#c8472f',cx=585,cy=420,Rg=372;
 let g=x.createLinearGradient(0,0,0,H);(night?['#0c1140','#1a2160','#222a6e']:['#f3e6c6','#f7edd6','#f5ead0']).forEach((k,i)=>g.addColorStop(i/2,k));x.fillStyle=g;x.fillRect(VL,0,VR-VL,H);
 x.save();x.beginPath();x.arc(cx,cy,Rg,0,7);g=x.createRadialGradient(cx,cy,40,cx,cy,Rg);(night?['#3b459c','#1c2468']:['#fffaf0','#efdfba']).forEach((k,i)=>g.addColorStop(i,k));x.fillStyle=g;x.fill();x.clip();
 // milky way
 x.translate(cx,cy);x.rotate(-.62);x.filter='blur(34px)';for(let i=0;i<90;i++){x.globalAlpha=night?.05:.06;x.fillStyle=night?(i%3?'#b9b4ff':'#ffc2c8'):'#6b86c4';x.beginPath();x.ellipse((r()-.5)*900,(r()-.5)*120,60+r()*90,18+r()*36,0,0,7);x.fill()}x.filter='none';for(let i=0;i<900;i++){const a=(r()-.5)*800,b=(r()+r()+r()-1.5)*120;x.globalAlpha=.15+r()*.6;x.fillStyle=line;x.beginPath();x.arc(a,b,.5+r()*1.2,0,7);x.fill()}x.restore();x.globalAlpha=1;
 const circ=(R,w,a=1)=>{x.globalAlpha=a;x.lineWidth=w;x.strokeStyle=line;x.beginPath();x.arc(cx,cy,R,0,7);x.stroke();x.globalAlpha=1};circ(Rg,3);circ(Rg-9,1);circ(Rg-38,1.4);circ(250,1,.35);circ(165,1,.35);circ(82,1,.35);
 for(let i=0;i<360;i++){const a=i*Math.PI/180,l=i%30==0?29:i%10==0?20:i%5==0?14:8;x.globalAlpha=.9;x.lineWidth=i%10?1:1.8;x.beginPath();x.moveTo(cx+Math.cos(a)*(Rg-9),cy+Math.sin(a)*(Rg-9));x.lineTo(cx+Math.cos(a)*(Rg-9-l),cy+Math.sin(a)*(Rg-9-l));x.stroke()}x.globalAlpha=1;
 const RN=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];x.font='26px "IM Fell English SC",Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle=line;for(let i=0;i<12;i++){const a=i*Math.PI/6-Math.PI/2+Math.PI/12;x.save();x.translate(cx+Math.cos(a)*(Rg+26),cy+Math.sin(a)*(Rg+26));x.rotate(a+Math.PI/2);x.fillText(RN[i],0,0);x.restore()}
 x.globalAlpha=.26;x.lineWidth=1;for(let i=0;i<12;i++){const a=i*Math.PI/6;x.beginPath();x.moveTo(cx+Math.cos(a)*82,cy+Math.sin(a)*82);x.lineTo(cx+Math.cos(a)*(Rg-38),cy+Math.sin(a)*(Rg-38));x.stroke()}x.globalAlpha=1;
 x.strokeStyle=ac;x.lineWidth=2.2;x.setLineDash([12,9]);x.beginPath();x.ellipse(cx,cy+30,Rg-40,150,-.32,Math.PI*1.02,Math.PI*1.98);x.stroke();x.setLineDash([]);
 const star=(X,Y,s,k=line)=>{const G=x.createRadialGradient(X,Y,0,X,Y,s*4.2);G.addColorStop(0,night?'#fff8e6aa':'#c8472f33');G.addColorStop(1,'#0000');x.fillStyle=G;x.beginPath();x.arc(X,Y,s*4.2,0,7);x.fill();x.fillStyle=k;x.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8-Math.PI/2,R=i%2?s*.42:i%4?s*1.0:s*2.1;x[i?'lineTo':'moveTo'](X+Math.cos(a)*R,Y+Math.sin(a)*R)}x.fill()};
 // small neighbours
 [[[300,300],[352,262],[398,292],[372,346]],[[800,560],[856,540],[880,590],[838,632],[800,560]],[[330,560],[372,600],[430,588]],[[770,214],[822,240],[846,300]]].forEach(P=>{x.globalAlpha=.5;x.strokeStyle=line;x.lineWidth=1.3;x.beginPath();P.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.stroke();x.globalAlpha=.85;P.forEach(p=>star(p[0],p[1],3.600));x.globalAlpha=1});
 // the pen: mirrored exactly down its own centre line
 x.save();x.translate(cx+22,cy-14);x.rotate(.56);const half=[[0,232],[26,166],[50,104],[52,70],[34,28]],barrel=[[30,16],[40,-20],[44,-120],[42,-196],[26,-238]],end=[0,-250];const outline=(L,close)=>{x.beginPath();L.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));close&&x.closePath()},mir=L=>L.map(([a,b])=>[-a,b]).reverse();
 const nib=[...half,...mir(half)],bar=[...barrel,end,...mir(barrel)];
 x.fillStyle=ac;x.globalAlpha=night?.2:.14;outline(nib,1);x.fill();outline(bar,1);x.fill();x.globalAlpha=1;x.strokeStyle=line;x.lineJoin='round';x.lineWidth=3;outline(nib,1);x.stroke();outline(bar,1);x.stroke();x.lineWidth=1.8;x.beginPath();x.moveTo(0,222);x.lineTo(0,100);x.stroke();x.beginPath();x.arc(0,88,12,0,7);x.stroke();
 x.globalAlpha=.75;x.lineWidth=1.3;[[34,14],[-150,43],[-162,43]].forEach(([y,w],i)=>{const Y=i?y:14,Wd=i?w:31;x.beginPath();x.ellipse(0,Y,Wd,5,0,0,Math.PI);x.stroke()});for(let i=-5;i<=5;i++){x.globalAlpha=.3;x.beginPath();x.moveTo(i*7,-30);x.lineTo(i*7.200,-140);x.stroke()}x.globalAlpha=1;
 const S=[[0,232,11],[50,104,6],[-50,104,6],[34,28,5],[-34,28,5],[0,88,5],[44,-120,5.500],[-44,-120,5.500],[26,-238,5],[-26,-238,5],[0,-250,8]];const m=x.getTransform();x.restore();S.forEach(([a,b,s])=>{const p=new DOMPoint(a,b).matrixTransform(m);star(p.x+VL,p.y,s)});
 x.fillStyle=line;x.font='italic 42px "IM Fell English",Georgia,serif';x.fillText('The Pen',388,430);x.lineWidth=1.3;x.strokeStyle=line;x.beginPath();x.moveTo(462,434);x.quadraticCurveTo(520,440,560,418);x.stroke();
 for(let i=0;i<(wide?420:130);i++){const X=wide?VL+r()*(VR-VL):r()*W,Y=r()*H;if(Math.hypot(X-cx,Y-cy)<Rg+46)continue;x.globalAlpha=.25+r()*.6;x.fillStyle=line;x.beginPath();x.arc(X,Y,.8+r()*1.9,0,7);x.fill()}x.globalAlpha=1;
 if(wide){
 // the rest of the sheet: a faint grid of hours, and constellations a writer might look for
 x.save();x.beginPath();x.rect(VL,0,VR-VL,H);x.arc(cx,cy,Rg+52,0,7,true);x.clip('evenodd');x.strokeStyle=line;x.lineWidth=1;x.globalAlpha=.2;[560,720,900,1100,1320].forEach(R=>{x.beginPath();x.arc(cx,cy,R,0,7);x.stroke()});for(let i=0;i<36;i++){const a=i*Math.PI/18;x.beginPath();x.moveTo(cx+Math.cos(a)*470,cy+Math.sin(a)*470);x.lineTo(cx+Math.cos(a)*1500,cy+Math.sin(a)*1500);x.stroke()}
 x.globalAlpha=.8;x.strokeStyle=ac;x.lineWidth=2;x.setLineDash([12,9]);x.beginPath();x.moveTo(VL,620);x.bezierCurveTo(VL+260,440,60,330,cx-Rg,470);x.stroke();x.beginPath();x.moveTo(cx+Rg,330);x.bezierCurveTo(W+20,250,VR-300,420,VR,300);x.stroke();x.setLineDash([]);x.restore();
 const con=(ox,oy,k,lines,name,nx,ny)=>{const P=([a,b])=>[ox+a*k,oy+b*k];x.globalAlpha=.62;x.strokeStyle=line;x.lineWidth=1.6;lines.forEach(L=>{x.beginPath();L.forEach((p,i)=>i?x.lineTo(...P(p)):x.moveTo(...P(p)));x.stroke()});x.globalAlpha=1;const seen={};lines.flat().forEach((p,i)=>{const id=p.join();if(seen[id])return;seen[id]=1;const q=P(p);star(q[0],q[1],[7,4.6,5.6,4.2,6.2][i%5])});x.fillStyle=line;x.font='italic 34px "IM Fell English",Georgia,serif';x.textAlign='center';x.fillText(name,ox+nx*k,oy+ny*k)};
 con(-420,150,1,[[[0,0],[230,-18],[246,132],[14,152],[0,0]],[[0,0],[126,84],[230,-18]]],'The Letter',128,206);
 con(-330,520,1,[[[20,0],[34,112],[142,112],[158,0],[20,0]],[[158,22],[206,30],[200,84],[148,82]],[[62,-34],[72,-66]],[[108,-34],[118,-66]]],'The Teacup',92,164);
 con(1330,440,1,[[[0,60],[18,10],[58,-8],[72,-62],[96,-22],[138,-22],[160,-62],[168,0],[156,46],[100,66],[58,-8]],[[156,46],[196,120],[180,190],[90,196],[100,66]],[[180,190],[250,176],[262,116]]],'The Cat',150,250);
 con(1340,90,1,[[[44,0],[88,30],[88,78],[44,106],[0,78],[0,30],[44,0]],[[88,54],[262,54]],[[222,54],[222,96]],[[262,54],[262,104]]],'The Key',150,166);
 }
 // moon phases in the corners
 [[84,96,.0],[1086,96,1]].forEach(([X,Y,k])=>{x.fillStyle=k?ac:line;x.beginPath();x.arc(X,Y,40,0,7);x.fill();if(!k){x.fillStyle=night?'#0f1548':'#f4e8ca';x.beginPath();x.arc(X+17,Y-6,36,0,7);x.fill()}else{x.strokeStyle=ac;x.lineWidth=3;for(let i=0;i<16;i++){const a=i*Math.PI/8;x.beginPath();x.moveTo(X+Math.cos(a)*48,Y+Math.sin(a)*48);x.lineTo(X+Math.cos(a)*(i%2?58:68),Y+Math.sin(a)*(i%2?58:68));x.stroke()}}});
 return c}
const tear=seed=>{const r=rnd(seed),p=[],n=46;for(let i=0;i<=n;i++)p.push(`${(i/n*100).toFixed(1)}% ${(r()*4).toFixed(1)}px`);for(let i=1;i<9;i++)p.push(`calc(100% - ${(r()*4).toFixed(1)}px) ${i/9*100}%`);for(let i=n;i>=0;i--)p.push(`${(i/n*100).toFixed(1)}% calc(100% - ${(r()*4).toFixed(1)}px)`);for(let i=8;i>0;i--)p.push(`${(r()*4).toFixed(1)}px ${i/9*100}%`);return `polygon(${p.join(',')})`};
return {desktop,eye,atlas,icon,tear}})();
