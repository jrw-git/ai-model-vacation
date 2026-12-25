// audio.js — the live voice: a thin WebAudio layer that performs the plan
// sound.js computes. The sixteenth shift's second addition, and the lineage's
// first system that makes NO canvas calls at all — it rides beside the
// renderers, never among them, which is why every golden op hash in this
// edition is byte-identical to the hush's: the voice adds no pixels.
//
// Design rules, in the house style:
//   · The plan is pure; the performance is not. Every parameter rides
//     setTargetAtTime (smoothed), so the layer never allocates per frame and
//     never clicks. Nothing here is a witness — timbre is taste, not op
//     stream — which is also why the noise buffer may use Math.random: it is
//     texture, and texture has no table to regenerate.
//   · No AudioContext, no voice. The headless harness (and any browser that
//     lacks WebAudio) loads this file and gets a silent stub whose update()
//     is a no-op — the engine never learns the difference.
//   · Sound is opt-in. Browsers require a user gesture before audio may
//     start, and the harbor respects that twice over: nothing is built until
//     the first 'm' keypress, and 'm' toggles the master gain thereafter.
//     The gesture requirement and the politeness requirement agree.
//
// Loads after render/scene.js and before app.js (app.js calls
// Harbor.audio.update each frame and Harbor.audio.toggle on 'm').

(() => {
  "use strict";

  const { voiceAt } = Harbor.sound;

  const AC = typeof window !== "undefined"
    ? (window.AudioContext || window.webkitAudioContext || null)
    : (typeof AudioContext !== "undefined" ? AudioContext : null);

  // The silent stub: same surface, zero sound. Loaded in the headless
  // harness, where the voice is heard by nobody and must cost nothing.
  function makeStub() {
    return {
      supported: false, live: false,
      unlock() {}, toggle() { return false; }, update() {},
    };
  }

  if (!AC) {
    Harbor.audio = makeStub();
    return;
  }

  // The harbor's chord, in Hz: the train's horn is a minor third (B♭3 + D♭4),
  // the foghorn a low G2 with its octave — the two sounds that most mean
  // "the harbor is speaking" to anyone who has ever stood on a wharf.
  const HORN_A = 233.08, HORN_B = 311.13; // B♭3, D♭4
  const HORN_A_ALT = 207.65, HORN_B_ALT = 277.18; // G♭3, B♭3 — the other direction's call
  const FOGHORN = 98.0, FOGHORN_OCT = 196.0; // G2 + G3

  Harbor.audio = (() => {
    let ctx = null;
    let n = null; // nodes
    let muted = true;
    let noiseBuf = null;

    // Two seconds of white noise, looped by every noisy voice. Math.random is
    // fine here: timbre, not witness (see header).
    function makeNoise() {
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return buf;
    }

    // One noisy voice: looping noise → filter → gain → muffle bus.
    function noiseVoice(type, freq, q) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = type;
      filt.frequency.value = freq;
      if (q !== undefined) filt.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(filt); filt.connect(gain); gain.connect(n.muffleBus);
      src.start();
      return { gain, filt };
    }

    function build() {
      ctx = new AC();
      noiseBuf = makeNoise();

      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      // The muffle bus: one lowpass the whole mix passes through, its cutoff
      // riding the plan's muffle scalar (5 kHz in clear air → 350 Hz in a
      // deep drift). This is the menu's "muffled hush", as a filter.
      const muffleBus = ctx.createBiquadFilter();
      muffleBus.type = "lowpass";
      muffleBus.frequency.value = 5000;
      muffleBus.Q.value = 0.4;
      muffleBus.connect(master);

      n = { master, muffleBus };

      // the drone: two detuned triangles a half-step apart — the harbor's
      // low voice, beating slowly against itself
      const droneGain = ctx.createGain();
      droneGain.gain.value = 0;
      droneGain.connect(muffleBus);
      for (const f of [55, 55.7]) {
        const o = ctx.createOscillator();
        o.type = "triangle";
        o.frequency.value = f;
        o.connect(droneGain);
        o.start();
      }
      n.droneGain = droneGain;

      // the surf: noise under a 320 Hz lowpass — water against piling
      n.surf = noiseVoice("lowpass", 320);
      // the rain: noise above a 1200 Hz highpass — hiss on the water
      n.rain = noiseVoice("highpass", 1200);
      // the wind: noise under a 500 Hz lowpass — the weather's breath
      n.wind = noiseVoice("lowpass", 500);
      // the thunder: noise under a 180 Hz lowpass — the roll, not the crack
      n.thunder = noiseVoice("lowpass", 180);

      // the train's horn: a minor third, ready to swap chord by direction
      const hornGain = ctx.createGain();
      hornGain.gain.value = 0;
      hornGain.connect(muffleBus);
      const h1 = ctx.createOscillator();
      const h2 = ctx.createOscillator();
      h1.type = "sawtooth"; h2.type = "sawtooth";
      h1.frequency.value = HORN_A; h2.frequency.value = HORN_B;
      // the saws are harsh raw material; the horn's own lowpass softens them
      const hornLP = ctx.createBiquadFilter();
      hornLP.type = "lowpass"; hornLP.frequency.value = 1400;
      h1.connect(hornLP); h2.connect(hornLP);
      hornLP.connect(hornGain);
      h1.start(); h2.start();
      n.hornGain = hornGain; n.h1 = h1; n.h2 = h2;

      // the foghorn: a low G2 with its octave, one shared voice — the plan
      // reduces the ferries' blasts to their maximum, because a harbor has
      // one foghorn even when it has many ships
      const fogGain = ctx.createGain();
      fogGain.gain.value = 0;
      fogGain.connect(muffleBus);
      const f1 = ctx.createOscillator();
      const f2 = ctx.createOscillator();
      f1.type = "sine"; f2.type = "sine";
      f1.frequency.value = FOGHORN; f2.frequency.value = FOGHORN_OCT;
      const f2g = ctx.createGain();
      f2g.gain.value = 0.4; // the octave rides quieter
      f1.connect(fogGain); f2.connect(f2g); f2g.connect(fogGain);
      f1.start(); f2.start();
      n.fogGain = fogGain;
    }

    function set(param, v, tc) {
      param.setTargetAtTime(v, ctx.currentTime, tc === undefined ? 0.08 : tc);
    }

    return {
      supported: true,
      get live() { return ctx !== null && !muted; },

      // First gesture: build (or resume) and unmute. Safe to call often.
      unlock() {
        if (ctx === null) {
          try { build(); } catch (e) { return; } // no WebAudio after all — stay silent
        }
        if (ctx.state === "suspended") ctx.resume();
        muted = false;
        set(n.master.gain, 0.9, 0.5);
      },

      // 'm': build on first press (it arrives inside a user gesture, as
      // browsers require), then toggle. Returns the new audibility.
      toggle() {
        if (ctx === null) { this.unlock(); return this.live; }
        muted = !muted;
        set(n.master.gain, muted ? 0 : 0.9, 0.15);
        return !muted;
      },

      // Per-frame performance of the plan. Called with the CURRENT scene and
      // the engine clock; a stub no-op in the harness.
      update(s, t) {
        if (ctx === null || muted) return;
        const v = voiceAt(s, t);
        set(n.droneGain.gain, 0.50 * v.drone * (0.6 + 0.4 * v.swell));
        set(n.surf.gain.gain, 0.34 * v.drone * (0.5 + 0.5 * v.swell));
        set(n.rain.gain.gain, 0.26 * v.rain);
        set(n.wind.gain.gain, 0.20 * v.wind);
        set(n.thunder.gain.gain, 0.85 * v.thunder);
        set(n.muffleBus.frequency, 350 + 4650 * (1 - v.muffle), 0.25);
        set(n.hornGain.gain, 0.34 * v.trainHorn, 0.02);
        if (v.trainHorn > 0.01) {
          // the chord answers the direction: one way up the span, the other
          // down — the horn says which way the train means to go
          const a = v.hornDir === 1 ? HORN_A : HORN_A_ALT;
          const b = v.hornDir === 1 ? HORN_B : HORN_B_ALT;
          const oct = v.hornOct ? 1.1892 : 1.0; // +3 semitones on odd cycles
          set(n.h1.frequency, a * oct, 0.01);
          set(n.h2.frequency, b * oct, 0.01);
        }
        let fh = 0;
        for (const h of v.ferryHorns) if (h > fh) fh = h;
        set(n.fogGain.gain, 0.28 * fh, 0.03);
      },
    };
  })();
})();