import json, soundfile as sf
lines = [
 (0.5,  "vo/l1.wav", [["Ở","cuối","con","hẻm","này,"],["có","một","tiệm"],["chỉ","mở","sau","*nửa","*đêm."]]),
 (4.7,  "vo/l2.wav", [["Ở","đây,","người","ta"],["không","bán","*vàng."]]),
 (6.5,  "vo/l3.wav", [["Người","ta","bán"],["*ký","*ức,"],["*giọng","*nói,"],["và","cả","*cái","*bóng"],["của","mình."]]),
 (10.5, "vo/l4.wav", [["Tôi","là","*chủ","*tiệm."]]),
 (12.4, "vo/l5.wav", [["Còn","bạn,"],["muốn","*bán","*gì?"]]),
]
out=[]
for start,wav,chunks in lines:
    info=sf.info(wav); dur=info.frames/info.samplerate
    words=[w for c in chunks for w in c]
    wt=[len(w.strip('*').rstrip(',.?'))+2.0+(3.5 if w[-1] in ',.?' else 0) for w in words]
    # trailing punctuation pause of the last word not spoken
    tot=sum(wt); t=start+0.05; k=0; L={"start":start,"end":start+dur,"wav":wav,"chunks":[]}
    for c in chunks:
        C=[]
        for w in c:
            C.append({"w":w.strip('*'),"key":w.startswith('*'),"t":round(t-0.06,3)})
            t+=wt[k]/tot*(dur-0.1); k+=1
        L["chunks"].append(C)
    out.append(L)
json.dump(out,open('film/timeline.json','w'),ensure_ascii=False,indent=1)
for L in out:
    print(round(L['start'],2),round(L['end'],2),[[ (w['w'],w['t']) for w in c] for c in L['chunks']])
