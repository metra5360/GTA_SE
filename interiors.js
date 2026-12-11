/* ============ interiors.js — квартира, аптека, пекарня, маркет, банк ============ */
(function () {
  const T = THREE;
  const U = Util;
  const In = {};

  /* ---------- спільні матеріали ---------- */
  const M = {};
  function mats() {
    if (M.done) return M;
    M.wood = new T.MeshStandardMaterial({ color: 0xb08a5f, roughness: 0.62 });
    M.woodDark = new T.MeshStandardMaterial({ color: 0x6e4f34, roughness: 0.6 });
    M.plaster = new T.MeshStandardMaterial({ color: 0xe3dac9, roughness: 0.95 });
    M.plaster2 = new T.MeshStandardMaterial({ color: 0xd4c9b8, roughness: 0.95 });
    M.white = new T.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.55 });
    M.metal = new T.MeshStandardMaterial({ color: 0xb9bfc4, roughness: 0.35, metalness: 0.8 });
    M.dark = new T.MeshStandardMaterial({ color: 0x2b2f34, roughness: 0.5 });
    M.fabric = new T.MeshStandardMaterial({ color: 0x8c93a3, roughness: 0.95 });
    M.fabric2 = new T.MeshStandardMaterial({ color: 0xbfae95, roughness: 0.95 });
    M.teal = new T.MeshStandardMaterial({ color: 0x2c7f74, roughness: 0.7 });
    M.tile = new T.MeshStandardMaterial({ map: tileTex(), roughness: 0.35, metalness: 0.1 });
    M.floorWood = new T.MeshStandardMaterial({ map: woodFloorTex(), color: 0xa9825a, roughness: 0.62 });
    M.glass = new T.MeshStandardMaterial({ color: 0xbfe0ea, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.32 });
    M.done = true;
    return M;
  }

  function tileTex() {
    return U.canvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#dfe6e4';
      ctx.fillRect(0, 0, w, h);
      const s = 64;
      for (let y = 0; y < h; y += s)
        for (let x = 0; x < w; x += s) {
          const g = 0.93 + Math.random() * 0.1;
          ctx.fillStyle = `rgb(${Math.round(228 * g)},${Math.round(235 * g)},${Math.round(232 * g)})`;
          ctx.beginPath();
          ctx.roundRect(x + 2, y + 2, s - 4, s - 4, 5);
          ctx.fill();
        }
      ctx.strokeStyle = 'rgba(150,160,158,.4)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= w; i += s) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
      }
    });
  }
  function woodFloorTex() {
    return U.canvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#9d7346';
      ctx.fillRect(0, 0, w, h);
      const bw = 64;
      for (let x = 0; x < w; x += bw) {
        const g = 0.86 + Math.random() * 0.22;
        ctx.fillStyle = `rgb(${Math.round(165 * g)},${Math.round(120 * g)},${Math.round(72 * g)})`;
        ctx.fillRect(x + 1, 0, bw - 2, h);
        for (let i = 0; i < 16; i++) {
          ctx.strokeStyle = `rgba(90,60,30,${0.05 + Math.random() * 0.12})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          const yy = Math.random() * h;
          ctx.moveTo(x + 3, yy);
          ctx.bezierCurveTo(x + bw * 0.4, yy + 12, x + bw * 0.6, yy - 10, x + bw - 3, yy + 4);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(60,38,18,.35)';
        ctx.fillRect(x, 0, 1.4, h);
      }
    });
  }

  /* ---------- тканина фіранки ---------- */
  function curtainTex(color, light) {
    return U.canvasTex(128, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        const t = i / 16;
        const s = 0.72 + 0.28 * Math.abs(Math.sin(t * 12 + 0.6));
        const c = new T.Color(color);
        ctx.fillStyle = `rgba(${Math.round(c.r * 255 * s)},${Math.round(c.g * 255 * s)},${Math.round(c.b * 255 * s)},1)`;
        ctx.fillRect((i * w) / 16, 0, w / 16 + 1, h);
      }
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,255,255,.12)');
      g.addColorStop(0.75, 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(0,0,0,${light ? 0.1 : 0.18})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
  }

  /* вид з вікна */
  function viewTex(night) {
    return U.canvasTex(256, 256, (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      if (night) {
        sky.addColorStop(0, '#0c1424');
        sky.addColorStop(0.6, '#1b2740');
        sky.addColorStop(1, '#2a3348');
      } else {
        sky.addColorStop(0, '#7fb6df');
        sky.addColorStop(0.55, '#b5d4e8');
        sky.addColorStop(1, '#dfeaf0');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      /* дерева та будинки */
      ctx.fillStyle = night ? '#1c2a26' : '#8fae7c';
      for (let i = 0; i < 26; i++) {
        const x = i * 10 + Math.random() * 4;
        const rh = 40 + Math.random() * 60;
        ctx.beginPath();
        ctx.arc(x, h - rh + 10, 12 + Math.random() * 10, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = night ? '#232b3a' : '#c9c2b6';
      for (let i = 0; i < 5; i++) {
        const bw = 34 + Math.random() * 30;
        const bh = 60 + Math.random() * 70;
        const bx = i * 56 + 6;
        ctx.beginPath();
        ctx.roundRect(bx, h - bh, bw, bh, 4);
        ctx.fill();
        ctx.fillStyle = night ? 'rgba(255,220,150,.85)' : 'rgba(255,255,255,.5)';
        for (let r = 0; r < 3; r++)
          for (let c = 0; c < 2; c++) ctx.fillRect(bx + 7 + c * 15, h - bh + 12 + r * 16, 7, 9);
        ctx.fillStyle = night ? '#232b3a' : '#c9c2b6';
      }
      const haze = ctx.createLinearGradient(0, h - 60, 0, h);
      haze.addColorStop(0, 'rgba(255,255,255,0)');
      haze.addColorStop(1, night ? 'rgba(20,30,50,.5)' : 'rgba(240,245,250,.55)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, h - 60, w, 60);
    });
  }

  /* ---------- кімната ---------- */
  function room(w, d, h, opt) {
    opt = opt || {};
    const m = mats();
    const g = new T.Group();
    const halfW = w / 2, halfD = d / 2;
    /* підлога */
    const floor = new T.Mesh(new T.PlaneGeometry(w, d), opt.floorMat || m.floorWood);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);
    /* стеля */
    const ceil = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ color: 0xf6f4ee, roughness: 1 }));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = h;
    g.add(ceil);
    /* стіни (товсті, з заокругленими кутами) */
    const wallMat = opt.wallMat || m.plaster;
    const wallT = 0.22;
    const walls = [
      { x: 0, z: -halfD - wallT / 2, w: w + wallT * 2, d: wallT },
      { x: 0, z: halfD + wallT / 2, w: w + wallT * 2, d: wallT },
      { x: -halfW - wallT / 2, z: 0, w: wallT, d: d },
      { x: halfW + wallT / 2, z: 0, w: wallT, d: d },
    ];
    for (const wl of walls) {
      const geo = U.roundedBox(wl.w, h, wl.d, 0.05, 0.04);
      const mesh = new T.Mesh(geo, wallMat);
      mesh.position.set(wl.x, h / 2, wl.z);
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    /* плінтус */
    for (const wl of walls) {
      const geo = U.roundedBox(wl.w === wallT ? 0.06 : wl.w, 0.13, 0.06, 0.02, 0.01);
      const mesh = new T.Mesh(geo, m.white);
      mesh.position.set(wl.x, 0.065, wl.z);
      if (wl.d !== wallT) mesh.rotation.y = Math.PI / 2;
      g.add(mesh);
    }
    return g;
  }

  /* вікно з рамою, підвіконням, фіранками та видом */
  function windowUnit(x, y, z, ry, ww, wh, night) {
    const m = mats();
    const g = new T.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;

    const hole = new T.Mesh(new T.PlaneGeometry(ww, wh), new T.MeshBasicMaterial({ map: viewTex(night) }));
    g.add(hole);
    /* скло */
    const glass = new T.Mesh(new T.PlaneGeometry(ww - 0.06, wh - 0.06), m.glass);
    glass.position.z = 0.02;
    g.add(glass);
    /* рама */
    const frameMat = new T.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.4 });
    const fr = 0.09;
    const parts = [
      [0, wh / 2 - fr / 2, ww, fr],
      [0, -wh / 2 + fr / 2, ww, fr],
      [-ww / 2 + fr / 2, 0, fr, wh - fr * 2],
      [ww / 2 - fr / 2, 0, fr, wh - fr * 2],
      [0, wh * 0.1, ww - fr * 2, fr * 0.8],
      [0, 0, fr * 0.7, wh - fr * 2],
    ];
    for (const p of parts) {
      const b = new T.Mesh(U.roundedBox(p[2], p[3], 0.09, 0.02, 0.01), frameMat);
      b.position.set(p[0], p[1], 0.045);
      g.add(b);
    }
    /* підвіконня */
    const sill = new T.Mesh(U.roundedBox(ww + 0.26, 0.07, 0.34, 0.04, 0.02), frameMat);
    sill.position.set(0, -wh / 2 - 0.04, 0.14);
    g.add(sill);
    /* карниз і фіранки */
    const rod = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, ww + 0.7, 8), m.metal);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, wh / 2 + 0.2, 0.24);
    g.add(rod);
    const cTex = curtainTex(0xd8cbb2, false);
    const cMat = new T.MeshStandardMaterial({ map: cTex, side: T.DoubleSide, roughness: 0.95, transparent: true });
    for (const side of [-1, 1]) {
      const cw = ww * 0.33;
      const curtain = new T.Mesh(new T.PlaneGeometry(cw, wh + 0.45, 8, 2), cMat);
      curtain.position.set(side * (ww / 2 + 0.12 - cw / 2), wh / 2 - 0.02, 0.2);
      /* хвиля */
      const pos = curtain.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        pos.setZ(i, Math.sin(px * 9) * 0.035);
      }
      curtain.geometry.computeVertexNormals();
      g.add(curtain);
    }
    /* радіатор під вікном */
    const rad = new T.Mesh(U.roundedBox(ww * 0.85, 0.5, 0.12, 0.06, 0.03), new T.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.6 }));
    rad.position.set(0, -wh / 2 - 0.35, 0.16);
    g.add(rad);
    return g;
  }
  In.windowUnit = windowUnit;

  /* двері з ручкою */
  function doorUnit(x, z, ry, mat) {
    const m = mats();
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    const frame = new T.Mesh(U.roundedBox(1.24, 2.3, 0.14, 0.08, 0.02), m.white);
    frame.position.y = 1.15;
    g.add(frame);
    const leaf = new T.Mesh(U.roundedBox(1.06, 2.14, 0.08, 0.06, 0.02), mat || m.woodDark);
    leaf.position.set(0, 1.09, 0.03);
    g.add(leaf);
    const handle = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 0.12, 8), m.metal);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0.38, 1.05, 0.1);
    g.add(handle);
    return g;
  }

  /* ---------- меблі ---------- */
  function sofa(x, z, ry, col) {
    const m = mats();
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    const mat = new T.MeshStandardMaterial({ color: col || 0x7d8698, roughness: 0.95 });
    const base = new T.Mesh(U.roundedBox(2.2, 0.42, 0.95, 0.22, 0.05), mat);
    base.position.y = 0.28;
    g.add(base);
    for (let i = 0; i < 3; i++) {
      const cushion = new T.Mesh(U.roundedBox(0.68, 0.16, 0.86, 0.12, 0.04), mat);
      cushion.position.set(-0.72 + i * 0.72, 0.53, 0.02);
      g.add(cushion);
    }
    const back = new T.Mesh(U.roundedBox(2.2, 0.62, 0.24, 0.13, 0.05), mat);
    back.position.set(0, 0.72, -0.36);
    g.add(back);
    for (const s of [-1, 1]) {
      const arm = new T.Mesh(U.roundedBox(0.24, 0.58, 0.95, 0.12, 0.05), mat);
      arm.position.set(s * 1.0, 0.52, 0);
      g.add(arm);
    }
    for (const s of [-1, 1]) {
      for (const f of [-1, 1]) {
        const leg = new T.Mesh(U.cyl(0.035, 0.045, 0.14, 6), mats().woodDark);
        leg.position.set(s * 0.95, 0.07, f * 0.36);
        g.add(leg);
      }
    }
    return g;
  }

  function table(x, z, w, d, h, ry) {
    const m = mats();
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry || 0;
    const top = new T.Mesh(U.roundedBox(w, 0.07, d, 0.1, 0.02), m.woodDark);
    top.position.y = h;
    g.add(top);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const leg = new T.Mesh(U.cyl(0.035, 0.045, h, 8), m.woodDark);
        leg.position.set(sx * (w / 2 - 0.14), h / 2, sz * (d / 2 - 0.14));
        g.add(leg);
      }
    return g;
  }

  function chair(x, z, ry) {
    const m = mats();
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry || 0;
    const seat = new T.Mesh(U.roundedBox(0.46, 0.07, 0.46, 0.12, 0.02), m.wood);
    seat.position.y = 0.45;
    g.add(seat);
    const back = new T.Mesh(U.roundedBox(0.46, 0.5, 0.06, 0.1, 0.02), m.wood);
    back.position.set(0, 0.72, -0.2);
    g.add(back);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const leg = new T.Mesh(U.cyl(0.022, 0.022, 0.44, 6), m.woodDark);
        leg.position.set(sx * 0.18, 0.22, sz * 0.18);
        g.add(leg);
      }
    return g;
  }

  function bed(x, z, ry) {
    const m = mats();
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry || 0;
    const frame = new T.Mesh(U.roundedBox(1.65, 0.3, 2.1, 0.14, 0.04), m.woodDark);
    frame.position.y = 0.24;
    g.add(frame);
    const mat = new T.Mesh(U.roundedBox(1.55, 0.26, 2.0, 0.2, 0.06), new T.MeshStandardMaterial({ color: 0xf0ece2, roughness: 0.9 }));
    mat.position.y = 0.52;
    g.add(mat);
    const duvet = new T.Mesh(U.roundedBox(1.6, 0.14, 1.35, 0.22, 0.05), new T.MeshStandardMaterial({ color: 0x8fa3b5, roughness: 0.95 }));
    duvet.position.set(0, 0.68, 0.28);
    g.add(duvet);
    const pillow = new T.Mesh(U.roundedBox(0.66, 0.16, 0.38, 0.12, 0.05), new T.MeshStandardMaterial({ color: 0xfbf8f0, roughness: 0.95 }));
    pillow.position.set(-0.4, 0.71, -0.78);
    g.add(pillow);
    const pillow2 = pillow.clone();
    pillow2.position.x = 0.4;
    g.add(pillow2);
    const head = new T.Mesh(U.roundedBox(1.7, 0.9, 0.12, 0.1, 0.04), m.woodDark);
    head.position.set(0, 0.55, -1.06);
    g.add(head);
    return g;
  }

  function shelfUnit(x, z, ry, width, height, depth, items, kind) {
    const m = mats();
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry || 0;
    /* корпус */
    const sideMat = new T.MeshStandardMaterial({ color: kind === 'pharmacy' ? 0xe8eeec : 0xe4ded2, roughness: 0.6 });
    const back = new T.Mesh(U.roundedBox(width, height, 0.06, 0.05, 0.02), sideMat);
    back.position.set(0, height / 2, -depth / 2);
    g.add(back);
    for (const s of [-1, 1]) {
      const side = new T.Mesh(U.roundedBox(0.06, height, depth, 0.04, 0.02), sideMat);
      side.position.set(s * (width / 2 - 0.03), height / 2, 0);
      g.add(side);
    }
    const levels = Math.max(2, Math.floor(height / 0.52));
    for (let i = 0; i <= levels; i++) {
      const y = 0.1 + i * ((height - 0.2) / levels);
      const board = new T.Mesh(U.roundedBox(width - 0.1, 0.045, depth - 0.04, 0.03, 0.01), sideMat);
      board.position.set(0, y, 0);
      g.add(board);
      if (i < levels && items) {
        /* наповнюємо полицю */
        let cx = -width / 2 + 0.18;
        while (cx < width / 2 - 0.16) {
          const item = items(Math.random);
          if (!item) break;
          const bw = item.w, bh = item.h, bd = depth * 0.62;
          const box = new T.Mesh(U.roundedBox(bw, bh, bd, Math.min(0.05, bw * 0.28), 0.012), item.mat);
          box.position.set(cx + bw / 2, y + 0.022 + bh / 2, 0.01);
          box.rotation.y = (Math.random() - 0.5) * 0.1;
          g.add(box);
          if (item.label) {
            const lbl = new T.Mesh(new T.PlaneGeometry(bw * 0.86, bh * 0.5), item.label);
            lbl.position.set(cx + bw / 2, y + 0.03 + bh * 0.55, bd / 2 + 0.012);
            g.add(lbl);
          }
          cx += bw + 0.035 + Math.random() * 0.04;
        }
      }
    }
    return g;
  }

  function plant(x, z) {
    const m = mats();
    const g = new T.Group();
    g.position.set(x, 0, z);
    const pot = new T.Mesh(U.roundedBox(0.42, 0.4, 0.42, 0.12, 0.04), new T.MeshStandardMaterial({ color: 0xa9714d, roughness: 0.9 }));
    pot.position.y = 0.2;
    g.add(pot);
    for (let i = 0; i < 7; i++) {
      const leaf = new T.Mesh(U.sphere(0.24, 8), new T.MeshStandardMaterial({ color: 0x3f7a45, roughness: 0.9 }));
      leaf.scale.set(0.5, 1.5, 0.28);
      leaf.position.set((Math.random() - 0.5) * 0.5, 0.65 + Math.random() * 0.5, (Math.random() - 0.5) * 0.5);
      leaf.rotation.set(Math.random() - 0.5, Math.random() * 3, Math.random() - 0.5);
      g.add(leaf);
    }
    return g;
  }

  function fridge(x, z, ry) {
    const m = mats();
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry || 0;
    const body = new T.Mesh(U.roundedBox(0.78, 1.85, 0.72, 0.1, 0.04), new T.MeshStandardMaterial({ color: 0xdfe3e4, roughness: 0.3, metalness: 0.4 }));
    body.position.y = 0.93;
    g.add(body);
    const line = new T.Mesh(U.roundedBox(0.74, 0.012, 0.02, 0.005, 0.002), m.dark);
    line.position.set(0, 1.22, 0.365);
    g.add(line);
    for (const y of [1.4, 0.8]) {
      const handle = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.3, 8), m.metal);
      handle.position.set(0.28, y, 0.4);
      g.add(handle);
    }
    return g;
  }

  function tvUnit(x, z, ry) {
    const m = mats();
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry || 0;
    const cabinet = new T.Mesh(U.roundedBox(2.0, 0.42, 0.42, 0.08, 0.03), m.woodDark);
    cabinet.position.y = 0.24;
    g.add(cabinet);
    const screen = new T.Mesh(U.roundedBox(1.55, 0.9, 0.06, 0.05, 0.02), m.dark);
    screen.position.set(0, 1.0, 0);
    g.add(screen);
    const glow = new T.Mesh(new T.PlaneGeometry(1.45, 0.8), new T.MeshBasicMaterial({ color: 0x2b5f7a }));
    glow.position.set(0, 1.0, 0.035);
    g.add(glow);
    const stand = new T.Mesh(U.roundedBox(0.3, 0.14, 0.2, 0.05, 0.02), m.metal);
    stand.position.set(0, 0.5, -0.02);
    g.add(stand);
    g.userData.screen = glow;
    return g;
  }

  function rug(x, z, w, d, col) {
    const r = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ color: col || 0x8d6f5c, roughness: 1 }));
    r.rotation.x = -Math.PI / 2;
    r.position.set(x, 0.012, z);
    return r;
  }

  function ceilingLight(x, z, h, color) {
    const g = new T.Group();
    const shade = new T.Mesh(U.sphere(0.3, 14).scale(1, 0.55, 1), new T.MeshStandardMaterial({ color: 0xfdf6e4, emissive: color || 0xffe9c0, emissiveIntensity: 0.8, roughness: 0.5 }));
    shade.position.set(x, h - 0.22, z);
    g.add(shade);
    const rod = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.22, 6), mats().dark);
    rod.position.set(x, h - 0.1, z);
    g.add(rod);
    const pl = new T.PointLight(color || 0xffe6c0, 0.34, 6.2, 1.7);
    pl.position.set(x, h - 0.35, z);
    pl.castShadow = true;
    pl.shadow.mapSize.set(512, 512);
    g.add(pl);
    return g;
  }

  /* ================= КВАРТИРА ================= */
  In.home = function () {
    const m = mats();
    const scene = new T.Scene();
    scene.background = new T.Color(0x1b2028);
    scene.fog = new T.Fog(0x1b2028, 30, 70);
    const W = 14, D = 10, H = 2.95;
    const g = room(W, D, H, { floorMat: m.floorWood });
    scene.add(g);

    /* вікна */
    g.add(windowUnit(-3.4, 1.75, -D / 2 + 0.13, 0, 2.5, 1.75));
    g.add(windowUnit(3.4, 1.75, -D / 2 + 0.13, 0, 2.5, 1.75));
    g.add(windowUnit(-W / 2 + 0.13, 1.75, 2.0, Math.PI / 2, 1.9, 1.6));
    /* двері на вихід */
    g.add(doorUnit(0, D / 2 - 0.12, Math.PI, m.wood));

    /* кухня праворуч */
    const counterMat = new T.MeshStandardMaterial({ color: 0xe7e2d8, roughness: 0.5 });
    const counterTop = new T.MeshStandardMaterial({ color: 0x4a4f56, roughness: 0.3, metalness: 0.3 });
    for (let i = 0; i < 4; i++) {
      const cab = new T.Mesh(U.roundedBox(0.95, 0.85, 0.62, 0.06, 0.03), counterMat);
      cab.position.set(W / 2 - 0.6, 0.43, -3.0 + i * 0.98);
      scene.add(cab);
      const top = new T.Mesh(U.roundedBox(0.98, 0.06, 0.66, 0.04, 0.02), counterTop);
      top.position.set(W / 2 - 0.6, 0.88, -3.0 + i * 0.98);
      scene.add(top);
    }
    /* стільниця-пенал */
    const upper = new T.Mesh(U.roundedBox(0.38, 0.75, 3.8, 0.06, 0.03), counterMat);
    upper.position.set(W / 2 - 0.3, 2.1, -2.05);
    scene.add(upper);
    /* мийка */
    const sink = new T.Mesh(U.roundedBox(0.5, 0.06, 0.42, 0.08, 0.02), m.metal);
    sink.position.set(W / 2 - 0.6, 0.92, -2.0);
    scene.add(sink);
    const tap = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.34, 8), m.metal);
    tap.position.set(W / 2 - 0.34, 1.05, -2.0);
    tap.rotation.z = -0.25;
    scene.add(tap);
    /* плита */
    const stove = new T.Mesh(U.roundedBox(0.6, 0.03, 0.55, 0.05, 0.01), m.dark);
    stove.position.set(W / 2 - 0.6, 0.93, -3.0);
    scene.add(stove);
    for (const dy of [-0.13, 0.13])
      for (const dz of [-0.13, 0.13]) {
        const ring = new T.Mesh(new T.TorusGeometry(0.09, 0.012, 6, 14), m.metal);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(W / 2 - 0.6 + dy, 0.95, -3.0 + dz);
        scene.add(ring);
      }
    /* холодильник */
    scene.add(fridge(W / 2 - 0.6, -4.35, -Math.PI / 2));
    /* обідній стіл */
    scene.add(table(2.6, 2.6, 1.3, 0.85, 0.74));
    scene.add(chair(2.0, 2.6, Math.PI / 2));
    scene.add(chair(3.2, 2.6, -Math.PI / 2));
    const bowl = new T.Mesh(new T.SphereGeometry(0.16, 14, 8, 0, 6.3, 1.2, 1.2), new T.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.5, side: T.DoubleSide }));
    bowl.position.set(2.6, 0.8, 2.6);
    scene.add(bowl);

    /* вітальня: диван, ТБ, журнальний столик, килим */
    scene.add(sofa(-1.4, 3.4, 0, 0x7b8798));
    scene.add(rug(-1.4, 1.9, 3.4, 2.0, 0x8b6f5e));
    const tv = tvUnit(-1.4, 0.35, 0);
    scene.add(tv);
    scene.add(table(-1.4, 1.85, 0.95, 0.55, 0.4));
    scene.add(plant(W / 2 - 0.9, 3.9));
    scene.add(plant(-W / 2 + 0.8, -1.2));

    /* спальня: ліжко, шафа, комод, торшер */
    scene.add(bed(-4.4, 1.9, Math.PI / 2));
    const wardrobe = new T.Mesh(U.roundedBox(0.7, 2.1, 1.8, 0.08, 0.03), m.woodDark);
    wardrobe.position.set(-W / 2 + 0.6, 1.05, -3.0);
    scene.add(wardrobe);
    const dresser = new T.Mesh(U.roundedBox(1.3, 0.8, 0.5, 0.08, 0.03), m.wood);
    dresser.position.set(-2.0, 0.4, -D / 2 + 0.4);
    scene.add(dresser);
    const mirror = new T.Mesh(new T.PlaneGeometry(0.6, 1.4), new T.MeshStandardMaterial({ color: 0xbcd0d8, roughness: 0.05, metalness: 0.9 }));
    mirror.position.set(-2.0, 1.5, -D / 2 + 0.19);
    scene.add(mirror);

    /* підлогове світло */
    scene.add(ceilingLight(-1.4, 1.6, H));
    scene.add(ceilingLight(3.6, 1.0, H, 0xffe0b0));
    scene.add(ceilingLight(-4.2, 2.0, H, 0xffe6c8));
    scene.add(ceilingLight(0, -2.4, H, 0xfff0d8));

    const hemi = new T.HemisphereLight(0xdfeaf5, 0x5a4a3a, 0.24);
    scene.add(hemi);
    scene.add(new T.AmbientLight(0xffffff, 0.2));

    const exits = [
      { type: 'sleep', x: -4.4, z: 1.9, r: 1.9, label: 'Поспати', icon: '🛏' },
      { type: 'fridge', x: W / 2 - 1.1, z: -4.3, r: 1.5, label: 'Вода з холодильника', icon: '💧' },
      { type: 'cook', x: W / 2 - 1.2, z: -2.0, r: 1.6, label: 'Приготувати їжу', icon: '🍳' },
      { type: 'tv', x: -1.4, z: 0.9, r: 1.6, label: 'Телевізор', icon: '📺' },
      { type: 'mirror', x: -2.0, z: -D / 2 + 0.8, r: 1.4, label: 'Подивитись у дзеркало', icon: '🪞' },
      { type: 'exit', x: 0, z: D / 2 - 0.9, r: 1.5, label: 'Вийти на двір', icon: '🚪' },
    ];
    return {
      scene, exits, name: 'Вдома',
      spawn: { x: 0.4, z: 2.4, ry: Math.PI },
      lights: [hemi],
      tv: tv,
      bounds: { x0: -6.6, x1: 6.6, z0: -4.6, z1: 4.6 },
      colliders: [
        { x0: 5.95, x1: 7.0, z0: -4.7, z1: -0.5 },
        { x0: -5.6, x1: -3.4, z0: 0.8, z1: 3.1 },
        { x0: -6.7, x1: -6.05, z0: -4.0, z1: -2.0 },
        { x0: -2.75, x1: -1.25, z0: -4.7, z1: -4.35 },
        { x0: -2.65, x1: -0.15, z0: 2.85, z1: 3.95 },
        { x0: -1.95, x1: -0.85, z0: 1.55, z1: 2.15 },
        { x0: -2.4, x1: -0.4, z0: 0.1, z1: 0.6 },
        { x0: 1.9, x1: 3.3, z0: 2.1, z1: 3.1 },
        { x0: 6.1, x1: 6.9, z0: 3.4, z1: 4.4 },
      ],
    };
  };

  /* ================= МАГАЗИНИ ================= */
  function shopBase(opt) {
    const m = mats();
    const W = opt.w || 13, D = opt.d || 9, H = 3.2;
    const scene = new T.Scene();
    scene.background = new T.Color(opt.bg || 0x1c2229);
    const g = room(W, D, H, { floorMat: opt.floor || m.tile, wallMat: new T.MeshStandardMaterial({ color: opt.wall || 0xe9e7df, roughness: 0.9 }) });
    scene.add(g);
    g.add(windowUnit(-W / 4 - 1, 1.9, -D / 2 + 0.13, 0, 3.0, 1.6, opt.night));
    g.add(windowUnit(W / 4 + 1, 1.9, -D / 2 + 0.13, 0, 3.0, 1.6, opt.night));
    g.add(doorUnit(0, D / 2 - 0.12, Math.PI, m.dark));
    scene.add(ceilingLight(-3, 0, H, 0xfff0d8));
    scene.add(ceilingLight(3, 1.5, H, 0xfff0d8));
    scene.add(ceilingLight(0, -2.2, H, 0xfff0d8));
    scene.add(new T.HemisphereLight(0xf2f7fa, 0x6a6155, 0.26));
    scene.add(new T.AmbientLight(0xffffff, 0.2));
    return { scene, g, W, D, H, m, mats: m };
  }

  function counterUnit(x, z, ry, width, color) {
    const m = mats();
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry || 0;
    const body = new T.Mesh(U.roundedBox(width, 0.95, 0.62, 0.08, 0.03), new T.MeshStandardMaterial({ color: color || 0xd8d2c6, roughness: 0.7 }));
    body.position.y = 0.5;
    g.add(body);
    const top = new T.Mesh(U.roundedBox(width + 0.08, 0.07, 0.7, 0.06, 0.02), new T.MeshStandardMaterial({ color: 0x3b4148, roughness: 0.3, metalness: 0.4 }));
    top.position.y = 1.0;
    g.add(top);
    const screen = new T.Mesh(U.roundedBox(0.34, 0.24, 0.03, 0.04, 0.01), m.dark);
    screen.position.set(0.4, 1.2, 0.1);
    g.add(screen);
    const scanner = new T.Mesh(U.roundedBox(0.16, 0.1, 0.12, 0.03, 0.01), m.metal);
    scanner.position.set(-0.4, 1.09, 0.1);
    g.add(scanner);
    return g;
  }

  /* ---- аптека ---- */
  In.pharmacy = function (night) {
    const base = shopBase({ night, bg: 0x172524, wall: 0xe6efec, w: 13, d: 9 });
    const items = (rnd) => {
      const palette = ['#e2685b', '#4a89b8', '#5fa86b', '#d9b154', '#f0f0ea', '#7f6bb0', '#cf7fa4'];
      const w = 0.11 + rnd() * 0.14, h = 0.16 + rnd() * 0.16;
      return {
        w, h,
        mat: new T.MeshStandardMaterial({ color: palette[Math.floor(rnd() * palette.length)], roughness: 0.6 }),
      };
    };
    base.g.add(shelfUnit(-4.3, -3.9, 0, 3.4, 2.1, 0.55, items, 'pharmacy'));
    base.g.add(shelfUnit(0, -3.9, 0, 3.4, 2.1, 0.55, items, 'pharmacy'));
    base.g.add(shelfUnit(4.3, -3.9, 0, 3.4, 2.1, 0.55, items, 'pharmacy'));
    base.g.add(shelfUnit(-6.2, -1.2, Math.PI / 2, 4.6, 2.1, 0.55, items, 'pharmacy'));
    base.g.add(shelfUnit(6.2, -1.2, -Math.PI / 2, 4.6, 2.1, 0.55, items, 'pharmacy'));
    base.g.add(counterUnit(0, 1.6, 0, 3.2, 0xd5e0dc));
    /* каса + лампа */
    /* рецептурна стійка */
    const sign = new T.Mesh(
      new T.PlaneGeometry(3.2, 0.7),
      new T.MeshBasicMaterial({ map: U.texSign('АПТЕКА', 'ліки · вітаміни · догляд', ['#0f5d4e', '#16876e']), transparent: true })
    );
    sign.position.set(0, 2.8, 3.9);
    sign.rotation.y = Math.PI;
    base.g.add(sign);
    base.g.add(plant(-6.0, 3.9));
    return {
      scene: base.scene, name: 'Аптека «Здоров\'я»',
      spawn: { x: 0, z: 2.4, ry: Math.PI },
      bounds: { x0: -6.1, x1: 6.1, z0: -4.1, z1: 4.1 },
      colliders: [
        { x0: -6.1, x1: 6.1, z0: -4.2, z1: -3.5 },
        { x0: -6.5, x1: -5.85, z0: -3.4, z1: 1.2 },
        { x0: 5.85, x1: 6.5, z0: -3.4, z1: 1.2 },
        { x0: -1.8, x1: 1.8, z0: 1.15, z1: 2.0 },
      ],
      exits: [
        { type: 'shop', x: 0, z: 2.0, r: 2.1, label: 'Купити ліки', icon: '💊', shop: 'pharmacy' },
        { type: 'talk', x: 0, z: 0.6, r: 1.7, label: 'Поговорити з фармацевтом', icon: '💬', npc: 'pharm' },
        { type: 'exit', x: 0, z: 4.0, r: 1.5, label: 'Вийти', icon: '🚪' },
      ],
      npcSpots: [{ id: 'pharm', x: 0, z: 0.5, ry: 0, look: { hair: 'bun', shirt: 0xf0f4f2, pants: 0x3e5a55, skin: 0xe4b89b, hairColor: 0x3a2418 } }],
    };
  };

  /* ---- пекарня ---- */
  In.bakery = function (night) {
    const m = mats();
    const base = shopBase({ night, bg: 0x251a12, wall: 0xe8d9bd, floor: null, w: 13, d: 9 });
    const bread = (rnd) => {
      const shades = ['#c98a45', '#b57332', '#d9a05a', '#a8682c', '#e2b371'];
      const w = 0.2 + rnd() * 0.16, h = 0.12 + rnd() * 0.1;
      return {
        w, h,
        mat: new T.MeshStandardMaterial({ color: shades[Math.floor(rnd() * shades.length)], roughness: 0.85 }),
      };
    };
    base.g.add(shelfUnit(-4.0, -3.85, 0, 4.0, 2.05, 0.6, bread, 'bakery'));
    base.g.add(shelfUnit(0.2, -3.85, 0, 4.0, 2.05, 0.6, bread, 'bakery'));
    base.g.add(shelfUnit(4.4, -3.85, 0, 4.0, 2.05, 0.6, bread, 'bakery'));
    base.g.add(shelfUnit(-6.2, -1.0, Math.PI / 2, 4.4, 2.05, 0.6, bread, 'bakery'));
    base.g.add(counterUnit(0, 1.5, 0, 3.4, 0xd9b994));
    /* піч */
    const oven = new T.Mesh(U.roundedBox(2.4, 2.0, 0.8, 0.14, 0.04), new T.MeshStandardMaterial({ color: 0x4d4740, roughness: 0.5, metalness: 0.4 }));
    oven.position.set(5.2, 1.0, -3.5);
    base.g.add(oven);
    const ovenGlow = new T.Mesh(new T.PlaneGeometry(1.2, 0.6), new T.MeshBasicMaterial({ color: 0xffa447 }));
    ovenGlow.position.set(5.2, 0.9, -3.06);
    base.g.add(ovenGlow);
    /* торт на вітрині */
    const cake = new T.Mesh(U.cyl(0.22, 0.24, 0.24, 20), new T.MeshStandardMaterial({ color: 0xf2dcc6, roughness: 0.9 }));
    cake.position.set(-0.8, 1.16, 1.5);
    base.g.add(cake);
    const sign = new T.Mesh(
      new T.PlaneGeometry(3.6, 0.7),
      new T.MeshBasicMaterial({ map: U.texSign('ПЕКАРНЯ', 'свіжий хліб щодня', ['#7a3d16', '#a8601f']), transparent: true })
    );
    sign.position.set(0, 2.85, 3.9);
    sign.rotation.y = Math.PI;
    base.g.add(sign);
    base.g.add(plant(5.8, 3.9));
    return {
      scene: base.scene, name: 'Пекарня «Теплий хліб»',
      spawn: { x: 0, z: 2.4, ry: Math.PI },
      bounds: { x0: -6.1, x1: 6.1, z0: -4.1, z1: 4.1 },
      colliders: [
        { x0: -6.1, x1: 6.1, z0: -4.2, z1: -3.5 },
        { x0: -6.5, x1: -5.85, z0: -3.3, z1: 1.2 },
        { x0: 3.9, x1: 6.4, z0: -3.9, z1: -3.1 },
        { x0: -1.9, x1: 1.9, z0: 1.05, z1: 1.95 },
      ],
      exits: [
        { type: 'shop', x: 0, z: 1.9, r: 2.1, label: 'Купити хліб', icon: '🥖', shop: 'bakery' },
        { type: 'talk', x: 0, z: 0.4, r: 1.7, label: 'Поговорити з пекарем', icon: '💬', npc: 'baker' },
        { type: 'exit', x: 0, z: 4.0, r: 1.5, label: 'Вийти', icon: '🚪' },
      ],
      npcSpots: [{ id: 'baker', x: 0.2, z: 0.3, ry: 0, look: { hair: 'short', shirt: 0xf3ede2, pants: 0x6b5b4a, skin: 0xdfae8a, hairColor: 0x2a1a12, apron: true } }],
    };
  };

  /* ---- маркет ---- */
  In.market = function (night) {
    const m = mats();
    const base = shopBase({ night, bg: 0x1b2129, wall: 0xe8ebee, w: 14, d: 9 });
    const food = (rnd) => {
      const palette = ['#d9534f', '#e8c04a', '#68a357', '#4a8fc0', '#e58a4f', '#f0eee6', '#c8526e'];
      const w = 0.12 + rnd() * 0.12, h = 0.18 + rnd() * 0.14;
      return { w, h, mat: new T.MeshStandardMaterial({ color: palette[Math.floor(rnd() * palette.length)], roughness: 0.65 }) };
    };
    base.g.add(shelfUnit(-4.8, -3.85, 0, 3.6, 2.1, 0.6, food, 'market'));
    base.g.add(shelfUnit(-0.6, -3.85, 0, 3.6, 2.1, 0.6, food, 'market'));
    base.g.add(shelfUnit(3.6, -3.85, 0, 3.6, 2.1, 0.6, food, 'market'));
    base.g.add(shelfUnit(-6.7, -0.6, Math.PI / 2, 4.6, 2.1, 0.6, food, 'market'));
    /* холодильна вітрина з водою */
    const cooler = new T.Mesh(U.roundedBox(2.6, 2.2, 0.7, 0.1, 0.04), new T.MeshStandardMaterial({ color: 0xd7e3e8, roughness: 0.25, metalness: 0.3 }));
    cooler.position.set(6.0, 1.1, -3.4);
    base.g.add(cooler);
    const glassC = new T.Mesh(new T.PlaneGeometry(2.4, 2.0), m.glass);
    glassC.position.set(6.0, 1.1, -3.03);
    base.g.add(glassC);
    for (let i = 0; i < 8; i++) {
      const bottle = new T.Mesh(U.cyl(0.05, 0.06, 0.26, 8), new T.MeshStandardMaterial({ color: 0x9fd9ee, roughness: 0.2, transparent: true, opacity: 0.85 }));
      bottle.position.set(5.0 + (i % 4) * 0.5, 0.35 + Math.floor(i / 4) * 0.55, -3.2);
      base.g.add(bottle);
    }
    base.g.add(counterUnit(0, 1.6, 0, 3.6, 0xcdd6da));
    const sign = new T.Mesh(
      new T.PlaneGeometry(3.8, 0.7),
      new T.MeshBasicMaterial({ map: U.texSign('МАРКЕТ', 'вода · їжа · дрібниці', ['#173a6b', '#2563a8']), transparent: true })
    );
    sign.position.set(0, 2.85, 3.9);
    sign.rotation.y = Math.PI;
    base.g.add(sign);
    return {
      scene: base.scene, name: 'Маркет «Салтівський»',
      spawn: { x: 0, z: 2.4, ry: Math.PI },
      bounds: { x0: -6.6, x1: 6.6, z0: -4.1, z1: 4.1 },
      colliders: [
        { x0: -6.6, x1: 6.6, z0: -4.2, z1: -3.5 },
        { x0: -7.0, x1: -6.35, z0: -3.0, z1: 1.2 },
        { x0: 4.55, x1: 7.0, z0: -3.9, z1: -2.9 },
        { x0: -2.0, x1: 2.0, z0: 1.15, z1: 2.05 },
      ],
      exits: [
        { type: 'shop', x: 0, z: 2.0, r: 2.2, label: 'Купити продукти', icon: '🛒', shop: 'market' },
        { type: 'talk', x: 0, z: 0.5, r: 1.7, label: 'Поговорити з продавцем', icon: '💬', npc: 'seller' },
        { type: 'exit', x: 0, z: 4.0, r: 1.5, label: 'Вийти', icon: '🚪' },
      ],
      npcSpots: [{ id: 'seller', x: -0.2, z: 0.4, ry: 0, look: { hair: 'long', shirt: 0x2f6fa8, pants: 0x2a3038, skin: 0xe8c3a4, hairColor: 0x5a3520 } }],
    };
  };

  /* ---- банк ---- */
  In.bank = function (night) {
    const m = mats();
    const base = shopBase({ night, bg: 0x191d25, wall: 0xdfe1e4, floor: new T.MeshStandardMaterial({ color: 0xd9d6cf, roughness: 0.2, metalness: 0.2 }), w: 14, d: 10 });
    const marble = new T.MeshStandardMaterial({ color: 0xe9e6de, roughness: 0.25, metalness: 0.1 });
    /* стійка */
    const counter = counterUnit(0, 1.4, 0, 5.2, 0x2f3946);
    base.g.add(counter);
    const glassShield = new T.Mesh(new T.PlaneGeometry(4.8, 0.9), m.glass);
    glassShield.position.set(0, 1.5, 1.18);
    base.g.add(glassShield);
    /* ВЕЛИКИЙ СКЛЯНИЙ СЕЙФ */
    const vault = new T.Group();
    vault.position.set(-4.2, 0, -2.6);
    const vaultGlass = new T.Mesh(new T.CylinderGeometry(2.0, 2.0, 2.9, 32, 1, true), new T.MeshPhysicalMaterial({
      color: 0xbfe6ef, roughness: 0.04, metalness: 0.15, transparent: true, opacity: 0.28, side: T.DoubleSide, clearcoat: 1,
    }));
    vaultGlass.position.y = 1.45;
    vault.add(vaultGlass);
    const vaultFrameMat = new T.MeshStandardMaterial({ color: 0x8e949c, roughness: 0.3, metalness: 0.9 });
    for (const y of [0.05, 1.45, 2.88]) {
      const ring = new T.Mesh(new T.TorusGeometry(2.0, 0.06, 8, 36), vaultFrameMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      vault.add(ring);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bar = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 2.85, 6), vaultFrameMat);
      bar.position.set(Math.cos(a) * 2.0, 1.45, Math.sin(a) * 2.0);
      vault.add(bar);
    }
    /* гроші всередині */
    for (let i = 0; i < 28; i++) {
      const stack = new T.Mesh(U.roundedBox(0.46, 0.16, 0.26, 0.02, 0.01), new T.MeshStandardMaterial({ color: i % 5 === 0 ? 0xd9c66a : 0x77b88a, roughness: 0.8 }));
      const a = Math.random() * 6.28, r = Math.random() * 1.3;
      stack.position.set(Math.cos(a) * r, 0.1 + Math.floor(Math.random() * 4) * 0.18, Math.sin(a) * r);
      stack.rotation.y = Math.random() * 3;
      vault.add(stack);
    }
    const vaultBase = new T.Mesh(U.cyl(2.1, 2.1, 0.2, 32), marble);
    vaultBase.position.y = 0.1;
    vault.add(vaultBase);
    const vaultTop = new T.Mesh(U.cyl(2.15, 2.15, 0.16, 32), vaultFrameMat);
    vaultTop.position.y = 3.0;
    vault.add(vaultTop);
    /* вивіска на сейфі */
    const vlabel = new T.Mesh(new T.PlaneGeometry(1.6, 0.3), new T.MeshBasicMaterial({ map: U.texSign('СЕЙФ', 'депозити', ['#22303f', '#3d5a73']), transparent: true }));
    vlabel.position.set(0, 2.5, 2.05);
    vault.add(vlabel);
    base.g.add(vault);
    const vaultLight = new T.PointLight(0xffe8b0, 0.8, 9, 2);
    vaultLight.position.set(-4.2, 2.4, -2.6);
    base.g.add(vaultLight);

    /* банкомат */
    const atm = new T.Group();
    atm.position.set(5.2, 0, -3.6);
    const body = new T.Mesh(U.roundedBox(0.9, 1.75, 0.7, 0.1, 0.03), new T.MeshStandardMaterial({ color: 0x2d3b45, roughness: 0.4, metalness: 0.5 }));
    body.position.y = 0.88;
    atm.add(body);
    const scr = new T.Mesh(new T.PlaneGeometry(0.6, 0.42), new T.MeshBasicMaterial({ color: 0x5fa8c4 }));
    scr.position.set(0, 1.28, 0.36);
    atm.add(scr);
    const slot = new T.Mesh(U.roundedBox(0.42, 0.03, 0.04, 0.01, 0.005), m.dark);
    slot.position.set(0, 0.95, 0.36);
    atm.add(slot);
    base.g.add(atm);

    /* мармурові колони */
    for (const x of [-6.0, 6.0]) {
      const col = new T.Mesh(U.cyl(0.34, 0.36, 3.15, 18), marble);
      col.position.set(x, 1.58, -0.8);
      base.g.add(col);
      const cap = new T.Mesh(U.cyl(0.44, 0.4, 0.14, 18), marble);
      cap.position.set(x, 3.2, -0.8);
      base.g.add(cap);
    }
    base.g.add(plant(-6.2, 3.9));
    base.g.add(plant(6.2, 3.9));

    const sign = new T.Mesh(
      new T.PlaneGeometry(3.8, 0.75),
      new T.MeshBasicMaterial({ map: U.texSign('БАНК', '«Гаманець»', ['#1c2a3a', '#35506b']), transparent: true })
    );
    sign.position.set(0, 2.9, 4.9);
    sign.rotation.y = Math.PI;
    base.g.add(sign);

    return {
      scene: base.scene, name: 'Банк «Гаманець»',
      spawn: { x: 0, z: 3.0, ry: Math.PI },
      bounds: { x0: -6.6, x1: 6.6, z0: -4.6, z1: 4.6 },
      colliders: [
        { x0: -2.9, x1: 2.9, z0: 0.9, z1: 1.85 },
        { x0: -5.95, x1: -2.45, z0: -4.35, z1: -0.85 },
        { x0: 4.6, x1: 5.95, z0: -4.1, z1: -3.1 },
        { x0: -6.4, x1: -5.6, z0: -1.2, z1: -0.4 },
        { x0: 5.6, x1: 6.4, z0: -1.2, z1: -0.4 },
      ],
      exits: [
        { type: 'bank', x: 0, z: 1.9, r: 2.2, label: 'Скористатись банком', icon: '🏦' },
        { type: 'exit', x: 0, z: 4.4, r: 1.5, label: 'Вийти', icon: '🚪' },
      ],
      npcSpots: [{ id: 'banker', x: -0.4, z: 0.4, ry: 0, look: { hair: 'short', shirt: 0xf2f0ea, pants: 0x2a3038, skin: 0xe0b491, hairColor: 0x2a1a12, tie: true } }],
    };
  };

  In.get = function (kind, night) {
    if (kind === 'pharmacy') return In.pharmacy(night);
    if (kind === 'bakery') return In.bakery(night);
    if (kind === 'market') return In.market(night);
    if (kind === 'bank') return In.bank(night);
    return In.home();
  };

  window.Interiors = In;
})();
