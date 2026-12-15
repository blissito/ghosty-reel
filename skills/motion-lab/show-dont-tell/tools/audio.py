# música (96 bpm) + efectos, 100 % síntesis; los golpes caen en los cortes de engine.js
import numpy as np, wave
SR=48000;T=21.25;n=int(SR*T);B=.625;rng=np.random.default_rng(7)
mus=np.zeros((n,2));fx=np.zeros((n,2))
tt=lambda d:np.arange(int(SR*d))/SR
def put(bus,x,t,g=1,p=0):
    i=int(t*SR)
    if i<0:x=x[-i:];i=0
    m=min(len(x),n-i)
    if m<=0:return
    bus[i:i+m,0]+=x[:m]*g*np.sqrt((1-p)/2)*1.414;bus[i:i+m,1]+=x[:m]*g*np.sqrt((1+p)/2)*1.414
def band(x,lo,hi):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);F*=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4);return np.fft.irfft(F,len(x))
def kick(d=.5):x=tt(d);return np.sin(2*np.pi*(46*x+9*(1-np.exp(-28*x))))*np.exp(-7*x)+band(rng.normal(size=len(x)),1500,7000)*np.exp(-160*x)*.4
def clap():x=tt(.3);e=sum(np.exp(-((x-k)%9)*60)*(x>=k) for k in(0,.012,.026));return band(rng.normal(size=len(x)),900,6500)*e*.5
def hat(d=.06):x=tt(d);return band(rng.normal(size=len(x)),7000,15000)*np.exp(-70*x)*.6
def rhodes(f,d=1.6):x=tt(d);return(np.sin(2*np.pi*f*x+1.6*np.exp(-5*x)*np.sin(2*np.pi*2*f*x))+.25*np.sin(2*np.pi*4*f*x)*np.exp(-12*x))*np.exp(-2.2*x)*np.minimum(1,x*200)*.14
def bass(f,d=.5):x=tt(d);return np.tanh(2*np.sin(2*np.pi*f*x))*np.exp(-4*x)*np.minimum(1,x*150)*.3
def whoosh(d=.35,up=1):x=tt(d);e=np.sin(np.pi*(x/d)**(2.2 if up else .6));return band(rng.normal(size=len(x)),400,5000)*e*.5
def scratch(d=.22):x=tt(d);return band(rng.normal(size=len(x)),1800,6500)*(.5+.5*np.sin(2*np.pi*31*x))*np.sin(np.pi*x/d)*.35
def hit():x=tt(.9);return np.sin(2*np.pi*(38*x+14*(1-np.exp(-20*x))))*np.exp(-4.5*x)+band(rng.normal(size=len(x)),200,5000)*np.exp(-26*x)*.7
def pluck(f):x=tt(.4);return np.sin(2*np.pi*f*x)*np.exp(-14*x)*.3
N=lambda m:440*2**((m-69)/12)
CH=[(50,(62,65,69,72,76)),(55,(59,65,69,71,76)),(48,(60,64,67,71,74)),(57,(60,64,67,72,79))]
quiet=lambda t:2.5<=t<2.75 or 3.75<=t<4.375 or 12.5<=t<12.8 or 15.31<=t<17.5
for k in range(34):
    t=k*B;b,ch=CH[(k//4)%4]
    if k%4==0 and t<20.5 and not 15.3<t<17.4:
        for j,m in enumerate(ch):put(mus,rhodes(N(m),2.6),t+j*.012,.8,(j-2)*.25)
    if k%4==2 and not quiet(t):
        for m in ch[1:4]:put(mus,rhodes(N(m),1),t+B/2,.5,.2)
    if quiet(t) or t<.3:continue
    if t>=4.3:
        if k%2==1:put(mus,kick(),t,.75)
        if k%2==0:put(mus,clap(),t,.5)
        put(mus,bass(N(b-12)),t,.8);put(mus,bass(N(b-12),.25),t+B*.75,.5)
    for h in range(4):put(mus,hat(),t+h*B/4+(.02 if h%2 else 0),.16 if h%2 else .26,.3)
for t,g in((.2,.6),(2.5,1.2),(4.375,1),(5.625,.9),(7.5,1.1),(9.375,1.1),(11.25,1.1),(12.8125,.8),(13.75,1),(16.25,1),(17.5,1.4)):put(fx,hit(),t,g)
for t in(2.15,4.0,5.3,7.15,12.45,13.45,17.1):put(fx,whoosh(),t,.8)
for t in(9.06,10.94):put(fx,whoosh(.31,0),t,1)
for t in(.02,.42,.64,.84,1.38,1.63,1.96,2.17,3.76,4.43,4.96,5.27,6.31,13.02,13.14,13.77,18.63):put(fx,scratch(),t,.7,rng.uniform(-.4,.4))
for t in(8.42,10.3,12.12):put(fx,hit(),t,.45);put(fx,pluck(880),t,.5)
for i,t in enumerate((12.97,13.1,13.23,13.34,13.45,13.56)):put(fx,kick(.2),t,.5);put(fx,pluck(N(62+[0,3,7,10,12,15][i])),t,.6,(-1)**i*.4)
for i in range(6):t=15.3125+i*.15625;put(fx,hit(),t,.5);put(fx,pluck(N([62,65,69,72,74,77][i])),t,1)
for j,m in enumerate((74,77,81,86)):put(fx,pluck(N(m)),17.52+j*.06,.8)
for t in(18.87,20.12):put(fx,kick(.3),t,.4)
def save(x,p,peak):
    x=np.tanh(x*.9);x*=peak/np.abs(x).max();k=int(SR*.9);x[-k:]*=np.linspace(1,0,k)[:,None];w=wave.open(p,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
save(fx,'assets/fx.wav',.8)
