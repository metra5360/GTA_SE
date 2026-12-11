/* ============ world.js — оригінальна карта району + вікна, дороги, колізії ============ */
(function () {
  const T = THREE;
  const U = Util;
  const D = window.MAPDATA;
  const City = {};

  City.pois = D.pois;
  City.home = D.home;
  City.homeCarSpot = D.home.car;
  City.center = D.center;
  City.props = [];
  City.windowMats = [];
  City.roads = D.roads; /* потрібно для паркування машин */
  City.paths = D.paths; /* потрібно для пішоходів */
  City.mapCanvas = null;

  /* ---------- декодування геометрії ---------- */
  function dec(str) {
    const bin = atob(str);
    const buf = new ArrayBuffer(bin.length);
    const u8 = new Uint8Array(buf);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new Float32Array(buf);
  }

  const L = {};
  for (const id in D.layers) L[id] = dec(D.layers[id].pos);

  /* межі району */
  let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9;
  const lw = L.buildings_wall;
  for (let i = 0; i < lw.length; i += 3) {
    if (lw[i] < bx0) bx0 = lw[i];
    if (lw[i] > bx1) bx1 = lw[i];
    if (lw[i + 2] < bz0) bz0 = lw[i + 2];
    if (lw[i + 2] > bz1) bz1 = lw[i + 2];
  }
  City.bounds = { x0: bx0, z0: bz0, x1: bx1, z1: bz1 };
  City.mapX0 = bx0 - 90;
  City.mapZ0 = bz0 - 90;
  City.mapW = bx1 - bx0 + 180;
  City.mapH = bz1 - bz0 + 180;

  /* ---------- матеріали ---------- */
  function mat(opts) { return new T.MeshStandardMaterial(opts); }
  const asphaltTex = U.texAsphalt();
  const paveTex = U.texPaving();
  const grassTex = U.texGrass();
  const asphaltMat = mat({ map: asphaltTex, roughness: 0.93, color: 0xb6bcc2 });
  const paveMat = mat({ map: paveTex, roughness: 0.95, color: 0xc6c2b7 });
  const forestMat = mat({ color: 0x6f8b58, roughness: 1 });
  const wallMat = mat({ vertexColors: true, roughness: 0.9, metalness: 0 });
  const roofMat = mat({ vertexColors: true, roughness: 0.88 });

  /* ---------- геометрія: пози → меш ---------- */
  function meshFromPos(pos, material, o) {
    const opt = o || {};
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    if (opt.uv) {
      const scale = opt.uvScale || 0.16;
      const uv = new Float32Array((pos.length / 3) * 2);
      for (let i = 0, k = 0; i < pos.length; i += 3, k += 2) {
        uv[k] = pos[i] * scale;
        uv[k + 1] = pos[i + 2] * scale;
      }
      g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    }
    g.computeVertexNormals();
    const m = new T.Mesh(g, material);
    m.receiveShadow = true;
    if (opt.shadow) m.castShadow = true;
    return m;
  }

  /* колір стін: легка варіація за кварталом */
  function tintWallMesh(mesh, base) {
    const g = mesh.geometry;
    const pos = g.attributes.position.array;
    const col = new Float32Array(pos.length);
    const c = new T.Color(base);
    for (let i = 0; i < pos.length; i += 9) {
      const cx = (pos[i] + pos[i + 3] + pos[i + 6]) / 3;
      const cz = (pos[i + 2] + pos[i + 5] + pos[i + 8]) / 3;
      const h = ((Math.sin(Math.floor(cx / 22) * 12.9898 + Math.floor(cz / 22) * 78.233) * 43758.5453) % 1 + 1) % 1;
      const k = 0.93 + h * 0.12;
      for (let v = 0; v < 9; v += 3) {
        col[i + v] = c.r * k;
        col[i + v + 1] = c.g * k;
        col[i + v + 2] = c.b * k;
      }
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
  }

  /* ---------- вікна ---------- */
  const WIN = dec(D.windows);
  const winBuf = [[], [], [], []];
  const litBuf = [];
  for (let i = 0; i < WIN.length; i += 8) {
    (WIN[i + 7] === 3 && Math.random() < 0.5 ? litBuf : winBuf[WIN[i + 7]]).push(i);
  }

  /* плоска табличка на стіні: X — уздовж стіни, Z — назовні */
  function wallQuad(w, h, nx, nz) {
    const w2 = w / 2, h2 = h / 2;
    const tx = nz, tz = -nx;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([
      -w2, -h2, 0, w2, -h2, 0, w2, h2, 0, -w2, h2, 0,
    ], 3));
    g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    const m = new T.Matrix4().makeBasis(new T.Vector3(tx, 0, tz), new T.Vector3(0, 1, 0), new T.Vector3(nx, 0, nz));
    g.applyMatrix4(m);
    return g;
  }

  function pushWinQuad(buf, x, y, z, nx, nz, w, h) {
    const g = wallQuad(w, h, nx, nz);
    g.translate(x + nx * 0.1, y, z + nz * 0.1);
    const p = g.attributes.position.array;
    const idx = g.index.array;
    const uv = g.attributes.uv.array;
    for (let i = 0; i < idx.length; i++) {
      const o = idx[i];
      buf.p.push(p[o * 3], p[o * 3 + 1], p[o * 3 + 2]);
      buf.n.push(nx, 0, nz);
      buf.u.push(uv[o * 2], uv[o * 2 + 1]);
    }
  }

  function buildWindows(group) {
    const bags = winBuf.map(() => ({ p: [], n: [], u: [] }));
    const lit = { p: [], n: [], u: [] };
    for (let s = 0; s < 4; s++) {
      for (const i of winBuf[s]) {
        pushWinQuad(bags[s], WIN[i], WIN[i + 1], WIN[i + 2], WIN[i + 3], WIN[i + 4], WIN[i + 5], WIN[i + 6]);
      }
    }
    for (const i of litBuf) pushWinQuad(lit, WIN[i], WIN[i + 1], WIN[i + 2], WIN[i + 3], WIN[i + 4], WIN[i + 5], WIN[i + 6]);

    const texes = [
      U.texWindow({ curtain: 'open', lit: false }),
      U.texWindow({ curtain: 'closed', lit: false }),
      U.texWindow({ curtain: 'sheer', lit: false }),
      U.texWindow({ curtain: 'blinds', lit: false }),
    ];
    const add = (bag, tex, isLit) => {
      if (!bag.p.length) return;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(bag.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(bag.n, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(bag.u, 2));
      const m = mat({
        map: tex, transparent: true, roughness: 0.2, metalness: 0.05, depthWrite: false, side: T.DoubleSide,
        emissive: isLit ? new T.Color(0xffffff) : new T.Color(0x000000),
        emissiveMap: isLit ? tex : null, emissiveIntensity: 0,
      });
      const mesh = new T.Mesh(g, m);
      mesh.renderOrder = 2;
      group.add(mesh);
      City.windowMats.push({ mat: m, lit: !!isLit });
    };
    bags.forEach((b, i) => add(b, texes[i], false));
    add(lit, U.texWindow({ curtain: 'open', lit: true }), true);
  }

  /* ---------- двері ---------- */
  function buildDoors(group) {
    /* звичайні двері, але не поверх входів до магазинів і дому */
    const keep = D.doors.filter((d) => {
      const nearPoi = D.pois.some((p) => Math.hypot(p.door.x - d[0], p.door.z - d[2]) < 4.2);
      const nearHome = Math.hypot(D.home.door.x - d[0], D.home.door.z - d[2]) < 4.2;
      return !nearPoi && !nearHome;
    });
    if (!keep.length) return;
    const geos = keep.map((d) => {
      const g = wallQuad(1.2, 2.25, d[3], d[4]);
      g.translate(d[0] + d[3] * 0.1, d[1] + 1.13, d[2] + d[4] * 0.1);
      return g;
    });
    const m = new T.Mesh(U.mergeGeoms(geos), mat({ map: U.texDoor('home'), transparent: true, roughness: 0.5, side: T.DoubleSide }));
    m.renderOrder = 1;
    group.add(m);
  }

  /* ---------- вхід до дому ---------- */
  function buildHomeEntrance(group) {
    const h = D.home;
    const d = h.door;
    const nx = h.n[0], nz = h.n[1];
    const tx = nz, tz = -nx;
    const m = new T.Matrix4().makeBasis(new T.Vector3(tx, 0, tz), new T.Vector3(0, 1, 0), new T.Vector3(nx, 0, nz));
    const put = (geo, off, y) => {
      geo.applyMatrix4(m.clone());
      geo.translate(d.x + nx * off, y, d.z + nz * off);
      return geo;
    };
    /* двері */
    const doorTex = U.texDoor('home');
    const door = put(new T.PlaneGeometry(1.3, 2.3), 0.14, d.y + 1.16);
    const doorMesh = new T.Mesh(door, mat({ map: doorTex, transparent: true, roughness: 0.55, side: T.DoubleSide }));
    group.add(doorMesh);
    /* рама і ґанок: ставимо все в локальних координатах стіни */
    const frame = [];
    const lintel = U.roundedBox(1.7, 0.22, 0.34, 0.08, 0.03);
    U.tint(lintel, '#a8a094');
    frame.push(put(lintel, 0.1, d.y + 2.42));
    for (const s of [-1, 1]) {
      const post = U.roundedBox(0.18, 2.5, 0.3, 0.06, 0.03);
      U.tint(post, '#a8a094');
      post.applyMatrix4(m.clone());
      post.translate(d.x + nx * 0.1 + tx * s * 0.75, d.y + 1.25, d.z + nz * 0.1 + tz * s * 0.75);
      frame.push(post);
    }
    const step = U.roundedBox(2.2, 0.16, 1.1, 0.3, 0.04);
    U.tint(step, '#b9b1a4');
    step.applyMatrix4(m.clone());
    step.translate(d.x + nx * 0.55, d.y + 0.08, d.z + nz * 0.55);
    frame.push(step);
    const fm = new T.Mesh(U.mergeGeoms(frame), mat({ vertexColors: true, roughness: 0.8 }));
    fm.castShadow = true;
    group.add(fm);
    /* ліхтар над дверима */
    const lampGeo = U.roundedBox(0.34, 0.2, 0.26, 0.1, 0.03);
    U.tint(lampGeo, '#33383c');
    lampGeo.applyMatrix4(m.clone());
    lampGeo.translate(d.x + nx * 0.25, d.y + 2.72, d.z + nz * 0.25);
    group.add(new T.Mesh(lampGeo, mat({ vertexColors: true, roughness: 0.5, metalness: 0.3 })));
    City.props.push({ type: 'lamp', x: d.x + nx * 0.4, y: d.y + 2.6, z: d.z + nz * 0.4 });
    /* номер будинку */
    const numTex = U.texSign('12', '', ['#2f3a44', '#46596b']);
    const num = put(new T.PlaneGeometry(0.55, 0.38), 0.16, d.y + 2.98);
    group.add(new T.Mesh(num, mat({ map: numTex, transparent: true, roughness: 0.5, side: T.DoubleSide })));
  }

  /* ---------- вітрини магазинів, вивіски, навіси ---------- */
  const stripeTex = U.canvasTex(128, 64, (ctx, w, h) => {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? '#f3efe6' : '#c8442f';
      ctx.fillRect((i * w) / 8, 0, w / 8, h);
    }
    ctx.fillStyle = 'rgba(0,0,0,.08)';
    for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
  });
  const shopGlassTex = U.canvasTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#c3d8e6');
    g.addColorStop(0.55, '#9fbccd');
    g.addColorStop(1, '#7d9aad');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    /* тепле світло всередині */
    const warm = ctx.createRadialGradient(w * 0.5, h * 0.7, 10, w * 0.5, h * 0.7, w * 0.55);
    warm.addColorStop(0, 'rgba(255,232,186,.85)');
    warm.addColorStop(1, 'rgba(255,232,186,0)');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, w, h);
    /* полиці за склом */
    ctx.fillStyle = 'rgba(70,86,96,.35)';
    for (let i = 0; i < 3; i++) ctx.fillRect(24, h * (0.5 + i * 0.13), w - 48, 5);
    ctx.fillStyle = 'rgba(198,120,72,.55)';
    for (let i = 0; i < 12; i++) ctx.fillRect(34 + i * 37, h * 0.44, 18, 22);
    /* відблиск */
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(w * 0.34, 0);
    ctx.lineTo(w * 0.5, 0);
    ctx.lineTo(w * 0.12, h);
    ctx.fill();
    ctx.globalAlpha = 1;
    /* вертикальні штапики */
    ctx.fillStyle = '#33404a';
    for (let i = 1; i < 4; i++) ctx.fillRect((i * w) / 4 - 3, 0, 6, h);
    ctx.fillRect(0, 0, w, 5);
    ctx.fillRect(0, h - 5, w, 5);
  });

  function buildShops(group, list) {
    const glass = [], frames = [], awn = [], signGeos = [];
    /* коробка, повернута стіною: X — уздовж, Z — назовні */
    function wallBox(w, h, depth, x, y, z, nx, nz, color) {
      const b = U.roundedBox(w, h, depth, Math.min(0.2, depth * 0.3), 0.02);
      U.tint(b, color);
      const m = new T.Matrix4().makeBasis(new T.Vector3(nz, 0, -nx), new T.Vector3(0, 1, 0), new T.Vector3(nx, 0, nz));
      b.applyMatrix4(m);
      b.translate(x, y, z);
      return b;
    }
    function signTexFor(name, colors) {
      return U.canvasTex(512, 120, (ctx, w, h) => {
        const [a, b] = colors || ['#1c2a3a', '#35506b'];
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, b);
        g.addColorStop(1, a);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(255,255,255,.35)';
        ctx.lineWidth = 4;
        ctx.strokeRect(4, 4, w - 8, h - 8);
        let size = 62;
        ctx.font = '700 ' + size + 'px Inter, Arial, sans-serif';
        while (ctx.measureText(name).width > w - 46 && size > 18) {
          size -= 2;
          ctx.font = '700 ' + size + 'px Inter, Arial, sans-serif';
        }
        ctx.fillStyle = '#f6f3ea';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(name, w / 2, h / 2 + 2);
      });
    }
    for (const poi of list) {
      const d = poi.door;
      /* кут у грі: напрям = (sin, cos) */
      const nx = Math.sin(d.ry), nz = Math.cos(d.ry);
      const wide = Math.max(3.2, Math.min(4.6, poi.w || 4.5));
      const y0 = d.y;
      const tx = -nz, tz = nx;
      /* скло вітрини */
      const sg = wallQuad(wide, 2.8, nx, nz);
      sg.translate(d.x + nx * 0.14, y0 + 1.7, d.z + nz * 0.14);
      glass.push(sg);
      /* двері */
      frames.push(wallBox(1.2, 2.35, 0.14, d.x + nx * 0.2, y0 + 1.28, d.z + nz * 0.2, nx, nz, '#3b444c'));
      /* низ, верх і бічні стояки */
      for (const [yy, hh] of [[0.3, 0.26], [3.16, 0.22]]) {
        frames.push(wallBox(wide + 0.5, hh, 0.3, d.x + nx * 0.2, y0 + yy, d.z + nz * 0.2, nx, nz, '#4a5560'));
      }
      for (const sd of [-1, 1]) {
        frames.push(wallBox(0.22, 3.0, 0.28, d.x + nx * 0.2 + tx * sd * (wide / 2), y0 + 1.7, d.z + nz * 0.2 + tz * sd * (wide / 2), nx, nz, '#4a5560'));
      }
      /* вивіска */
      const sign = wallQuad(Math.min(wide, 4.2), 0.9, nx, nz);
      sign.translate(d.x + nx * 0.24, y0 + 3.66, d.z + nz * 0.24);
      signGeos.push({ g: sign, tex: signTexFor(poi.name.split(' «')[0].toUpperCase(), poi.sign) });
      /* навіс */
      awn.push(wallBox(wide + 0.5, 0.12, 1.2, d.x + nx * 0.6, y0 + 3.02, d.z + nz * 0.6, nx, nz, '#ffffff'));
      City.props.push({ type: 'glow', x: d.x + nx * 0.6, y: y0 + 3.3, z: d.z + nz * 0.6, size: 3.2, color: 0xffd9a0 });
    }
    if (glass.length) {
      const g = U.mergeGeoms(glass);
      const m = new T.Mesh(g, mat({ map: shopGlassTex, transparent: true, roughness: 0.15, metalness: 0.05, depthWrite: false, emissive: new T.Color(0x223040), emissiveIntensity: 0.35 }));
      m.renderOrder = 3;
      group.add(m);
    }
    if (frames.length) {
      const m = new T.Mesh(U.mergeGeoms(frames), mat({ vertexColors: true, roughness: 0.65 }));
      m.castShadow = true;
      group.add(m);
    }
    if (awn.length) {
      const m = new T.Mesh(U.mergeGeoms(awn), mat({ map: stripeTex, roughness: 0.8 }));
      m.castShadow = true;
      group.add(m);
    }
    for (const s of signGeos) {
      const m = new T.Mesh(s.g, mat({ map: s.tex, transparent: true, roughness: 0.45 }));
      group.add(m);
    }
  }

  /* ---------- колізії на відрізках ---------- */
  const SEG = D.segs;
  let colGrid = null;
  const CCELL = 10;
  function cellKey(cx, cz) { return (cx + 4096) * 8192 + (cz + 4096); }

  function buildCollision() {
    colGrid = new Map();
    for (let i = 0; i < SEG.length; i++) {
      const s = SEG[i];
      const cx0 = Math.floor(Math.min(s[0], s[2]) / CCELL), cx1 = Math.floor(Math.max(s[0], s[2]) / CCELL);
      const cz0 = Math.floor(Math.min(s[1], s[3]) / CCELL), cz1 = Math.floor(Math.max(s[1], s[3]) / CCELL);
      for (let cx = cx0; cx <= cx1; cx++) {
        for (let cz = cz0; cz <= cz1; cz++) {
          const k = cellKey(cx, cz);
          let a = colGrid.get(k);
          if (!a) { a = []; colGrid.set(k, a); }
          a.push(i);
        }
      }
    }
  }

  /* відштовхує коло від стін: два проходи, без алокацій у циклі */
  City.pushOut = function (x, z, radius) {
    let px = x, pz = z;
    const reach = radius + 0.4;
    for (let pass = 0; pass < 2; pass++) {
      const cx0 = Math.floor((px - reach) / CCELL), cx1 = Math.floor((px + reach) / CCELL);
      const cz0 = Math.floor((pz - reach) / CCELL), cz1 = Math.floor((pz + reach) / CCELL);
      for (let cx = cx0; cx <= cx1; cx++) {
        for (let cz = cz0; cz <= cz1; cz++) {
          const list = colGrid.get(cellKey(cx, cz));
          if (!list) continue;
          for (let k = 0; k < list.length; k++) {
            const s = SEG[list[k]];
            const dx = s[2] - s[0], dz = s[3] - s[1];
            const L2 = dx * dx + dz * dz || 1;
            let t = ((px - s[0]) * dx + (pz - s[1]) * dz) / L2;
            t = t < 0 ? 0 : t > 1 ? 1 : t;
            const qx = s[0] + dx * t, qz = s[1] + dz * t;
            const ox = px - qx, oz = pz - qz;
            const d = Math.sqrt(ox * ox + oz * oz);
            if (d < radius) {
              if (d > 1e-5) { px = qx + (ox / d) * radius; pz = qz + (oz / d) * radius; }
              else px = qx + radius;
            }
          }
        }
      }
    }
    return { x: px, z: pz };
  };

  City.blocked = function (x, z, pad) {
    const cx0 = Math.floor((x - pad) / CCELL), cx1 = Math.floor((x + pad) / CCELL);
    const cz0 = Math.floor((z - pad) / CCELL), cz1 = Math.floor((z + pad) / CCELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const list = colGrid.get(cellKey(cx, cz));
        if (!list) continue;
        for (let k = 0; k < list.length; k++) {
          const s = SEG[list[k]];
          const dx = s[2] - s[0], dz = s[3] - s[1];
          const L2 = dx * dx + dz * dz || 1;
          let t = ((x - s[0]) * dx + (z - s[1]) * dz) / L2;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ox = x - (s[0] + dx * t), oz = z - (s[1] + dz * t);
          if (ox * ox + oz * oz < pad * pad) return true;
        }
      }
    }
    return false;
  };

  /* ---------- поверхні: дороги та стежки ---------- */
  const surfSegs = [];
  const surfGrid = new Map();
  let surfGridReady = false;

  function addSurf(pts, half, kind, name) {
    for (let i = 0; i < pts.length - 1; i++) {
      surfSegs.push({ x1: pts[i][0], z1: pts[i][1], x2: pts[i + 1][0], z2: pts[i + 1][1], half, kind, name });
    }
  }
  for (const r of D.roads) addSurf(r.pts, r.w / 2, 'asphalt', r.nm);
  for (const p of D.paths) addSurf(p.pts, p.w / 2, 'paving', '');

  function buildSurfGrid() {
    for (let i = 0; i < surfSegs.length; i++) {
      const s = surfSegs[i];
      const cx0 = Math.floor(Math.min(s.x1, s.x2) / 20), cx1 = Math.floor(Math.max(s.x1, s.x2) / 20);
      const cz0 = Math.floor(Math.min(s.z1, s.z2) / 20), cz1 = Math.floor(Math.max(s.z1, s.z2) / 20);
      for (let cx = cx0; cx <= cx1; cx++) {
        for (let cz = cz0; cz <= cz1; cz++) {
          const k = cellKey(cx, cz);
          let a = surfGrid.get(k);
          if (!a) { a = []; surfGrid.set(k, a); }
          a.push(i);
        }
      }
    }
    surfGridReady = true;
  }

  function surfaceAt(x, z) {
    if (!surfGridReady) buildSurfGrid();
    let best = null, bd = 1e9;
    const cx = Math.floor(x / 20), cz = Math.floor(z / 20);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const a = surfGrid.get(cellKey(cx + i, cz + j));
      if (!a) continue;
      for (let k = 0; k < a.length; k++) {
        const s = surfSegs[a[k]];
        const dx = s.x2 - s.x1, dz = s.z2 - s.z1;
        const L2 = dx * dx + dz * dz || 1;
        let t = ((x - s.x1) * dx + (z - s.z1) * dz) / L2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ox = x - (s.x1 + dx * t), oz = z - (s.z1 + dz * t);
        const d = Math.sqrt(ox * ox + oz * oz) - s.half;
        if (d < bd) { bd = d; best = s; }
      }
    }
    return best && bd < 0.1 ? best : null;
  }

  City.groundInfo = function (x, z) {
    const s = surfaceAt(x, z);
    if (s) {
      if (s.kind === 'asphalt') return { y: 0.32, type: 'asphalt', onRoad: true };
      return { y: 0.3, type: 'paving', onRoad: false, walk: true };
    }
    return { y: 0, type: 'grass', onRoad: false };
  };

  City.streetName = function (x, z) {
    const s = surfaceAt(x, z);
    if (s && s.name) return s.name;
    return 'Салтівка';
  };

  /* машина біля дому стає вздовж дороги */
  function alignHomeCar() {
    const spot = City.homeCarSpot;
    if (!spot) return;
    let best = null, bd = 1e9;
    for (const s of surfSegs) {
      if (s.kind !== 'asphalt') continue;
      const dx = s.x2 - s.x1, dz = s.z2 - s.z1;
      const L2 = dx * dx + dz * dz || 1;
      let t = ((spot.x - s.x1) * dx + (spot.z - s.z1) * dz) / L2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ox = spot.x - (s.x1 + dx * t), oz = spot.z - (s.z1 + dz * t);
      const d = ox * ox + oz * oz;
      if (d < bd) { bd = d; best = s; }
    }
    if (best) spot.ry = Math.atan2(best.x2 - best.x1, best.z2 - best.z1);
  }

  /* ---------- дерева, ліхтарі ---------- */
  function buildProps(group, progress) {
    const trunk = [], leaf = [], pole = [];
    const rng = U.rng(20241211); /* однакові дерева при кожному запуску */
    const near = (x, z) => Math.hypot(x - City.center.x, z - City.center.z) < 620;

    function tree(x, z, s) {
      const h = (3.2 + rng() * 2.2) * s;
      const tr = U.cyl(0.15 * s, 0.24 * s, h, 7);
      U.tint(tr, '#5b4632');
      U.place(tr, x, h / 2, z, 0);
      trunk.push(tr);
      const n = 3 + Math.floor(rng() * 3);
      for (let i = 0; i < n; i++) {
        const r = (1.05 + rng() * 0.8) * s;
        const sh = U.sphere(r, 8);
        U.tint(sh, U.pick(['#3f6b34', '#4a7a3b', '#355c2b', '#567f3f', '#466f36']));
        U.place(sh, x + (rng() - 0.5) * 1.3, h + (rng() - 0.3) * 1.0, z + (rng() - 0.5) * 1.3, 0);
        leaf.push(sh);
      }
    }
    function lamp(x, z) {
      const p = U.cyl(0.075, 0.1, 6.2, 8);
      U.tint(p, '#3d4348');
      U.place(p, x, 3.1, z, 0);
      pole.push(p);
      const arm = U.roundedBox(1.4, 0.1, 0.1, 0.04, 0.02);
      U.tint(arm, '#3d4348');
      U.place(arm, x, 6.1, z, 0);
      pole.push(arm);
      const head = U.roundedBox(0.6, 0.16, 0.32, 0.12, 0.03);
      U.tint(head, '#2b2f33');
      U.place(head, x, 6.02, z, 0);
      pole.push(head);
      City.props.push({ type: 'lamp', x, y: 5.9, z });
    }

    /* дерева вздовж стежок */
    for (const p of D.paths) {
      for (let i = 0; i < p.pts.length - 1; i += 3) {
        const [ax, az] = p.pts[i], [bx, bz] = p.pts[i + 1];
        if (!near(ax, az)) continue;
        if (rng() < 0.55) continue;
        const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
        const side = rng() < 0.5 ? -1 : 1;
        const x = ax + (-dz / l) * 2.6 * side + (rng() - 0.5) * 2;
        const z = az + (dx / l) * 2.6 * side + (rng() - 0.5) * 2;
        if (City.blocked(x, z, 1.1)) continue;
        if (City.groundInfo(x, z).type === 'asphalt') continue;
        tree(x, z, 0.85 + Math.random() * 0.35);
      }
    }

    /* ліхтарі вздовж великих доріг */
    for (const r of D.roads) {
      if (r.w < 6) continue;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
        if (!near(ax, az)) continue;
        const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
        const n = Math.max(1, Math.round(l / 32));
        for (let k = 0; k < n; k++) {
          if (rng() < 0.35) continue;
          const t = (k + 0.5) / n;
          const side = (i + k) % 2 ? 1 : -1;
          const off = r.w / 2 + 1.6;
          const x = ax + dx * t + (-dz / l) * off * side;
          const z = az + dz * t + (dx / l) * off * side;
          if (City.blocked(x, z, 0.8)) continue;
          lamp(x, z);
        }
      }
    }
    if (progress) progress(0.78, 'Дерева та ліхтарі…');
    if (trunk.length) {
      const m = new T.Mesh(U.mergeGeoms(trunk), mat({ vertexColors: true, roughness: 1 }));
      m.castShadow = true;
      group.add(m);
    }
    if (leaf.length) {
      const m = new T.Mesh(U.mergeGeoms(leaf), mat({ vertexColors: true, roughness: 0.95, flatShading: true }));
      m.castShadow = true;
      group.add(m);
    }
    if (pole.length) {
      const m = new T.Mesh(U.mergeGeoms(pole), mat({ vertexColors: true, roughness: 0.6, metalness: 0.3 }));
      m.castShadow = true;
      group.add(m);
    }

    /* світні цятки */
    City.glowSprites = [];
    const glowTex = U.texGlow();
    for (const pr of City.props) {
      if (pr.type !== 'lamp' && pr.type !== 'glow') continue;
      const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: pr.color || 0xffe0b0, transparent: true, depthWrite: false, opacity: 0 }));
      sp.position.set(pr.x, pr.y, pr.z);
      sp.scale.set(pr.size || 3.4, pr.size || 3.4, 1);
      group.add(sp);
      City.glowSprites.push(sp);
    }
  }

  /* ---------- головна збірка ---------- */
  City.build = function (scene, progress) {
    const group = new T.Group();
    City.group = group;
    scene.add(group);

    /* земля */
    const gw = City.mapW + 400, gh = City.mapH + 400;
    const gt = new T.PlaneGeometry(gw, gh, 1, 1);
    gt.rotateX(-Math.PI / 2);
    grassTex.repeat.set(gw / 8, gh / 8);
    const ground = new T.Mesh(gt, mat({ map: grassTex, roughness: 1, color: 0x9cb083 }));
    ground.position.set(City.mapX0 + City.mapW / 2, -0.02, City.mapZ0 + City.mapH / 2);
    ground.receiveShadow = true;
    group.add(ground);

    if (progress) progress(0.2, 'Відновлюємо вулиці району…');

    /* дороги, стежки, зелень — оригінальна геометрія */
    group.add(meshFromPos(L.roads_secondary, asphaltMat, { uv: true, uvScale: 0.14 }));
    group.add(meshFromPos(L.roads_tertiary, asphaltMat, { uv: true, uvScale: 0.14 }));
    group.add(meshFromPos(L.roads_service, asphaltMat, { uv: true, uvScale: 0.1 }));
    group.add(meshFromPos(L.paths_footway, paveMat, { uv: true, uvScale: 0.2 }));
    group.add(meshFromPos(L.forest, forestMat));

    /* розмітка доріг */
    const markPos = [], markUv = [];
    for (const r of D.roads) {
      if (r.w < 5.5) continue;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
        const dx = bx - ax, dz = bz - az;
        const len = Math.hypot(dx, dz);
        if (len < 3) continue;
        const ux = dx / len, uz = dz / len;
        const px = -uz, pz = ux;
        const half = 0.07;
        for (let t = 0; t < len; t += 9) {
          if (t + 4 > len) break;
          const x0 = ax + ux * t, z0 = az + uz * t;
          const x1 = ax + ux * (t + 4), z1 = az + uz * (t + 4);
          const quad = [
            [x0 - px * half, z0 - pz * half], [x0 + px * half, z0 + pz * half],
            [x1 + px * half, z1 + pz * half], [x1 - px * half, z1 - pz * half],
          ];
          const idx = [0, 1, 2, 0, 2, 3];
          for (const k of idx) {
            markPos.push(quad[k][0], 0.345, quad[k][1]);
            markUv.push(0, 0);
          }
        }
      }
    }
    if (markPos.length) {
      const mg = new T.BufferGeometry();
      mg.setAttribute('position', new T.Float32BufferAttribute(markPos, 3));
      mg.setAttribute('uv', new T.Float32BufferAttribute(markUv, 2));
      mg.computeVertexNormals();
      group.add(new T.Mesh(mg, mat({ color: 0xe8e6dc, roughness: 0.8 })));
    }

    if (progress) progress(0.34, 'Будинки та вікна…');

    /* стіни та дахи */
    const walls = meshFromPos(L.buildings_wall, wallMat, { shadow: true });
    tintWallMesh(walls, D.layers.buildings_wall.color || '#d6cbb8');
    group.add(walls);
    const roofs = meshFromPos(L.buildings_roof, roofMat, { shadow: true });
    const rc = new T.Color(D.layers.buildings_roof.color || '#8d8272');
    const rpos = roofs.geometry.attributes.position.array;
    const rcol = new Float32Array(rpos.length);
    for (let i = 0; i < rpos.length; i += 3) {
      rcol[i] = rc.r; rcol[i + 1] = rc.g; rcol[i + 2] = rc.b;
    }
    roofs.geometry.setAttribute('color', new T.BufferAttribute(rcol, 3));
    group.add(roofs);

    buildWindows(group);
    buildDoors(group);
    buildHomeEntrance(group);
    buildShops(group, City.pois);

    if (progress) progress(0.6, 'Дороги, дерева, ліхтарі…');
    buildCollision();
    buildSurfGrid();
    alignHomeCar();
    buildProps(group, progress);

    if (progress) progress(0.9, 'Готуємо карту району…');
    City.prepareMap();
    return group;
  };

  /* ---------- карта району ---------- */
  City.prepareMap = function () {
    const px = 2048;
    const cv = document.createElement('canvas');
    cv.width = Math.round(px * (City.mapW / City.mapH));
    cv.height = px;
    const ctx = cv.getContext('2d');
    City.mapScale = cv.height / City.mapH;
    const tx = (x) => (x - City.mapX0) * City.mapScale;
    const tz = (z) => (z - City.mapZ0) * City.mapScale;
    ctx.fillStyle = '#39423a';
    ctx.fillRect(0, 0, cv.width, cv.height);

    /* зелень */
    const fr = L.forest;
    ctx.fillStyle = '#4b6440';
    for (let i = 0; i < fr.length; i += 9) {
      ctx.beginPath();
      ctx.moveTo(tx(fr[i]), tz(fr[i + 2]));
      ctx.lineTo(tx(fr[i + 3]), tz(fr[i + 5]));
      ctx.lineTo(tx(fr[i + 6]), tz(fr[i + 8]));
      ctx.closePath();
      ctx.fill();
    }
    /* дороги */
    const drawLines = (list, color, widthMul) => {
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const r of list) {
        ctx.lineWidth = Math.max(1.4, (r.w || 4) * City.mapScale * widthMul);
        ctx.beginPath();
        r.pts.forEach((p, i) => (i ? ctx.lineTo(tx(p[0]), tz(p[1])) : ctx.moveTo(tx(p[0]), tz(p[1]))));
        ctx.stroke();
      }
    };
    drawLines(D.paths, '#6c7566', 1);
    drawLines(D.roads.filter((r) => r.w < 6), '#5f676d', 1);
    drawLines(D.roads.filter((r) => r.w >= 6 && r.w < 7.5), '#828b92', 1);
    drawLines(D.roads.filter((r) => r.w >= 7.5), '#9aa4ab', 1);

    /* стіни */
    ctx.strokeStyle = '#d8d2c6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const s of SEG) {
      ctx.moveTo(tx(s[0]), tz(s[1]));
      ctx.lineTo(tx(s[2]), tz(s[3]));
    }
    ctx.stroke();

    /* ПОІ */
    const icons = { pharmacy: '#4ad4a8', bakery: '#e0a45a', market: '#66a8e8', bank: '#e8d166' };
    for (const p of City.pois) {
      ctx.fillStyle = icons[p.id] || '#c9a227';
      ctx.beginPath();
      ctx.arc(tx(p.door.x), tz(p.door.z), 4, 0, 7);
      ctx.fill();
    }
    City.mapCanvas = cv;
  };

  City.drawMap = function (ctx, w, h, cx, cz, zoom, rot) {
    const map = City.mapCanvas;
    if (!map) return;
    const ppm = zoom; /* пікселів на метр */
    ctx.save();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, Math.min(w, h) / 2 - 1, 0, 7);
    ctx.clip();
    ctx.fillStyle = '#39423a';
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-rot || 0);
    const k = ppm / City.mapScale;
    ctx.scale(k, k);
    ctx.drawImage(map, -(cx - City.mapX0) * City.mapScale, -(cz - City.mapZ0) * City.mapScale);
    ctx.restore();
  };

  window.City = City;
})();
