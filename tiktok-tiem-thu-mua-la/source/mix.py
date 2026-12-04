import numpy as np, soundfile as sf, json
from scipy.signal import resample_poly, butter, sosfilt, fftconvolve
SR=48000; T=15.0; N=int(SR*T); rng=np.random.default_rng(3)
t=np.arange(N)/SR
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x)
def env(a,b,fi=0.3,fo=0.3):
    e=np.clip((t-a)/max(fi,1e-3),0,1)*np.clip((b-t)/max(fo,1e-3),0,1); return e
def place(buf,x,start,g=1.0):
    i=int(start*SR); n=min(len(x),N-i); buf[i:i+n]+=x[:n]*g
def ir(sec=1.6,decay=3.2):
    n=int(sec*SR); r=rng.standard_normal(n)*np.exp(-np.arange(n)/SR*decay); return lp(r,6000)/np.sqrt((r**2).sum())
IR=ir()
# ---------------- VO ----------------
tl=json.load(open('film/timeline.json'))
vo=np.zeros(N)
for L in tl:
    x,sr=sf.read(L['wav']); x=resample_poly(x,160,147) if sr==22050 else x
    x=hp(x,90); x=x/np.max(np.abs(x))*0.9
    place(vo,x,L['start'])
vo_wet=fftconvolve(vo,IR)[:N]
vo_mix=vo+0.22*vo_wet
duck=lp((np.abs(vo)>0.02).astype(float),3); duck=1-0.55*np.clip(duck*3,0,1)
# ---------------- ambience ----------------
noise=rng.standard_normal(N)
wind=lp(noise,500)*(0.5+0.5*np.sin(2*np.pi*0.13*t+1))*0.05
drone=(np.sin(2*np.pi*55*t)+0.6*np.sin(2*np.pi*82.41*t+0.3)+0.4*np.sin(2*np.pi*110.6*t))*0.045*(0.7+0.3*np.sin(2*np.pi*0.2*t))
drone*=env(0,15,1.5,0.6)
# crickets (dế) street shot
cr=np.zeros(N)
for k in range(60):
    st=rng.uniform(0.2,4.6); f=rng.uniform(4200,5200)
    n=int(0.06*SR); tt=np.arange(n)/SR
    ch=np.sin(2*np.pi*f*tt)*(0.5+0.5*np.sign(np.sin(2*np.pi*40*tt)))*np.hanning(n)
    place(cr,ch,st,rng.uniform(0.004,0.012))
cr*=env(0,4.5,0.3,0.25)
# ---------------- music box (pentatonic) ----------------
def pluck(f,dur=1.6,g=1.0):
    n=int(dur*SR); tt=np.arange(n)/SR
    x=(np.sin(2*np.pi*f*tt)+0.35*np.sin(2*np.pi*f*2.01*tt)+0.12*np.sin(2*np.pi*f*3.02*tt))*np.exp(-tt*4.2)
    x[:int(0.003*SR)]*=np.linspace(0,1,int(0.003*SR)); return x*g
A4=440; semi=lambda s: A4*2**(s/12)
melody=[(0.6,12),(1.1,15),(1.6,19),(2.1,17),(2.6,15),(3.6,12),(4.1,10),
        (4.9,24),(5.4,22),(5.9,19),(6.6,12),(7.1,15),(7.6,17),(8.1,15),(8.6,10),(9.1,12),(9.6,7),(10.3,12),(10.8,11)]
mb=np.zeros(N)
for st,s in melody: place(mb,pluck(semi(s)),st,0.09)
mb_wet=fftconvolve(mb,IR)[:N]; mb=(mb+0.6*mb_wet)*env(0,11.45,0.05,0.12)
# shop bell / wind chime at sign light-up
chime=np.zeros(N)
for i,s in enumerate([31,34,36,39]): place(chime,pluck(semi(s),2.2,1),4.72+i*0.07,0.07)
chime=chime+0.7*fftconvolve(chime,IR)[:N]
# whooshes at cuts
wh=np.zeros(N)
for c in [4.4,6.35,10.15]:
    n=int(0.5*SR); tt=np.linspace(0,1,n); w=bp(rng.standard_normal(n),300,3000)*np.sin(np.pi*tt)**2
    place(wh,w,c-0.3,0.06)
# creepy swell when the shadow moves
cl=sum(np.sin(2*np.pi*f*t) for f in [146.8,155.6,207.7,220.0])*0.03
cl=lp(cl,1200)*env(11.45,13.85,0.9,0.05)
sub=np.sin(2*np.pi*36*t)*0.12*env(11.5,13.85,1.2,0.05)
scratch=hp(rng.standard_normal(N),2500)*0.012*env(11.55,12.7,0.6,0.3)
# reverse swell + boom at end card
rev=lp(rng.standard_normal(N),2500)*np.clip((t-13.15)/0.7,0,1)**3*(t<13.86)*0.12
boomn=int(2.0*SR); bt=np.arange(boomn)/SR
boom=(np.sin(2*np.pi*(48*np.exp(-bt*1.5)+30)*bt)*np.exp(-bt*2.2)+0.3*lp(rng.standard_normal(boomn),300)*np.exp(-bt*6))
endb=np.zeros(N); place(endb,boom,13.86,0.5); place(endb,pluck(semi(12),2.5,1),13.95,0.08); place(endb,pluck(semi(19),2.5,1),14.05,0.06)
endb=endb+0.5*fftconvolve(endb,IR)[:N]
music=(mb+chime)*duck
bed=wind+drone+cr+wh+cl+sub+scratch+rev+endb
L=vo_mix*1.0+music+bed; R=vo_mix*1.0+music*0.92+bed
# subtle stereo: crickets/chime panning
R+=cr*0.6-cr*0.0; L+=chime*0.3
st=np.stack([L,R],1)
st*=env(0,15,0.05,0.25)[:,None]
peak=np.max(np.abs(st)); st=st/peak*0.89
sf.write('mix.wav',st,SR)
print('ok peak',peak)
