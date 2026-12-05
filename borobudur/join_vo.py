import wave, json, struct, sys
lines=open('vo_lines.txt').read().strip().split('\n'); n=len(lines)
gaps=[0.65]*(n-1)
t=0.0; out=[]; frames=b''
for i,l in enumerate(lines):
    w=wave.open(f's{i}.wav'); p=w.getparams(); d=w.readframes(w.getnframes()); w.close()
    s=struct.unpack('<%dh'%(len(d)//2),d)
    a=0
    while a<len(s) and abs(s[a])<300:a+=1
    b=len(s)-1
    while b>a and abs(s[b])<300:b-=1
    s=s[a:b+1]; dur=len(s)/p.framerate
    out.append({"i":i,"text":l,"start":round(t,3),"end":round(t+dur,3)})
    frames+=struct.pack('<%dh'%len(s),*s); t+=dur
    if i<n-1: frames+=b'\0\0'*int(gaps[i]*p.framerate); t+=int(gaps[i]*p.framerate)/p.framerate
frames+=b'\0\0'*int(2.2*p.framerate); t+=2.2
w=wave.open('public/voiceover.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(p.framerate); w.writeframes(frames); w.close()
json.dump({"total":round(t,3),"sentences":out},open('sentence_times.json','w'),indent=1)
for o in out: print(o['start'],o['end'],o['text'][:50])
print('total',round(t,3))
