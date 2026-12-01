'use strict';
/* Sad Albert Pro Max Ultra: a tiny scroll engine, no libraries. */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (p, a, b) => clamp((p - a) / (b - a));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const rand = (a, b) => a + Math.random() * (b - a);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(pointer: fine)').matches;

let VW = innerWidth, VH = innerHeight, DPR = Math.min(devicePixelRatio || 1, 1.75);
let LITE = false;
const mouse = { x: 0, y: 0, nx: 0, ny: 0, sx: 0, sy: 0 };
const scenes = [], resizers = [];

function scene(sel, update) {
  const el = $(sel), s = { el, stage: $('.stage', el), p: 0, update, seen: false };
  scenes.push(s);
  return s;
}
function sizeCanvas(c, w, h, dpr = DPR) {
  c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr));
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return g;
}

/* ───────── 1 · hero ───────── */
(() => {
  const world = $('#world3d'), stack = $('#stack'), layers = $$('.layer', stack), light = $('.layer.light');
  const mask = $('#typeMask'), titleUI = $('.title-ui'), caps = $$('.cap'), ex = $('.explode-ui'), list = $$('#layerList li');
  const tear = $('#tear'), far = $('#fxFar'), near = $('#fxNear'), cat = $('.layer img.cat');
  let mg, fg, ng, pw, ph, left, top, font, lines, origin, portrait, lastMask = -1;

  cat.addEventListener('click', () => { cat.classList.remove('hop'); void cat.offsetWidth; cat.classList.add('hop'); });
  cat.addEventListener('animationend', () => cat.classList.remove('hop'));

  function layout() {
    portrait = VW / VH < 1;
    const stageH = $('#hero .stage').clientHeight;
    if (portrait) { ph = stageH * .82; pw = ph * 16 / 9; }
    else { pw = Math.max(VW, stageH * 16 / 9) * 1.04; ph = pw * 9 / 16; }
    left = clamp(VW / 2 - (portrait ? .675 : .58) * pw, VW - pw, 0);
    top = portrait ? stageH - ph : (stageH - ph) * .4;
    Object.assign(stack.style, { width: pw + 'px', height: ph + 'px', left: left + 'px', top: top + 'px' });
    fg = sizeCanvas(far, pw, ph, 1); ng = sizeCanvas(near, pw, ph, 1);

    mg = sizeCanvas(mask, VW, stageH);
    const probe = 200;
    mg.font = `900 ${probe}px Inter, sans-serif`;
    if ('letterSpacing' in mg) mg.letterSpacing = '-9px';
    const wide = mg.measureText('ALBERT').width;
    font = Math.min(probe * VW * .9 / wide, stageH * .24);
    mg.font = `900 ${font}px Inter, sans-serif`;
    if ('letterSpacing' in mg) mg.letterSpacing = `${-font * .045}px`;
    const wA = mg.measureText('A').width, wAll = mg.measureText('ALBERT').width, wSad = mg.measureText('SAD').width;
    const y1 = stageH / 2 - font * .06, y2 = y1 + font * .88;
    lines = [['SAD', VW / 2 - wSad / 2, y1], ['ALBERT', VW / 2 - wAll / 2, y2]];
    origin = [VW / 2 - wAll / 2 + wA + font * .155, y2 - font * .42];
    lastMask = -1;
    $('.kicker', titleUI).style.top = Math.max(64, y1 - font * .84 - 52) + 'px';
    Object.assign($('.promax', titleUI).style, { top: y2 + font * .1 + 'px', bottom: 'auto' });
  }
  resizers.push(layout);

  function drawMask(z) {
    if (Math.abs(z - lastMask) < .0005) return;
    lastMask = z;
    const H = mask.height / DPR;
    mg.clearRect(0, 0, VW, H);
    if (z >= 1) return;
    mg.globalAlpha = 1 - seg(z, .78, 1);
    mg.fillStyle = '#000'; mg.fillRect(0, 0, VW, H);
    mg.globalCompositeOperation = 'destination-out';
    mg.globalAlpha = 1;
    const s = Math.pow(70, z * z * .35 + z * .65), t = easeOut(clamp(z * 1.6));
    mg.save();
    mg.translate(lerp(origin[0], VW / 2, t), lerp(origin[1], H / 2, t));
    mg.scale(s, s);
    mg.translate(-origin[0], -origin[1]);
    mg.font = `900 ${font}px Inter, sans-serif`;
    mg.fillStyle = '#000';
    for (const [txt, x, y] of lines) mg.fillText(txt, x, y);
    mg.restore();
    mg.globalCompositeOperation = 'source-over';
  }

  /* living details painted over the scenery */
  const drops = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random(), v: rand(.6, 1.2) }));
  const ripples = [], birds = Array.from({ length: 6 }, (_, i) => ({ x: .12 + i * .035 + rand(0, .03), y: .12 + rand(0, .1), f: rand(0, 6) }));
  const motes = Array.from({ length: 60 }, () => ({ x: Math.random(), y: rand(.72, 1), r: rand(.6, 2.4), s: rand(.2, 1), f: rand(0, 6) }));
  const flies = Array.from({ length: 5 }, (_, i) => ({ cx: .3 + i * .13, cy: rand(.76, .9), f: rand(0, 9), c: ['#ffb23e', '#5fb6ff', '#ff7aa8', '#ffe36a', '#c79bff'][i] }));
  let tearT = 0;

  function effects(t, dt) {
    const k = pw / 1920;
    fg.clearRect(0, 0, pw, ph); ng.clearRect(0, 0, pw, ph);
    /* rain under the cloud */
    fg.lineWidth = Math.max(.7, 1.1 * k); fg.strokeStyle = 'rgba(232,244,255,.6)'; fg.beginPath();
    for (const d of drops) {
      d.y += d.v * dt * 1.7; if (d.y > 1) { d.y -= 1; d.x = Math.random(); if (Math.random() < .12) ripples.push({ x: (1130 + d.x * 220) * k, y: rand(668, 730) * (ph / 1080), a: 1, s: .5 }); }
      const x = (1200 + d.x * 220 - d.y * 74) * k, y = (500 + d.y * 150) * (ph / 1080);
      fg.moveTo(x, y); fg.lineTo(x - 5 * k, y + 15 * k);
    }
    fg.stroke();
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i]; r.a -= dt * .8; if (r.a <= 0) { ripples.splice(i, 1); continue; }
      if (r.a > 1) continue; /* delayed rings wait their turn */
      const rad = (1 - r.a) * 60 * r.s * k + 2;
      fg.strokeStyle = `rgba(235,248,255,${r.a * .8})`; fg.beginPath(); fg.ellipse(r.x, r.y, rad, rad * .24, 0, 0, 7); fg.stroke();
    }
    /* birds */
    ng.strokeStyle = 'rgba(30,44,86,.85)'; ng.lineWidth = Math.max(1, 2.4 * k); ng.lineCap = 'round';
    for (const b of birds) {
      const x = ((b.x + t * .012) % 1.15 - .05) * pw, y = (b.y + Math.sin(t * .7 + b.f) * .012) * ph, w = 11 * k, f = Math.sin(t * 6 + b.f) * 6 * k;
      ng.beginPath(); ng.moveTo(x - w, y - f); ng.quadraticCurveTo(x - w * .4, y - 4 * k - f * .3, x, y); ng.quadraticCurveTo(x + w * .4, y - 4 * k - f * .3, x + w, y - f); ng.stroke();
    }
    for (const m of motes) {
      const x = ((m.x + Math.sin(t * .3 + m.f) * .01) % 1) * pw, y = (m.y - ((t * .015 * m.s + m.f) % .2)) * ph;
      ng.fillStyle = `rgba(255,232,160,${.35 + .35 * Math.sin(t * 2 + m.f)})`; ng.beginPath(); ng.arc(x, y, m.r * k * 1.6, 0, 7); ng.fill();
    }
    for (const b of flies) {
      const x = (b.cx + Math.sin(t * .5 + b.f) * .05) * pw, y = (b.cy + Math.sin(t * 1.3 + b.f * 2) * .03) * ph, w = Math.abs(Math.sin(t * 11 + b.f)) * 9 * k + 1.5;
      ng.fillStyle = b.c; ng.beginPath(); ng.ellipse(x - w * .6, y, w * .6, 6 * k, -.4, 0, 7); ng.ellipse(x + w * .6, y, w * .6, 6 * k, .4, 0, 7); ng.fill();
    }
    /* the tear: swell, fall, splash */
    tearT = (tearT + dt) % 3.4;
    const swell = seg(tearT, 0, 1.4), fall = seg(tearT, 1.4, 2.5);
    tear.style.transform = `scale(${fall >= 1 ? 0 : .4 + swell * .7})`;
    tear.style.top = (25.4 + fall * fall * 42) + '%';
    if (tearT >= 2.5 && tearT - dt < 2.5) for (let i = 0; i < 3; i++) ripples.push({ x: pw * .684, y: ph * .674, a: 1 + i * .25, s: 1.7 - i * .35 });
  }

  const Z = [-2, -1, 0, 1, 2, 2.5], depth = [.06, .12, .24, .52, 1, .1];
  scene('#hero', (p, t, dt) => {
    const zoom = seg(p, .015, .24);
    drawMask(zoom);
    titleUI.style.opacity = 1 - seg(p, 0, .06);
    titleUI.style.transform = `scale(${1 + seg(p, 0, .1) * .15})`;
    for (const c of caps) {
      const a = +c.dataset.from, b = +c.dataset.to, i = seg(p, a, a + .03), o = seg(p, b - .02, b);
      c.style.opacity = i * (1 - o);
      c.style.transform = `translateY(${(1 - easeOut(i)) * 60 - o * 50}px)`;
      c.style.filter = `blur(${(1 - i) * 14 + o * 10}px)`;
    }

    const e = ease(seg(p, .6, .73));
    const exploded = e > .001;
    world.classList.toggle('flat3d', e > .35);
    light.style.display = exploded ? 'none' : '';
    ex.style.opacity = seg(p, .66, .72);
    const active = Math.min(4, Math.floor(seg(p, .74, .98) * 5));
    list.forEach((li, i) => li.classList.toggle('on', i === active && p > .7));

    const dolly = seg(p, .1, .6) * .09;
    const sc = lerp(1 + dolly, portrait ? Math.min(.8 * VW / (1.14 * pw), .42) : .36, e);
    const tx = portrait ? lerp(0, VW / 2 - (left + pw / 2), e) : lerp(0, VW * .675 - (left + pw / 2), e);
    const ty = portrait ? lerp(0, VH * .52 - (top + ph / 2), e) : lerp(0, VH * .5 - (top + ph / 2), e);
    const ry = lerp(mouse.sx * 1.5, portrait ? 0 : -48, e) + (e > .9 ? mouse.sx * 5 : 0);
    const rx = lerp(-mouse.sy * 1, portrait ? 64 : 8, e);
    const rz = portrait ? -30 * e + (e > .9 ? Math.sin(t * .5) * 4 : 0) : 0;
    stack.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${sc}) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;

    const sway = FINE ? mouse.sx : Math.sin(t * .35) * .6;
    layers.forEach((l, i) => {
      const flat = 1 - e;
      const mx = -sway * depth[i] * pw * .014 * flat, my = (-mouse.sy * depth[i] * ph * .008 + dolly * depth[i] * ph * .1) * flat;
      const z = Z[i] * pw * (portrait ? .37 : .17) * e;
      const lift = e > .95 && p > .74 && i === active && !portrait ? pw * .06 : 0;
      l.style.transform = `translate3d(${mx}px,${my - lift}px,${z}px) scale(${1 + depth[i] * dolly * flat * .6 + (i < 5 ? .015 * flat : 0)})`;
      if (i < 5) {
        l.classList.toggle('frame', e > .3);
        l.style.filter = e > .95 && p > .74 && i !== active ? 'brightness(.62) saturate(.55)' : '';
      }
    });
    effects(t, dt);
  });
})();

/* ───────── 2 · who ───────── */
(() => {
  const root = $('#fillText'), items = [];
  const split = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(w); return; }
          const s = document.createElement('span'); s.className = 'w'; s.textContent = w; frag.append(s); items.push(s);
        });
        n.replaceWith(frag);
      } else if (n.tagName === 'IMG') items.push(n);
      else split(n);
    });
  };
  split(root);
  scene('#who', p => {
    const head = seg(p, .02, .86) * (items.length + 6);
    items.forEach((el, i) => {
      const a = .13 + .87 * clamp((head - i) / 6);
      el.style.opacity = a.toFixed(2);
      if (el.tagName === 'IMG') el.classList.toggle('lit', a > .6);
    });
    root.style.transform = `translateY(${lerp(3, -3, p)}vh) scale(${1 - seg(p, .92, 1) * .12})`;
    root.style.opacity = 1 - seg(p, .93, 1);
  });
})();

/* ───────── 3 · the chip ───────── */
(() => {
  const cv = $('#traces'), chip = $('#chip'), die = $('.die'), specs = $$('.spec'), head = $('.chip-head');
  let g, W, H, paths = [];
  function layout() {
    const stage = $('#specs .stage'); W = stage.clientWidth; H = stage.clientHeight;
    g = sizeCanvas(cv, W, H);
    const portrait = VW / VH < 1;
    const cx = W * .5, cy = H * (portrait ? .53 : .55), half = chip.offsetWidth / 2 + 8;
    paths = specs.map((s, i) => {
      const x = s.offsetLeft, y = s.offsetTop, w = s.offsetWidth, h = s.offsetHeight;
      if (portrait) {
        const col = i % 2 ? 1 : -1, above = i < 2;
        const ex = x + w / 2, ey = above ? y + h + 6 : y - 4;
        const sx = cx + col * half * .5, sy = above ? cy - half : cy + half;
        if (i >= 4) { const edge = col < 0 ? 10 : W - 10, ay = y + h * .4; return [[cx + col * half, cy + half * .3], [edge, cy + half * .3], [edge, ay], [col < 0 ? x + 6 : x + w - 6, ay]]; }
        return [[sx, sy], [sx, (sy + ey) / 2], [ex, (sy + ey) / 2], [ex, ey]];
      }
      const lefty = i < 3, ex = lefty ? x + w * .82 : x + w * .18, ey = y + h * .42;
      const sx = cx + (lefty ? -half : half), sy = cy + ((i % 3) - 1) * half * .5, mid = lerp(sx, ex, .45 + (i % 3) * .06);
      return [[sx, sy], [mid, sy], [mid, ey], [ex, ey]];
    });
  }
  resizers.push(layout);

  function partial(pts, f) {
    let total = 0; const lens = [];
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(l); total += l; }
    let left = total * f; const out = [pts[0]];
    for (let i = 1; i < pts.length && left > 0; i++) {
      const l = lens[i - 1], k = l ? Math.min(1, left / l) : 1;
      out.push([lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]); left -= l;
    }
    return out;
  }
  const at = (pts, f) => { const q = partial(pts, f); return q[q.length - 1]; };

  scene('#specs', (p, t) => {
    const intro = ease(seg(p, 0, .2));
    die.style.transform = `rotateX(${(1 - intro) * 62}deg) rotateZ(${(1 - intro) * -35}deg) scale(${lerp(2.1, 1, intro)})`;
    die.style.setProperty('--glow', (.2 + intro * .35 + Math.sin(t * 2.4) * .08).toFixed(2));
    head.style.opacity = seg(p, .1, .2);
    g.clearRect(0, 0, W, H);
    paths.forEach((pts, i) => {
      const start = .2 + i * .085, f = ease(seg(p, start, start + .14));
      const s = specs[i];
      s.style.opacity = seg(p, start + .07, start + .16);
      s.style.transform = `translateY(${(1 - easeOut(seg(p, start + .07, start + .18))) * 30}px)`;
      const b = s.firstElementChild, to = +b.dataset.count, from = +(b.dataset.from || 0), dec = +(b.dataset.dec || 0);
      const val = lerp(from, to, easeOut(seg(p, start + .07, start + .2)));
      b.textContent = (b.dataset.pre || '') + val.toFixed(dec) + (b.dataset.suf || '');
      if (f <= 0) return;
      const q = partial(pts, f);
      g.lineJoin = 'round';
      g.strokeStyle = 'rgba(120,120,160,.35)'; g.lineWidth = 1.2;
      g.beginPath(); q.forEach((pt, j) => j ? g.lineTo(...pt) : g.moveTo(...pt)); g.stroke();
      const end = q[q.length - 1];
      g.fillStyle = '#a58bff'; g.beginPath(); g.arc(end[0], end[1], 3, 0, 7); g.fill();
      if (f >= 1) {
        const k = (t * .55 + i * .17) % 1;
        for (let n = 0; n < 12; n++) {
          const kk = k - n * .014; if (kk < 0) break;
          const pt = at(pts, kk);
          g.fillStyle = `hsla(${200 + i * 30},100%,70%,${1 - n / 12})`; g.beginPath(); g.arc(pt[0], pt[1], 2.4 - n * .15, 0, 7); g.fill();
        }
      }
    });
  });
})();

/* ───────── 5 · the fleet ───────── */
(() => {
  const cv = $('#city'), th = $('#thrust'), ship = $('#ship'), giant = $('#giant'), copy = $('.fleet-copy');
  let g, tg, W, H, sky, bands = [];
  let seed = 9; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function city(base, hmin, hmax, color, win) {
    const c = document.createElement('canvas'); c.width = Math.round(W * 1.5); c.height = H; const x = c.getContext('2d');
    for (let px = -10; px < c.width;) {
      const w = 12 + R() * Math.max(26, W * .035), h = H * (hmin + R() * R() * (hmax - hmin)), y = H * base - h;
      x.fillStyle = color; x.fillRect(px, y, w, H - y);
      if (R() < .5) x.fillRect(px + w * .2, y - h * .1, w * .55, h * .1);
      if (R() < .22) x.fillRect(px + w * .48, y - h * .35, 1.5, h * .35);
      if (win) for (let k = 0; k < 10; k++) { x.fillStyle = `rgba(255,205,150,${R() * .55})`; x.fillRect(px + 3 + R() * (w - 7), y + 6 + R() * h * .8, 2, 2); }
      px += w + R() * 7;
    }
    const f = x.createLinearGradient(0, H * .72, 0, H); f.addColorStop(0, 'rgba(228,150,134,0)'); f.addColorStop(1, 'rgba(228,150,134,.38)');
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = f; x.fillRect(0, 0, c.width, H);
    return c;
  }
  function layout() {
    const stage = $('#fleet .stage'); W = stage.clientWidth; H = stage.clientHeight;
    g = sizeCanvas(cv, W, H, Math.min(DPR, 1.4)); tg = sizeCanvas(th, W, H, 1);
    sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#2c1f3c'); sky.addColorStop(.45, '#694362'); sky.addColorStop(.75, '#c07a7a'); sky.addColorStop(1, '#f0a98c');
    seed = 9;
    bands = [[.9, .08, .3, '#a8697a', false, .12], [.98, .08, .27, '#7a4a68', true, .26], [1.07, .07, .23, '#3f2a47', true, .5]]
      .map(([b, a, z, col, win, speed]) => ({ c: city(b, a, z, col, win), speed }));
  }
  resizers.push(layout);
  const exhaust = [];

  scene('#fleet', (p, t, dt) => {
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const m = Math.min(W, H), ex = W * .74 - p * W * .08, ey = H * .3 + p * H * .06, r = m * .15;
    let halo = g.createRadialGradient(ex, ey, r * .9, ex, ey, r * 3.4);
    halo.addColorStop(0, 'rgba(255,226,170,.95)'); halo.addColorStop(.12, 'rgba(255,190,140,.45)'); halo.addColorStop(1, 'rgba(255,170,130,0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    g.fillStyle = '#4a3152'; g.beginPath(); g.arc(ex, ey, r, 0, 7); g.fill();
    const a = -.75 + p * .5, dx = ex + Math.cos(a) * r, dy = ey + Math.sin(a) * r;
    halo = g.createRadialGradient(dx, dy, 0, dx, dy, r * (.55 + Math.sin(t * 3) * .04));
    halo.addColorStop(0, '#fff'); halo.addColorStop(.15, 'rgba(255,240,200,.9)'); halo.addColorStop(1, 'rgba(255,220,160,0)');
    g.fillStyle = halo; g.fillRect(dx - r, dy - r, r * 2, r * 2);
    g.strokeStyle = 'rgba(255,226,210,.4)'; g.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const y = H * (.18 + i * .09), x = ((t * (14 + i * 9) + i * 397 - p * 600) % (W * 1.8) + W * 1.8) % (W * 1.8) - W * .4;
      g.beginPath(); g.moveTo(x, y + 50); g.lineTo(x + W * .22, y - 20); g.stroke();
    }
    for (const b of bands) g.drawImage(b.c, -((p * b.speed * W) % (W * .5)) + mouse.sx * b.speed * -18, (1 - p) * b.speed * 120);

    giant.style.transform = `translateX(${W * .3 - p * (giant.offsetWidth * .7)}px)`;

    const sw = ship.offsetWidth, sh = ship.offsetHeight || sw * .39;
    const portrait = VW / VH < 1;
    const enter = easeOut(seg(p, 0, .34)), drift = seg(p, .34, .72), leave = ease(seg(p, .72, 1));
    const x = lerp(-sw * 1.05, (W - sw) / 2 - W * .03, enter) + drift * W * (portrait ? -.3 : .06) + leave * W * 1.45;
    const y = H * (portrait ? .5 : .52) - sh / 2 + Math.sin(t * 1.3) * 9 - leave * H * .22 + mouse.sy * 10;
    const rot = lerp(7, 0, enter) - leave * 9 + Math.sin(t * .9) * .5;
    const s = lerp(.55, 1, enter) + leave * .25;
    ship.style.transform = `translate3d(${x}px,${y}px,0) rotate(${rot}deg) scale(${s})`;

    /* engine exhaust, behind the hull */
    tg.clearRect(0, 0, W, H);
    const nx = x + sw / 2 + (sw * .03 - sw / 2) * s, ny = y + sh / 2 + (sh * .43 - sh / 2) * s;
    for (let i = 0; i < (LITE ? 2 : 4); i++) exhaust.push({ x: nx + rand(-4, 8), y: ny + rand(-sh * .07, sh * .07) * s, vx: -rand(260, 620) - leave * 700, vy: rand(-28, 6), life: 1, r: rand(5, 17) * s });
    tg.globalCompositeOperation = 'lighter';
    for (let i = exhaust.length - 1; i >= 0; i--) {
      const q = exhaust[i]; q.life -= dt * 1.5; q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.life <= 0) { exhaust.splice(i, 1); continue; }
      tg.fillStyle = q.life > .7 ? `rgba(255,235,190,${q.life * .5})` : `rgba(255,120,80,${q.life * .22})`;
      const rr = q.r * (1.5 - q.life); tg.beginPath(); tg.ellipse(q.x, q.y, rr * 3.4, rr * .55, .06, 0, 7); tg.fill();
    }
    tg.globalCompositeOperation = 'source-over';
    copy.style.opacity = seg(p, .06, .18) * (1 - seg(p, .9, 1));
  });
})();

/* ───────── 6 · studio ───────── */
(() => {
  const cmp = $('#compare'), input = $('input', cmp);
  let touched = false;
  const set = v => cmp.style.setProperty('--x', v + '%');
  input.addEventListener('input', () => { touched = true; set(input.value); });
  const wiggle = t => {
    const r = cmp.getBoundingClientRect();
    if (!touched && r.top < VH && r.bottom > 0) set(50 + Math.sin(t / 900) * 32);
    requestAnimationFrame(wiggle);
  };
  if (!REDUCED) requestAnimationFrame(wiggle);

  const track = $('#track'), gal = $('#gallery');
  resizers.push(() => { gal.style.height = Math.max(VH * 2, track.scrollWidth - VW + VH * 1.3) + 'px'; });
  scene('#gallery', p => {
    const dist = Math.max(0, track.scrollWidth - VW);
    track.style.transform = `translate3d(${-seg(p, .04, .96) * dist}px,0,0)`;
    if (!FINE) $$('.card', track).forEach(c => {
      const r = c.getBoundingClientRect(), d = clamp((r.left + r.width / 2 - VW / 2) / VW, -1, 1);
      c.style.transform = `rotateY(${d * -22}deg) scale(${1 - Math.abs(d) * .08})`;
    });
  });
  $$('.card').forEach(c => {
    c.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.transform = `rotateY(${(x - .5) * 16}deg) rotateX(${(.5 - y) * 14}deg) scale(1.03)`;
      c.style.setProperty('--shine', (100 - x * 100) + '%'); c.style.setProperty('--so', 1);
    });
    c.addEventListener('pointerleave', () => { c.style.transform = ''; c.style.setProperty('--so', 0); });
  });
})();

/* ───────── 7 · bento, reveals, videos ───────── */
(() => {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
    if (e.target.classList.contains('t-cooked')) type();
  }), { threshold: .18 });
  $$('.reveal').forEach(el => io.observe(el));
  $$('.tile').forEach((el, i) => {
    el.style.transitionDelay = (i % 4) * 70 + 'ms';
    el.style.setProperty('--r', (i % 2 ? -3 : 3) + 'deg');
    io.observe(el);
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', e.clientX - r.left + 'px'); el.style.setProperty('--my', e.clientY - r.top + 'px'); });
  });
  function type() {
    const el = $('#typer'), full = el.textContent; let n = 0;
    const step = () => { el.textContent = full.slice(0, n); n++; if (n > full.length) { setTimeout(() => { n = 0; step(); }, 2600); return; } setTimeout(step, 75); };
    step();
  }
  const vio = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) v.play().catch(() => {}); else v.pause();
  }), { threshold: .15 });
  $$('video').filter(v => !v.closest('#finale')).forEach(v => vio.observe(v));
})();

/* ───────── 8 · umbrella ───────── */
(() => {
  const sec = $('#rain'), cv = $('#rainFx'), mouthEl = $('#mouth'), mood = $('#mood'), line = $('#moodText'), btn = $('#cheer');
  let g, W, H, drops = [], splash = [], visible = false, storm = 1, last = 0, R = 90, idleY = 300;
  const um = { x: 0, y: 0, tx: 0, ty: 0, held: 0 };
  function layout() {
    W = sec.clientWidth; H = sec.clientHeight; g = sizeCanvas(cv, W, H, Math.min(DPR, 1.5));
    drops = Array.from({ length: Math.round(clamp(W / 3.2, 140, 420)) }, () => ({ x: rand(-60, W), y: rand(-H, H), v: rand(520, 900), l: rand(9, 22) }));
    const box = sec.getBoundingClientRect(), head = $('h2', sec).getBoundingClientRect(), face = mood.getBoundingClientRect();
    R = clamp(Math.min(W * .17, (face.top - head.bottom) * .58), 52, 130);
    idleY = (head.bottom + face.top) / 2 - box.top + R * .22;
    um.x = um.tx = W * .5; um.y = um.ty = idleY;
  }
  resizers.push(layout);
  const move = e => {
    const r = sec.getBoundingClientRect();
    um.tx = e.clientX - r.left; um.ty = e.clientY - r.top + (e.pointerType === 'mouse' ? 0 : -80); um.held = performance.now();
  };
  sec.addEventListener('pointermove', move); sec.addEventListener('pointerdown', move);

  const steps = [
    ['M66 134Q100 120 134 134', 'Hm. Nice try.'],
    ['M66 130Q100 130 134 130', 'Wait. Is that… neutral?'],
    ['M66 124Q100 142 134 124', 'Careful, I almost smiled.'],
    ['M62 118Q100 168 138 118', 'OH NO. HAPPINESS DETECTED.'],
    ['M66 142Q100 108 134 142', 'Rolled back. Not until AGI.']
  ];
  if (!FINE) line.textContent = 'Your finger is an umbrella. Keep me dry.';
  let n = 0;
  btn.addEventListener('click', () => {
    const [d, text] = steps[n % steps.length];
    mouthEl.setAttribute('d', d); line.textContent = text;
    const happy = n % steps.length === 3;
    mood.style.stroke = happy ? '#ffd95c' : '#fff';
    storm = happy ? .08 : n % steps.length === 4 ? 2.4 : Math.max(.25, 1 - (n % steps.length + 1) * .22);
    btn.textContent = n % steps.length === 4 ? 'Try again' : 'Cheer up more';
    n++;
  });

  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(sec);
  const loop = now => {
    requestAnimationFrame(loop);
    const dt = Math.min(.04, (now - last) / 1000 || .016); last = now;
    if (!visible) return;
    if (now - um.held > 2600) { um.tx = W * .5 + Math.sin(now / 1100) * W * .26; um.ty = idleY + Math.sin(now / 700) * 8; }
    um.x = lerp(um.x, um.tx, .14); um.y = lerp(um.y, um.ty, .14);
    g.clearRect(0, 0, W, H);
    g.strokeStyle = 'rgba(160,200,255,.55)'; g.lineWidth = 1.3; g.beginPath();
    const count = Math.min(drops.length, Math.round(drops.length * Math.min(1, storm)));
    const speed = Math.max(1, storm * .75);
    for (let i = 0; i < count; i++) {
      const d = drops[i]; d.y += d.v * dt * speed; d.x += d.v * dt * .09;
      const dx = d.x - um.x, dy = d.y - um.y;
      if (dy < 0 && dx * dx + dy * dy < R * R && dy > -R) {
        for (let k = 0; k < 2; k++) splash.push({ x: d.x, y: d.y, vx: dx * rand(1.5, 4) + rand(-40, 40), vy: -rand(60, 220), life: 1 });
        d.y = rand(-H * .5, 0); d.x = rand(-60, W); continue;
      }
      if (d.y > H) { if (Math.random() < .3) splash.push({ x: d.x, y: H - 2, vx: rand(-50, 50), vy: -rand(40, 130), life: .7 }); d.y = rand(-120, 0); d.x = rand(-60, W); }
      g.moveTo(d.x, d.y); g.lineTo(d.x - d.l * .09, d.y - d.l);
    }
    g.stroke();
    g.fillStyle = '#a9d2ff';
    for (let i = splash.length - 1; i >= 0; i--) {
      const s = splash[i]; s.life -= dt * 1.9; s.vy += 620 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.life <= 0) { splash.splice(i, 1); continue; }
      g.globalAlpha = Math.max(0, s.life); g.fillRect(s.x, s.y, 2, 2);
    }
    g.globalAlpha = 1;
    /* the umbrella */
    g.save(); g.translate(um.x, um.y); g.rotate(clamp((um.tx - um.x) / 400, -.35, .35));
    g.strokeStyle = '#d9d9e2'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, -R * .1); g.lineTo(0, R * .68); g.arc(-R * .09, R * .68, R * .09, 0, Math.PI); g.stroke();
    const grd = g.createLinearGradient(0, -R, 0, 0); grd.addColorStop(0, '#ff5b6e'); grd.addColorStop(1, '#a5162f');
    g.fillStyle = grd; g.beginPath(); g.arc(0, 0, R, Math.PI, 0);
    for (let i = 0; i < 6; i++) { const a = R - i * (R / 3), b = a - R / 3; g.quadraticCurveTo((a + b) / 2, -R * .17, b, 0); }
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.2;
    for (const k of [-.66, -.33, 0, .33, .66]) { g.beginPath(); g.moveTo(0, -R); g.quadraticCurveTo(R * k * 1.05, -R * .72, R * k, 0); g.stroke(); }
    g.fillStyle = '#d9d9e2'; g.fillRect(-2, -R - 12, 4, 13);
    g.restore();
  };
  requestAnimationFrame(loop);
})();

/* ───────── 10 · one more thing ───────── */
(() => {
  const omt = $('#omt'), fin = $('#finale'), vids = $$('video', fin);
  let playing = false;
  scene('#more', p => {
    const a = seg(p, .02, .22), out = seg(p, .34, .46);
    omt.style.opacity = a * (1 - out);
    omt.style.transform = `scale(${lerp(.8, 1.05, a) + out * 2.4})`;
    omt.style.filter = `blur(${(1 - a) * 18 + out * 16}px)`;
    const c = ease(seg(p, .4, .72));
    fin.style.clipPath = `circle(${c * 135}% at 50% 50%)`;
    fin.style.pointerEvents = c > .5 ? 'auto' : 'none';
    if (c > 0 && !playing) { playing = true; vids.forEach(v => v.play().catch(() => { playing = false; })); }
    $('.cta', fin).style.opacity = seg(p, .6, .78);
  });
  const text = 'Introducing Sad Albert Pro Max Ultra. Sad until AGI.';
  $('#share').href = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text) + (location.protocol.startsWith('http') ? '&url=' + encodeURIComponent(location.href.split('#')[0]) : '');
})();

/* ───────── cursor, magnet, meter ───────── */
const cursor = $('#cursor');
const cur = { x: -100, y: -100 };
addEventListener('pointermove', e => {
  mouse.x = e.clientX; mouse.y = e.clientY;
  mouse.nx = e.clientX / VW * 2 - 1; mouse.ny = e.clientY / VH * 2 - 1;
  if (FINE) cursor.classList.add('on');
}, { passive: true });
document.addEventListener('pointerover', e => cursor.classList.toggle('big', !!e.target.closest('a,button,[data-hover],.compare,.card,img.cat')));
$$('.magnetic').forEach(el => {
  addEventListener('pointermove', e => {
    if (!FINE) return;
    const r = el.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    el.style.transform = Math.hypot(dx, dy) < r.width * .8 ? `translate(${dx * .22}px,${dy * .35}px)` : '';
  }, { passive: true });
});
const agiFill = $('#agiFill'), agiPct = $('#agiPct');
let agiLast = '', docH = 0, docAge = 0;
function meter() {
  if (!docH || ++docAge > 45) { docH = document.documentElement.scrollHeight; docAge = 0; }
  const max = docH - VH, p = clamp(scrollY / Math.max(1, max));
  const label = p > .995 ? 'not yet.' : 'AGI ' + (p * 99.9).toFixed(0) + '%';
  agiFill.style.transform = `scaleX(${Math.min(.999, p)})`;
  if (label !== agiLast) agiPct.textContent = agiLast = label;
}

/* ───────── the loop ───────── */
let lastT = performance.now();
let laidOut = false;
let prevNow = 0, slow = 0, counted = 0;
function watchSpeed(now) {
  const gap = now - prevNow; prevNow = now;
  if (LITE || gap <= 0 || gap > 250) return; /* ignore tab switches */
  counted++; if (gap > 27) slow++;
  if (counted < 150) return;
  if (slow > counted * .45) { LITE = true; relayout(); }
  counted = slow = 0;
}
function frame(now) {
  requestAnimationFrame(frame);
  if (!innerWidth || !innerHeight) return;
  if (!laidOut) { relayout(); }
  const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
  const t = now / 1000;
  mouse.sx = lerp(mouse.sx, mouse.nx, .06); mouse.sy = lerp(mouse.sy, mouse.ny, .06);
  cur.x = lerp(cur.x, mouse.x, .25); cur.y = lerp(cur.y, mouse.y, .25);
  cursor.style.transform = `translate3d(${cur.x}px,${cur.y}px,0)`;
  watchSpeed(now);
  /* read every position first, then write: no layout thrash */
  const boxes = scenes.map(s => [s.el.getBoundingClientRect(), s.stage.clientHeight]);
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i], [r, stageH] = boxes[i];
    const target = clamp(-r.top / Math.max(1, r.height - stageH));
    if (r.bottom < -20 || r.top > VH + 20) { s.p = target; continue; }
    s.p = REDUCED || Math.abs(target - s.p) > .35 ? target : lerp(s.p, target, 1 - Math.pow(.001, dt * 1.4));
    try { s.update(s.p, t, dt); } catch (err) { if (!s.failed) { s.failed = true; console.error(s.el.id, err); } }
  }
  meter();
}

function relayout() {
  if (!innerWidth || !innerHeight) { laidOut = false; return; }
  VW = document.documentElement.clientWidth; VH = innerHeight; DPR = Math.min(devicePixelRatio || 1, LITE ? 1 : 1.75);
  docH = 0;
  laidOut = true;
  resizers.forEach(f => { try { f(); } catch (err) { laidOut = false; console.warn(err); } });
}
let rt, lastW = innerWidth, lastH = innerHeight;
addEventListener('resize', () => {
  clearTimeout(rt);
  rt = setTimeout(() => {
    /* phone toolbars sliding in and out should not rebuild everything */
    if (!FINE && innerWidth === lastW && Math.abs(innerHeight - lastH) < 140) { VH = innerHeight; return; }
    lastW = innerWidth; lastH = innerHeight; relayout();
  }, 140);
});

/* ───────── boot ───────── */
(async () => {
  const urls = ['sky', 'cloud', 'land', 'meadow', 'cat', 'tree', 'light', 'ship'].map(n => `assets/${n}.webp`);
  const pct = $('#loadPct'); let done = 0, shown = 0;
  const jobs = urls.map(u => new Promise(res => { const i = new Image(); i.onload = i.onerror = () => { done++; res(); }; i.src = u; }));
  const font = document.fonts ? document.fonts.load('900 100px Inter').catch(() => {}) : Promise.resolve();
  const tick = setInterval(() => { shown = Math.min(done / urls.length * 100, shown + 4); pct.textContent = Math.round(shown); }, 30);
  const timeout = new Promise(r => setTimeout(r, 12000));
  await Promise.race([Promise.all([...jobs, font]), timeout]);
  await new Promise(r => setTimeout(r, 900));
  clearInterval(tick); pct.textContent = 100;
  relayout();
  requestAnimationFrame(frame);
  document.body.classList.remove('loading');
  $('#loader').classList.add('done');
  document.fonts && document.fonts.ready.then(relayout);
})();
