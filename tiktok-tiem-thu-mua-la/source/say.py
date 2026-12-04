import sys, sherpa_onnx, soundfile as sf
d, text, out, speed = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4])
import glob
model = glob.glob(d+'/*.onnx')[0]
cfg = sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
  vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=model, tokens=d+'/tokens.txt', data_dir=d+'/espeak-ng-data'),
  num_threads=4))
tts = sherpa_onnx.OfflineTts(cfg)
a = tts.generate(text, sid=0, speed=speed)
sf.write(out, a.samples, a.sample_rate)
print(out, len(a.samples)/a.sample_rate)
