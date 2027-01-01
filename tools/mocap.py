# Makes data/moves.json: the heroes' stroll, walk, run, standing jump and running leap, from motion capture of real people.
# python3 tools/mocap.py humanoid_CMU_V2020.xml cmu_2020_dfe3e9e0.h5 data/moves.json      (needs numpy and h5py)
#   the .xml is in the dm_control package, locomotion/walkers/assets; the .h5 is at https://storage.googleapis.com/dm_control/
# Every turn is stored as a whole turn from a pose standing straight with arms and legs hanging down; +z is forward, +x left. See CREDITS.md.
# cycle(clip, (shortest, longest) cycle in s, part of it a foot is down, samples the real heel strike comes after the first touch)
# jump(clip, heading, [(from, to, samples) for wind-up, flight and landing])
import sys, os
import h5py,numpy as np,xml.etree.ElementTree as ET
XML, H5, OUTFILE = sys.argv[1:4]
def q2m(q):
    w,x,y,z=np.moveaxis(np.asarray(q,float)/np.linalg.norm(q,axis=-1,keepdims=True),-1,0)
    return np.stack([1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)],-1).reshape(np.shape(w)+(3,3))
B=[]
def walk(e,p):
    for b in e.findall('body'): B.append((b.get('name'),p,np.array([float(v) for v in (b.get('pos') or '0 0 0').split()]),np.array([float(v) for v in (b.get('quat') or '1 0 0 0').split()]))); walk(b,len(B)-1)
walk(ET.parse(XML).getroot().find('worldbody'),-1)
N=[b[0] for b in B];I={n:i for i,n in enumerate(N)}
R0=[];P0=[]
for n,p,pos,q in B:
    r=q2m(q)
    if p<0: R0.append(np.eye(3));P0.append(np.zeros(3))
    else: R0.append(R0[p]@r);P0.append(P0[p]+R0[p]@pos)
R0=np.array(R0);P0=np.array(P0)
F=h5py.File(H5,'r')
SLOT=list(range(16))+list(range(17,31))
def load(k,heading=None):
    g=F[k];W=g['walkers/walker_0'];n=W['position'].shape[1];P=W['body_positions'][()].T.reshape(n,31,3);Q=q2m(W['body_quaternions'][()].T.reshape(n,31,4))
    P=np.concatenate([W['position'][()].T[:,None],P[:,SLOT]],1);Q=np.concatenate([q2m(W['quaternion'][()].T)[:,None],Q[:,SLOT]],1) # the file leaves the root out of its list, and has one extra entry after the head
    if heading is None: d=P[-1,0]-P[0,0]
    else: d=heading(P,Q)
    f=np.array([d[0],d[1],0]);f/=np.linalg.norm(f);u=np.array([0,0,1.]);l=np.cross(u,f);M=np.stack([l,u,f])
    P=(P-np.array([P[0,0,0],P[0,0,1],0]))@M.T;R=M@Q@np.transpose(R0,(0,2,1));return P,R
facing=lambda P,Q:(Q[0,0]@np.array([0,0,1.]))
import json
norm=lambda v:v/np.linalg.norm(v)
def uv(a,b): # smallest rotation a->b
    a,b=norm(a),norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def m2q(m):
    m=np.asarray(m);K=np.zeros(m.shape[:-2]+(4,4));a=m
    K[...,0,0]=a[...,0,0]+a[...,1,1]+a[...,2,2];K[...,1,1]=a[...,0,0]-a[...,1,1]-a[...,2,2];K[...,2,2]=-a[...,0,0]+a[...,1,1]-a[...,2,2];K[...,3,3]=-a[...,0,0]-a[...,1,1]+a[...,2,2]
    for i,j,v in[(0,1,a[...,2,1]-a[...,1,2]),(0,2,a[...,0,2]-a[...,2,0]),(0,3,a[...,1,0]-a[...,0,1]),(1,2,a[...,0,1]+a[...,1,0]),(1,3,a[...,0,2]+a[...,2,0]),(2,3,a[...,1,2]+a[...,2,1])]: K[...,i,j]=K[...,j,i]=v
    w,v=np.linalg.eigh(K);return v[...,:,-1]
def mean(Rs,w=None): u,_,v=np.linalg.svd(np.sum(Rs,0));d=np.diag([1,1,np.linalg.det(u@v)]);return u@d@v
def lerpR(A,B,t): # via quats
    a,b=m2q(A),m2q(B);s=np.where((a*b).sum(-1,keepdims=True)<0,-1,1);return q2m(a*(1-t)+b*s*t)
def at(X,f,rot): i=np.clip(np.floor(f).astype(int),0,len(X)-2);t=f-i; return np.stack([lerpR(X[a],X[a+1],u) if rot else X[a]*(1-u)+X[a+1]*u for a,u in zip(i,t)])
OUT=['root','lowerback','upperback','thorax','lclavicle','lhumerus','lradius','lhand','rclavicle','rhumerus','rradius','rhand','lfemur','ltibia','lfoot','rfemur','rtibia','rfoot']
SW=[OUT.index(n if n[0] not in 'lr' or n in('root','lowerback') else ('r' if n[0]=='l' else 'l')+n[1:]) for n in OUT]
C={n:np.eye(3) for n in OUT};down=np.array([0,-1.,0])
for s in 'lr':
    for n,m in[('humerus','radius'),('radius','wrist'),('hand','fingers'),('femur','tibia'),('tibia','foot')]: C[s+n]=uv(P0[I[s+m]]-P0[I[s+n]],down)
def raw(k,h=None):
    P,R=load(k,h);return P,np.stack([R[:,I[n]]@C[n].T for n in OUT],1)
leg=1.2*(np.linalg.norm(P0[I['lfemur']]-P0[I['ltibia']])+np.linalg.norm(P0[I['ltibia']]-P0[I['lfoot']])) # the recordings use the model at 1.2 times its size
S=np.diag([-1.,1,1]);mir=lambda X:(S@X@S)[:,SW]
# sole points from foot orientation: heel a little behind and below the ankle, ball under the toe joint
off_toe=P0[I['ltoes']]-P0[I['lfoot']]
def contact(P,s): # lowest part of a foot
    return np.minimum(P[:,I[s+'foot'],1]-.075,P[:,I[s+'toes'],1]-.02)
def calib():
    P,X=raw('CMU_016_22');K={}
    up=lambda n,lean:uv(np.array([0,1,0.]),np.array([0,np.cos(lean),np.sin(lean)]))
    for n,l in[('root',0),('lowerback',0),('upperback',.02),('thorax',.035),('lclavicle',0),('rclavicle',0)]:
        M=mean(X[:,OUT.index(n)]);pit=np.arctan2(M[2,1],M[1,1]);K[n]=uv(np.array([0,1,0.]),np.array([0,np.cos(pit-l),np.sin(pit-l)])) if 'clav' not in n else M
    for s in 'lr': # flat on the ground in mid-stance
        h=np.maximum(P[:,I[s+'foot'],1]-.075,0);v=np.abs(np.gradient(P[:,I[s+'toes'],2]))+np.abs(np.gradient(P[:,I[s+'foot'],2]));ids=np.argsort(v)[:8]
        for n in('foot',):
            M=mean(X[ids,OUT.index(s+n)]);f=M@np.array([0,0,1.]);yaw=np.arctan2(f[0],f[2]);Y=np.array([[np.cos(yaw),0,np.sin(yaw)],[0,1,0],[-np.sin(yaw),0,np.cos(yaw)]]);K[s+n]=Y.T@M;print(s+n,'toe-out',round(np.degrees(yaw),1))
    return K
K=calib()
def clean(X):
    X=X.copy()
    for n in K: X[:,OUT.index(n)]=X[:,OUT.index(n)]@K[n].T
    return X
def pack(X,P,extra):
    q=m2q(X) # continuous signs in time
    for b in range(q.shape[1]):
        if q[0,b,0]<0:q[0,b]*=-1
        for i in range(1,len(q)):
            if(q[i,b]*q[i-1,b]).sum()<0:q[i,b]*=-1
    return dict(extra,n=len(q),q=[round(float(v),4) for v in q[...,[1,2,3,0]].reshape(-1)])
def cycle(k,lo,duty,late=0,thr=.03,N_=32):
    P,X=raw(k);X=clean(X);n=len(P);dt=.03;fine=np.arange(0,n-1,.1);c={s:np.interp(fine,np.arange(n),contact(P,s)) for s in 'lr'};fl=min(np.percentile(c['l'],4),np.percentile(c['r'],4))
    rel={s:np.interp(fine,np.arange(n),P[:,I[s+'foot'],2]-P[:,0,2]) for s in 'lr'};dn={s:(c[s]-fl<thr) for s in 'lr'}
    hits=lambda s:[fine[i] for i in range(1,len(fine)) if dn[s][i] and not dn[s][i-1] and rel[s][i]>.12]
    h={s:hits(s) for s in 'lr'};print(k,'hits',{s:np.round(v,1).tolist() for s,v in h.items()},'n',n)
    best=None
    for s in 'lr':
        for a,b in zip(h[s],h[s][1:]):
            if lo[0]<(b-a)*dt<lo[1]:
                sc=abs((a+b)/2-n/2)
                if best is None or sc<best[0]: best=(sc,s,a,b)
    _,s,a,b=best;a,b=a+late/32*(b-a),b+late/32*(b-a);f=a+(b-a)*np.arange(N_+1)/N_;Y=at(X,f,1);Q=at(P,f,0)
    yaw=np.arctan2(*(mean(Y[:-1,0])@np.array([0,0,1.]))[[0,2]]);Yw=np.array([[np.cos(-yaw),0,np.sin(-yaw)],[0,1,0],[-np.sin(-yaw),0,np.cos(-yaw)]]);Y=Yw@Y
    for i in range(N_+1): # close the loop
        t=i/N_-.5
        for j in range(len(OUT)): Y[i,j]=lerpR(Y[i,j],Y[i,j]@(Y[0,j].T@Y[-1,j]).T,t) if abs(t)>1e-9 and t>0 else lerpR(Y[i,j],Y[i,j]@(Y[-1,j].T@Y[0,j]).T,-t) if t<0 else Y[i,j]
    Y=Y[:-1];stride=Q[-1,0,2]-Q[0,0,2];T=(b-a)*dt
    if s=='r': Y=mir(Y)
    Z=mir(np.roll(Y,-N_//2,0));Y=np.stack([[lerpR(Y[i,j],Z[i,j],.5) for j in range(len(OUT))] for i in range(N_)])
    o='r' if s=='l' else 'l';cl=lambda u:np.clip(np.interp(f[:-1],fine,c[u])-fl,0,9);clear=(cl(s)+np.roll(cl(o),-N_//2))/2;hy=Q[:-1,0,1];hy=(hy+np.roll(hy,-N_//2))/2;hx=Q[:-1,0,0]-np.linspace(Q[0,0,0],Q[-1,0,0],N_+1)[:-1];hx=hx-hx.mean();hx=(hx if s=='l' else -hx);hx=(hx-np.roll(hx,-N_//2))/2
    mid_=[]
    for u,sh in((s,0),(o,N_//2)):
        z=np.roll(Q[:-1,I[u+'foot'],2]-(Q[:-1,I['lfemur'],2]+Q[:-1,I['rfemur'],2])/2,-sh);mid_.append(z)
    z=np.mean(mid_,0);clear=np.clip(clear-clear[2:int(duty*N_)-2].mean(),0,9);print('  cycle',round(T,3),'s stride',round(stride,2),'speed',round(stride/T,2),'duty',round(duty,2),'bob',round(np.ptp(hy)*100,1),'cm sway',round(np.ptp(hx)*100,1))
    return pack(Y,Q,dict(src=k,speed=round(stride/T,3),stride=round(stride/leg,3),duty=duty,clear=[round(float(v)/leg,4) for v in clear],ankle=[round(float(v)/leg,4) for v in z],sway=[round(float(v)/leg,4) for v in hx],rise=[round(float(v-1.09)/leg,4) for v in hy]))
def jump(k,h,segs):
    P,X=raw(k,h);X=clean(X);c=np.minimum(contact(P,'l'),contact(P,'r'));fl=np.percentile(c,8);
    if not segs: return
    f=np.concatenate([np.linspace(a,b,m,endpoint=False) for a,b,m in segs]+[[segs[-1][1]]]);Y=at(X,f,1);hy=at(P,f,0)[:,0,1]
    yaw=np.arctan2(*(mean(Y[:4,0])@np.array([0,0,1.]))[[0,2]]) if h is not None else 0;Yw=np.array([[np.cos(-yaw),0,np.sin(-yaw)],[0,1,0],[-np.sin(-yaw),0,np.cos(-yaw)]]);Y=Yw@Y
    cl=at(c[:,None],f,0)[:,0]-fl;o=pack(Y,None,dict(src=k,segs=[m for *_,m in segs],times=[round((b-a)*.03,3) for a,b,m in segs],root=[round(float(v)/leg,4) for v in hy]));o['stand']=round((1.09 if k=='CMU_016_03' else 1.05)/leg,4);return o
if __name__=='__main__':
    O={'bones':OUT,'leg':round(leg,4),'stroll':cycle('CMU_016_16',(.9,1.6),.64,2.6),'walk':cycle('CMU_016_22',(.7,1.3),.61,3),'run':cycle('CMU_016_46',(.45,.9),.33),
       'hop':jump('CMU_016_03',facing,[(27,48.3,12),(48.3,67.3,14),(67.3,84,14)]),'leap':jump('CMU_127_26',None,[(13,17.2,5),(17.2,35,14),(35,46,8)])}
    json.dump(O,open(OUTFILE,'w'),separators=(',',':'));print(os.path.getsize(OUTFILE),'bytes')
