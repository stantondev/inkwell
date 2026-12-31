// The drawer labels and the card stand empty here: the page letters them with the
// writer's own name (apps/web/src/app/[username]/looks/drawer-labels.tsx).
export default ({scene,cam,K,night,wide})=>{const {T,add,grp,mat,cyl,area,sky,box,tex,lathe,wood,tube}=K;
sky(scene,night?'#4a2c18':'#fff0d8',night?'#120a05':'#8a6038',night?1.1:1.05);K.setCam(cam,24,[-1.0,.9,14.2],[0,-.16,0]);
const W=[wood('#b5733a','#5e2f10',1024,512,3),wood('#bd7b40','#633312',1024,512,8),wood('#ad6a34','#572a0e',1024,512,15)];const wm=i=>mat(night?'#c99':'#fff',{map:W[i%3],roughness:.38,clearcoat:.5,clearcoatRoughness:.25});
const dark=mat('#5a2f14',{map:wood('#7a4420','#3a1a08',1024,1024,5),roughness:.45});add(scene,box(wide?30:16,12,.3),mat('#2a1408'),[0,0,-1.6]);
const br=mat('#cf9a3c',{metalness:1,roughness:.26});const names=['Sa – Se','Sh – So','Sp – Sy','Ta – Th','Ti – Ty','U – Ve','Vi – Wa','We – Wo','X – Z'];
const X=[-2.24,0,2.24],Y=[1.62,.12,-1.38],MORE=wide?[-8.96,-6.72,-4.48,4.48,6.72]:[];
for(let i=wide?-3:0;i<(wide?9:6);i++)add(scene,box(.16,9,1.7,.03),dark,[-5.6+i*2.24,0,-.75]);for(let i=0;i<5;i++)add(scene,box(wide?24:10,.14,1.7,.03),dark,[0,2.37-i*1.5+.0,-.75]);
[...names,...MORE.flatMap(()=>Y)].forEach((n,i)=>{const e=i-9,x=e<0?X[i%3]:MORE[e/3|0],y=e<0?Y[i/3|0]:Y[e%3],open=i===5,z=open?1.9:0;const g=grp(scene,[x,y,z]);
 add(g,box(2.02,1.3,.18,.045),wm(i));add(g,box(1.76,1.05,.03,.03),wm(i+1),[0,0,.095]);
 const L=tex(640,200,(c,w,h)=>{c.fillStyle='#fbf1d4';c.fillRect(0,0,w,h);});
 add(g,box(1.02,.36,.02,.01),mat('#fff',{map:null,color:'#fbf1d4'}),[0,.2,.12]);add(g,new T.PlaneGeometry(.98,.31),mat('#fff',{map:L,roughness:.8}),[0,.2,.134]);
 [[0,.39,1.14,.07],[0,.01,1.14,.07]].forEach(([a,b,w,h])=>add(g,box(w,h,.06,.02),br,[a,b,.14]));[-.545,.545].forEach(a=>add(g,box(.07,.42,.06,.02),br,[a,.2,.14]));[[-.545,.39],[.545,.39],[-.545,.01],[.545,.01]].forEach(([a,b])=>add(g,K.sph(.022,12),mat('#8a6424',{metalness:1,roughness:.4}),[a,b,.178]));
 // cup pull: a quarter shell
 const q=new T.SphereGeometry(.27,40,24,0,Math.PI,0,Math.PI/2);add(g,q,mat('#cf9a3c',{metalness:1,roughness:.26,side:T.DoubleSide}),[0,-.36,.1],[0,0,0],[1,.72,.75]);add(g,box(.64,.05,.03,.012),br,[0,-.355,.11]);
 if(open){[-.96,.96].forEach(a=>add(g,box(.1,1.0,2.0,.02),wm(2),[a,-.12,-1.05]));add(g,box(1.9,.08,2,.02),wm(1),[0,-.58,-1.05]);const r=K.rnd(6);
  for(let k=0;k<34;k++){const zz=-.22-k*.052;add(g,box(1.72,1.1+r()*.03,.018,.004),mat(['#fbf1d4','#f5e6bd','#fdf6e0'][k%3],{roughness:.9}),[(r()-.5)*.03,.03+r()*.02,zz],[-.12-r()*.03,0,(r()-.5)*.012])}
  const T1=tex(1024,640,(c,w,h)=>{c.fillStyle='#fffaf0';c.fillRect(0,0,w,h);c.strokeStyle='#b9d0d8';c.lineWidth=3;for(let y=190;y<h;y+=62){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}c.strokeStyle='#d8685e';c.beginPath();c.moveTo(130,0);c.lineTo(130,h);c.stroke();});
  add(g,box(1.74,1.09,.02,.006),mat('#fffaf0'),[0,.62,-.75],[-.1,0,.02]);add(g,new T.PlaneGeometry(1.74,1.09),mat('#fff',{map:T1,roughness:.85}),[0,.62,-.737],[-.1,0,.02]);add(g,box(.5,.17,.03,.03),mat('#c23a2e',{roughness:.6}),[.5,1.2,-.8],[-.1,0,.02])}});
area(scene,night?'#ffb45e':'#fff2dc',night?46:19,3,3,night?[1.5,2.2,9]:[-6,7,8]);area(scene,night?'#5a6cff':'#ffd9a8',night?1.2:3,4,4,night?[-7,2,6]:[7,1,6]);};
