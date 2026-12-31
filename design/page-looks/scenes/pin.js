// A steel safety pin, photographed for the photocopied zine (flat.js copies it in dots). `night` renders its outline only, to cut it out by.
export const W=1500,H=420,bounces=5;
export default ({scene,cam,K,night})=>{const {T,add,mat,area,sky,tube,glow}=K;
scene.background=new T.Color('#ffffff');sky(scene,'#ffffff','#1b1b1f',1.25);K.setCam(cam,9,[3.1,.35,14.6*1.55],[3.12,0,0]);
const steel=night?glow('#ffffff',1):mat('#dfe1e6',{metalness:1,roughness:.17}),r=.088,R=.4,P=[];
// one length of wire: sharp end, out to the spring, once and a half round it, and back along the other side
P.push([6.02,-.3,.02],[5.4,-.335,.02],[4.2,-.41,.01],[2.8,-.455,0],[1.4,-.445,0],[.5,-.415,0]);
for(let i=0;i<=30;i++){const t=i/30,a=-Math.PI/2-t*Math.PI*3;P.push([Math.cos(a)*R,Math.sin(a)*R,t*.27])}
P.push([.5,.405,.26],[1.6,.42,.23],[3.0,.42,.19],[4.4,.4,.15],[5.5,.37,.12],[6.0,.36,.12]);
add(scene,tube(P,t=>t<.05?r*Math.pow(Math.max(t,.0005)/.05,.55):r,900,24),steel);
// the clasp: sheet steel folded over the wire's end, open along the side the point slides in by
const D=(x0,x1,y0,y1,q)=>{const s=new T.Shape(),m=(y0+y1)/2;s.moveTo(x0+.07,y1);s.lineTo(x1-q,y1);s.bezierCurveTo(x1+.02,y1,x1+.02,y0,x1-q,y0);s.lineTo(x0+.07,y0);s.quadraticCurveTo(x0-.02,y0,x0,y0+.08);s.quadraticCurveTo(x0+.07,m,x0,y1-.08);s.quadraticCurveTo(x0-.02,y1,x0+.07,y1);return s};
const plate=(s,d,b)=>new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:8,curveSegments:40});
add(scene,plate(D(5.5,6.86,-.5,.56,.42),.3,.07),steel,[0,0,-.13]);
if(!night){add(scene,plate(D(5.86,6.7,-.34,.4,.3),.02,.045),steel,[0,0,.24]);
 const dark=mat('#08080a',{roughness:.6});add(scene,K.box(.05,.26,.2,.02),dark,[5.45,-.31,.1]);
 add(scene,tube([[5.62,-.47,.25],[5.68,-.2,.262],[5.68,.28,.262],[5.62,.52,.25]],.014,40,8),dark)}
if(!night){area(scene,'#ffffff',9,7,1.6,[2,5,4],[3,0,0]);area(scene,'#ffffff',5,1.2,3,[9,1.5,5],[5,0,0])}};
