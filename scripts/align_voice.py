"""Align the 39 narration sentences to a real voice recording (no ASR needed).
Finds the silent gaps in the audio, then picks the 38 gaps that best split it into the 39 sentences
(sentence length is predicted from the amount of text; longer gaps are preferred as sentence breaks).
Usage: python3 scripts/align_voice.py assets/audio/voice.wav   -> assets/audio/voice_alignment.json
"""
import sys,json,wave,re,math
import numpy as np
src=sys.argv[1]; out='assets/audio/voice_alignment.json'
S=[s['te'] for s in json.load(open('output/voice_timing.json'))]
w=wave.open(src); sr=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(float)
if w.getnchannels()>1: x=x.reshape(-1,w.getnchannels()).mean(1)
dur=len(x)/sr; h=int(sr*.01); n=len(x)//h
r=np.sqrt((x[:n*h].reshape(n,h)**2).mean(1)); thr=max(r.max()*.02,50); sil=r<thr
runs=[]; i=0
while i<n:
    if sil[i]:
        j=i
        while j<n and sil[j]: j+=1
        runs.append((i*.01,j*.01)); i=j
    else: i+=1
vs=0.0; ve=dur
if runs and runs[0][0]<.01: vs=runs[0][1]
if runs and runs[-1][1]>=dur-.02: ve=runs[-1][0]
C=[(a,b) for a,b in runs if b-a>=.25 and a>vs+.5 and b<ve-.5]   # candidate sentence breaks
def weight(t):
    t=re.sub(r'[\s\.,!…–\-‌]','',t); return sum(3 if c.isdigit() else 1 for c in t)
W=np.array([weight(t) for t in S],float); rate=(ve-vs)/W.sum()
m=len(C); K=len(S)
def seg_cost(a,b,k):                      # a,b = seconds; k = sentence index
    d=b-a
    return 0 if d<=.2 else (math.log(d/(W[k]*rate)))**2*4
INF=1e18
f=np.full((K,m),INF); bk=np.zeros((K,m),int)
for c in range(m): f[0][c]=seg_cost(vs,C[c][0],0)-.8*min(C[c][1]-C[c][0],1)
for k in range(1,K-1):
    for c in range(m):
        for p in range(c):
            v=f[k-1][p]+seg_cost(C[p][1],C[c][0],k)-.8*min(C[c][1]-C[c][0],1)
            if v<f[k][c]: f[k][c]=v; bk[k][c]=p
best=INF;bc=0
for c in range(m):
    v=f[K-2][c]+seg_cost(C[c][1],ve,K-1)
    if v<best: best=v;bc=c
path=[bc]
for k in range(K-2,0,-1): path.append(bk[k][path[-1]])
path=path[::-1]
starts=[vs]+[C[c][1] for c in path]; ends=[C[c][0] for c in path]+[ve]
res=[dict(i=i,t0=round(a,2),t1=round(b,2)) for i,(a,b) in enumerate(zip(starts,ends))]
pauses=[[round(a,2),round(b,2)] for a,b in runs if b-a>=.2 and a>vs and b<ve]
json.dump(dict(pauses=pauses,length=round(dur,2),speech_start=round(vs,2),speech_end=round(ve,2),sentences=res),open(out,'w'),indent=1)
print('audio %.2fs speech %.2f-%.2f cost %.2f'%(dur,vs,ve,best))
for s,t in zip(res,S): 
    d=s['t1']-s['t0']; print('%2d %7.2f-%7.2f %5.2fs (x%.2f of predicted) %s'%(s['i'],s['t0'],s['t1'],d,d/(weight(t)*rate),t[:28]))
