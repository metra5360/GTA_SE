/* ============ util.js — математика, рельєф, геометрія, текстури ============ */
(function () {
  const T = THREE;
  const U = {};

  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.damp = (a, b, l, dt) => U.lerp(a, b, 1 - Math.exp(-l * dt));
  U.smooth = (t) => t * t * (3 - 2 * t);
  U.rand = (a = 0, b = 1) => a + Math.random() * (b - a);
  U.pick = (a) => a[Math.floor(Math.random() * a.length)];
  U.dist2 = (x1, z1, x2, z2) => Math.hypot(x1 - x2, z1 - z2);
  U.deg = (d) => (d * Math.PI) / 180;

  U.rng = function (seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* ---------- рельєф: пагорби, спуски, підйоми ---------- */
  function bump(x, z, cx, cz, r, amp) {
    const dx = x - cx, dz = z - cz;
    return amp * Math.exp(-(dx * dx + dz * dz) / (2 * r * r));
  }
  U.terrainH = function (x, z) {
    let h = 0;
    h += 6.4 * Math.sin(x * 0.0036 + 1.3) * Math.cos(z * 0.0041 - 0.7);
    h += 3.1 * Math.sin(x * 0.0087 - z * 0.0069 + 2.1);
    h += 1.5 * Math.cos(x * 0.016 + z * 0.0155);
    h += 0.55 * Math.sin(x * 0.031 - z * 0.028);
    /* великі пагорби */
    h += bump(x, z, 430, -420, 300, 16);
    h += bump(x, z, -520, -260, 260, 11);
    h += bump(x, z, 180, 560, 330, 13);
    /* долина-парк */
    h -= bump(x, z, -260, 330, 240, 14);
    h -= bump(x, z, 640, 210, 260, 9);
    return h * 0.82;
  };
  U.terrainSlope = function (x, z) {
    const d = 1.2;
    const dx = U.terrainH(x + d, z) - U.terrainH(x - d, z);
    const dz = U.terrainH(x, z + d) - U.terrainH(x, z - d);
    return Math.hypot(dx, dz) / (2 * d);
  };

  /* ---------- геометрія ---------- */
  function roundRectShape(w, d, r) {
    const s = new T.Shape();
    const hw = w / 2, hd = d / 2;
    r = Math.min(r, Math.min(hw, hd) * 0.98);
    s.moveTo(-hw + r, -hd);
    s.lineTo(hw - r, -hd);
    s.quadraticCurveTo(hw, -hd, hw, -hd + r);
    s.lineTo(hw, hd - r);
    s.quadraticCurveTo(hw, hd, hw - r, hd);
    s.lineTo(-hw + r, hd);
    s.quadraticCurveTo(-hw, hd, -hw, hd - r);
    s.lineTo(-hw, -hd + r);
    s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    return s;
  }
  U.roundRectShape = roundRectShape;

  /* заокруглений "брусок": заокруглені кути у плані + фаска зверху/знизу */
  U.roundedBox = function (w, h, d, r, bevel) {
    r = r === undefined ? Math.min(w, d) * 0.16 : r;
    bevel = bevel === undefined ? Math.min(0.06, h * 0.12) : bevel;
    const shape = roundRectShape(w, d, r);
    const g = new T.ExtrudeGeometry(shape, {
      depth: Math.max(0.001, h - bevel * 2),
      bevelEnabled: bevel > 0.001,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: 5,
      steps: 1,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, bevel + (h - bevel * 2) / 2, 0);
    /* ExtrudeGeometry Y — це "глибина", після повороту висота; центр по висоті */
    g.computeBoundingBox();
    const bb = g.boundingBox;
    g.translate(0, -(bb.min.y + bb.max.y) / 2, 0);
    return g;
  };

  U.capsule = function (r, len, radial) {
    radial = radial || 10;
    const parts = [];
    const cyl = new T.CylinderGeometry(r, r, len, radial, 1, false);
    parts.push(cyl);
    const s1 = new T.SphereGeometry(r, radial, Math.max(6, radial * 0.6));
    s1.translate(0, len / 2, 0);
    const s2 = new T.SphereGeometry(r, radial, Math.max(6, radial * 0.6));
    s2.translate(0, -len / 2, 0);
    parts.push(s1, s2);
    return U.mergeGeoms(parts);
  };

  U.sphere = function (r, seg) {
    return new T.SphereGeometry(r, seg || 16, (seg || 16) * 0.65);
  };
  U.cyl = function (rt, rb, h, seg) {
    return new T.CylinderGeometry(rt, rb, h, seg || 16, 1, false);
  };
  U.box = function (w, h, d) {
    return new T.BoxGeometry(w, h, d, 1, 1, 1);
  };

  U.mergeGeoms = function (list) {
    const geos = list.filter(Boolean).map((g) => (g.index ? g.toNonIndexed() : g));
    if (!geos.length) return new T.BufferGeometry();
    let total = 0;
    geos.forEach((g) => (total += g.attributes.position.count));
    const pos = new Float32Array(total * 3);
    const nor = new Float32Array(total * 3);
    const uv = new Float32Array(total * 2);
    const hasColor = geos.some((g) => g.attributes.color);
    const col = hasColor ? new Float32Array(total * 3) : null;
    let o = 0;
    for (const g of geos) {
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color;
      pos.set(p.array, o * 3);
      if (n && n.array.length === p.count * 3) nor.set(n.array, o * 3);
      if (u && u.array.length === p.count * 2) uv.set(u.array, o * 2);
      if (col) {
        if (c) col.set(c.array, o * 3);
        else col.fill(1, o * 3, o * 3 + p.count * 3);
      }
      o += p.count;
    }
    const bg = new T.BufferGeometry();
    bg.setAttribute('position', new T.BufferAttribute(pos, 3));
    bg.setAttribute('normal', new T.BufferAttribute(nor, 3));
    bg.setAttribute('uv', new T.BufferAttribute(uv, 2));
    if (col) bg.setAttribute('color', new T.BufferAttribute(col, 3));
    bg.computeBoundingSphere();
    return bg;
  };

  /* перетворення геометрії: зсув + поворот навколо Y */
  U.place = function (geo, x, y, z, ry, rx) {
    const m = new T.Matrix4();
    const q = new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, 0, 'YXZ'));
    m.compose(new T.Vector3(x, y, z), q, new T.Vector3(1, 1, 1));
    geo.applyMatrix4(m);
    return geo;
  };
  U.tint = function (geo, hex) {
    const c = new T.Color(hex);
    const n = geo.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new T.BufferAttribute(arr, 3));
    return geo;
  };

  /* ---------- текстури ---------- */
  U.canvasTex = function (w, h, draw, repeat) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    draw(ctx, w, h);
    const tex = new T.CanvasTexture(cv);
    tex.encoding = T.sRGBEncoding;
    tex.anisotropy = 4;
    if (repeat) {
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.repeat.set(repeat[0], repeat[1]);
    }
    return tex;
  };

  /* шум для асфальту / газону / плитки */
  function noise(ctx, w, h, n, alpha, colors) {
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
      ctx.globalAlpha = alpha * Math.random();
      const r = Math.random() * 2.2 + 0.4;
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, r, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  U.texAsphalt = function () {
    return U.canvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#3c4046';
      ctx.fillRect(0, 0, w, h);
      noise(ctx, w, h, 5200, 0.5, ['#2f3237', '#484d54', '#565b62', '#272a2e']);
      ctx.globalAlpha = 0.12;
      for (let i = 0; i < 26; i++) {
        ctx.strokeStyle = '#202327';
        ctx.lineWidth = Math.random() * 1.4;
        ctx.beginPath();
        let x = Math.random() * w, y = Math.random() * h;
        ctx.moveTo(x, y);
        for (let k = 0; k < 5; k++) {
          x += Math.random() * 24 - 12;
          y += Math.random() * 24 - 12;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    });
  };
  U.texPaving = function () {
    return U.canvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#b9b3a7';
      ctx.fillRect(0, 0, w, h);
      const s = 64;
      for (let y = 0; y < h; y += s) {
        for (let x = 0; x < w; x += s) {
          const off = (Math.floor(y / s) % 2) * (s / 2);
          const g = 0.86 + Math.random() * 0.16;
          ctx.fillStyle = `rgb(${Math.round(186 * g)},${Math.round(180 * g)},${Math.round(168 * g)})`;
          ctx.beginPath();
          const px = x + off;
          ctx.roundRect(px + 2, y + 2, s - 4, s - 4, 7);
          ctx.fill();
        }
      }
      noise(ctx, w, h, 2600, 0.16, ['#8e887d', '#d5cfc2', '#a39d91']);
    });
  };
  U.texGrass = function () {
    return U.canvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#4b6b3a';
      ctx.fillRect(0, 0, w, h);
      noise(ctx, w, h, 9000, 0.6, ['#3e5d31', '#5c7f45', '#6c8f4f', '#345027', '#7a9b58']);
      for (let i = 0; i < 220; i++) {
        ctx.strokeStyle = `rgba(${90 + Math.random() * 40},${120 + Math.random() * 60},${
          60 + Math.random() * 30
        },.35)`;
        ctx.lineWidth = 1;
        const x = Math.random() * w, y = Math.random() * h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.random() * 3 - 1.5, y - 4 - Math.random() * 3);
        ctx.stroke();
      }
    });
  };

  /* ---- вікно з рамою, склом, підвіконням і фіранкою ---- */
  U.texWindow = function (opt) {
    opt = opt || {};
    const lit = !!opt.lit;
    const curtain = opt.curtain || 'open'; // open | sheer | closed | blinds | none
    return U.canvasTex(192, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const fr = 11; // ширина рами
      const rad = 9;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(1, 1, w - 2, h - 2, rad + 4);
      ctx.clip();

      /* кімната за склом */
      const room = ctx.createLinearGradient(0, 0, 0, h);
      if (lit) {
        room.addColorStop(0, '#3a2f22');
        room.addColorStop(0.45, '#6b5334');
        room.addColorStop(1, '#2a2118');
      } else {
        room.addColorStop(0, '#1a2028');
        room.addColorStop(0.6, '#12171d');
        room.addColorStop(1, '#0b0f13');
      }
      ctx.fillStyle = room;
      ctx.fillRect(0, 0, w, h);

      /* тепла лампа / силуети меблів для освітленого вікна */
      if (lit) {
        const g2 = ctx.createRadialGradient(w * 0.72, h * 0.62, 4, w * 0.72, h * 0.62, 90);
        g2.addColorStop(0, 'rgba(255,214,140,.85)');
        g2.addColorStop(1, 'rgba(255,214,140,0)');
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(40,30,20,.35)';
        ctx.beginPath();
        ctx.roundRect(w * 0.1, h * 0.55, w * 0.22, h * 0.4, 6);
        ctx.fill();
      }

      /* фіранки */
      const panel = w * 0.26;
      function drape(x0, dir) {
        for (let i = 0; i < 6; i++) {
          const t = i / 6;
          const x = x0 + dir * t * panel;
          const wid = panel / 6;
          const shade = 0.72 + 0.28 * Math.abs(Math.sin(t * 7 + 0.4));
          const col = lit ? [232, 208, 168] : [208, 198, 182];
          ctx.fillStyle = `rgba(${col[0] * shade},${col[1] * shade},${col[2] * shade},.94)`;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x + wid, 0);
          ctx.quadraticCurveTo(x + wid * 0.5, h * 0.5, x + wid * 0.9, h);
          ctx.lineTo(x - wid * 0.1, h);
          ctx.quadraticCurveTo(x + wid * 0.25, h * 0.5, x, 0);
          ctx.fill();
        }
      }
      if (curtain === 'open') {
        drape(0, 1);
        drape(w, -1);
      } else if (curtain === 'closed') {
        for (let i = 0; i < 14; i++) {
          const x = (i / 14) * w;
          const s = 0.7 + 0.3 * Math.abs(Math.sin(i * 1.7));
          ctx.fillStyle = lit ? `rgba(${226 * s},${200 * s},${160 * s},.97)` : `rgba(${196 * s},${190 * s},${176 * s},.97)`;
          ctx.fillRect(x, 0, w / 14 + 1, h);
        }
      } else if (curtain === 'sheer') {
        ctx.fillStyle = lit ? 'rgba(240,226,198,.55)' : 'rgba(206,208,206,.5)';
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 0.22;
        for (let y = 0; y < h; y += 9) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, y, w, 2);
        }
        ctx.globalAlpha = 1;
      } else if (curtain === 'blinds') {
        for (let y = 0; y < h; y += 10) {
          ctx.fillStyle = y % 20 === 0 ? 'rgba(214,210,200,.95)' : 'rgba(196,192,182,.95)';
          ctx.fillRect(0, y, w, 7);
          ctx.fillStyle = 'rgba(120,118,110,.22)';
          ctx.fillRect(0, y + 7, w, 1.4);
        }
      }

      /* скло: відблиск */
      const gl = ctx.createLinearGradient(0, 0, w, h);
      gl.addColorStop(0, 'rgba(180,210,235,.22)');
      gl.addColorStop(0.35, 'rgba(180,210,235,.04)');
      gl.addColorStop(0.55, 'rgba(255,255,255,.02)');
      gl.addColorStop(1, 'rgba(150,190,220,.16)');
      ctx.fillStyle = gl;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#fff';
      ctx.translate(w * 0.2, 0);
      ctx.rotate(0.5);
      ctx.fillRect(0, -h, 16, h * 3);
      ctx.fillRect(30, -h, 7, h * 3);
      ctx.restore();

      ctx.restore(); // clip

      /* рама ПВХ: заокруглена, з тінню */
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(40,44,48,.5)';
      ctx.lineWidth = fr + 2;
      ctx.beginPath();
      ctx.roundRect(fr / 2 + 1, fr / 2 + 1, w - fr - 2, h - fr - 2, rad);
      ctx.stroke();
      const frameGrad = ctx.createLinearGradient(0, 0, w, h);
      frameGrad.addColorStop(0, '#fbfaf6');
      frameGrad.addColorStop(0.5, '#e7e5df');
      frameGrad.addColorStop(1, '#cfcdc6');
      ctx.strokeStyle = frameGrad;
      ctx.lineWidth = fr;
      ctx.beginPath();
      ctx.roundRect(fr / 2, fr / 2, w - fr, h - fr, rad);
      ctx.stroke();

      /* середники рами */
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#e3e1da';
      ctx.beginPath();
      ctx.roundRect(fr, fr, w - fr * 2, h - fr * 2, rad - 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(fr, h * 0.44);
      ctx.lineTo(w - fr, h * 0.44);
      ctx.moveTo(w * 0.5, fr);
      ctx.lineTo(w * 0.5, h - fr);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(90,90,84,.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(fr, h * 0.44 + 3);
      ctx.lineTo(w - fr, h * 0.44 + 3);
      ctx.moveTo(w * 0.5 + 3, fr);
      ctx.lineTo(w * 0.5 + 3, h - fr);
      ctx.stroke();

      /* підвіконня + тінь під ним */
      const sill = ctx.createLinearGradient(0, h - 12, 0, h);
      sill.addColorStop(0, 'rgba(250,248,242,.98)');
      sill.addColorStop(1, 'rgba(186,182,172,.98)');
      ctx.fillStyle = sill;
      ctx.beginPath();
      ctx.roundRect(2, h - 12, w - 4, 9, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(20,24,28,.22)';
      ctx.fillRect(0, h - 2, w, 2);

      /* брудні підтьоки знизу */
      ctx.globalAlpha = 0.1;
      ctx.fillStyle = '#2b2620';
      ctx.fillRect(w * 0.18, h - 26, 3, 12);
      ctx.fillRect(w * 0.76, h - 34, 2, 20);
      ctx.globalAlpha = 1;
    });
  };

  U.texDoor = function (kind) {
    const isShop = kind === 'shop';
    const isGlass = kind === 'glass';
    return U.canvasTex(128, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const rad = isShop || isGlass ? 8 : 5;
      /* коробка */
      ctx.fillStyle = '#4d4a44';
      ctx.beginPath();
      ctx.roundRect(0, 0, w, h, rad + 3);
      ctx.fill();
      if (isShop || isGlass) {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, 'rgba(180,210,226,.95)');
        g.addColorStop(0.5, 'rgba(58,74,84,.92)');
        g.addColorStop(1, 'rgba(150,180,200,.95)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(7, 7, w - 14, h - 14, rad);
        ctx.fill();
        /* відблиск */
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#eaf3fa';
        ctx.beginPath();
        ctx.moveTo(10, h * 0.6);
        ctx.lineTo(w * 0.55, 8);
        ctx.lineTo(w * 0.78, 8);
        ctx.lineTo(10, h * 0.8);
        ctx.fill();
        ctx.globalAlpha = 1;
        /* наліпки */
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        ctx.beginPath();
        ctx.roundRect(w * 0.22, h * 0.62, w * 0.56, 16, 4);
        ctx.fill();
        ctx.fillStyle = '#9b2230';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isShop ? 'ВІДЧИНЕНО' : 'БАНК', w * 0.5, h * 0.62 + 12);
        /* ручка */
        ctx.fillStyle = '#c9ccd0';
        ctx.beginPath();
        ctx.roundRect(w * 0.78, h * 0.5, 6, 40, 3);
        ctx.fill();
      } else {
        const wood = ctx.createLinearGradient(0, 0, w, 0);
        wood.addColorStop(0, '#7a5638');
        wood.addColorStop(0.45, '#8d6542');
        wood.addColorStop(1, '#6a4a30');
        ctx.fillStyle = wood;
        ctx.beginPath();
        ctx.roundRect(6, 6, w - 12, h - 12, rad);
        ctx.fill();
        ctx.strokeStyle = 'rgba(45,30,18,.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(16, 16, w - 32, h * 0.36, 5);
        ctx.roundRect(16, h * 0.55, w - 32, h * 0.34, 5);
        ctx.stroke();
        ctx.fillStyle = '#d8bf8a';
        ctx.beginPath();
        ctx.arc(w * 0.8, h * 0.52, 5, 0, 7);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)';
        ctx.font = 'bold 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('14', w * 0.5, 40);
      }
    });
  };

  /* вивіска магазину */
  U.texSign = function (title, sub, colors) {
    colors = colors || ['#1a2634', '#2c4258'];
    return U.canvasTex(512, 128, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, colors[0]);
      g.addColorStop(1, colors[1]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(2, 2, w - 4, h - 4, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.22)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 54px Inter, Segoe UI, sans-serif';
      ctx.fillText(title, w / 2, 66);
      ctx.font = '600 22px Inter, Segoe UI, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,.62)';
      ctx.fillText(sub || '', w / 2, 100);
    });
  };

  /* світна вивіска вночі */
  U.texGlow = function () {
    return U.canvasTex(64, 64, (ctx, w, h) => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,232,180,.95)');
      g.addColorStop(0.35, 'rgba(255,208,130,.35)');
      g.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
  };

  U.mat = function (o) {
    return new T.MeshStandardMaterial(o);
  };

  window.Util = U;
})();
