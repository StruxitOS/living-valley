/* All sound is synthesised in the browser (no audio files).
   Layers: wind, running water, the failing well, footsteps, door, machinery,
   and the two halves of the Return (hum + a voice that never becomes a word). */
(function (K) {
  var A = K.Audio = { ctx: null, ready: false, wind: null, water: null, well: null, master: null };

  function noiseBuffer(ctx, seconds, type) {
    var n = ctx.sampleRate * seconds, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    var last = 0;
    for (var i = 0; i < n; i++) {
      var w = Math.random() * 2 - 1;
      if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else d[i] = w;
    }
    return b;
  }

  A.init = function () {
    if (A.ready) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var ctx = A.ctx = new AC();
    A.master = ctx.createGain(); A.master.gain.value = 0.9; A.master.connect(ctx.destination);
    A.brown = noiseBuffer(ctx, 4, 'brown');
    A.white = noiseBuffer(ctx, 3, 'white');
    // wind
    A.wind = loopNoise(A.brown, 'lowpass', 700, 0.0);
    // water
    A.water = loopNoise(A.white, 'bandpass', 1200, 0.0, 0.7);
    // well trickle
    A.well = loopNoise(A.white, 'bandpass', 2400, 0.0, 1.4);
    // rain
    A.rain = loopNoise(A.white, 'highpass', 3200, 0.0);
    // night insects
    A.night = loopNoise(A.white, 'bandpass', 5200, 0.0, 9);
    A.ready = true;
  };

  function loopNoise(buf, ftype, freq, gain, q) {
    var ctx = A.ctx;
    var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    var f = ctx.createBiquadFilter(); f.type = ftype; f.frequency.value = freq; if (q) f.Q.value = q;
    var g = ctx.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(A.master); src.start();
    return { src: src, filter: f, gain: g };
  }

  function env(g, t0, a, peak, d) {
    g.gain.cancelScheduledValues(t0); g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  }

  function burst(freq, dur, peak, type, q) {
    if (!A.ready) return;
    var ctx = A.ctx, t = ctx.currentTime;
    var s = ctx.createBufferSource(); s.buffer = A.white; s.loop = true;
    var f = ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq; if (q) f.Q.value = q;
    var g = ctx.createGain(); env(g, t, 0.01, peak, dur);
    s.connect(f); f.connect(g); g.connect(A.master); s.start(t, Math.random() * 2); s.stop(t + dur + 0.1);
  }

  // title-screen drums: a slow hand-drum pattern that builds, then fades (played from a tap, so the browser allows sound)
  A.drums = function (seconds) {
    if (!A.ctx) return; var ctx = A.ctx, t0 = ctx.currentTime + 0.05, g = ctx.createGain(); g.gain.value = 0.0; g.connect(A.master);
    g.gain.linearRampToValueAtTime(0.9, t0 + 0.6); g.gain.setValueAtTime(0.9, t0 + seconds - 1.6); g.gain.linearRampToValueAtTime(0.0, t0 + seconds);
    var beat = 0.62, pat = [1, 0, 0.55, 0.7, 1, 0, 0.6, 0.45, 1, 0.5, 0.55, 0.7, 1, 0.8, 0.9, 1];
    for (var i = 0; i * beat * 0.5 < seconds; i++) {
      var v = pat[i % pat.length]; if (!v) continue; var t = t0 + i * beat * 0.5;
      var o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine';
      var hi = (i % 4 === 2 || i % 4 === 3); o.frequency.setValueAtTime(hi ? 150 : 92, t); o.frequency.exponentialRampToValueAtTime(hi ? 95 : 48, t + 0.22);
      og.gain.setValueAtTime(v * 0.8, t); og.gain.exponentialRampToValueAtTime(0.001, t + (hi ? 0.28 : 0.5));
      o.connect(og); og.connect(g); o.start(t); o.stop(t + 0.55);
      if (hi) { var nb = ctx.createBufferSource(); nb.buffer = A.white; var nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 1800; var ng = ctx.createGain(); ng.gain.setValueAtTime(v * 0.12, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.06); nb.connect(nf); nf.connect(ng); ng.connect(g); nb.start(t, Math.random() * 2, 0.08); }
    }
  };
  A.footstep = function (inChannel) { burst(inChannel ? 380 : 520, 0.12, 0.10, 'lowpass'); };
  A.blip = function () {
    if (!A.ready) return;
    var ctx = A.ctx, t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = 520; o.frequency.exponentialRampToValueAtTime(760, t + 0.08);
    env(g, t, 0.005, 0.06, 0.12); o.connect(g); g.connect(A.master); o.start(t); o.stop(t + 0.2);
  };
  A.thud = function () { burst(160, 0.5, 0.45, 'lowpass'); };
  A.grind = function (dur) { burst(260, dur, 0.22, 'bandpass', 4); burst(90, dur, 0.22, 'lowpass'); };
  A.clunk = function () { burst(300, 0.25, 0.3, 'bandpass', 2); burst(90, 0.3, 0.35, 'lowpass'); };

  A.groan = function () {
    if (!A.ready) return;
    var ctx = A.ctx, t = ctx.currentTime;
    [38, 57, 61].forEach(function (fr, i) {
      var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(fr * 0.8, t); o.frequency.linearRampToValueAtTime(fr * 1.25, t + 3.5);
      f.type = 'lowpass'; f.frequency.value = 220;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16 / (i + 1), t + 1.2); g.gain.linearRampToValueAtTime(0.0001, t + 4.2);
      o.connect(f); f.connect(g); g.connect(A.master); o.start(t); o.stop(t + 4.4);
    });
    burst(180, 3.5, 0.18, 'bandpass', 3);
  };

  // the hum under the Return: low, steady, slightly alive
  A.returnHum = function (dur) {
    if (!A.ready) return;
    var ctx = A.ctx, t = ctx.currentTime;
    var trem = ctx.createOscillator(), tg = ctx.createGain(); trem.frequency.value = 0.7; tg.gain.value = 0.04;
    var master = ctx.createGain(); master.gain.setValueAtTime(0.0001, t);
    master.gain.linearRampToValueAtTime(0.5, t + 2.5); master.gain.setValueAtTime(0.5, t + dur - 3); master.gain.linearRampToValueAtTime(0.0001, t + dur);
    trem.connect(tg); tg.connect(master.gain);
    [55, 110, 165.5].forEach(function (fr, i) {
      var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = i === 0 ? 'sawtooth' : 'sine'; o.frequency.value = fr; f.type = 'lowpass'; f.frequency.value = 420;
      g.gain.value = [0.22, 0.14, 0.06][i];
      o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.2);
    });
    master.connect(A.master); trem.start(t); trem.stop(t + dur + 0.2);
  };

  // a voice that is almost words: formant-filtered buzz with a ring-modulated edge
  A.voiceFragment = function (when, length, pitch) {
    if (!A.ready) return;
    var ctx = A.ctx, t = ctx.currentTime + when;
    var src = ctx.createOscillator(); src.type = 'sawtooth';
    src.frequency.setValueAtTime(pitch, t); src.frequency.linearRampToValueAtTime(pitch * 0.82, t + length);
    var out = ctx.createGain(); out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(0.5, t + 0.25); out.gain.setValueAtTime(0.5, t + length - 0.4); out.gain.linearRampToValueAtTime(0.0001, t + length);
    // formants glide between two vowel-like positions
    var forms = [[800, 450], [1150, 800], [2800, 2300]];
    forms.forEach(function (fm, i) {
      var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 9;
      f.frequency.setValueAtTime(fm[0], t); f.frequency.linearRampToValueAtTime(fm[1], t + length);
      var g = ctx.createGain(); g.gain.value = [1.0, 0.6, 0.25][i];
      src.connect(f); f.connect(g); g.connect(out);
    });
    // distortion: amplitude modulation at 38 Hz plus a low-pass so it stays muffled
    var ring = ctx.createGain(); ring.gain.value = 0.0;
    var lfo = ctx.createOscillator(); lfo.frequency.value = 38; var lg = ctx.createGain(); lg.gain.value = 0.9;
    lfo.connect(lg); lg.connect(ring.gain);
    out.connect(ring);
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    ring.connect(lp); lp.connect(A.master);
    src.start(t); src.stop(t + length + 0.1); lfo.start(t); lfo.stop(t + length + 0.1);
  };

  // a rising arpeggio for a level up
  A.levelUp = function () {
    if (!A.ready) return;
    var ctx = A.ctx, t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (fr, i) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = i > 2 ? 'triangle' : 'sine'; o.frequency.value = fr;
      var t0 = t + i * 0.09; env(g, t0, 0.01, 0.12, 0.9);
      o.connect(g); g.connect(A.master); o.start(t0); o.stop(t0 + 1);
    });
  };

  // per-frame: set layer levels from where the player is and what the world is doing
  A.update = function (dt, ctxInfo) {
    if (!A.ready) return;
    var t = A.ctx.currentTime;
    var windLevel = 0.16 * (ctxInfo.wind || 1) * (1 - 0.6 * ctxInfo.insideFactor) * (ctxInfo.muted ? 0 : 1) * (1 - 0.45 * ctxInfo.waterNear);
    A.wind.gain.gain.setTargetAtTime(windLevel * (0.8 + 0.2 * Math.sin(t * 0.3)), t, 0.4);
    A.wind.filter.frequency.setTargetAtTime(500 + 300 * Math.sin(t * 0.17), t, 0.5);
    A.water.gain.gain.setTargetAtTime(0.28 * ctxInfo.waterNear * (ctxInfo.muted ? 0 : 1), t, 0.3);
    A.well.gain.gain.setTargetAtTime(0.10 * ctxInfo.wellNear * ctxInfo.wellOutput, t, 0.3);
    A.rain.gain.gain.setTargetAtTime(0.11 * (ctxInfo.rain || 0) * (1 - 0.7 * ctxInfo.insideFactor), t, 0.5);
    A.night.gain.gain.setTargetAtTime(0.012 * (ctxInfo.night || 0) * (1 - ctxInfo.insideFactor) * (1 - (ctxInfo.rain || 0)) * (0.6 + 0.4 * Math.sin(t * 7)), t, 0.4);
  };
})(window.KESA);
