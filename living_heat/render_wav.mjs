/*
 * render_wav.mjs — the voice's witness, in the only currency sound has:
 * the sound itself. Boots the real engine in a vm (the witness_scan pattern),
 * reads the PURE plan (Harbor.sound.voiceAt) at control rate, and performs it
 * offline into a 16-bit PCM WAV — no WebAudio, no browser, no clock: the same
 * command bakes the same bytes forever, because the plan is pure in (s, t)
 * and the noise is the renderer's own seeded stream (mulberry32(424242), a
 * number no engine system owns).
 *
 * The synthesis is deliberately simple and honest — additive sines for the
 * drone and horns, seeded noise through one-pole filters for surf, rain,
 * wind, and thunder, one master lowpass riding the plan's muffle scalar. It
 * is a witness, not a masterpiece: every amplitude in it is a number the test
 * suite already bounds, and every event in it is a number the events table
 * lists. If the WAV and the table ever disagree, believe neither — suspect
 * the instrument first.
 *
 * Run:
 *   node render_wav.mjs                     → scene 0, 180 s, witness/harbor_voice.wav
 *   node render_wav.mjs 3 120 out.wav      → scene 3, 120 s, out.wav
 *
 * Also writes witness/events.txt (every horn and thunderclap, as t-seconds —
 * the table you can always re-scan from the engine) and witness/levels.csv
 * (per-second voice levels — the score the README's witness table quotes).
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import vm from "node:vm";

const SCENE = Number(process.argv[2] ?? 0);
const DUR = Number(process.argv[3] ?? 180);
const OUT = process.argv[4] ?? "witness/harbor_voice.wav";
const SR = 22050;          // sample rate — witness grade, not studio grade
const CTRL = 40;           // control rate for the plan, Hz
const NOISE_SEED = 424242; // the renderer's own stream — nobody else's

// ---------------------------------------------------------------- boot the engine
const MANIFEST = ["math.js", "style.js", "palettes.js", "time.js", "weather.js",
  "fog.js", "snow.js", "heat.js", "city-build.js", "sound.js", "render/city.js", "render/bridge.js",
  "render/sky.js", "render/water.js", "render/weather-fx.js", "render/fog.js",
  "render/snow.js", "render/heat.js", "render/scene.js", "audio.js", "app.js"];

function makeCtx() {
  const noop = () => {};
  return new Proxy({
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    createPattern: () => ({}),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
  }, {
    get(t, k) { return k in t ? t[k] : noop; },
    set() { return true; },
  });
}
const elements = {
  city: { width: 0, height: 0, _ctx: null,
    getContext() { return (this._ctx ??= makeCtx()); }, addEventListener() {} },
  "scene-name": { textContent: "" }, "scene-count": { textContent: "" },
  hint: { classList: { add() {} } },
};
const sandbox = {
  console, Math, Float64Array, Uint8ClampedArray, URLSearchParams,
  document: { getElementById: (id) => elements[id], createElement: () => elements.city },
  window: { innerWidth: 1280, innerHeight: 800, addEventListener() {} },
  location: { search: "", hash: "" },
  performance: { now: () => 0 },
  requestAnimationFrame: () => {},
  setTimeout: () => 0, clearTimeout: () => {},
};
sandbox.globalThis = sandbox;
for (const name of MANIFEST) {
  vm.runInNewContext(readFileSync(new URL(`./${name}`, import.meta.url), "utf8"), sandbox, { filename: name });
}
const H = sandbox.__harbor;
const s = H.buildScene(SCENE, 1280, 800);
const city = H.PALETTES[SCENE].name;

// ---------------------------------------------------------------- the plan at control rate
const nCtrl = Math.ceil(DUR * CTRL) + 2;
const C = {
  drone: new Float64Array(nCtrl), swell: new Float64Array(nCtrl),
  rain: new Float64Array(nCtrl), thunder: new Float64Array(nCtrl),
  wind: new Float64Array(nCtrl), muffle: new Float64Array(nCtrl),
  horn: new Float64Array(nCtrl), fog: new Float64Array(nCtrl),
  dir: new Int8Array(nCtrl), oct: new Int8Array(nCtrl),
};
for (let i = 0; i < nCtrl; i++) {
  const v = H.voiceAt(s, i / CTRL);
  C.drone[i] = v.drone; C.swell[i] = v.swell; C.rain[i] = v.rain;
  C.thunder[i] = v.thunder; C.wind[i] = v.wind; C.muffle[i] = v.muffle;
  C.horn[i] = v.trainHorn; C.dir[i] = v.hornDir; C.oct[i] = v.hornOct;
  let fh = 0;
  for (const h of v.ferryHorns) if (h > fh) fh = h;
  C.fog[i] = fh;
}
const lerpAt = (arr, t) => {
  const x = t * CTRL, i = Math.floor(x), f = x - i;
  const a = arr[i], b = arr[Math.min(i + 1, nCtrl - 1)];
  return a + (b - a) * f;
};
const stepAt = (arr, t) => arr[Math.min(Math.floor(t * CTRL), nCtrl - 1)];

// ---------------------------------------------------------------- the performance
const N = Math.floor(DUR * SR);
const out = new Float64Array(N);

// the renderer's noise, seeded and sealed
let na = NOISE_SEED >>> 0;
function noise() {
  na |= 0; na = (na + 0x6D2B79F5) | 0;
  let t = Math.imul(na ^ (na >>> 15), 1 | na);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1;
}

const TAU = Math.PI * 2;
// oscillator phases (radians, accumulated per sample)
let ph55 = 0, ph557 = 0, phHa = 0, phHb = 0, phF1 = 0, phF2 = 0;
// one-pole filter states
let surfL = 0, rainL = 0, windL = 0, thL = 0, mufL = 0;
const aFor = (fc) => 1 - Math.exp(-TAU * fc / SR);

for (let i = 0; i < N; i++) {
  const t = i / SR;
  const drone = lerpAt(C.drone, t), swell = lerpAt(C.swell, t);
  const rain = lerpAt(C.rain, t), wind = lerpAt(C.wind, t);
  const thun = lerpAt(C.thunder, t), muffle = lerpAt(C.muffle, t);
  const horn = lerpAt(C.horn, t), fogh = lerpAt(C.fog, t);

  const n = noise();
  // surf: noise under a 320 Hz lowpass
  surfL += aFor(320) * (n - surfL);
  // rain: noise above a 1200 Hz highpass (noise minus its lowpass)
  rainL += aFor(1200) * (n - rainL);
  const hp = n - rainL;
  // wind: noise under a 500 Hz lowpass
  windL += aFor(500) * (n - windL);
  // thunder: noise under a 180 Hz lowpass — the roll, not the crack
  thL += aFor(180) * (n - thL);

  // the drone: two detuned triangles (as sine + 3rd harmonic / 9, sign-flipped
  // — a triangle's odd harmonics fall as 1/n²), beating against each other
  ph55 += TAU * 55 / SR; ph557 += TAU * 55.7 / SR;
  const tri = (p) => { const sn = Math.sin(p); return sn + Math.sin(3 * p) / 9 - Math.sin(5 * p) / 25; };
  const droneSig = (tri(ph55) * 0.5 + tri(ph557) * 0.4) * drone * (0.6 + 0.4 * swell);
  const surfSig = surfL * drone * (0.5 + 0.5 * swell) * 2.2;
  const rainSig = hp * rain * 0.5;
  const windSig = windL * wind * 1.4;
  const thunSig = thL * thun * 9.0; // the plan's thunder is a sparse impulse; give the roll body

  // the train's horn: a saw-ish minor third, chord and octave per the plan
  const oct = stepAt(C.oct, t) ? 1.1892 : 1.0;
  const fa = (stepAt(C.dir, t) === 1 ? 233.08 : 207.65) * oct;
  const fb = (stepAt(C.dir, t) === 1 ? 311.13 : 277.18) * oct;
  phHa += TAU * fa / SR; phHb += TAU * fb / SR;
  const saw = (p) => { const sn = Math.sin(p); return sn - Math.sin(2 * p) / 2 + Math.sin(3 * p) / 3 - Math.sin(4 * p) / 4; };
  const hornSig = (saw(phHa) + saw(phHb)) * 0.5 * horn * 0.55;

  // the foghorn: G2 with a quieter octave
  phF1 += TAU * 98 / SR; phF2 += TAU * 196 / SR;
  const fogSig = (Math.sin(phF1) + 0.4 * Math.sin(phF2)) * fogh * 0.5;

  let y = droneSig + surfSig + rainSig + windSig + thunSig + hornSig + fogSig;

  // the muffle: one master lowpass, its cutoff riding the plan (350..5000 Hz)
  mufL += aFor(350 + 4650 * (1 - muffle)) * (y - mufL);
  out[i] = mufL;
}

// soft clip and normalize
let peak = 0;
for (let i = 0; i < N; i++) { out[i] = Math.tanh(out[i] * 1.1); if (Math.abs(out[i]) > peak) peak = Math.abs(out[i]); }
const gain = peak > 0 ? 0.89 / peak : 1;

// ---------------------------------------------------------------- the WAV
const buf = Buffer.alloc(44 + N * 2);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write("WAVE", 8);
buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28);
buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
buf.write("data", 36); buf.writeUInt32LE(N * 2, 40);
let rms = 0;
for (let i = 0; i < N; i++) {
  const v = Math.max(-1, Math.min(1, out[i] * gain));
  rms += v * v;
  buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
}
rms = Math.sqrt(rms / N);
mkdirSync(new URL("./witness", import.meta.url), { recursive: true });
writeFileSync(new URL(`./${OUT}`, import.meta.url), buf);

// ---------------------------------------------------------------- the tables
// events: rising edges of the train horn (two blasts per clearing), thunder
// (rising past 0.05), and each ferry's lap edge — re-scannable from the pure
// plan at any t, which is the whole point.
const events = [];
{
  let prevHorn = 0, prevThun = 0;
  const prevU = s.ferries.map((f) => ((0 / f.period + f.offset) % 1 + 1) % 1);
  for (let t = 0.01; t <= DUR; t += 0.01) {
    const v = H.voiceAt(s, t);
    if (v.trainHorn >= 0.05 && prevHorn < 0.05) events.push([t, "train horn blast", v.hornDir === 1 ? "→ eastbound chord" : "← westbound chord"]);
    prevHorn = v.trainHorn;
    if (v.thunder >= 0.05 && prevThun < 0.05) events.push([t, "thunder", `delay ${H.thunderDelay(s).toFixed(2)} s behind the flash`]);
    prevThun = v.thunder;
    s.ferries.forEach((f, fi) => {
      const u = ((t / f.period + f.offset) % 1 + 1) % 1;
      if (u < prevU[fi]) events.push([t, `ferry ${fi} lap edge`, `period ${f.period.toFixed(1)} s, sounds up at level ${(v.ferryHorns[fi]).toFixed(2)}`]);
      prevU[fi] = u;
    });
  }
}
const evLines = [`# events — ${city} (scene ${SCENE}), t ∈ [0, ${DUR}] s`,
  `# every row is a rising edge of a pure plan quantity; re-scan with render_wav.mjs`,
  `# t(s)\tevent\tnote`];
for (const [t, what, note] of events) evLines.push(`${t.toFixed(2)}\t${what}\t${note}`);
writeFileSync(new URL("./witness/events.txt", import.meta.url), evLines.join("\n") + "\n");

// levels: per-second maxima/means for the score
const lvLines = ["# per-second voice levels — " + city + " (scene " + SCENE + ")",
  "t\tdrone\tswell\train\tthunder\twind\tmuffle\ttrainHorn\tfoghorn"];
for (let sec = 0; sec < DUR; sec++) {
  let dSum = 0, swS = 0, rM = 0, thM = 0, wM = 0, mM = 0, hM = 0, fM = 0, n = 0;
  for (let t = sec; t < sec + 1; t += 0.05) {
    const v = H.voiceAt(s, t);
    dSum += v.drone; swS += v.swell; n++;
    rM = Math.max(rM, v.rain); thM = Math.max(thM, v.thunder);
    wM = Math.max(wM, v.wind); mM = Math.max(mM, v.muffle);
    hM = Math.max(hM, v.trainHorn);
    fM = Math.max(fM, ...v.ferryHorns);
  }
  lvLines.push([sec, (dSum / n).toFixed(3), (swS / n).toFixed(3), rM.toFixed(3),
    thM.toFixed(3), wM.toFixed(3), mM.toFixed(3), hM.toFixed(3), fM.toFixed(3)].join("\t"));
}
writeFileSync(new URL("./witness/levels.csv", import.meta.url), lvLines.join("\n") + "\n");

console.log(`baked ${OUT}: scene ${SCENE} (${city}), ${DUR} s @ ${SR} Hz mono 16-bit`);
console.log(`  peak ${peak.toFixed(3)} → normalized ×${gain.toFixed(3)} · RMS ${rms.toFixed(4)}`);
console.log(`  events: ${events.length} (witness/events.txt) · levels: ${DUR} rows (witness/levels.csv)`);