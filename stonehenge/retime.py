import re,subprocess,json,sys
mp3=sys.argv[1]; D=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',mp3]))
o=subprocess.run(['ffmpeg','-i',mp3,'-af','silencedetect=n=-36dB:d=0.3','-f','null','-'],capture_output=True,text=True).stderr
ss=[float(x) for x in re.findall(r'silence_start: ([0-9.]+)',o)]; se=[float(x) for x in re.findall(r'silence_end: ([0-9.]+)',o)]
segs=[];p=0.0
for a,b in zip(ss,se):
    if a-p>0.05: segs.append((p,a))
    p=b
if D-p>0.05: segs.append((p,D))
lines=[l.strip() for l in open('vo_lines.txt') if l.strip()]
n=len(lines);m=len(segs);print(m,'segments',n,'lines')
w=[len(l) for l in lines]; tot=sum(w); speech=sum(b-a for a,b in segs)
exp=[x/tot*speech for x in w]
INF=1e9
dp=[[INF]*(m+1) for _ in range(n+1)];bk=[[0]*(m+1) for _ in range(n+1)];dp[0][0]=0
for i in range(1,n+1):
  for j in range(i,m+1):
    for k in range(i-1,j):
      # sentence i uses segs k..j-1
      sp=sum(b-a for a,b in segs[k:j]); gaps=sum(segs[x+1][0]-segs[x][1] for x in range(k,j-1))
      c=dp[i-1][k]+((sp-exp[i-1])/exp[i-1])**2*10+ (0 if j-k==1 else 0.0)
      # reward long gap at boundary
      if k>0: c-=min(segs[k][0]-segs[k-1][1],0.7)*2
      if c<dp[i][j]: dp[i][j]=c;bk[i][j]=k
j=m;asg=[]
for i in range(n,0,-1): k=bk[i][j];asg.append((k,j));j=k
asg.reverse()
out=[]
for i,(k,j) in enumerate(asg): out.append({'i':i,'text':lines[i],'start':round(segs[k][0],3),'end':round(segs[j-1][1],3)});print(i,out[-1]['start'],out[-1]['end'],lines[i][:40])
end=out[-1]['end']+1.6
# shift so sentence 0 starts at 0
sh=out[0]['start']
for s in out: s['start']=round(s['start']-sh,3);s['end']=round(s['end']-sh,3)
tot=round(out[-1]['end']+1.6,3)
json.dump({'total':tot,'sentences':out},open('sentence_times.json','w'),indent=1)
subprocess.run(['ffmpeg','-y','-ss',str(sh),'-i',mp3,'-ar','44100','-ac','1','-af','apad=pad_dur=3','-t',str(tot),'public/voiceover.wav'],capture_output=True)
print('total',tot)
