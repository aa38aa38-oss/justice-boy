# 用法:music_loop.py 來源 起 訖 輸出 [exact]。exact=整首循環,照給的秒數接,不自動對拍
import numpy as np,sys,subprocess
src,a,b,out=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),sys.argv[4]
sr=44100; x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',src,'-ac','2','-ar','44100','-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).copy()
m=x.mean(1); A=int(a*sr); B=int(b*sr); W=sr*2; R=int(.03*sr)
if len(sys.argv)>5: x=np.concatenate([x,np.zeros((sr*2,2),np.float32)])
if len(sys.argv)<6:
    e=np.abs(m); c=np.concatenate([[0],np.cumsum(e)]); env=lambda i,w:(c[i+w]-c[i])/w
    H=44; idx=np.arange(0,sr*8,H)
    def on(s0): 
        q=np.log(1e-3+env(s0+idx,300)); d=np.maximum(q-np.log(1e-3+env(s0+idx-600,300)),0); return d-d.mean()
    r=on(A); best=max(((r@on(B+d))/np.linalg.norm(r)/np.linalg.norm(on(B+d)),d) for d in range(-2640,2641,H)); B+=best[1]; print('onset corr',best)
    # 起點挪到能量最低的瞬間(鼓點前)
    off=min(range(-8820,8820,50),key=lambda o:np.abs(m[A+o-600:A+o]).mean()+np.abs(m[B+o-600:B+o]).mean()); A+=off;B+=off
n=1200; k=np.linspace(0,1,n)[:,None]; y=x[:B+sr//2].copy(); y[B-n:B]=x[B-n:B]*np.sqrt(1-k)+(x[A-n:A] if A>=n else 0)*np.sqrt(k); y[B:B+sr//2]=x[A:A+sr//2]
print('loop',A/sr,B/sr,'jump',np.abs(y[B]-y[B-1]).max())
g=.8/np.abs(y).max()
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar','44100','-i','-','-b:a','128k','-map_metadata','-1',out],input=(y*g).astype(np.float32).tobytes())
