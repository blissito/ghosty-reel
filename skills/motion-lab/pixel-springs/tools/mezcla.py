# Efectos sintetizados (sin muestras): tajo, golpe, arco, zumbido del búmeran, polvo, pasos.
import numpy as np, wave
SR=48000;T=14;n=int(SR*T);rng=np.random.default_rng(7);mix=np.zeros((n,2))
def tt(d):return np.arange(int(SR*d))/SR
def bp(x,f0,f1,q=1.2): # pasa-banda con barrido (filtro de estado variable)
    f=np.geomspace(f0,f1,len(x));lo=b=0;o=np.empty(len(x));k=2*np.sin(np.pi*np.minimum(f,7500)/SR);r=1/q
    for i,v in enumerate(x):
        lo+=k[i]*b;h=v-lo-r*b;b+=k[i]*h;o[i]=b
    return o
def put(s,t,g=1,pan=0):
    i=int(t*SR);s=s[:max(0,n-i)]
    mix[i:i+len(s),0]+=s*g*np.sqrt((1-pan)/2);mix[i:i+len(s),1]+=s*g*np.sqrt((1+pan)/2)
def noise(d):return rng.standard_normal(int(SR*d))
def whoosh(d=.2,a=600,b=3800):x=tt(d);return bp(noise(d),a,b,2.2)*np.sin(np.pi*x/d)**1.6*.55
def hit(p=1):
    x=tt(.34);body=np.sin(2*np.pi*(62*x+ (210/28)*(1-np.exp(-28*x))))*np.exp(-13*x)
    crack=bp(noise(.34),3600,700,1)*np.exp(-30*x);wood=(np.sin(2*np.pi*430*x)+.6*np.sin(2*np.pi*713*x))*np.exp(-38*x)
    return np.tanh((body*1.1+crack*.8+wood*.4)*1.7*p)*.75
def ring(f=1900):x=tt(.5);return sum(np.sin(2*np.pi*f*m*x)*np.exp(-d*x)*g for m,d,g in[(1,9,.5),(1.51,13,.3),(2.76,20,.2)])*.14
def thump(g=1):x=tt(.12);return (np.sin(2*np.pi*(80*x+3*(1-np.exp(-40*x))))*np.exp(-32*x)*.5+bp(noise(.12),900,400)*np.exp(-45*x)*.3)*g
def rustle(d=.3):x=tt(d);return bp(noise(d),5200,2600,.9)*np.exp(-9*x)*(.6+.4*np.sin(2*np.pi*37*x))*.3

def blip(f,d=.1,g=.2):x=tt(d);return np.sign(np.sin(2*np.pi*f*x))*np.exp(-x*9/d*.5)*g
def glitch():x=tt(.22);return np.sign(np.sin(2*np.pi*(190-260*x)*x))*np.exp(-12*x)*.22+noise(.22)*np.exp(-30*x)*.08
def fixed(r=1):
    o=np.zeros(int(SR*.5))
    for k,f in enumerate((659,880,1319)):
        b=blip(f*r,.22,.15);i=int(k*.065*SR);o[i:i+len(b)]+=b
    return o
for t in(.35,.75,1.15):put(glitch(),t,1)
put(whoosh(.4,500,1800),1.75,.5,-.4)
for t in(2.3,4.95,7.95,9.3,9.75,11.7,13):put(thump(),t,.8)
for t in(3.4,5.72,7.1,8.9,9.4,11.3,12.6):put(whoosh(.16,400,1500),t,.4)
put(whoosh(.17),2.87,1);put(whoosh(.3,500,3000),3.95,.6,.3)
for t,p in((2.95,1),(4.2,1.1),(7.02,1.7)):put(hit(p),t,min(1.1,p*.8));put(ring(1500),t,.8)
put(hit(.6),3.42,.5,.4)
x=tt(.5);put(np.sign(np.sin(2*np.pi*(70+25*np.sin(2*np.pi*23*x))*x))*np.sin(np.pi*x/.5)*.22,5.1,1)
for k in range(5):put(whoosh(.11,700,1600),6.05+k*.12,.35+k*.07)
put(whoosh(.22,3500,500),6.8,1);x=tt(1);put(bp(noise(1),1800,200,.8)*np.exp(-5*x)*.6,7.02,1)
put(fixed(),3.1,.9);put(fixed(1.122),4.32,.9);put(fixed(1.335),7.2,1.1);put(fixed(1.335),10.1,.7)
# cama de juego: menor mientras hay bugs, mayor cuando todo sirve
bed=np.zeros((n,2));fx=mix.copy();mix[:]=0;B=.25
def sq(f,d,g):x=tt(d);return np.tanh(3*np.sin(2*np.pi*f*x))*np.exp(-x*5)*g
for i in range(int(T/B)):
    t=i*B
    if 6.45<=t<7.5:continue
    maj=t>=7.5;root=([110,110,87.3,98] if not maj else [130.8,98,110,87.3])[(i//8)%4];third=1.26 if (root in(87.3,98,130.8)) else 1.189
    if i%2==0:put(sq(root/2*(1 if i%4 else 2),.24,.1),t,1)
    put(sq(root*4*[1,third,1.5,2,1.5,third,2,1.5][i%8],.2,.032),t,1,.25 if i%2 else -.25)
    if i%2:put(bp(noise(.05),6000,6000,1)*np.exp(-60*tt(.05))*.12,t,1)
    if i%4==0:put(thump(.5),t,.6)
mix[:]=mix*1.0+fx
mix=np.tanh(mix*1.1);mix*=.84/np.abs(mix).max();mix[-24000:]*=np.linspace(1,0,24000)[:,None]
w=wave.open('assets/mezcla.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*32767).astype('<i2').tobytes())
