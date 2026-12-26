# 找音樂的循環點:前後兩段頻譜最像的地方。用法:python tools/loop_find.py 檔案 BPM
import sys, subprocess, numpy as np
f, bpm = sys.argv[1], float(sys.argv[2]); sr = 11025; hop = 256
x = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout, np.float32)
n = (len(x) - 1024) // hop; w = np.hanning(1024).astype(np.float32)
S = np.stack([np.abs(np.fft.rfft(x[i*hop:i*hop+1024] * w)) for i in range(n)]).astype(np.float32)
B = np.log(1e-2 + np.add.reduceat(S, np.unique(np.geomspace(2, 400, 40).astype(int)), 1)); B -= B.mean(0)
fr = sr / hop; T = n / fr; W = int(6 * fr); out = []
on = np.maximum(np.diff(B, axis=0), 0).sum(1); on -= on.mean()
def norm(a): return a / (np.linalg.norm(a) + 1e-9)
bar = 240 / bpm
for k in range(int(60 / bar), int((T - 8) / bar) + 1):
    L = k * bar
    for d in np.arange(-3, 4):
        lag = int(round(L * fr)) + d; m = n - lag
        c = (B[:m] * B[lag:lag+m]).sum(1); p = np.sqrt((B[:m]**2).sum(1) * (B[lag:lag+m]**2).sum(1)) + 1e-9
        cs = np.concatenate([[0], np.cumsum(c)]); ps = np.concatenate([[0], np.cumsum(p)])
        if m <= W: continue
        q = (cs[W:] - cs[:-W]) / (ps[W:] - ps[:-W]); i = int(q.argmax()); out.append((q[i], (i + W/2) / fr, (i + W/2 + lag) / fr, k))
for o in sorted(out, reverse=True)[:12]: print('%.3f  %.2f → %.2f  %d 小節' % o)
