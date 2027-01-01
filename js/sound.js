// A lead electric guitar without a single audio file, wired like a real rig:
// string and pickup -> overdrive pedal -> tube amp -> speaker cabinet -> a little room.
// All notes share one amp, so two notes at once growl together the way they do on a real one.
window.Sound = (() => {
  const LEAD = [64, 67, 69, 71, 74, 76]; // E minor pentatonic around the 12th fret (MIDI numbers)
  const notes = new Map(), voices = new Map();
  const knobs = { drive: .7, room: .2 };
  let ctx, input, push, wet, pump, on = false;
  try { Object.assign(knobs, JSON.parse(localStorage.tone || '{}')); } catch { }

  const hz = midi => 440 * 2 ** ((midi - 69) / 12);

  // Karplus-Strong: a pick stroke circling in a delay line becomes a steel string.
  function string(midi) {
    if (notes.has(midi)) return notes.get(midi);
    const f = hz(midi), sr = ctx.sampleRate, len = sr * 5 | 0;
    const soft = Math.min(.3, Math.max(.03, .3 * (82 / f) ** .8)); // thick strings lose their highs faster per turn
    const period = Math.floor(sr / f - soft), buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    // The stroke itself: harmonics of a string picked near the bridge, as the pickup hears them, plus a scratch of the pick.
    for (let n = 1; n * f < 6500; n++) {
      const level = (.35 + .65 * Math.abs(Math.sin(n * .17 * Math.PI))) / n ** 1.15, turn = 2 * Math.PI * n / period;
      for (let i = 0; i < period; i++) d[i] += level * Math.sin(turn * i);
    }
    for (let i = 0; i < period; i++) d[i] += (Math.random() * 2 - 1) * .07;
    const keep = 10 ** (-3 / (f * 9));
    for (let i = period; i < len; i++) d[i] = (d[i - period] * (1 - soft) + (i > period ? d[i - period - 1] : 0) * soft) * keep;
    // even the decay out a little, as a pushed amp does, so the note sings
    let env = 0; for (let i = 0; i < period * 2; i++) env += d[i] * d[i] / (period * 2);
    const slow = 1 / (sr * .02);
    for (let i = 0; i < len; i++) { env += (d[i] * d[i] - env) * slow; d[i] *= .22 / (env + 1e-7) ** .44 * Math.exp(-.35 * i / sr); }
    const n = { buf, rate: f * (period + soft) / sr }; // corrects the rounded period, so every fret is in tune
    notes.set(midi, n); return n;
  }

  function filter(type, freq, q = .7, gain = 0) {
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; f.gain.value = gain; return f;
  }
  function gain(v) { const g = ctx.createGain(); g.gain.value = v; return g; }
  // Lopsided soft clipping: the two halves of the wave fold differently, which gives the warm even harmonics.
  function tube(k, skew) {
    const s = ctx.createWaveShaper(), c = new Float32Array(4097), zero = Math.tanh(skew);
    for (let i = 0; i < 4097; i++) c[i] = Math.tanh((i / 2048 - 1) * k + skew) - zero;
    s.curve = c; s.oversample = '4x'; return s;
  }
  function plate(secs) {
    const sr = ctx.sampleRate, len = sr * secs | 0, ir = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let low = 0;
      for (let i = sr * .012 | 0; i < len; i++) { low += ((Math.random() * 2 - 1) - low) * .5; d[i] = low * Math.exp(-6.9 * i / len); }
    }
    return ir;
  }

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    input = gain(1); push = gain(1);
    const limit = ctx.createDynamicsCompressor(), master = gain(.5), out = gain(1), room = ctx.createConvolver();
    const rig = [
      filter('highpass', 130), filter('peaking', 750, .6, 5), push, tube(8, .35),            // pedal: tight lows, pushed mids
      filter('highpass', 90), filter('lowpass', 5200), gain(.62), tube(3.2, -.2),             // power tubes
      filter('highpass', 85), filter('peaking', 420, .9, -3), filter('peaking', 2100, .8, 4), // tone stack
      filter('lowpass', 4300, .9), filter('lowpass', 4500, .55), filter('lowpass', 6000),     // a 12-inch speaker
      gain(.42), out
    ];
    rig.reduce((a, b) => (a.connect(b), b), input);
    room.buffer = plate(1.5); wet = gain(0);
    out.connect(limit); out.connect(room);
    [room, filter('highpass', 300), filter('lowpass', 3800), wet, limit].reduce((a, b) => (a.connect(b), b));
    limit.threshold.value = -6; limit.ratio.value = 6; limit.attack.value = .003; limit.release.value = .15;
    limit.connect(master); master.connect(ctx.destination);

    // the coffee machine: a 50 Hz vibration pump plus the hiss of water
    pump = gain(0); pump.connect(ctx.destination);
    const hum = ctx.createOscillator(), hiss = ctx.createBufferSource(), low = filter('lowpass', 260), band = filter('bandpass', 1500, .6), air = gain(.22);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    hum.type = 'sawtooth'; hum.frequency.value = 50; hiss.buffer = noise; hiss.loop = true;
    hum.connect(low); low.connect(pump); hiss.connect(band); band.connect(air); air.connect(pump);
    hum.start(); hiss.start();
    tone();
  }

  function tone() {
    if (!ctx) return;
    push.gain.setTargetAtTime(.1 * 45 ** knobs.drive, ctx.currentTime, .02);
    wet.gain.setTargetAtTime(knobs.room * 1.5, ctx.currentTime, .02);
  }

  // A new note damps the older ones, like a soloist's hand. Notes struck together ring together.
  function play(midi, vel = .7, string_ = 'lead', delay = 0, scoop = false) {
    if (!on) return;
    const t = ctx.currentTime + delay + .004, { buf, rate } = string(midi);
    for (const [k, v] of voices) if (k === string_ || v.t < t - .07) {
      v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, .014); v.s.stop(t + .15); voices.delete(k);
    }
    const s = ctx.createBufferSource(), g = ctx.createGain(), lfo = ctx.createOscillator(), depth = gain(0), loud = .55 + .45 * Math.min(1, vel);
    s.buffer = buf; s.playbackRate.setValueAtTime(scoop ? rate * 2 ** (-1 / 12) : rate, t);
    if (scoop) s.playbackRate.setTargetAtTime(rate, t + .01, .022);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * 1.5, t + .002); g.gain.setTargetAtTime(loud, t + .006, .03);
    g.gain.setTargetAtTime(0, t + 3.6, .3);
    lfo.frequency.value = 5.2; depth.gain.setValueAtTime(0, t + .45); depth.gain.linearRampToValueAtTime(rate * .0045, t + 1);
    lfo.connect(depth); depth.connect(s.playbackRate); s.connect(g); g.connect(input);
    s.start(t); lfo.start(t); s.stop(t + 4.9); lfo.stop(t + 4.9);
    voices.set(string_, { s, g, t, midi, rate });
  }

  return {
    knobs, play,
    set(k, v) { knobs[k] = v; tone(); try { localStorage.tone = JSON.stringify(knobs); } catch { } },
    // Slide along the same string without picking again.
    slide(midi, string_) {
      const v = on && voices.get(string_);
      if (!v || ctx.currentTime - v.t > 3.4) return play(midi, .6, string_);
      v.s.playbackRate.cancelScheduledValues(ctx.currentTime);
      v.s.playbackRate.setTargetAtTime(v.rate * 2 ** ((midi - v.midi) / 12), ctx.currentTime, .016);
    },
    pluck(i, vel = .6, up = 0) { play(LEAD[i] + up, vel, 'hero' + i); },
    lick(list, vel = .6) { list.forEach((m, i) => play(m, vel + (i === list.length - 1 ? .2 : 0), 'lead' + i, i * .13, i === list.length - 1)); },
    brew(level) { if (on) pump.gain.setTargetAtTime(level * .22, ctx.currentTime, .12); },
    get on() { return on; },
    toggle() {
      if (!ctx) init();
      on = !on; on ? ctx.resume() : ctx.suspend();
      return on;
    }
  };
})();
