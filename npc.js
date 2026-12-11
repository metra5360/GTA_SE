/* ============ npc.js — пішоходи, продавці, розмови ============ */
(function () {
  const T = THREE;
  const U = Util;
  const N = { list: [], talkers: [] };

  const NAMES = ['Олег', 'Марія', 'Сергій', 'Анна', 'Дмитро', 'Оксана', 'Тарас', 'Ірина', 'Богдан', 'Юлія', 'Андрій', 'Наталя', 'Віталій', 'Катерина', 'Роман', 'Софія', 'Максим', 'Ліда'];
  const LINES = [
    'Привіт! Гарна погода сьогодні.',
    'Ти чув, на Салтівці знову відкрили пекарню?',
    'Обережно на дорозі, тут швидко їздять.',
    'У банку на розі черга з самого ранку.',
    'Мені час на роботу, бувай!',
    'Гарна машина. Бережи її.',
    'Не підкажеш, де тут аптека?',
    'Увечері обіцяють дощ.',
    'Дороги в нас — як американські гірки, правда?',
    'Якщо шукаєш роботу — зазирни в кав\'ярню на розі.',
  ];

  N.spawnCity = function (scene, count) {
    N.scene = scene;
    const list = [];
    for (let i = 0; i < count; i++) {
      const look = Character.randomLook();
      const model = Character.build(look);
      let start = null;
      for (let t = 0; t < 6 && !start; t++) start = pickSidewalk();
      if (!start) continue;
      model.root.position.set(start.x, City.groundInfo(start.x, start.z).y, start.z);
      scene.add(model.root);
      const npc = {
        model, look, name: U.pick(NAMES),
        pos: new T.Vector3(start.x, 0, start.z),
        target: null, speed: 1.15 + Math.random() * 0.6, wait: Math.random() * 3,
        yaw: Math.random() * 6.28, line: U.pick(LINES), talkable: true, city: true,
      };
      pickTarget(npc);
      list.push(npc);
    }
    N.list = N.list.concat(list);
    return list;
  };

  function pickSidewalk() {
    for (let i = 0; i < 6; i++) {
      const p = U.pick(City.paths);
      if (!p || !p.pts.length) continue;
      const pt = U.pick(p.pts);
      if (Math.hypot(pt[0] - City.center.x, pt[1] - City.center.z) > 460) continue;
      if (City.blocked(pt[0], pt[1], 0.7)) continue;
      return { x: pt[0], z: pt[1] };
    }
    return null;
  }

  function pickTarget(npc) {
    for (let i = 0; i < 8; i++) {
      const p = pickSidewalk();
      if (!p) continue;
      if (Math.hypot(p.x - npc.pos.x, p.z - npc.pos.z) < 12) continue;
      npc.target = new T.Vector3(p.x, 0, p.z);
      return;
    }
    npc.target = new T.Vector3(npc.pos.x + 8, 0, npc.pos.z + 8);
  }

  N.update = function (dt, playerPos) {
    for (const npc of N.list) {
      if (npc.frozen) {
        Character.animate(npc.model, dt, 0, false);
        continue;
      }
      if (npc.wait > 0) {
        npc.wait -= dt;
        Character.animate(npc.model, dt, 0, false);
        continue;
      }
      if (!npc.target) {
        pickTarget(npc);
        continue;
      }
      const dx = npc.target.x - npc.pos.x, dz = npc.target.z - npc.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.4) {
        npc.wait = 1 + Math.random() * 4;
        pickTarget(npc);
        continue;
      }
      const step = Math.min(d, npc.speed * dt);
      npc.pos.x += (dx / d) * step;
      npc.pos.z += (dz / d) * step;
      npc.yaw = Math.atan2(dx, dz);
      /* м'яко уникати стін */
      const pushed = City.pushOut(npc.pos.x, npc.pos.z, 0.45);
      if (Math.abs(pushed.x - npc.pos.x) + Math.abs(pushed.z - npc.pos.z) > 0.02) {
        npc.pos.x = pushed.x;
        npc.pos.z = pushed.z;
        pickTarget(npc);
      }
      const y = City.groundInfo(npc.pos.x, npc.pos.z).y;
      npc.model.root.position.set(npc.pos.x, y, npc.pos.z);
      npc.model.root.rotation.y = npc.yaw;
      Character.animate(npc.model, dt, npc.speed, false);
    }
  };

  N.nearest = function (pos, maxDist) {
    let best = null, bd = maxDist || 3;
    for (const npc of N.list) {
      if (!npc.talkable || npc.indoor) continue;
      const d = Math.hypot(npc.pos.x - pos.x, npc.pos.z - pos.z);
      if (d < bd) { bd = d; best = npc; }
    }
    return best;
  };

  /* люди в приміщенні (продавці) */
  N.spawnIndoor = function (scene, spots) {
    const out = [];
    for (const sp of spots) {
      const model = Character.build(sp.look);
      model.root.position.set(sp.x, 0, sp.z);
      model.root.rotation.y = sp.ry || 0;
      scene.add(model.root);
      out.push({ model, indoor: true, spot: sp, id: sp.id, name: sp.name || 'Продавець', frozen: true });
    }
    N.list = N.list.concat(out);
    return out;
  };

  N.clearScene = function () {
    N.list = [];
  };

  N.lineFor = function (npc) {
    return npc.line || U.pick(LINES);
  };

  window.NPCs = N;
})();
