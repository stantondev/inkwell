export default ({scene,cam,K,night,wide})=>{const {T,add,grp,mat,cyl,glass,area,sky,tube,box,lathe,sheet,sph}=K;
const paper=night?'#141a30':'#ffffff';scene.background=new T.Color(paper);sky(scene,night?'#33406e':'#ffffff',night?'#0f1426':'#eef1f8',night?1.6:1.0);K.setCam(cam,24,[0,3.1,10.5],[0,.98,0]);
add(scene,sheet((u,v)=>{const z=14-u*26,t=Math.max(0,(-z-3)/9);return [(v-.5)*50,Math.pow(t,2.2)*16,z]},60,2),mat(paper,{roughness:.95,side:T.DoubleSide}));
const inkC=night?'#4f72ff':'#0f2fd0',wet=(o={})=>mat(inkC,{roughness:.05,clearcoat:1,emissive:night?'#2f52ff':'#0b1f8a',emissiveIntensity:night?.55:.12,...o});
const gold=mat('#e2b04a',{metalness:1,roughness:.17}),blk=mat(night?'#4a5cae':'#0d1122',{roughness:.12,clearcoat:1}),lac=mat('#1a37c4',{roughness:.12,clearcoat:1,clearcoatRoughness:.03});
// bottle
const g=grp(scene,[-1.4,0,-.25],[0,.35,0]);const ngeo=(pts,s=8)=>{const q=new T.LatheGeometry(pts.map(p=>new T.Vector2(Math.max(p[0],.0001),p[1])),s).toNonIndexed();q.computeVertexNormals();return q};
add(g,ngeo([[0,.0],[1.0,.0],[1.1,.07],[1.1,.78],[.98,.98],[.5,1.16],[.44,1.2],[.44,1.42],[.36,1.42],[.36,1.18],[.88,.92],[.98,.76],[.98,.1],[.93,.05],[0,.045]]),glass(night?'#a9c0ff':'#5a7cd6',{op:night?.12:.17}));
add(g,ngeo([[0,.055],[.92,.058],[.968,.105],[.975,.74],[0,.74]]),wet());add(g,lathe([[.47,1.31],[.48,1.33],[.48,1.4],[.45,1.42],[.36,1.42],[.36,1.36]],false),K.brass());
// cap, set down behind
const cap=grp(scene,[.3,.46,-.8],[1.5708,.0,.35]);add(cap,lathe([[0,0],[.42,0],[.46,.04],[.46,.4],[.42,.45],[0,.45]],false),mat(night?'#4557a8':'#12162a',{roughness:.25,clearcoat:1}),[0,-.2,0]);add(cap,cyl(.468,.468,.06),K.brass(),[0,-.12,0]);
// the pen, placed by its tip so the tip really touches the line
const TIP=new T.Vector3(.5,.012,1.95),NL=.92,p=grp(scene,[0,0,0],[-.2,.26,-.6],1.0);
const Y0=-1.0,tipL=new T.Vector3(0,Y0-NL,.0);p.updateMatrix();const off=tipL.clone().applyMatrix4(p.matrix);p.position.copy(TIP).sub(off);
add(p,lathe([[.165,-.5],[.19,-.2],[.21,.3],[.215,.8],[.215,1.12],[.2,1.3],[.13,1.42],[0,1.47]]),lac);add(p,cyl(.178,.172,.05),gold,[0,-.5,0]);add(p,cyl(.222,.222,.05),gold,[0,.98,0]);
add(p,lathe([[0,-1.05],[.1,-1.04],[.118,-.95],[.125,-.8],[.142,-.62],[.165,-.5]],false),blk);
const W=v=>v<.3?.14+.075*Math.sin(v/.3*1.5708):.215*Math.pow(1-(v-.3)/.7,.86)+.005,nib=(d,v0,edge)=>sheet((a,u)=>{const s=(u-.5)*2,st=v0+(edge?edge(s):0),v=st+(1-st)*a,w=W(v)+d*.6,k=s*1.1;return [Math.sin(k)*w/.92,Y0-v*NL-(a===1?d:0),Math.cos(k)*w*.72+d-.02*v]},70,30);
add(p,nib(0,0),gold);
// ink clings to the front half of the nib, with an uneven wet edge
add(p,nib(.011,.4,s=>.05*Math.sin(s*5+1)+.05*s*s-.03),wet({side:T.DoubleSide}));add(p,sph(.038,30),wet(),[0,Y0-NL+.012,.012],[0,0,0],[1,1.3,1]);
add(p,cyl(.027,.027,.02,24),blk,[0,Y0-.3*NL,.15],[1.5708,0,0]);add(p,box(.009,NL*.6,.012,.003),mat('#070a18',{roughness:.3}),[0,Y0-.64*NL,.082],[.17,0,0]);
add(p,lathe([[0,-1.5],[.04,-1.44],[.09,-1.15],[.11,-.95]]),blk,[0,0,-.03]);
// the line it has just written: thick and thin, still wet, ending under the nib
const eee=[];for(let t=Math.PI;t<=7*Math.PI+.01;t+=Math.PI/7)eee.push([-5.2+.088*(t-Math.PI)-.19*Math.sin(t),2.2-.25*(1+Math.cos(t))]);
const L=[...(wide?[[-10,2.12],[-8.4,2.2],[-7.2,2.1],[-6.0,2.2],...eee,[-3.15,2.14]]:[[-3.6,2.18]]),[-2.75,wide?2.08:2.02],[-1.95,2.2],[-1.3,2.27],[-.8,2.24],[-.42,2.13],[-.22,1.94],[-.27,1.74],[-.5,1.65],[-.73,1.74],[-.79,1.94],[-.6,2.14],[-.25,2.27],[.1,2.25],[.35,2.1],[TIP.x,TIP.z]];
const st=tube(L.map(([x,z])=>[x,0,z]),wide?t=>.023+.018*Math.pow(Math.abs(Math.sin(t*Math.PI*11+.5)),1.4)+(t>.99?.006:0):t=>.023+.018*Math.pow(Math.abs(Math.sin(t*Math.PI*4.2+.5)),1.4)+(t>.97?.006:0),wide?900:260,14);st.scale(1,.32,1);st.computeVertexNormals();add(scene,st,wet(),[0,.008,0]);
[[.86,2.28,.035],[1.0,2.16,.018]].forEach(([x,z,r])=>add(scene,sph(r,24),wet(),[x,.004,z],[0,0,0],[1.15,.3,1]));
area(scene,night?'#b9c8ff':'#ffffff',night?22:10,5,4,[-5,7,4]);area(scene,night?'#ffd9a8':'#ffffff',night?16:4,2,3,[6,4,3]);};
