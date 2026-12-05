import numpy as np, soundfile as sf, json
from scipy.signal import resample_poly, butter, sosfilt, fftconvolve
SR=48000; T=15.0; N=int(SR*T); rng=np.random.default_rng(5); t=np.arange(N)/SR
lp=lambda x,f:sosfilt(butter(2,f,'low',fs=SR,output='sos'),x)
hp=lambda x,f:sosfilt(butter(2,f,'high',fs=SR,output='sos'),x)
bp=lambda x,a,b:sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),x)
def env(a,b,fi=.2,fo=.2): return np.clip((t-a)/max(fi,1e-3),0,1)*np.clip((b-t)/max(fo,1e-3),0,1)
def place(buf,x,st,g=1.):
    i=int(st*SR); n=min(len(x),N-i);
    if n>0: buf[i:i+n]+=x[:n]*g
n=int(1.0*SR); IR=lp(rng.standard_normal(n)*np.exp(-np.arange(n)/SR*5),6000); IR/=np.sqrt((IR**2).sum())
vo=np.zeros(N)
for L in json.load(open('xom/timeline.json')):
    x,sr=sf.read(L['wav']); x=resample_poly(x,160,147) if sr==22050 else x; x=hp(x,90); place(vo,x/np.max(np.abs(x))*0.9,L['start'])
vo=vo+0.12*fftconvolve(vo,IR)[:N]
duck=1-0.5*np.clip(lp((np.abs(vo)>0.02).astype(float),3)*3,0,1)
semi=lambda s:440*2**(s/12)
def pluck(f,d=0.9,g=1.):
    m=int(d*SR); tt=np.arange(m)/SR; x=(np.sin(2*np.pi*f*tt)+.5*np.sin(2*np.pi*2*f*tt)*np.exp(-tt*9)+.2*np.sin(2*np.pi*3*f*tt))*np.exp(-tt*5.5); x[:120]*=np.linspace(0,1,120); return x*g
def bass(f,d=.45):
    m=int(d*SR); tt=np.arange(m)/SR; return np.sin(2*np.pi*f*tt)*np.exp(-tt*6)
# cheerful pentatonic tune (C major penta), 120bpm, stops at 14.0
mus=np.zeros(N); beat=0.25
mel=[0,4,7,9,7,4,2,4, 0,2,4,7,9,12,9,7, 4,7,9,12,14,12,9,7, 0,4,7,9,7,4,2,0]
for i in range(56):
    st=0.3+i*beat
    if st>13.95: break
    s=mel[i%len(mel)]; place(mus,pluck(semi(s+3)),st,0.11 if i%2==0 else 0.07)
    if i%4==0: place(mus,bass(semi(s+3-24)),st,0.16)
    if i%2==1: place(mus,hp(rng.standard_normal(int(0.03*SR)),6000)*np.exp(-np.arange(int(0.03*SR))/SR*120),st,0.05)
mus=mus*(1-0.35*env(7.45,14.0,0.4,0.01))  # softer under rain
# rain (S3-S5) stopping abruptly at 14.0
rain=bp(rng.standard_normal(N),900,7000)*0.06+lp(rng.standard_normal(N),500)*0.05
rain*=env(7.45,14.0,0.25,0.03); rain[(t>5.55)&(t<7.45)]=0
# drips after stop
drip=np.zeros(N)
for st in [14.15,14.45,14.7]: m=int(.08*SR); tt=np.arange(m)/SR; place(drip,np.sin(2*np.pi*(1800-6000*tt)*tt)*np.exp(-tt*50),st,0.12)
# birds after stop + in field
birds=np.zeros(N)
for st in list(np.arange(14.1,15,0.22))+[4.1,4.6,5.0]:
    m=int(.12*SR); tt=np.arange(m)/SR; f=3200+rng.uniform(-300,500)
    place(birds,np.sin(2*np.pi*(f+900*np.sin(2*np.pi*14*tt))*tt)*np.hanning(m),st,0.05)
# sparkle chime at "mưa tạnh"
ch=np.zeros(N)
for i,s in enumerate([12,16,19,24]): place(ch,pluck(semi(s+3),1.6),14.02+i*0.06,0.09)
ch=ch+0.5*fftconvolve(ch,IR)[:N]
# motorbike pass S2b
mb=np.zeros(N); m=int(1.9*SR); tt=np.arange(m)/SR; eng=(np.sign(np.sin(2*np.pi*(55+25*tt)*tt))*0.5+lp(rng.standard_normal(m),300)); eng=lp(eng,900)*np.sin(np.pi*tt/1.9)**2; place(mb,eng,5.55,0.08)
# baby grab "pop" + cheers S1
pop=np.zeros(N); m=int(.15*SR); tt=np.arange(m)/SR; place(pop,np.sin(2*np.pi*(500+2500*tt)*tt)*np.exp(-tt*25),2.4,0.25)
whoosh=np.zeros(N)
for c in [3.85,5.55,7.45,9.95,12.7]: m=int(.35*SR); w=bp(rng.standard_normal(m),500,4000)*np.sin(np.pi*np.linspace(0,1,m))**2; place(whoosh,w,c-0.2,0.035)
mix=vo+mus*duck+rain+drip+birds+ch+mb+pop+whoosh
st=np.stack([mix,mix],1); st[:,0]+=birds*0.3; st*=env(0,15,0.05,0.2)[:,None]
st=st/np.max(np.abs(st))*0.89; sf.write('mix2.wav',st,SR); print('ok')
