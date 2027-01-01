// A real-time guitar without a single audio file: Karplus-Strong string synthesis.
window.Sound = (() => {
  const OPEN = [82.41, 110, 146.83, 196, 246.94, 329.63]; // E A D G B E
  let ctx, out, buffers, pump, on = false;

  function string(freq) {
    const sr = ctx.sampleRate, len = sr * 3 | 0, period = Math.round(sr / freq);
    const buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < period; i++) d[i] = last = last * .45 + (Math.random() * 2 - 1) * .55; // the pick
    for (let i = period; i < len; i++) {                                                     // the string
      const a = d[i - period], b = i > period ? d[i - period - 1] : 0;
      d[i] = (a * .52 + b * .48) * .9975;
    }
    for (let i = 0; i < 2000; i++) d[len - 1 - i] *= i / 2000;
    return buf;
  }

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const amp = ctx.createWaveShaper(), cab = ctx.createBiquadFilter(), echo = ctx.createDelay(1), fb = ctx.createGain();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) curve[i] = Math.tanh((i / 512 - 1) * 2.6);
    amp.curve = curve;
    cab.type = 'lowpass'; cab.frequency.value = 3400;
    echo.delayTime.value = .27; fb.gain.value = .22;
    out = ctx.createGain(); out.gain.value = .5;
    out.connect(amp); amp.connect(cab); cab.connect(ctx.destination);
    cab.connect(echo); echo.connect(fb); fb.connect(echo); fb.connect(ctx.destination);
    buffers = OPEN.map(string);

    // the coffee machine: a 50 Hz vibration pump plus the hiss of water
    pump = ctx.createGain(); pump.gain.value = 0; pump.connect(ctx.destination);
    const hum = ctx.createOscillator(), low = ctx.createBiquadFilter(), hiss = ctx.createBufferSource(), band = ctx.createBiquadFilter(), soft = ctx.createGain();
    hum.type = 'sawtooth'; hum.frequency.value = 50; low.type = 'lowpass'; low.frequency.value = 260;
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    hiss.buffer = noise; hiss.loop = true; band.type = 'bandpass'; band.frequency.value = 1500; band.Q.value = .6; soft.gain.value = .22;
    hum.connect(low); low.connect(pump); hiss.connect(band); band.connect(soft); soft.connect(pump);
    hum.start(); hiss.start();
  }

  function pluck(i, vel = .6, fret = 0, delay = 0) {
    if (!on) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buffers[i]; s.playbackRate.value = 2 ** (fret / 12);
    g.gain.value = Math.min(1, vel) * .6;
    s.connect(g); g.connect(out); s.start(ctx.currentTime + delay);
  }

  return {
    pluck,
    strum(frets, vel = .35) { frets.forEach((f, i) => f >= 0 && pluck(i, vel, f, i * .028)); },
    brew(level) { if (on) pump.gain.setTargetAtTime(level * .22, ctx.currentTime, .12); },
    toggle() {
      if (!ctx) init();
      on = !on; on ? ctx.resume() : ctx.suspend();
      return on;
    }
  };
})();
