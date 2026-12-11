/* ============ menu.js — початкове меню персонажа ============
   Розмітка й стилі взяті з гри (index.html, css/style.css).
   Меню показує персонажа, дає вибрати вигляд і закривається кнопкою ГРАТИ. */
(function () {
  const T = THREE;
  const C = window.Character;
  const menu = document.getElementById('menu');
  if (!menu || !C) return;

  /* ---------- стан ---------- */
  const look = C.defaultLook();
  let tab = 'look';
  let heroModel = null;
  let heroT = 0;

  const SKIN = C.skinTones;
  const HAIR = C.hairColors;
  const SHIRTS = ['#3d6fa8', '#a8433d', '#4d8c5f', '#c9a227', '#6b5b8c', '#2f3a45', '#e8e4dc', '#c96a2f', '#8a4f6d', '#3f7f8f'];
  const PANTS = ['#2e3842', '#3b3b3b', '#54606b', '#4a3f35', '#1f2933', '#6a6257', '#2b3a4a', '#5b4a3a'];
  const SHOES = ['#1a1e24', '#3a2a1e', '#e8e4dc', '#5b2b2b', '#2b3a4a'];
  const CARS = ['#b23a3a', '#2f5fa8', '#2f7f5f', '#d8d4c8', '#1f2630', '#c9a227'];
  const carColor = '#b23a3a';

  const skills = { Сила: 2, Спритність: 2, Витривалість: 2, Харизма: 2 };
  let points = 6;

  /* ---------- сцена персонажа ---------- */
  const heroCanvas = document.getElementById('hero');
  const hr = new T.WebGLRenderer({ canvas: heroCanvas, antialias: true, alpha: true });
  hr.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  hr.shadowMap.enabled = true;
  hr.shadowMap.type = T.PCFSoftShadowMap;

  const hs = new T.Scene();
  const hc = new T.PerspectiveCamera(34, 1, 0.1, 60);
  hc.position.set(0, 1.32, 3.4);
  hc.lookAt(0, 1.02, 0);

  const key = new T.DirectionalLight(0xffe8d8, 2.1);
  key.position.set(2.4, 3.2, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -3;
  key.shadow.camera.right = 3;
  key.shadow.camera.top = 3;
  key.shadow.camera.bottom = -1;
  hs.add(key);
  const rim = new T.DirectionalLight(0x7fb6ff, 1.6);
  rim.position.set(-2.6, 1.6, -2.2);
  hs.add(rim);
  const fill = new T.DirectionalLight(0xff9ec4, 0.7);
  fill.position.set(-1.2, 1.0, 2.0);
  hs.add(fill);
  hs.add(new T.HemisphereLight(0xdfe9f5, 0x33302c, 0.55));

  const disc = new T.Mesh(
    new T.CylinderGeometry(0.85, 0.9, 0.04, 48),
    new T.MeshStandardMaterial({ color: 0x22252c, roughness: 0.55, metalness: 0.3 })
  );
  disc.position.y = 0.02;
  disc.receiveShadow = true;
  hs.add(disc);
  const ring = new T.Mesh(new T.TorusGeometry(0.9, 0.012, 6, 64), new T.MeshBasicMaterial({ color: 0xff5a86 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.05;
  hs.add(ring);

  function resizeHero() {
    const w = window.innerWidth, h = window.innerHeight;
    hr.setSize(w, h, false);
    hc.aspect = w / h;
    hc.updateProjectionMatrix();
  }

  function rebuildHero() {
    if (heroModel) {
      hs.remove(heroModel.root);
      heroModel = null;
    }
    heroModel = C.build(look);
    heroModel.root.position.set(0, 0.03, 0);
    heroModel.root.rotation.y = -0.25;
    hs.add(heroModel.root);
  }

  /* ---------- панель ---------- */
  const same = (a, b) => new T.Color(a).getHexString() === new T.Color(b).getHexString();

  function swatches(colors, current, field) {
    return `<div class="swatches">${colors
      .map((c) => `<div class="sw ${same(c, current) ? 'on' : ''}" data-sw="${field}" data-val="${c}" style="background:${c}"></div>`)
      .join('')}</div>`;
  }

  function title(text, n) {
    return `<div class="panel-title"><h3>${text}</h3><span>0${n} / 06</span></div>`;
  }

  function panelHTML() {
    if (tab === 'look') {
      return title('Обличчя та волосся', 1) +
        `<div class="ctl"><div class="ctl-label"><span>Стать</span><b>${look.gender === 'm' ? 'Чоловіча' : 'Жіноча'}</b></div>
          <div class="chips">
            <button class="chip ${look.gender === 'm' ? 'on' : ''}" data-set="gender" data-val="m">Чоловік</button>
            <button class="chip ${look.gender === 'f' ? 'on' : ''}" data-set="gender" data-val="f">Жінка</button>
          </div></div>
        <div class="ctl"><div class="ctl-label"><span>Тон шкіри</span></div>${swatches(SKIN, look.skin, 'skin')}</div>
        <div class="ctl"><div class="ctl-label"><span>Зачіска</span><b>${(C.hairStyles.find((h) => h.id === look.hair) || {}).name || ''}</b></div>
          <div class="chips">${C.hairStyles.map((h) => `<button class="chip ${look.hair === h.id ? 'on' : ''}" data-set="hair" data-val="${h.id}">${h.name}</button>`).join('')}</div></div>
        <div class="ctl"><div class="ctl-label"><span>Колір волосся</span></div>${swatches(HAIR, look.hairColor, 'hairColor')}</div>
        <div class="ctl"><div class="ctl-label"><span>Деталі</span></div>
          <div class="chips">
            <button class="chip ${look.beard ? 'on' : ''}" data-toggle="beard">Борода</button>
            <button class="chip ${look.glasses ? 'on' : ''}" data-toggle="glasses">Окуляри</button>
            <button class="chip ${look.hat ? 'on' : ''}" data-toggle="hat">Шапка</button>
          </div></div>`;
    }
    if (tab === 'body') {
      return title('Статура', 2) +
        `<div class="ctl"><div class="ctl-label"><span>Зріст</span><b>${Math.round(look.height * 100)} %</b></div>
          <input type="range" min="88" max="112" value="${Math.round(look.height * 100)}" data-range="height"></div>
        <div class="ctl"><div class="ctl-label"><span>Тілобудова</span><b>${Math.round(look.build * 100)} %</b></div>
          <input type="range" min="82" max="130" value="${Math.round(look.build * 100)}" data-range="build"></div>
        <p class="summary">Зріст і тілобудова змінюють силует персонажа на сцені.</p>`;
    }
    if (tab === 'outfit') {
      return title('Одяг', 3) +
        `<div class="ctl"><div class="ctl-label"><span>Футболка</span></div>${swatches(SHIRTS, look.shirt, 'shirt')}</div>
        <div class="ctl"><div class="ctl-label"><span>Штани</span></div>${swatches(PANTS, look.pants, 'pants')}</div>
        <div class="ctl"><div class="ctl-label"><span>Взуття</span></div>${swatches(SHOES, look.shoes, 'shoes')}</div>
        <div class="ctl"><div class="ctl-label"><span>Деталі</span></div>
          <div class="chips">
            <button class="chip ${look.tie ? 'on' : ''}" data-toggle="tie">Краватка</button>
            <button class="chip ${look.apron ? 'on' : ''}" data-toggle="apron">Фартух</button>
          </div></div>`;
    }
    if (tab === 'skills') {
      return title('Здібності', 4) +
        `<div class="points">Вільних очок: <b>${points}</b></div>` +
        Object.keys(skills).map((k) => `<div class="skrow">
            <div class="nm"><i></i>${k}</div>
            <div class="pips">${[1, 2, 3, 4, 5].map((n) => `<div class="pip ${skills[k] >= n ? 'on' : ''}" data-skill="${k}" data-lvl="${n}"></div>`).join('')}</div>
          </div>`).join('') +
        `<p class="hintline">Натисніть на поділку, щоб додати рівень. Кожен рівень коштує одне очко.</p>`;
    }
    if (tab === 'car') {
      return title('Машина', 5) +
        `<div class="carname">Сімейний седан</div>
        <p class="carsub">Машина стоятиме біля вашого дому.</p>
        <div class="ctl"><div class="ctl-label"><span>Колір</span></div>${swatches(CARS, carColor, 'car')}</div>`;
    }
    return title('Ім’я', 6) +
      `<div class="ctl"><div class="ctl-label"><span>Як вас звати</span></div>
        <input class="txt" id="m-name" maxlength="18" value="Новий житель"></div>
      <p class="summary">Під’їзд №6 · проспект Тракторобудівників, 85-Б · Салтівка.<br>Час: 08:00 · Погода: ясно, +18°.</p>`;
  }

  const panel = document.getElementById('panel');
  const stageName = document.getElementById('stage-name');

  function renderPanel() {
    panel.innerHTML = panelHTML();
    document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    if (stageName) stageName.textContent = document.getElementById('m-name') ? document.getElementById('m-name').value : 'Новий житель';
    const nameInput = document.getElementById('m-name');
    if (nameInput) {
      nameInput.addEventListener('input', () => { if (stageName) stageName.textContent = nameInput.value || 'Новий житель'; });
    }
  }

  /* ---------- події ---------- */
  document.getElementById('tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]');
    if (!b) return;
    tab = b.dataset.tab;
    renderPanel();
  });

  panel.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-set]');
    const sw = e.target.closest('[data-sw]');
    const tg = e.target.closest('[data-toggle]');
    const sk = e.target.closest('[data-skill]');
    if (chip) {
      look[chip.dataset.set] = chip.dataset.val;
      rebuildHero();
      renderPanel();
    } else if (sw) {
      look[sw.dataset.sw] = sw.dataset.val;
      rebuildHero();
      renderPanel();
    } else if (tg) {
      look[tg.dataset.toggle] = !look[tg.dataset.toggle];
      rebuildHero();
      renderPanel();
    } else if (sk) {
      const k = sk.dataset.skill;
      const lvl = Number(sk.dataset.lvl);
      if (lvl > skills[k] && points > 0) {
        skills[k] = lvl;
        points -= 1;
      } else if (lvl < skills[k]) {
        points += skills[k] - lvl;
        skills[k] = lvl;
      }
      renderPanel();
    }
  });

  panel.addEventListener('input', (e) => {
    if (e.target.dataset.range === 'height') look.height = Number(e.target.value) / 100;
    if (e.target.dataset.range === 'build') look.build = Number(e.target.value) / 100;
    if (e.target.dataset.range) {
      rebuildHero();
      const b = e.target.closest('.ctl').querySelector('b');
      if (b) b.textContent = e.target.value + ' %';
    }
  });

  document.getElementById('btn-random').addEventListener('click', () => {
    Object.assign(look, C.randomLook());
    rebuildHero();
    renderPanel();
  });

  document.getElementById('btn-play').addEventListener('click', () => {
    menu.classList.add('hide');
    document.body.classList.remove('menu-on');
  });

  document.body.classList.add('menu-on');

  /* ---------- цикл ---------- */
  function loop() {
    const dt = 1 / 60;
    heroT += dt;
    if (heroModel) {
      heroModel.root.rotation.y = Math.sin(heroT * 0.35) * 0.5;
      C.animate(heroModel, dt, 0, false);
    }
    hr.render(hs, hc);
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resizeHero);
  window.MenuView = { render: () => hr.render(hs, hc), look, scene: hs, camera: hc, renderer: hr, get model() { return heroModel; } };
  resizeHero();
  rebuildHero();
  renderPanel();
  loop();
})();
