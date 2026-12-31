export const W=700,H=700;
export default ({scene,cam,K})=>{const {T,add,grp,mat,area,sky,tube,box,lathe,sheet,sph}=K;
sky(scene,'#ffffff','#e8c9c0',1.05);K.setCam(cam,22,[.35,.35,9.4],[0,.12,0]);add(scene,new T.PlaneGeometry(30,30),mat('#f2b49c',{roughness:1}),[0,0,-3]);
const skin=mat('#f0b597',{roughness:.55,sheen:.4,sheenColor:new T.Color('#ff9a86')}),hair=mat('#3b1d28',{roughness:.38}),ink=mat('#2a1a20',{roughness:.3});
const g=grp(scene,[0,0,0],[.02,-.12,.03]);
add(g,sph(1,64),skin,[0,.2,0],[0,0,0],[.86,.98,.86]);add(g,sph(1,48),skin,[0,-.32,.16],[0,0,0],[.6,.52,.62]);[-1,1].forEach(s=>add(g,sph(.17,32),skin,[s*.85,.1,-.02],[0,0,0],[.55,1,.8]));
add(g,lathe([[.3,-1.5],[.27,-1.1],[.27,-.6]]),skin);add(g,lathe([[0,-2.6],[1.55,-2.6],[1.5,-1.95],[1.05,-1.42],[.42,-1.2],[.4,-1.06],[.3,-1.06]]),mat('#f4ead6',{roughness:.95,sheen:1}));for(let i=0;i<5;i++)add(g,new T.TorusGeometry(.37+i*.0,.05,12,50),mat('#f4ead6',{roughness:.95}),[0,-1.16+i*.05,0],[1.5708,0,0]);
// a long bob: cap, side curtains, fringe swept to one side
add(g,sph(1,64),hair,[0,.3,-.36],[-.12,0,0],[1.0,1.07,.98]);
const lock=(pts,r)=>add(g,tube(pts,r,50,20),hair);[-1,1].forEach(s=>{for(let i=0;i<7;i++){const a=i*.2;lock([[s*(.42-.02*i),1.18,-.1-a*.5],[s*(.98+.02*i),.62,.22-a*.95],[s*(1.06+.02*i),-.25,.2-a*.95],[s*(.93+.03*i),-1.2,.14-a*.9]],t=>.2*(1-.38*t)*Math.min(1,Math.sqrt(Math.max(0,(1-t)*9))+.02))}});for(let i=0;i<7;i++)lock([[-.3+i*.03,1.22,.2],[.02+i*.13,1.12-.02*i,.66-.045*i],[.36+i*.1,.8-.05*i,.84-.075*i],[.66+i*.055,.44-.07*i,.74-.1*i]],t=>.16*(1-.5*t));for(let i=0;i<4;i++)lock([[-.26,1.2,.2],[-.42-i*.09,1.04-.03*i,.64-.05*i],[-.66-i*.05,.74-.05*i,.62-.09*i],[-.84-i*.03,.36-.05*i,.4-.08*i]],t=>.16*(1-.45*t));
// face
[-.32,.32].forEach(x=>{add(g,sph(.078,30),ink,[x,.12,.815],[0,0,0],[1,1.25,.6]);add(g,sph(.022,16),K.glow('#fff',1),[x+.025,.155,.868]);add(g,sph(.15,30),mat('#f08f7c',{roughness:.8}),[x*1.62,-.17,.66],[0,x*1.5,0],[1,.62,.2]);add(g,new T.TorusGeometry(.245,.026,16,70),mat('#c98a34',{metalness:1,roughness:.2}),[x,.12,.9],[0,x*.32,0]);add(g,tube([[x-.14,.45,.83],[x,.5,.82],[x+.14,.46,.8]],t=>.026*(1-.5*Math.abs(t-.5))),hair)});add(g,tube([[-.08,.16,.93],[0,.19,.955],[.08,.16,.93]],.022),mat('#c98a34',{metalness:1,roughness:.2}));add(g,sph(.085,30),skin,[0,-.08,.88],[0,0,0],[.9,.8,.8]);add(g,tube([[-.16,-.34,.79],[0,-.415,.835],[.17,-.33,.79]],t=>.024*(1-.6*Math.abs(t-.5)*2*.5)),mat('#b2483f',{roughness:.5}));
area(scene,'#fff4e6',13,4,4,[-5,5,6]);area(scene,'#ffc6a8',7,2,4,[6,2,2]);};
