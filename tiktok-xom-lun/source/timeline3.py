import json, soundfile as sf
lines = [
 (0.25, "vo4/l1.wav", [["Ở","xóm","này,"],["*thôi","*nôi","bốc","trúng","đồ","gì,"],["thì","phải","mặc","nó","*cả","*đời."]]),
 (3.95, "vo4/l2.wav", [["Mèo","bốc","*nón","*lá","thì","đi","cấy."],["Chó","bốc","*mũ","*bảo","*hiểm"],["thì","chạy","xe","ôm."]]),
 (7.6,  "vo4/l3.wav", [["Còn","tôi,"],["bốc","trúng","cái","*áo","*mưa"],["của","ông","nội."]]),
 (10.05,"vo4/l4.wav", [["Từ","đó,"],["tôi","đi","tới","đâu,"],["trời","*mưa","tới","đó."]]),
 (12.85,"vo4/l5.wav", [["Cho","tới","sáng","nay..."]]),
 (14.0, "vo4/l6.wav", [["*Mưa","*tạnh."]]),
]
out=[]
for start,wav,chunks in lines:
    info=sf.info(wav); dur=info.frames/info.samplerate
    words=[w for c in chunks for w in c]
    wt=[1.0+(0.9 if w[-1] in ',.' else 0) for w in words]
    tot=sum(wt); t=start; k=0; L={"start":start,"end":start+dur,"wav":wav,"chunks":[]}
    for c in chunks:
        C=[]
        for w in c:
            C.append({"w":w.strip('*'),"key":w.startswith('*'),"t":round(t-0.04,3)}); t+=wt[k]/tot*dur; k+=1
        L["chunks"].append(C)
    out.append(L); print(start, round(start+dur,2), [' '.join(x['w'] for x in c)+'@'+str(c[0]['t']) for c in L['chunks']])
json.dump(out,open('xom/timeline.json','w'),ensure_ascii=False,indent=1)
