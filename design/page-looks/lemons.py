# lemons dropped into the bowl: capsules, gravity, no passing through each other or the bowl
import numpy as np,json
rng=np.random.default_rng(4);N=7;R=.275;H=.135  # capsule radius, half length of its core
prof=np.array([(0,.16),(.25,.2),(.6,.32),(.75,.5),(.86,.73),(.9,.95),(.92,1.6)])  # inside of the bowl (r,y); above the rim nothing holds them
rim=.75
p=np.array([[.42*np.cos(k*1.57+.4),.7+.02*k,.42*np.sin(k*1.57+.4)] if k<4 else [.3*np.cos(k*2.1),1.15+.12*(k-4),.3*np.sin(k*2.1)] for k in range(N)],float)
d=rng.normal(size=(N,3));d[:,1]*=.35;d/=np.linalg.norm(d,axis=1)[:,None]
def seg(p1,d1,p2,d2):
    r=p1-p2;b=d1@d2;c=d1@r;f=d2@r;den=1-b*b;s=np.clip((b*f-c)/den if den>1e-6 else 0,-H,H);t=np.clip(b*s+f,-H,H);s=np.clip(b*t-c,-H,H);return p1+d1*s,p2+d2*t,s,t
def push(i,pt,v,s):  # move the capsule by v at a point s along it
    m=np.linalg.norm(v)
    if m>.03: v=v*(.03/m)
    p[i]+=v*.8;d[i]+=v*np.sign(s)*min(abs(s)/H,1)*.9;d[i]/=np.linalg.norm(d[i])
def wall(q):
    r=np.hypot(q[0],q[2]);best=None
    for (r0,y0),(r1,y1) in zip(prof[:-1],prof[1:]):
        if y0>=rim: break
        a=np.array([r0,y0]);e=np.array([r1-r0,min(y1,rim)-y0]);t=np.clip(((r-r0)*e[0]+(q[1]-y0)*e[1])/(e@e),0,1);c=a+e*t;v=np.array([r,q[1]])-c;n=np.array([-e[1],e[0]])/np.linalg.norm(e);dist=np.linalg.norm(v)*(1 if v@n>=0 else -1)
        if best is None or abs(dist)<abs(best[0]): best=(dist,n if t in(0,1) and dist<0 or np.linalg.norm(v)<1e-9 else v/np.linalg.norm(v)*(1 if dist>0 else -1))
    return best,r
vel=np.zeros_like(p)
for it in range(1000):
    old=p.copy();dold=d.copy();vel[:,1]-=.0006;sp=np.linalg.norm(vel,axis=1)[:,None];vel=vel*np.minimum(1,.02/(sp+1e-9));p+=vel
    for _ in range(8):
        for i in range(N):
            for j in range(i):
                a,b,s,t=seg(p[i],d[i],p[j],d[j]);v=a-b;L=np.linalg.norm(v)
                if L<2*R: v=v/(L+1e-9)*(2*R-L)/2;push(i,a,v,s);push(j,b,-v,t)
            for s in(-H,0,H):
                q=p[i]+d[i]*s;(dist,n),r=wall(q)
                if dist<R:
                    k=(R-dist);u=np.array([q[0]/(r+1e-9),0,q[2]/(r+1e-9)]);push(i,q,u*n[0]*k+np.array([0,n[1]*k,0]),s)
    vel=(p-old)*.82;d=.5*d+.5*dold if it>700 else d;d/=np.linalg.norm(d,axis=1)[:,None]
gap=min(np.linalg.norm(np.subtract(*seg(p[i],d[i],p[j],d[j])[:2]))-2*R for i in range(N) for j in range(i))
print('closest pair gap',round(gap,3),'still moving',round(float(np.abs(vel).max()),5));print(json.dumps([[round(float(v),3) for v in (*a,*b)] for a,b in zip(p,d)]))
