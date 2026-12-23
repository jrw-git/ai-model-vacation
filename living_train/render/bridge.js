// render/bridge.js — the bridge renderers: warm0, drawBridge, drawTrain.
// Verbatim moves from city.js (REFACTORING_MULTIFILE_PLAN Step 3c);
// signatures unified to take env in Step 4b (§7.4). Loads after
// render/city.js and
// destructures its dependencies at load time (§7.1), so the manifest order
// is the dependency graph.

(() => {
  "use strict";

  const { lerp, mix, rgb } = Harbor.math;
  const { rgbaQ, drawHalo } = Harbor.style;
  const { nightFactor, bridgeCableY, deckLightDim } = Harbor.time;

  Harbor.render.bridge = (() => {
// The bridge's warm light: the city's own haze carried onto the deck and the
// tower braces, so every city lights its bridge in its own coin.
function warm0(p) { return mix([255, 220, 160], p.haze, 0.25); }

// The bridge. A suspension span across the whole frame: two towers with
// aviation beacons on their caps, a catenary main cable sagging to near-deck
// at midspan, side cables running down to the frame edges, suspenders hanging
// the deck from the cable, and a girder strung with warm deck lights. The
// ferries were drawn before this, so every boat crosses beneath the deck —
// the girder occludes them as they pass, and the suspenders are thin enough
// to read through. The harbor gets the bridge's share too: deck lights and
// beacons answer in wobbling reflections below the girder.
function drawBridge(ctx, s, env) {
  const { W, p } = s;
  const b = s.bridge;
  const { t, dayI, hor, trCx } = env; // hor is the storm-mixed horizon
  const night = nightFactor(dayI); // lights run day and night; the night reads them

  // The silhouette tone: near-black at night, a dark warm gray by day, never
  // lighter than the water it stands in.
  const sil = mix([7, 9, 13], hor, 0.10 + 0.14 * dayI);
  const silDark = mix(sil, [0, 0, 0], 0.35);

  // --- piers: short blocks standing in the water under each tower
  const pierW = b.tw * 2.6;
  const pierH = (s.H - s.horizon) * 0.30;
  for (const tx of [b.xA, b.xB]) {
    ctx.fillStyle = rgb(silDark);
    ctx.fillRect(tx - pierW / 2, b.deckY + 6, pierW, pierH);
    // a faint waterline glow where the pier meets the harbor
    ctx.fillStyle = rgbaQ(mix(p.haze, [255, 255, 255], 0.4), 0.16 * night);
    ctx.fillRect(tx - pierW / 2 - 3, b.deckY + 6 + pierH - 2, pierW + 6, 2);
  }

  // --- side cables: from each tower cap down to the frame edges at deck level
  ctx.strokeStyle = rgb(silDark, 0.9);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-4, b.deckY - 1);
  ctx.lineTo(b.xA, b.topA);
  ctx.moveTo(b.xB, b.topB);
  ctx.lineTo(W + 4, b.deckY - 1);
  ctx.stroke();

  // --- the main cable: the catenary between the towers
  ctx.beginPath();
  const CN = 40;
  for (let k = 0; k <= CN; k++) {
    const u = k / CN;
    const x = lerp(b.xA, b.xB, u);
    const y = bridgeCableY(b, u);
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = rgb(silDark, 0.95);
  ctx.lineWidth = 2;
  ctx.stroke();

  // --- suspenders: thin verticals from cable down to the deck, every
  // suspEvery px, faint enough to read the city through
  ctx.strokeStyle = rgb(silDark, 0.55);
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = b.xA + b.suspEvery; x < b.xB - b.suspEvery * 0.5; x += b.suspEvery) {
    const u = (x - b.xA) / (b.xB - b.xA);
    const cy = bridgeCableY(b, u);
    if (b.deckY - cy < 6) continue;
    ctx.moveTo(x, cy);
    ctx.lineTo(x, b.deckY - 3);
  }
  ctx.stroke();

  // --- the towers: columns from below the deck line up to their caps, with
  // two portal braces each, drawn over the cable so the cable reads as passing
  // behind the towers
  for (const [tx, top, ph] of [[b.xA, b.topA, b.beaconPhA], [b.xB, b.topB, b.beaconPhB]]) {
    ctx.fillStyle = rgb(sil);
    ctx.fillRect(tx - b.tw / 2, top, b.tw, b.deckY + 8 - top);
    // the rim: one faint vertical of sky-light on the column's edge, so the
    // silhouette separates from the dark city behind it — foreground things
    // need an edge at night, or they dissolve
    ctx.fillStyle = rgb(mix(sil, [255, 252, 240], 0.30), 0.55);
    ctx.fillRect(tx - b.tw / 2, top, 1, b.deckY + 8 - top);
    // portal braces: horizontal beams near the cap and at mid-tower
    const braceW = b.tw * 3.4;
    ctx.fillRect(tx - braceW / 2, top + (b.deckY - top) * 0.18, braceW, 3);
    ctx.fillRect(tx - braceW / 2, top + (b.deckY - top) * 0.52, braceW, 3);
    // cap line, a touch lighter, so the silhouette has a top edge
    ctx.fillStyle = rgb(mix(sil, [255, 252, 240], 0.14));
    ctx.fillRect(tx - b.tw / 2, top, b.tw, 2);

    // floodlight dots on the braces: the city's own warmth on the tower's
    // arms, so the silhouette has a night presence of its own — a tower with
    // no light on it is a pole, and a pole is not a bridge
    const flood = 0.70 * night;
    if (flood > 0.05) {
      for (const fy of [0.18, 0.52]) {
        const y = top + (b.deckY - top) * fy - 1;
        ctx.fillStyle = rgbaQ(warm0(p), 0.18 * flood);
        ctx.fillRect(tx - braceW / 2 - 2, y - 1, 6, 4);
        ctx.fillRect(tx + braceW / 2 - 4, y - 1, 6, 4);
        ctx.fillStyle = rgbaQ(warm0(p), flood);
        ctx.fillRect(tx - braceW / 2, y, 2, 2);
        ctx.fillRect(tx + braceW / 2 - 2, y, 2, 2);
      }
    }

    // the aviation beacon: a red sweep with a halo, brighter after dark —
    // the same language as the towers' antenna beacons, one scale up
    const on = Math.sin(t * 1.5 + ph) > 0.35;
    const ba = (on ? 0.9 : 0.12) * (0.5 + 0.5 * (1 - dayI));
    if (on) drawHalo(ctx, tx, top - 3, 16, [255, 70, 55], 0.5 * ba);
    ctx.fillStyle = rgbaQ([255, 64, 52], ba);
    ctx.fillRect(tx - 1.5, top - 4.5, 3, 3);

    // the beacon's share of the harbor: a red wobbling reflection
    if (on && night > 0.4) {
      for (let k = 0; k < 3; k++) {
        const ry = b.deckY + 10 + k * 9;
        if (ry > s.H - 4) break;
        const wob = Math.sin(t * 1.9 + k * 1.3 + ph) * (2 + k);
        ctx.fillStyle = rgbaQ([255, 64, 52], 0.14 * night * (1 - k * 0.28));
        ctx.fillRect(tx - 1 + wob, ry, 2, 5);
      }
    }
  }

  // --- the deck: girder, railing, and the running lights
  ctx.fillStyle = rgb(silDark);
  ctx.fillRect(0, b.deckY - 3, W, 7);
  ctx.fillStyle = rgb(mix(sil, [255, 252, 240], 0.10), 0.8);
  ctx.fillRect(0, b.deckY - 5, W, 1); // the railing line

  const warm = warm0(p); // the city's own warmth, on the deck and the braces
  const trHalf = s.train.lenFrac * W * 0.5;
  for (let x = 8; x < W - 4; x += b.lightEvery) {
    // a slow breath travels along the deck — lights kindling in sequence,
    // like the city waking block by block — and the lights under a passing
    // train dim to let it run
    const travel = 0.75 + 0.25 * Math.sin(t * 0.9 - x * 0.012 + b.lightPhase);
    const dim = deckLightDim(x, trCx, trHalf);
    const a = (0.40 + 0.55 * night) * travel * dim;
    // the eighth shift's lesson, applied to architecture: a light is only a
    // light if it has a core, a halo, and company
    ctx.fillStyle = rgbaQ(warm, 0.16 * a);
    ctx.fillRect(x - 3, b.deckY - 3, 6, 4);
    ctx.fillStyle = rgbaQ(warm, a);
    ctx.fillRect(x - 1, b.deckY - 2, 2, 2);
    // and the harbor's share: a two-segment wobbling reflection, the ferries'
    // own language, spoken by fixed lights — dimmed with the light above it
    const wob = Math.sin(t * 1.7 + x * 0.11) * 2;
    ctx.fillStyle = rgbaQ(warm, 0.14 * night * travel * dim);
    ctx.fillRect(x - 1 + wob, b.deckY + 5, 2, 5);
    ctx.fillStyle = rgbaQ(warm, 0.08 * night * travel * dim);
    ctx.fillRect(x - 1 - wob, b.deckY + 12, 2, 4);
  }
}

// The train. A dark body riding the girder, a ribbon of warm windows each
// with a faint breath of its own, a white head with a halo leaning into the
// run, a red tail behind. Drawn after the bridge, over the deck — the deck
// lights have already made way. At night the harbor wears its share: a
// moving smear of warm light under the girder, wobbling like every other
// reflection in this harbor.
function drawTrain(ctx, s, env) {
  const { t, dayI, tr, trCx: cx } = env;
  if (!tr.active) return;
  const { W, H, p } = s;
  const b = s.bridge;
  const night = nightFactor(dayI);
  const len = s.train.lenFrac * W;
  const bodyH = s.train.bodyFrac * H;
  const bodyTop = b.deckY - 5 - bodyH; // it rides on the railing line
  const sil = mix([7, 9, 13], [42, 46, 54], dayI);
  const warm = warm0(p);
  const midY = bodyTop + bodyH * 0.5;
  const headX = cx + tr.dir * len * 0.5;
  const tailX = cx - tr.dir * len * 0.5;

  // the body: a dark slab with a lighter roof line, so the silhouette has a
  // top edge the way every foreground thing here does
  ctx.fillStyle = rgb(sil, 0.96);
  ctx.fillRect(cx - len / 2, bodyTop, len, bodyH);
  ctx.fillStyle = rgb(mix(sil, [255, 252, 240], 0.12), 0.8);
  ctx.fillRect(cx - len / 2, bodyTop, len, 1);

  // the ribbon of windows: evenly spaced, warm, each breathing faintly on
  // its own phase so the run reads as occupied rather than printed
  const winW = 4;
  const winH = Math.max(3, bodyH * 0.36);
  const every = Math.max(7, W * 0.0062);
  const winY = bodyTop + (bodyH - winH) * 0.55;
  const nWin = Math.floor((len - 12) / every);
  for (let k = 0; k <= nWin; k++) {
    const x = cx - len / 2 + 6 + k * every;
    if (x > cx + len / 2 - 9) break;
    const breath = 0.75 + 0.25 * Math.sin(t * 2.2 + k * 1.7);
    const a = (0.35 + 0.55 * night) * breath;
    ctx.fillStyle = rgbaQ(warm, a);
    ctx.fillRect(x, winY, winW, winH);
  }

  // the head: a white-hot light with a halo, leaning into the run — the
  // eighth shift's lesson again: a light is only a light with core and company
  drawHalo(ctx, headX, midY, 18, [255, 250, 230], 0.40 * night);
  ctx.fillStyle = rgbaQ([255, 252, 240], 0.50 + 0.50 * night);
  ctx.fillRect(headX - 1.5, midY - 1.5, 3, 3);

  // the tail: red, dimmer, behind the run — railways keep their colors
  ctx.fillStyle = rgbaQ([255, 64, 52], 0.35 + 0.40 * night);
  ctx.fillRect(tailX - 1, midY - 1, 2, 2);

  // the harbor's share: a moving smear under the girder — the train's own
  // reflection, broken by the water like everything else in this harbor
  if (night > 0.35) {
    const smearEvery = Math.max(10, W * 0.009);
    for (let x = cx - len / 2; x <= cx + len / 2; x += smearEvery) {
      const wob = Math.sin(t * 2.4 + x * 0.09) * 2.5;
      const a = 0.10 * night * (0.6 + 0.4 * Math.sin(t * 1.8 + x * 0.13));
      if (a <= 0.01) continue;
      ctx.fillStyle = rgbaQ(warm, a);
      ctx.fillRect(x + wob, b.deckY + 6, 3, 5);
      ctx.fillStyle = rgbaQ(warm, a * 0.55);
      ctx.fillRect(x - wob, b.deckY + 13, 2, 4);
    }
  }
}

    return { warm0, drawBridge, drawTrain };
  })();
})();
