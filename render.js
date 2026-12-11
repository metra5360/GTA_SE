/* ============ render.js — малює сцену з даних 3d-scene.html ============
   Джерела: js/scene-data.js (__SCENE__ — 7 шарів геометрії),
            js/roads-data.js (__ROADS__ — дороги й стежки).
   Карта не змінюється: позиції беруться з даних як є. */
(function () {
  const T = THREE;
  const S = window.__SCENE__;
  const R = window.__ROADS__;

  /* ---------- декодування base64 → Float32Array ---------- */
  function dec(str) {
    const bin = atob(str);
    const buf = new ArrayBuffer(bin.length);
    const u8 = new Uint8Array(buf);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new Float32Array(buf);
  }

  /* ---------- сцена ---------- */
  const canvas = document.getElementById('view');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace;
  else if ('outputEncoding' in renderer) renderer.outputEncoding = T.sRGBEncoding;

  const scene = new T.Scene();
  scene.background = new T.Color(0xdde5ea);
  scene.fog = new T.Fog(0xdde5ea, 4200, 9500);

  const camera = new T.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.5, 12000);

  scene.add(new T.HemisphereLight(0xffffff, 0x7d8894, 0.62));
  const sun = new T.DirectionalLight(0xfff0d8, 0.85);
  sun.position.set(-900, 1600, 700);
  scene.add(sun);
  const fill = new T.DirectionalLight(0xdfe8ff, 0.28);
  fill.position.set(800, 500, -900);
  scene.add(fill);

  /* ---------- шари ---------- */
  const layerIds = Object.keys(S.layers);
  const layerMeshes = [];
  let tris = 0, verts = 0;

  layerIds.forEach((key) => {
    const L = S.layers[key];
    const pos = dec(L.pos);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const m = new T.MeshLambertMaterial({ color: new T.Color(L.color), side: T.DoubleSide });
    const mesh = new T.Mesh(g, m);
    mesh.name = L.id || key;
    scene.add(mesh);
    layerMeshes.push({ key, layer: L, mesh });
    tris += L.tris || pos.length / 9;
    verts += L.verts || pos.length / 3;
  });

  /* дороги й стежки: тонкі смуги по осьових лініях (для видимості з висоти) */
  const surfCol = { secondary: 0x4a4d52, tertiary: 0x565a60, service: 0x63676d, footway: 0xa8a49b };
  const roadGroup = new T.Group();
  roadGroup.name = 'roads';
  ['secondary', 'tertiary', 'service', 'footway'].forEach((kind) => {
    const segs = R.groups[kind] || [];
    const fill = [], edge = [];
    segs.forEach((seg) => {
      const p = seg.p;
      const hw = (seg.w || 6) / 2;
      for (let i = 0; i < p.length - 1; i++) {
        const ax = p[i][0], az = p[i][2], bx = p[i + 1][0], bz = p[i + 1][2];
        let dx = bx - ax, dz = bz - az;
        const len = Math.hypot(dx, dz) || 1;
        const nx = (-dz / len) * hw, nz = (dx / len) * hw;
        const y = 0.31;
        fill.push(
          ax - nx, y, az - nz, bx - nx, y, bz - nz, bx + nx, y, bz + nz,
          ax - nx, y, az - nz, bx + nx, y, bz + nz, ax + nx, y, az + nz
        );
      }
    });
    if (!fill.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(fill, 3));
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ color: surfCol[kind], side: T.DoubleSide }));
    mesh.name = 'roads_' + kind;
    roadGroup.add(mesh);
    edge.push(kind);
  });
  scene.add(roadGroup);

  /* ---------- межі й камера ---------- */
  const bb = S.bbox;
  const cx = (bb[0][0] + bb[1][0]) / 2;
  const cz = (bb[0][2] + bb[1][2]) / 2;
  const spanX = bb[1][0] - bb[0][0];
  const spanZ = bb[1][2] - bb[0][2];

  const view = {
    target: new T.Vector3(cx, 0, cz),
    theta: -0.9,
    phi: 0.92,
    dist: Math.max(spanX, spanZ) * 0.95,
  };

  function applyCamera() {
    const { target, theta, phi, dist } = view;
    camera.position.set(
      target.x + dist * Math.sin(phi) * Math.cos(theta),
      target.y + dist * Math.cos(phi),
      target.z + dist * Math.sin(phi) * Math.sin(theta)
    );
    camera.lookAt(target);
  }
  applyCamera();

  /* ---------- керування мишею ---------- */
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = { btn: e.button, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (drag.btn === 0) {
      view.theta -= dx * 0.005;
      view.phi = Math.min(1.52, Math.max(0.08, view.phi - dy * 0.005));
    } else {
      const k = view.dist * 0.0016;
      const right = new T.Vector3(Math.sin(view.theta + Math.PI / 2), 0, -Math.cos(view.theta + Math.PI / 2));
      const fwd = new T.Vector3(Math.cos(view.theta), 0, Math.sin(view.theta));
      view.target.addScaledVector(right, -dx * k).addScaledVector(fwd, dy * k);
    }
    applyCamera();
  });
  canvas.addEventListener('pointerup', () => { drag = null; });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    view.dist = Math.min(9000, Math.max(60, view.dist * (1 + Math.sign(e.deltaY) * 0.12)));
    applyCamera();
  }, { passive: false });

  /* ---------- панель: цифри й шари ---------- */
  const fmt = (n) => n.toLocaleString('uk-UA');
  const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setText('stat-tris', fmt(tris));
  setText('stat-verts', fmt(verts));
  setText('stat-size', Math.round(spanX) + ' × ' + Math.round(spanZ) + ' м');

  const list = document.getElementById('layers');
  if (list) {
    layerMeshes.forEach((item) => {
      const row = document.createElement('label');
      row.className = 'row';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = true;
      cb.addEventListener('change', () => { item.mesh.visible = cb.checked; });
      const sw = document.createElement('span');
      sw.className = 'swatch';
      sw.style.background = item.layer.color;
      const nm = document.createElement('span');
      nm.className = 'name';
      nm.textContent = item.layer.name || item.layer.id || item.key;
      const cnt = document.createElement('span');
      cnt.className = 'count';
      cnt.textContent = fmt(item.layer.tris || 0);
      row.append(cb, sw, nm, cnt);
      list.appendChild(row);
    });
    const row = document.createElement('label');
    row.className = 'row';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = true;
    cb.addEventListener('change', () => { roadGroup.visible = cb.checked; });
    const sw = document.createElement('span');
    sw.className = 'swatch';
    sw.style.background = '#4a4d52';
    const nm = document.createElement('span');
    nm.className = 'name';
    nm.textContent = 'Дороги й стежки (лінії)';
    const cnt = document.createElement('span');
    cnt.className = 'count';
    cnt.textContent = fmt(Object.keys(R.groups).reduce((a, k) => a + R.groups[k].length, 0));
    row.append(cb, sw, nm, cnt);
    list.appendChild(row);
  }

  /* ---------- вступний екран: кнопка поверху закриває його ---------- */
  const start = document.getElementById('start');
  if (start) {
    start.querySelectorAll('[data-floor]').forEach((b) => {
      b.addEventListener('click', () => { start.style.display = 'none'; });
    });
    start.style.display = 'none';
  }

  /* ---------- кадри ---------- */
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', resize);

  function frame() {
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();

  /* для перевірки з консолі */
  window.SceneView = { scene, camera, renderer, view, applyCamera };
})();
