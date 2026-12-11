/* ============ audio.js — синтезований звук: двигун, кроки, місто, кав'ярня ============ */
(function () {
  const A = {
    ctx: null,
    master: null,
    musicGain: null,
    sfxGain: null,
    ambGain: null,
    engine: null,
    started: false,
    volume: 0.7,
  };

  A.init = function () {
    if (A.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    A.ctx = new AC();
    A.master = A.ctx.createGain();
    A.master.gain.value = A.volume;
    A.master.connect(A.ctx.destination);

    A.sfxGain = A.ctx.createGain();
    A.sfxGain.gain.value = 0.9;
    A.sfxGain.connect(A.master);

    A.ambGain = A.ctx.createGain();
    A.ambGain.gain.value = 0.0;
    A.ambGain.connect(A.master);

    A.musicGain = A.ctx.createGain();
    A.musicGain.gain.value = 0.0;
    A.musicGain.connect(A.master);

    A.noise = A.makeNoiseBuffer(3);
    A.startAmbience();
    A.started = true;
  };

  A.makeNoiseBuffer = function (sec) {
    const n = A.ctx.sampleRate * sec;
    const buf = A.ctx.createBuffer(1, n, A.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  };

  A.setVolume = function (v) {
    A.volume = v;
    if (A.master) A.master.gain.value = v;
  };

  /* фон міста: низький гул + вітер */
  A.startAmbience = function () {
    const src = A.ctx.createBufferSource();
    src.buffer = A.noise;
    src.loop = true;
    const lp = A.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 320;
    const g = A.ctx.createGain();
    g.gain.value = 0.16;
    src.connect(lp).connect(g).connect(A.ambGain);
    src.start();

    const wind = A.ctx.createBufferSource();
    wind.buffer = A.noise;
    wind.loop = true;
    const bp = A.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900;
    bp.Q.value = 0.5;
    const wg = A.ctx.createGain();
    wg.gain.value = 0.045;
    wind.connect(bp).connect(wg).connect(A.ambGain);
    wind.start();
    A.ambGain.gain.setTargetAtTime(0.9, A.ctx.currentTime, 1.4);
  };

  A.noiseBurst = function (o) {
    if (!A.ctx) return;
    o = o || {};
    const t = A.ctx.currentTime + (o.delay || 0);
    const src = A.ctx.createBufferSource();
    src.buffer = A.noise;
    src.playbackRate.value = o.rate || 1;
    const f = A.ctx.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.value = o.freq || 800;
    f.Q.value = o.q || 1;
    const g = A.ctx.createGain();
    const dur = o.dur || 0.08;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain || 0.2, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(A.sfxGain);
    src.start(t, Math.random() * 1.5, dur + 0.05);
  };

  A.tone = function (o) {
    if (!A.ctx) return;
    o = o || {};
    const t = A.ctx.currentTime + (o.delay || 0);
    const osc = A.ctx.createOscillator();
    osc.type = o.type || 'sine';
    const g = A.ctx.createGain();
    const dur = o.dur || 0.15;
    osc.frequency.setValueAtTime(o.freq || 440, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain || 0.12, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(A.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  };

  A.footstep = function (surface, run) {
    if (!A.ctx) return;
    const indoor = surface === 'wood' || surface === 'tile';
    A.noiseBurst({
      freq: indoor ? 1900 : surface === 'grass' ? 520 : 1150,
      q: indoor ? 2.2 : 0.8,
      dur: indoor ? 0.055 : 0.085,
      gain: run ? 0.15 : 0.09,
      rate: 0.8 + Math.random() * 0.5,
    });
    if (indoor) A.tone({ freq: 120, to: 70, dur: 0.06, gain: 0.05, type: 'sine' });
    else A.noiseBurst({ type: 'lowpass', freq: 260, dur: 0.07, gain: 0.07, rate: 0.7 });
  };

  A.door = function () {
    A.noiseBurst({ type: 'bandpass', freq: 380, q: 2.4, dur: 0.34, gain: 0.1, rate: 0.55 });
    A.tone({ freq: 190, to: 120, dur: 0.26, gain: 0.06, type: 'triangle' });
  };
  A.click = function () {
    A.tone({ freq: 660, to: 520, dur: 0.05, gain: 0.07, type: 'square' });
  };
  A.pick = function () {
    A.tone({ freq: 780, dur: 0.08, gain: 0.09, type: 'sine' });
    A.tone({ freq: 1180, dur: 0.1, gain: 0.06, delay: 0.07, type: 'sine' });
  };
  A.cash = function () {
    A.noiseBurst({ freq: 3600, q: 1.2, dur: 0.14, gain: 0.09 });
    A.tone({ freq: 1046, dur: 0.09, gain: 0.08, delay: 0.06 });
    A.tone({ freq: 1568, dur: 0.12, gain: 0.06, delay: 0.13 });
  };
  A.error = function () {
    A.tone({ freq: 220, to: 150, dur: 0.2, gain: 0.1, type: 'sawtooth' });
  };
  A.glass = function () {
    A.noiseBurst({ type: 'highpass', freq: 2600, dur: 0.26, gain: 0.24, rate: 1.4 });
    for (let i = 0; i < 9; i++) {
      A.tone({
        freq: 2400 + Math.random() * 3200,
        dur: 0.05 + Math.random() * 0.12,
        gain: 0.03 + Math.random() * 0.04,
        delay: 0.02 + Math.random() * 0.4,
        type: 'triangle',
      });
    }
    A.noiseBurst({ freq: 900, q: 0.7, dur: 0.4, gain: 0.12 });
  };
  A.eat = function () {
    A.noiseBurst({ freq: 700, q: 1.1, dur: 0.1, gain: 0.12, rate: 0.7 });
    A.noiseBurst({ freq: 520, q: 1.1, dur: 0.12, gain: 0.1, delay: 0.14, rate: 0.6 });
  };
  A.drink = function () {
    for (let i = 0; i < 3; i++)
      A.tone({ freq: 300 + i * 40, to: 180, dur: 0.13, gain: 0.06, delay: i * 0.15, type: 'sine' });
  };
  A.sleep = function () {
    A.tone({ freq: 140, to: 78, dur: 2.2, gain: 0.08, type: 'sine' });
    A.noiseBurst({ type: 'lowpass', freq: 500, dur: 1.6, gain: 0.04 });
  };
  A.horn = function () {
    A.tone({ freq: 420, dur: 0.34, gain: 0.08, type: 'square' });
    A.tone({ freq: 528, dur: 0.34, gain: 0.06, type: 'square' });
  };
  A.bird = function () {
    const f = 1800 + Math.random() * 1400;
    for (let i = 0; i < 3; i++)
      A.tone({ freq: f, to: f * 1.4, dur: 0.07, gain: 0.028, delay: i * 0.09, type: 'sine' });
  };
  A.police = function () {
    for (let i = 0; i < 2; i++) {
      A.tone({ freq: 760, dur: 0.3, gain: 0.05, delay: i * 0.34, type: 'square' });
      A.tone({ freq: 540, dur: 0.3, gain: 0.05, delay: i * 0.34 + 0.17, type: 'square' });
    }
  };

  /* ---- двигун ---- */
  A.engineStart = function () {
    if (!A.ctx || A.engine) return;
    const t = A.ctx.currentTime;
    const g = A.ctx.createGain();
    g.gain.value = 0.0001;
    g.gain.setTargetAtTime(0.16, t, 0.25);
    const lp = A.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    lp.Q.value = 3;
    const dist = A.ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i / 255) * 2 - 1;
      curve[i] = Math.tanh(x * 2.2);
    }
    dist.curve = curve;

    const o1 = A.ctx.createOscillator();
    o1.type = 'sawtooth';
    const o2 = A.ctx.createOscillator();
    o2.type = 'square';
    const o3 = A.ctx.createOscillator();
    o3.type = 'triangle';
    o1.frequency.value = 42;
    o2.frequency.value = 84;
    o3.frequency.value = 126;
    o1.connect(lp);
    o2.connect(lp);
    o3.connect(lp);
    lp.connect(dist).connect(g).connect(A.sfxGain);
    o1.start();
    o2.start();
    o3.start();

    /* шум повітря */
    const nsrc = A.ctx.createBufferSource();
    nsrc.buffer = A.noise;
    nsrc.loop = true;
    const nf = A.ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = 700;
    const ng = A.ctx.createGain();
    ng.gain.value = 0.0;
    nsrc.connect(nf).connect(ng).connect(A.sfxGain);
    nsrc.start();

    A.engine = { g, lp, o1, o2, o3, ng, nf };
  };
  A.engineUpdate = function (rpm, load) {
    const e = A.engine;
    if (!e || !A.ctx) return;
    const t = A.ctx.currentTime;
    const f = 38 + rpm * 118;
    e.o1.frequency.setTargetAtTime(f, t, 0.05);
    e.o2.frequency.setTargetAtTime(f * 2.02, t, 0.05);
    e.o3.frequency.setTargetAtTime(f * 3.02, t, 0.05);
    e.lp.frequency.setTargetAtTime(700 + rpm * 2600, t, 0.08);
    e.g.gain.setTargetAtTime(0.1 + rpm * 0.07, t, 0.1);
    e.ng.gain.setTargetAtTime(load * 0.05, t, 0.15);
    e.nf.frequency.setTargetAtTime(600 + rpm * 900, t, 0.1);
  };
  A.engineStop = function () {
    const e = A.engine;
    if (!e) return;
    const t = A.ctx.currentTime;
    e.g.gain.setTargetAtTime(0.0001, t, 0.12);
    e.ng.gain.setTargetAtTime(0, t, 0.1);
    e.o1.stop(t + 0.6);
    e.o2.stop(t + 0.6);
    e.o3.stop(t + 0.6);
    A.engine = null;
  };

  window.Sound = A;
})();
