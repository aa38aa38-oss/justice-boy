# 手遊音效與健身電子舞曲(全部程式合成)
import numpy as np
from scipy.io import wavfile
sr=32000; rng=np.random.default_rng(7)
def T(d): return np.arange(int(d*sr))/sr
def put(y,s,t,g=1):
    i=int(t*sr)%len(y); n=len(s); idx=(i+np.arange(n))%len(y); np.add.at(y,idx,s*g)
def sq(f,d,dec=6,duty=.5): t=T(d); return np.where((t*f)%1<duty,1.,-1.)*np.exp(-t*dec)
def sweep(a,b,d,dec=5): t=T(d); p=np.cumsum(a*(b/a)**(t/d))/sr; return np.sin(2*np.pi*p)*np.exp(-t*dec)
def nz(d,dec): t=T(d); return rng.uniform(-1,1,len(t))*np.exp(-t*dec)
def hp(x): return np.diff(x,prepend=0)
m=lambda n:440*2**((n-69)/12)
# 手遊:緊張小配樂+攻擊+升級+連殺號角
bt=60/150; y=np.zeros(int(32*bt*sr)); bass=[45,45,48,43]
for i in range(64): put(y,sq(m(bass[i//16]+(12 if i%4==2 else 0)),.16,9,.25),i*bt/2,.16)
arp=[0,7,12,15,12,7]
for i in range(128): put(y,sq(m(bass[i//32]+24+arp[i%6]),.09,18,.125),i*bt/4,.06)
for i in range(32): put(y,sweep(160,45,.12,18),i*bt,.5); put(y,hp(nz(.05,60)),(i+.5)*bt,.25)
for t in np.sort(rng.uniform(0,32*bt,26)): put(y,hp(nz(.13,22)),t,.5); put(y,sweep(1500,300,.12,16),t+.03,.28)
for t0 in (2.1,7.4): 
    for k,n in enumerate([72,76,79,84]): put(y,sq(m(n),.22,7),t0+k*.07,.22)
for t0 in (4.6,10.2):
    for k,n in enumerate([69,69,69,76]): put(y,sq(m(n),.34 if k==3 else .1,4)+sq(m(n-5),.34 if k==3 else .1,4),t0+k*.12,.2)
    put(y,nz(.7,5),t0+.36,.2)
wavfile.write('game.wav',sr,(y/np.abs(y).max()*.9*32767).astype(np.int16))
# 健身舞曲 140 BPM
bt=60/140; y=np.zeros(int(32*bt*sr)); roots=[45,45,41,43]
for i in range(32): put(y,np.tanh(3*sweep(210,48,.26,9)),i*bt,.8); put(y,hp(nz(.09,30)),(i+.5)*bt,.45)
for i in range(1,32,2): put(y,nz(.16,18),i*bt,.35)
def saw(f,d,dec): t=T(d); return sum((((t*f*q)%1)*2-1) for q in (.994,1,1.007))/3*np.exp(-t*dec)*np.minimum(1,t*200)
for i in range(64):
    if i%2: put(y,np.tanh(2*saw(m(roots[i//16]),.2,5)),i*bt/2,.5)
hook=[76,0,76,79,0,76,74,72,0,72,74,76,0,74,72,69]
for i in range(128):
    n=hook[i%16]
    if n: put(y,saw(m(n+(0 if i<64 else (-4 if i<96 else -2))),.16,9),i*bt/4,.4)
wavfile.write('beat.wav',sr,(y/np.abs(y).max()*.9*32767).astype(np.int16))
