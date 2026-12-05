import sys, glob, sherpa_onnx, soundfile as sf
d, out = sys.argv[1], sys.argv[2]; lines = sys.argv[3:]
model = glob.glob(d+'/*.onnx')[0]
cfg = sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
  vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=model, tokens=d+'/tokens.txt', data_dir=d+'/espeak-ng-data', noise_scale=0.72, noise_scale_w=0.9, length_scale=1.0), num_threads=4))
tts = sherpa_onnx.OfflineTts(cfg)
for i, spec in enumerate(lines):
    speed, text = spec.split('|', 1)
    a = tts.generate(text, sid=0, speed=float(speed))
    sf.write(f'{out}{i+1}.wav', a.samples, a.sample_rate); print(i+1, round(len(a.samples)/a.sample_rate, 2), text)
