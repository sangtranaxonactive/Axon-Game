import sys, time, numpy as np, soundfile as sf
from vieneu import Vieneu
tts = Vieneu()
voice, out = sys.argv[1], sys.argv[2]
for i, text in enumerate(sys.argv[3:]):
    t0 = time.time(); wav = tts.infer(text, voice=voice)
    wav = np.asarray(wav, dtype=np.float32).squeeze()
    sr = getattr(tts, 'sample_rate', None) or getattr(tts, 'sr', 48000)
    sf.write(f'{out}{i+1}.wav', wav, sr); print(i+1, sr, round(len(wav)/sr, 2), 's  gen', round(time.time()-t0, 1), 's', flush=True)
