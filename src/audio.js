// 聲音:背景音樂(無縫循環)、路上的手機外放聲(有方向、有遠近)、音效總線
const MUSIC = { main: [.14, 175.32], boss: [58.3578, 154.3577], train: [.04, 172.84] }; // 循環起訖(秒)
const CLIPS = { video: ['fruit', 'cat', 'alpaca', 'turtle'], call: ['call'], song: ['song'], game: ['game'], beat: ['beat'] };
const GAP = { video: .3, call: 1.6, song: .5, game: .05, beat: 0 };

export function makeAudio(S) {
  let AC, bus, musicBus, sfxBus, phoneBus, tone, now = null, want = '', last = 0; const raw = {}, buf = {}, live = new Map(), order = {};
  const low = matchMedia('(pointer:coarse)').matches, url = (n) => `audio/${n}.mp3?v=2`;
  const grab = (n) => raw[n] = raw[n] || fetch(url(n)).then(r => { if (!r.ok) throw Error(n); return r.arrayBuffer(); }).catch(() => { raw[n] = null; });
  // 手機用較低取樣率解碼,省一半記憶體
  function get(n) { if (buf[n] !== undefined) return buf[n]; buf[n] = null; (async () => { const a = await grab(n); if (!a) { setTimeout(() => { delete buf[n]; }, 5000); return; } const C = low ? new OfflineAudioContext(1, 1, 24000) : AC; C.decodeAudioData(a, (b) => { buf[n] = b; raw[n] = null; }, () => {}); })(); return null; }
  const level = (g, v, t = .15) => g.gain.setTargetAtTime(v, AC.currentTime, t);
  addEventListener('load', () => grab('main'));

  const A = {
    get ac() { return AC; }, buf, get sfx() { return sfxBus; }, mute: false,
    get info() { return { state: AC && AC.state, want, song: now && now.name, phones: [...live.values()].map(e => [e.kind, e.clip, +e.g.gain.value.toFixed(2)]), buf: Object.keys(buf).filter(k => buf[k]), music: musicBus && +musicBus.gain.value.toFixed(3) }; },
    wake() {
      if (!AC) {
        AC = new (window.AudioContext || window.webkitAudioContext)(); const c = AC.createDynamicsCompressor(); c.threshold.value = -9; c.ratio.value = 6; c.attack.value = .003; c.release.value = .18;
        bus = AC.createGain(); bus.connect(c).connect(AC.destination); tone = AC.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 18000; tone.connect(bus);
        musicBus = AC.createGain(); musicBus.gain.value = 0; musicBus.connect(tone); sfxBus = AC.createGain(); sfxBus.connect(bus); phoneBus = AC.createGain(); phoneBus.connect(bus);
      }
      if (AC.state !== 'running' && !document.hidden) AC.resume();
    },
    // 每格更新。q:{ song, vol, dull, phones, hush, list:[{ key, kind, x, y, z, v }] },座標以玩家視線為準
    update(q) {
      if (!AC || AC.state !== 'running') return; const t = AC.currentTime, m = A.mute ? 0 : 1;
      if (want !== q.song) want = q.song;
      if ((!now || now.name !== want) && get(want)) {
        if (now) { const o = now; o.g.gain.setTargetAtTime(0, t, .25); o.s.stop(t + 1.6); }
        const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = buf[want]; s.loop = true; [s.loopStart, s.loopEnd] = MUSIC[want]; s.connect(g).connect(musicBus); s.start(t); now = { name: want, s, g };
      }
      if (now && q.soon) get(q.soon); // 先把下一首載好
      // 手機聲
      const hear = new Set(); let near = 0;
      if (q.phones) for (const p of q.list) {
        let e = live.get(p.key); const d = Math.hypot(p.x, p.z), v = p.v || 1; hear.add(p.key); near = Math.max(near, v * Math.max(0, 1 - d / 9));
        if (!e) { const g = AC.createGain(), n = AC.createPanner(); n.panningModel = low ? 'equalpower' : 'HRTF'; n.distanceModel = 'inverse'; n.refDistance = 2.4; n.rolloffFactor = 1.5; g.gain.value = 0; g.connect(n).connect(phoneBus); e = { kind: p.kind, g, n, end: 0, at: -1 }; live.set(p.key, e); }
        if (t > e.end) next(e, t);
        if (t - e.at < .1) continue; e.at = t; // 一秒更新十次就夠;每格都更新,手機會越積越多、越來越頓
        if (e.n.positionX) { e.n.positionX.setTargetAtTime(p.x, t, .06); e.n.positionY.setTargetAtTime(p.y, t, .06); e.n.positionZ.setTargetAtTime(p.z, t, .06); } else e.n.setPosition(p.x, p.y, p.z);
        level(e.g, v * Math.min(1, Math.max(0, (24 - d) / 8)));
      }
      for (const [k, e] of live) if (!hear.has(k)) { live.delete(k); fade(e, t, .12); }
      if (t - last > .1) { last = t; level(musicBus, m * S.music / 100 * q.vol * (1 - .5 * near)); level(sfxBus, m * S.sound / 100); level(phoneBus, m * S.sound / 100 * (q.hush ? .3 : 1)); tone.frequency.setTargetAtTime(q.dull ? 420 : 18000, t, .2); }
    },
    // 手機泡水:聲音往下掉、咕嚕咕嚕,然後斷掉
    drown(key) { const e = live.get(key); if (!e) return; live.delete(key); const t = AC.currentTime; if (e.s) { e.s.playbackRate.setValueAtTime(1, t); e.s.playbackRate.exponentialRampToValueAtTime(.18, t + .75); } fade(e, t, .22, .5);
      for (let i = 0; i < 7; i++) { const o = AC.createOscillator(), g = AC.createGain(), a = t + .15 + i * .09; o.frequency.setValueAtTime(260 + Math.random() * 260, a); o.frequency.exponentialRampToValueAtTime(900, a + .07); g.gain.setValueAtTime(.12, a); g.gain.exponentialRampToValueAtTime(.001, a + .08); o.connect(g).connect(e.n); o.start(a); o.stop(a + .09); }
      setTimeout(() => e.n.disconnect(), 1800); },
  };
  function fade(e, t, k, wait = 0) { e.g.gain.cancelScheduledValues(t); e.g.gain.setTargetAtTime(0, t + wait, k); if (e.s) try { e.s.stop(t + wait + 1); } catch {} if (!wait) setTimeout(() => e.n.disconnect(), 1400); }
  function next(e, t) { // 滑短影音:播完或滑到一半就換下一支
    const a = CLIPS[e.kind]; if (!e.q || !e.q.length) e.q = [...a].sort(() => Math.random() - .5); const last = e.clip, n = e.q[0] === last && a.length > 1 && e.q.length > 1 ? e.q.splice(1, 1)[0] : e.q.shift(), b = get(n);
    if (!b) { e.q.unshift(n); e.end = t + .1; return; } const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.connect(g).connect(e.g); s.start(t); const whole = b.duration, cut = e.kind === 'video' && last && Math.random() < .35 ? 2.4 + Math.random() * 2.6 : whole; if (cut < whole) { g.gain.setTargetAtTime(0, t + cut, .02); s.stop(t + cut + .2); }
    e.s = s; e.clip = n; e.end = t + cut + GAP[e.kind];
  }
  document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden) AC.suspend(); else AC.resume(); });
  return A;
}
