/* ============ ui.js — меню персонажа, HUD, магазини, банк, карта ============ */
(function () {
  const T = THREE;
  const U = Util;
  const UI = {};

  UI.look = Character.defaultLook();
  UI.name = 'Новий житель';
  UI.carKind = 'sedan';
  UI.carColor = null;
  UI.stats = { strength: 3, endurance: 3, agility: 3, charisma: 3 };
  UI.tab = 'look';
  UI._note = null;
  UI._noteBad = false;
  UI._paused = false;
  UI._weatherCache = '';
  UI._hudCache = {};
  UI.destination = null;

  const $ = (id) => document.getElementById(id);

  /* ================= HERO PREVIEW ================= */
  let heroRenderer, heroScene, heroCamera, heroModel, heroCar, heroT = 0;

  function initHero() {
    const canvas = $('hero');
    heroRenderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    heroRenderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    heroRenderer.outputEncoding = T.sRGBEncoding;
    heroRenderer.shadowMap.enabled = true;
    heroRenderer.shadowMap.type = T.PCFSoftShadowMap;
    heroScene = new T.Scene();
    heroCamera = new T.PerspectiveCamera(34, 1, 0.1, 60);
    heroCamera.position.set(0, 1.32, 3.4);
    heroCamera.lookAt(0, 1.02, 0);

    const key = new T.DirectionalLight(0xffe8d8, 2.1);
    key.position.set(2.4, 3.2, 2.6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -3;
    key.shadow.camera.right = 3;
    key.shadow.camera.top = 3;
    key.shadow.camera.bottom = -1;
    heroScene.add(key);
    const rim = new T.DirectionalLight(0x7fb6ff, 1.6);
    rim.position.set(-2.6, 1.6, -2.2);
    heroScene.add(rim);
    const fill = new T.DirectionalLight(0xff9ec4, 0.7);
    fill.position.set(-1.2, 1.0, 2.0);
    heroScene.add(fill);
    heroScene.add(new T.HemisphereLight(0xdfe9f5, 0x33302c, 0.55));

    /* підлога-диск */
    const disc = new T.Mesh(
      new T.CylinderGeometry(0.85, 0.9, 0.04, 48),
      new T.MeshStandardMaterial({ color: 0x22252c, roughness: 0.55, metalness: 0.3 })
    );
    disc.position.y = 0.02;
    disc.receiveShadow = true;
    heroScene.add(disc);
    const ring = new T.Mesh(new T.TorusGeometry(0.9, 0.012, 6, 64), new T.MeshBasicMaterial({ color: 0xff5a86 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.05;
    heroScene.add(ring);

    resizeHero();
    rebuildHero();
  }

  function resizeHero() {
    if (!heroRenderer) return;
    const w = window.innerWidth, h = window.innerHeight;
    heroRenderer.setSize(w, h, false);
    heroCamera.aspect = w / h;
    heroCamera.updateProjectionMatrix();
  }

  function rebuildHero() {
    if (!heroScene) return;
    if (heroModel) {
      heroScene.remove(heroModel.root);
      heroModel = null;
    }
    if (heroCar) {
      heroScene.remove(heroCar.group);
      heroCar = null;
    }
    if (UI.tab === 'car') {
      heroCar = Vehicles.create(UI.carKind, UI.carColor);
      heroCar.group.position.set(-0.1, 0.02, 0);
      heroScene.add(heroCar.group);
      heroCamera.position.set(2.9, 1.55, 3.5);
      heroCamera.lookAt(0, 0.75, 0);
    } else {
      heroModel = Character.build(UI.look);
      heroModel.root.position.set(0, 0.03, 0);
      heroScene.add(heroModel.root);
      heroModel.root.rotation.y = -0.25;
      heroCamera.position.set(0, 1.36, 3.5);
      heroCamera.lookAt(0, 1.04, 0);
    }
  }

  UI.heroFrame = function (dt) {
    if (!heroRenderer) return;
    heroT += dt;
    if (heroModel) {
      heroModel.root.rotation.y = Math.sin(heroT * 0.35) * 0.5;
      Character.animate(heroModel, dt, 0, false);
    }
    if (heroCar) heroCar.group.rotation.y = -0.4 + Math.sin(heroT * 0.25) * 0.45;
    heroRenderer.render(heroScene, heroCamera);
  };

  /* ================= МЕНЮ ================= */
  const SKIN = Character.skinTones;
  const HAIR = Character.hairColors;
  const SHIRTS = ['#3d6fa8', '#a8433d', '#4d8c5f', '#c9a227', '#6b5b8c', '#2f3a45', '#e8e4dc', '#c96a2f', '#8a4f6d', '#3f7f8f', '#1f2630', '#d97a9a'];
  const PANTS = ['#2e3842', '#3b3b3b', '#54606b', '#4a3f35', '#1f2933', '#6a6257', '#2b3a4a', '#5b4a3a'];

  function swatchRow(colors, current, field) {
    return `<div class="swatches">${colors
      .map((c) => `<div class="sw ${sameColor(c, current) ? 'on' : ''}" data-sw="${field}" data-val="${c}" style="background:${c}"></div>`)
      .join('')}</div>`;
  }
  function sameColor(a, b) {
    if (!a || !b) return false;
    return new T.Color(a).getHexString() === new T.Color(b).getHexString();
  }

  function panelHTML() {
    const l = UI.look;
    if (UI.tab === 'look') {
      return `<div class="panel-title"><h3>Обличчя та волосся</h3><span>01 / 06</span></div>
      <div class="ctl"><div class="ctl-label"><span>Стать</span><b>${l.gender === 'm' ? 'Чоловіча' : 'Жіноча'}</b></div>
        <div class="chips">
          <button class="chip ${l.gender === 'm' ? 'on' : ''}" data-set="gender" data-val="m">Чоловік</button>
          <button class="chip ${l.gender === 'f' ? 'on' : ''}" data-set="gender" data-val="f">Жінка</button>
        </div></div>
      <div class="ctl"><div class="ctl-label"><span>Тон шкіри</span></div>${swatchRow(SKIN, l.skin, 'skin')}</div>
      <div class="ctl"><div class="ctl-label"><span>Зачіска</span><b>${(Character.hairStyles.find((h) => h.id === l.hair) || {}).name || ''}</b></div>
        <div class="chips">${Character.hairStyles.map((h) => `<button class="chip ${l.hair === h.id ? 'on' : ''}" data-set="hair" data-val="${h.id}">${h.name}</button>`).join('')}</div></div>
      <div class="ctl"><div class="ctl-label"><span>Колір волосся</span></div>${swatchRow(HAIR, l.hairColor, 'hairColor')}</div>
      <div class="ctl"><div class="ctl-label"><span>Деталі</span></div>
        <div class="chips">
          <button class="chip ${l.beard ? 'on' : ''}" data-toggle="beard">Борода</button>
          <button class="chip ${l.glasses ? 'on' : ''}" data-toggle="glasses">Окуляри</button>
          <button class="chip ${l.hat ? 'on' : ''}" data-toggle="hat">Кепка</button>
        </div></div>
      <p class="hintline">Дрібні деталі видно у грі зблизька. Обличчя можна змінити вдома біля дзеркала.</p>`;
    }
    if (UI.tab === 'body') {
      return `<div class="panel-title"><h3>Статура</h3><span>02 / 06</span></div>
      <div class="ctl"><div class="ctl-label"><span>Зріст</span><b>${Math.round(150 + (l.height - 0.88) * 400)} см</b></div>
        <input type="range" min="0.88" max="1.12" step="0.01" value="${l.height}" data-range="height" style="--p:${((l.height - 0.88) / 0.24) * 100}%"></div>
      <div class="ctl"><div class="ctl-label"><span>Тілобудова</span><b>${l.build < 0.96 ? 'Худа' : l.build > 1.12 ? 'Міцна' : 'Середня'}</b></div>
        <input type="range" min="0.85" max="1.28" step="0.01" value="${l.build}" data-range="build" style="--p:${((l.build - 0.85) / 0.43) * 100}%"></div>
      <div class="points">Зріст і будова впливають на те, як персонаж виглядає у кадрі та в машині.</div>
      <p class="hintline">Не соромся: у районі всі різні.</p>`;
    }
    if (UI.tab === 'outfit') {
      return `<div class="panel-title"><h3>Одяг</h3><span>03 / 06</span></div>
      <div class="ctl"><div class="ctl-label"><span>Верх</span></div>${swatchRow(SHIRTS, l.shirt, 'shirt')}</div>
      <div class="ctl"><div class="ctl-label"><span>Штани</span></div>${swatchRow(PANTS, l.pants, 'pants')}</div>
      <div class="ctl"><div class="ctl-label"><span>Взуття</span></div>${swatchRow(['#1a1e24', '#2b2b2b', '#4a3a2a', '#e8e4dc', '#3b4a5a'], l.shoes, 'shoes')}</div>
      <div class="ctl"><div class="ctl-label"><span>Настрій</span><b>${UI.stats.charisma > 3 ? 'впевнений' : 'звичайний'}</b></div>
        <div class="chips">
          <button class="chip" data-outfit="street">Вулиця</button>
          <button class="chip" data-outfit="classic">Класика</button>
          <button class="chip" data-outfit="sport">Спорт</button>
        </div></div>
      <p class="hintline">Одяг не змінює статистику, але сусіди реагують на стиль.</p>`;
    }
    if (UI.tab === 'skills') {
      const st = UI.stats;
      const total = st.strength + st.endurance + st.agility + st.charisma;
      const left = 20 - total;
      const rows = [
        ['strength', 'Сила', 'більше життя'],
        ['endurance', 'Витривалість', 'довше бігаєш'],
        ['agility', 'Спритність', 'швидший крок'],
        ['charisma', 'Харизма', 'знижки в магазинах'],
      ];
      return `<div class="panel-title"><h3>Здібності</h3><span>04 / 06</span></div>
      <div class="points">Вільних балів: <b>${left}</b> · всього ${total} / 20</div>
      ${rows
        .map(
          ([k, nm, note]) => `<div class="ctl">
        <div class="ctl-label"><span>${nm}</span><b>${st[k]} · ${note}</b></div>
        <input type="range" min="1" max="7" step="1" value="${st[k]}" data-stat="${k}" style="--p:${((st[k] - 1) / 6) * 100}%">
      </div>`
        )
        .join('')}
      <p class="hintline">Харизма дає до 12% знижки. Витривалість — довший біг. Сила — більше здоров'я.</p>`;
    }
    if (UI.tab === 'car') {
      const kind = Vehicles.kinds[UI.carKind];
      const cards = Object.values(Vehicles.kinds)
        .map(
          (k) => `<button class="chip ${k.id === UI.carKind ? 'on' : ''}" data-car="${k.id}" style="flex:1;min-width:78px">${k.name}</button>`
        )
        .join('');
      const colors = kind.colors
        .map((c) => `<div class="sw ${sameColor(c, UI.carColor || kind.colors[0]) ? 'on' : ''}" data-carcolor="${c}" style="background:${c}"></div>`)
        .join('');
      return `<div class="panel-title"><h3>Машина</h3><span>05 / 06</span></div>
      <div class="chips" style="margin-bottom:14px">${cards}</div>
      <div class="carname">${kind.name}</div>
      <p class="carsub">${kind.tag}. ${kind.note}</p>
      <div class="carstats">
        <div>Швидкість<span class="bar"><i style="width:${kind.stats['швидкість'] * 100}%"></i></span></div>
        <div>Розгін<span class="bar"><i style="width:${kind.stats['розгін'] * 100}%"></i></span></div>
        <div>Кермо<span class="bar"><i style="width:${kind.stats['кермо'] * 100}%"></i></span></div>
      </div>
      <div class="ctl" style="margin-top:14px"><div class="ctl-label"><span>Колір кузова</span></div><div class="swatches">${colors}</div></div>
      <p class="hintline">Машина чекатиме у дворі біля дому. Чужі машини замкнені — але скло можна розбити.</p>`;
    }
    // profile
    return `<div class="panel-title"><h3>Профіль</h3><span>06 / 06</span></div>
      <div class="ctl"><div class="ctl-label"><span>Як тебе звати?</span></div>
        <input class="txt" id="name-input" maxlength="18" value="${UI.name.replace(/"/g, '&quot;')}" placeholder="Ім\'я персонажа"></div>
      <div class="summary">
        <b>Стартові гроші:</b> ₴1 500 у кишені<br>
        <b>Дім:</b> Салтівка, двір із машиною<br>
        <b>Роботи:</b> 10 місць із різною оплатою<br>
        <b>Район:</b> аптека, пекарня, маркет, банк<br>
        <b>Погода:</b> змінюється, є дощ і туман
      </div>
      <p class="hintline">Гра починається вдома. Спи в ліжку, їж, пий, працюй, клади гроші в банк.</p>`;
  }

  function renderPanel() {
    $('panel').innerHTML = panelHTML();
    $('stage-name').textContent = UI.name || 'Новий житель';
    $('stage-tag').textContent = UI.tab === 'car' ? Vehicles.kinds[UI.carKind].name : UI.look.hair === 'bald' ? 'Стриманий стиль' : 'Класика';
    const ni = $('name-input');
    if (ni) ni.addEventListener('input', (e) => {
      UI.name = e.target.value || 'Новий житель';
      $('stage-name').textContent = UI.name;
    });
  }

  function bindPanel() {
    const panel = $('panel');
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('button, .sw');
      if (!b) return;
      Sound.click();
      if (b.dataset.sw) {
        UI.look[b.dataset.sw] = b.dataset.val;
      } else if (b.dataset.set) {
        UI.look[b.dataset.set] = b.dataset.val;
      } else if (b.dataset.toggle) {
        UI.look[b.dataset.toggle] = !UI.look[b.dataset.toggle];
      } else if (b.dataset.car) {
        UI.carKind = b.dataset.car;
        UI.carColor = null;
      } else if (b.dataset.carcolor) {
        UI.carColor = b.dataset.carcolor;
      } else if (b.dataset.outfit) {
        const o = b.dataset.outfit;
        if (o === 'street') { UI.look.shirt = '#c96a2f'; UI.look.pants = '#2e3842'; UI.look.shoes = '#1a1e24'; }
        if (o === 'classic') { UI.look.shirt = '#e8e4dc'; UI.look.pants = '#2b3a4a'; UI.look.shoes = '#2b2b2b'; }
        if (o === 'sport') { UI.look.shirt = '#4d8c5f'; UI.look.pants = '#1f2933'; UI.look.shoes = '#e8e4dc'; }
      }
      renderPanel();
      rebuildHero();
    });
    panel.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.range) {
        UI.look[t.dataset.range] = parseFloat(t.value);
        t.style.setProperty('--p', ((t.value - t.min) / (t.max - t.min)) * 100 + '%');
        rebuildHero();
      } else if (t.dataset.stat) {
        const k = t.dataset.stat;
        const next = parseInt(t.value, 10);
        const st = UI.stats;
        const others = st.strength + st.endurance + st.agility + st.charisma - st[k];
        st[k] = Math.min(next, 20 - others);
        t.style.setProperty('--p', ((st[k] - 1) / 6) * 100 + '%');
        renderPanel();
      }
    });
  }

  /* ================= HUD ================= */
  UI.updateHUD = function () {
    const s = Game.state;
    if (!s) return;
    const c = UI._hudCache;
    if (c.money !== s.money) {
      $('money-val').textContent = s.money.toLocaleString('uk-UA');
      c.money = s.money;
    }
    if (c.bank !== s.bank) {
      $('bank-mini').textContent = 'банк: ' + s.bank.toLocaleString('uk-UA');
      c.bank = s.bank;
    }
    const mins = Math.floor((s.hour % 1) * 60);
    const clock = String(Math.floor(s.hour)).padStart(2, '0') + ':' + String(mins).padStart(2, '0');
    if (c.clock !== clock) { $('clock').textContent = clock; c.clock = clock; }
    const day = Game.DAYS[(s.day - 1) % 7];
    if (c.day !== day) { $('dayname').textContent = day; c.day = day; }
    const wn = Game.weatherName(s.weather) + (s.weather === 'rain' ? ' · мокро' : '');
    if (c.w !== wn) { $('weather').textContent = wn; c.w = wn; }
    const set = (k, v) => {
      const el = document.querySelector('.need[data-k="' + k + '"]');
      el.querySelector('i').style.width = v + '%';
      el.classList.toggle('low', v < 26);
    };
    set('health', s.health);
    set('energy', s.energy);
    set('hunger', s.hunger);
    set('thirst', s.thirst);
    const invItems = Object.keys(s.inv).filter((k) => s.inv[k] > 0);
    const invText = invItems.length
      ? invItems.map((k) => (Game.ITEMS[k] ? Game.ITEMS[k].icon + ' ' + s.inv[k] : '')).join('  ')
      : 'порожньо';
    if (c.inv !== invText) { $('invline').textContent = 'Рюкзак: ' + invText; c.inv = invText; }
    const street = Game.mode === 'indoor' ? (Game.interior ? Game.interior.name : '') : City.streetName(Player.pos.x, Player.pos.z);
    if (c.street !== street) { $('street-name').textContent = street; c.street = street; }
  };

  UI.setPrompt = function (text, key) {
    const el = $('prompt');
    if (!text) {
      el.classList.remove('on');
      return;
    }
    $('prompt-text').textContent = text;
    el.querySelector('b').textContent = key || 'E';
    el.classList.add('on');
  };

  UI.toast = function (text, kind) {
    const box = $('toasts');
    const d = document.createElement('div');
    d.className = 'toast ' + (kind || '');
    d.textContent = text;
    box.appendChild(d);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(() => {
      d.style.transition = 'opacity .4s, transform .4s';
      d.style.opacity = '0';
      d.style.transform = 'translateY(-6px)';
      setTimeout(() => d.remove(), 420);
    }, 3400);
  };

  UI.eyelids = function (v) {
    const top = document.querySelector('#eyelids .lid.top');
    const bot = document.querySelector('#eyelids .lid.bottom');
    const t = -100 + v * 58;
    top.style.transform = `translateY(${t}%)`;
    bot.style.transform = `translateY(${-t}%)`;
  };

  UI.fade = function (on) {
    const f = $('fade');
    if (on) f.classList.add('on');
    else f.classList.remove('on');
  };

  UI.setWeather = function (w, h, day) {};

  UI.setLocation = function () {};

  UI.jobProgress = function (active, sh) {
    const el = $('jobprog');
    if (!active) {
      el.classList.remove('on');
      return;
    }
    el.classList.add('on');
    $('jp-title').textContent = sh.job.title;
    const left = Math.max(0, sh.dur - sh.t);
    $('jp-time').textContent = Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0');
    el.querySelector('.jp-bar i').style.width = Math.min(100, (sh.t / sh.dur) * 100) + '%';
    $('jp-task').textContent = sh.taskOpen
      ? '⏱ ' + sh.job.task + ' — натисни E!'
      : 'Виконано: ' + sh.tasks + ' / ' + sh.needed;
  };

  /* ================= МОДАЛКА ================= */
  let modalRender = null;

  UI.modalOpen = function () {
    return $('modal').classList.contains('on');
  };
  UI.paused = function () {
    return UI._paused;
  };
  UI.closeModal = function () {
    $('modal').classList.remove('on');
    modalRender = null;
    UI._note = null;
  };
  UI.modalNote = function (text, bad) {
    UI._note = text;
    UI._noteBad = !!bad;
    const note = $('modal-card').querySelector('.mnote');
    if (note) {
      note.textContent = text;
      note.classList.toggle('bad', !!bad);
    }
  };

  function openModal(html, render) {
    $('modal-card').innerHTML = html;
    $('modal').classList.add('on');
    modalRender = render || null;
    const close = $('modal-card').querySelector('[data-close]');
    if (close) close.addEventListener('click', () => UI.closeModal());
    const note = $('modal-card').querySelector('.mnote');
    if (note && UI._note) {
      note.textContent = UI._note;
      note.classList.toggle('bad', UI._noteBad);
    }
  }
  function refreshModal() {
    if (modalRender) modalRender();
  }
  UI.refreshModal = refreshModal;

  /* ---- магазин ---- */
  UI.showShop = function (shopId) {
    const shop = Game.SHOPS[shopId];
    if (!shop) return;
    UI._note = null;
    const render = () => {
      const s = Game.state;
      const rows = shop.items
        .map((id) => {
          const it = Game.ITEMS[id];
          const discount = 1 - (s.stats.charisma - 1) * 0.02;
          const price = Math.round(it.price * discount);
          return `<div class="mrow">
            <div class="ic">${it.icon}</div>
            <div class="info"><b>${it.name}</b><span>${it.desc}</span></div>
            <span class="price">₴${price}</span>
            <button class="btn" data-buy="${id}" ${s.money < price ? 'disabled' : ''}>Купити</button>
          </div>`;
        })
        .join('');
      const html = `<h2>${shop.name}</h2><p class="msub">${shop.sub}</p>
        ${rows}
        <p class="mnote"></p>
        <div class="mfoot"><span class="bal">У кишені: <b>₴${s.money.toLocaleString('uk-UA')}</b></span>
        <button class="btn sec" data-close>Закрити</button></div>`;
      openModal(html, render);
      $('modal-card').querySelectorAll('[data-buy]').forEach((b) =>
        b.addEventListener('click', () => {
          if (Game.buy(b.dataset.buy)) refreshModal();
        })
      );
    };
    render();
  };

  /* ---- банк ---- */
  UI.showBank = function () {
    UI._note = null;
    const render = () => {
      const s = Game.state;
      const html = `<h2>Банк «Гаманець»</h2>
        <p class="msub">Великий скляний сейф. Гроші тут у безпеці — але без відсотків.</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:6px">
          <div><div style="font-size:10px;letter-spacing:.14em;color:#8b95a1;text-transform:uppercase;margin-bottom:4px">У кишені</div>
            <div class="money-big">₴${s.money.toLocaleString('uk-UA')}</div></div>
          <div><div style="font-size:10px;letter-spacing:.14em;color:#8b95a1;text-transform:uppercase;margin-bottom:4px">У сейфі</div>
            <div class="money-big" style="color:#ffd166">₴${s.bank.toLocaleString('uk-UA')}</div></div>
        </div>
        <div class="amt">
          <button data-amt="500">₴500</button><button data-amt="1000">₴1 000</button>
          <button data-amt="5000">₴5 000</button><button data-amt="all">Усе</button>
        </div>
        <div class="mrow" style="border-top:0;padding-top:6px">
          <div class="info"><b>Сума</b><span>введи число вручну</span></div>
          <input class="txt" id="bank-amt" type="number" min="0" value="500" style="width:130px">
        </div>
        <div style="display:flex;gap:8px;margin-top:6px">
          <button class="btn" id="bank-dep" style="flex:1">Покласти</button>
          <button class="btn sec" id="bank-with" style="flex:1">Забрати</button>
        </div>
        <p class="mnote"></p>
        <div class="mfoot"><span class="bal">Сейф охороняє камера. Поки що.</span>
        <button class="btn sec" data-close>Вийти</button></div>`;
      openModal(html, render);
      const amtEl = $('bank-amt');
      $('modal-card').querySelectorAll('[data-amt]').forEach((b) =>
        b.addEventListener('click', () => {
          const s2 = Game.state;
          const v = b.dataset.amt;
          amtEl.value = v === 'all' ? (amtEl.dataset.mode === 'with' ? s2.bank : s2.money) : v;
        })
      );
      $('bank-dep').addEventListener('click', () => {
        if (Game.deposit(parseInt(amtEl.value, 10) || 0)) {
          UI._note = 'Гроші покладено в сейф';
          UI._noteBad = false;
          refreshModal();
        } else { UI.modalNote('Немає такої суми в кишені', true); }
      });
      $('bank-with').addEventListener('click', () => {
        if (Game.withdraw(parseInt(amtEl.value, 10) || 0)) {
          UI._note = 'Гроші забрано з сейфа';
          UI._noteBad = false;
          refreshModal();
        } else { UI.modalNote('У сейфі недостатньо грошей', true); }
      });
    };
    render();
  };

  /* ---- інвентар ---- */
  UI.showInventory = function () {
    UI._note = null;
    const render = () => {
      const s = Game.state;
      const keys = Object.keys(s.inv).filter((k) => s.inv[k] > 0);
      const rows = keys.length
        ? keys
            .map((id) => {
              const it = Game.ITEMS[id];
              const eff = [];
              if (it.hunger) eff.push('голод +' + it.hunger);
              if (it.thirst) eff.push('спрага +' + it.thirst);
              if (it.energy) eff.push('сон +' + it.energy);
              if (it.health) eff.push('життя ' + (it.health > 0 ? '+' : '') + it.health);
              return `<div class="mrow"><div class="ic">${it.icon}</div>
                <div class="info"><b>${it.name} ×${s.inv[id]}</b><span>${eff.join(' · ') || it.desc}</span></div>
                <button class="btn" data-use="${id}">Вжити</button></div>`;
            })
            .join('')
        : '<p class="msub" style="margin:14px 0">Рюкзак порожній. Зазирни до маркету чи пекарні.</p>';
      const html = `<h2>Рюкзак</h2>
        <p class="msub">Голод ${Math.round(s.hunger)} · Спрага ${Math.round(s.thirst)} · Сон ${Math.round(s.energy)}</p>
        ${rows}<p class="mnote"></p>
        <div class="mfoot"><span class="bal">₴${s.money.toLocaleString('uk-UA')}</span>
        <button class="btn sec" data-close>Закрити</button></div>`;
      openModal(html, render);
      $('modal-card').querySelectorAll('[data-use]').forEach((b) =>
        b.addEventListener('click', () => {
          Game.useItem(b.dataset.use);
          refreshModal();
        })
      );
    };
    render();
  };

  /* ---- робота ---- */
  UI.showJobCard = function (job) {
    const s = Game.state;
    UI._note = null;
    const html = `<h2>${job.title}</h2>
      <p class="msub">${job.place}</p>
      <div class="mrow"><div class="ic">💼</div><div class="info"><b>Оплата за зміну</b>
        <span>від ₴${Math.round(job.pay * 0.55)} до ₴${Math.round(job.pay * 1.35)}</span></div>
        <span class="jobpay">≈ ₴${job.pay}</span></div>
      <div class="mrow"><div class="ic">⏱</div><div class="info"><b>Зміна — 34 секунди</b>
        <span>Виконуй завдання вчасно: натискай E, коли з'явиться підказка</span></div></div>
      <div class="mrow"><div class="ic">📋</div><div class="info"><b>Що робити</b>
        <span>${job.task} та інші дрібні справи. Втома і голод зростуть.</span></div></div>
      <p class="mnote"></p>
      <div class="mfoot"><span class="bal">Твої гроші: <b>₴${s.money.toLocaleString('uk-UA')}</b></span>
      <div style="display:flex;gap:8px">
        <button class="btn sec" data-close>Пізніше</button>
        <button class="btn" id="job-start">Почати зміну</button></div></div>`;
    openModal(html);
    $('job-start').addEventListener('click', () => Game.startShift(job.id));
  };

  UI.showPay = function (pay, job) {
    UI._note = null;
    const s = Game.state;
    const html = `<h2>Зміна завершена</h2>
      <p class="msub">${job.title} · ${job.place}</p>
      <div style="text-align:center;padding:16px 0 6px">
        <div class="money-big" style="font-size:42px">+ ₴${pay.toLocaleString('uk-UA')}</div>
        <p class="msub" style="margin-top:6px">Гроші в кишені. Можна занести до банку.</p>
      </div>
      <div class="mfoot"><span class="bal">У кишені: <b>₴${s.money.toLocaleString('uk-UA')}</b></span>
      <button class="btn" data-close>Добре</button></div>`;
    openModal(html);
  };

  UI.showTalk = function (npc) {
    const s = Game.state;
    const line = NPCs.lineFor(npc);
    const html = `<h2>${npc.name || 'Перехожий'}</h2>
      <p class="msub">Салтівка · ${Game.weatherName(s.weather).toLowerCase()}</p>
      <div class="mrow"><div class="ic">💬</div><div class="info"><b>«${line}»</b>
      <span>${npc.name ? npc.name + ' киває тобі.' : ''}</span></div></div>
      <div class="mfoot"><span class="bal">Розмова додає настрою</span>
      <button class="btn" data-close>Бувай</button></div>`;
    openModal(html);
  };

  /* ---- дзеркало ---- */
  UI.showMirror = function () {
    UI._note = null;
    const render = () => {
      const l = UI.look;
      const html = `<h2>Дзеркало</h2>
        <p class="msub">Можна швидко змінити вигляд перед виходом.</p>
        <div class="ctl"><div class="ctl-label"><span>Верх</span></div><div class="swatches">
          ${SHIRTS.map((c) => `<div class="sw ${sameColor(c, l.shirt) ? 'on' : ''}" data-mirror="shirt" data-val="${c}" style="background:${c}"></div>`).join('')}
        </div></div>
        <div class="ctl"><div class="ctl-label"><span>Штани</span></div><div class="swatches">
          ${PANTS.map((c) => `<div class="sw ${sameColor(c, l.pants) ? 'on' : ''}" data-mirror="pants" data-val="${c}" style="background:${c}"></div>`).join('')}
        </div></div>
        <div class="ctl"><div class="ctl-label"><span>Зачіска</span></div><div class="chips">
          ${Character.hairStyles.map((h) => `<button class="chip ${l.hair === h.id ? 'on' : ''}" data-mirror="hair" data-val="${h.id}">${h.name}</button>`).join('')}
        </div></div>
        <p class="mnote"></p>
        <div class="mfoot"><span class="bal">Вигляд зберігається</span>
        <button class="btn sec" data-close>Готово</button></div>`;
      openModal(html, render);
      $('modal-card').querySelectorAll('[data-mirror]').forEach((b) =>
        b.addEventListener('click', () => {
          UI.look[b.dataset.mirror] = b.dataset.val;
          Player.setLook(UI.look);
          Player.model.root.visible = !Player.firstPerson;
          refreshModal();
          Sound.click();
        })
      );
    };
    render();
  };

  /* ---- карта ---- */
  const MAP_ZOOM = 0.5;

  function mapLegend() {
    const el = $('bigmap-legend');
    if (!UI.destination) {
      el.textContent = 'Клік по карті — ціль · M — закрити';
      return;
    }
    if (Game.mode === 'indoor') {
      el.textContent = 'Ціль позначено · правий клік — зняти · M — закрити';
      return;
    }
    const d = Math.round(Math.hypot(Player.pos.x - UI.destination.x, Player.pos.z - UI.destination.z));
    el.textContent = 'Ціль за ' + d + ' м · правий клік — зняти · M — закрити';
  }

  /* найближча вільна точка, якщо клікнули по будинку */
  function freeSpot(x, z) {
    if (!City.blocked(x, z, 0.45)) return { x, z };
    for (let r = 1.5; r <= 15; r += 1.5) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (!City.blocked(px, pz, 0.45)) return { x: px, z: pz };
      }
    }
    return null;
  }

  function drawPin(ctx, x, y, k) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#121820';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -4, 7, 0, 7);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 13);
    ctx.lineTo(-4.6, 1.4);
    ctx.lineTo(4.6, 1.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#121820';
    ctx.beginPath();
    ctx.arc(0, -4, 2.6, 0, 7);
    ctx.fill();
    ctx.restore();
  }

  function mapTag(ctx, text, x, y) {
    ctx.font = '600 13px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(10,14,20,.85)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = '#ffd166';
    ctx.fillText(text, x, y);
  }

  UI.toggleBigMap = function () {
    const el = $('bigmap');
    const on = !el.classList.contains('on');
    el.classList.toggle('on', on);
    if (on) {
      if (document.pointerLockElement) document.exitPointerLock();
      drawBigMap();
      mapLegend();
    }
  };

  /* ================= КАРТА ================= */
  function drawMinimap() {
    if (!Game.state) return;
    const cv = $('minimap');
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const zoom = 1.55;
    const rot = Player.yaw;
    City.drawMap(ctx, w, h, Player.pos.x, Player.pos.z, zoom, rot);

    const toScreen = (x, z) => {
      const dx = x - Player.pos.x, dz = z - Player.pos.z;
      const c = Math.cos(-rot), s = Math.sin(-rot);
      return [w / 2 + (dx * c - dz * s) * zoom, h / 2 + (dx * s + dz * c) * zoom];
    };
    /* машини */
    ctx.fillStyle = '#ffd166';
    for (const car of Game.cars) {
      const [sx, sy] = toScreen(car.pos.x, car.pos.z);
      if (sx < 6 || sy < 6 || sx > w - 6 || sy > h - 6) continue;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.4, 0, 7);
      ctx.fill();
    }
    /* ПОІ */
    const icons = { home: '🏠', pharmacy: '💊', bakery: '🥖', market: '🛒', bank: '🏦' };
    ctx.font = '17px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const poi of City.pois) {
      const [sx, sy] = toScreen(poi.door.x, poi.door.z);
      if (sx < 10 || sy < 10 || sx > w - 10 || sy > h - 10) continue;
      ctx.fillText(poi.type === 'job' ? '💼' : icons[poi.id] || '📍', sx, sy);
    }
    const hd = City.home.door;
    let [hx, hy] = toScreen(hd.x, hd.z);
    if (hx > 0 && hy > 0 && hx < w && hy < h) {
      ctx.font = '19px Inter, sans-serif';
      ctx.fillText('🏠', hx, hy);
    }
    /* ціль */
    if (UI.destination && Game.mode !== 'indoor') {
      const m = 18;
      const dist = Math.hypot(UI.destination.x - Player.pos.x, UI.destination.z - Player.pos.z);
      let [dx, dy] = toScreen(UI.destination.x, UI.destination.z);
      if (dx < m || dy < m || dx > w - m || dy > h - m) {
        const ang = Math.atan2(dy - h / 2, dx - w / 2);
        dx = U.clamp(w / 2 + Math.cos(ang) * (w / 2 - m), m, w - m);
        dy = U.clamp(h / 2 + Math.sin(ang) * (h / 2 - m), m, h - m);
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(ang + Math.PI / 2);
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(6.5, 6);
        ctx.lineTo(-6.5, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        drawPin(ctx, dx, dy, 0.9);
        if (dist > 2) mapTag(ctx, Math.round(dist) + ' м', dx, dy + 18);
      }
    }

    /* гравець */
    ctx.fillStyle = 'rgba(10,14,20,.55)';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 11, 0, 7);
    ctx.fill();
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.fillStyle = '#4ff0c2';
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6.4, 7);
    ctx.lineTo(0, 3.6);
    ctx.lineTo(-6.4, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBigMap() {
    const cv = $('bigmap-canvas');
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const zoom = MAP_ZOOM;
    const mc = City.center;
    City.drawMap(ctx, w, h, mc.x, mc.z, zoom, 0);
    const toScreen = (x, z) => [w / 2 + (x - mc.x) * zoom, h / 2 + (z - mc.z) * zoom];
    const icons = { home: '🏠', pharmacy: '💊', bakery: '🥖', market: '🛒', bank: '🏦' };
    ctx.font = '22px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const poi of City.pois) {
      const [sx, sy] = toScreen(poi.door.x, poi.door.z);
      ctx.fillText(poi.type === 'job' ? '💼' : icons[poi.id] || '📍', sx, sy - 12);
      if (poi.type !== 'job') {
        ctx.font = '13px Inter, sans-serif';
        ctx.fillStyle = '#e8eef4';
        ctx.fillText(poi.name, sx, sy + 12);
        ctx.font = '22px Inter, sans-serif';
      }
    }
    const hd = City.home.door;
    const [hx, hy] = toScreen(hd.x, hd.z);
    ctx.font = '24px Inter, sans-serif';
    ctx.fillText('🏠', hx, hy);
    if (UI.destination) {
      const [dx, dy] = toScreen(UI.destination.x, UI.destination.z);
      drawPin(ctx, dx, dy, 1.3);
      if (Game.mode !== 'indoor') {
        const dist = Math.round(Math.hypot(Player.pos.x - UI.destination.x, Player.pos.z - UI.destination.z));
        mapTag(ctx, dist + ' м', dx, dy + 26);
      }
    }
    ctx.fillStyle = '#4ff0c2';
    const [pxs, pys] = toScreen(Player.pos.x, Player.pos.z);
    ctx.beginPath();
    ctx.arc(pxs, pys, 5, 0, 7);
    ctx.fill();
  }

  UI.mapFrame = function () {
    if (Game.mode === 'menu') return;
    drawMinimap();
    const dest = UI.destination;
    if (!dest || Game.mode === 'indoor') return;
    if (Math.hypot(dest.x - Player.pos.x, dest.z - Player.pos.z) < 4.5) {
      UI.destination = null;
      UI.toast('Ти на місці', 'good');
    }
  };

  /* ================= ЗАПУСК ================= */
  UI.showLoader = function (on) {
    $('loader').classList.toggle('on', !!on);
  };

  UI.setLoad = function (pct, tip) {
    $('load-fill').style.width = Math.round(pct * 100) + '%';
    $('load-pct').textContent = Math.round(pct * 100) + '%';
    if (tip) $('load-tip').textContent = tip;
  };

  UI.play = function () {
    Sound.init();
    $('menu').classList.add('hide');
    UI.showLoader(true);
    const tips = ['Генеруємо район…', 'Розставляємо будинки…', 'Саджаємо дерева…', 'Заводимо машину…', 'Готуємо квартиру…'];
    let p = 0, i = 0;
    const tick = setInterval(() => {
      p = Math.min(0.92, p + 0.12);
      UI.setLoad(p, tips[Math.min(tips.length - 1, i++)]);
    }, 110);
    setTimeout(() => {
      clearInterval(tick);
      UI.setLoad(1, 'Готово');
      UI.destination = null;
      Game.newGame(UI.look, UI.carKind);
      Game.state.stats = UI.stats;
      Game.state.staminaMax = 80 + UI.stats.endurance * 8;
      Game.state.health = 85 + UI.stats.strength * 3;
      Player.staminaMax = Game.state.staminaMax;
      Player.runBoost = 1 + (UI.stats.agility - 3) * 0.055;
      Player.stamina = Game.state.staminaMax;
      if (UI.carColor) {
        Game.playerCar.bodyMat.color.set(UI.carColor);
        Game.playerCar.color = UI.carColor;
      }
      Game.playerCar.group.rotation.y = -Math.PI / 2;
      setTimeout(() => {
        UI.showLoader(false);
        document.body.classList.add('playing');
        UI.updateHUD();
        UI.fade(false);
      }, 240);
    }, 1050);
  };

  /* ================= керування ================= */
  function togglePause(force) {
    UI._paused = force === undefined ? !UI._paused : force;
    $('pause').classList.toggle('on', UI._paused);
    if (UI._paused) {
      if (document.pointerLockElement) document.exitPointerLock();
      $('pause-where').textContent = Game.mode === 'indoor' && Game.interior ? Game.interior.name : City.streetName(Player.pos.x, Player.pos.z);
    }
  }

  UI.init = function () {
    initHero();
    bindPanel();
    renderPanel();

    $('tabs').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      Sound.click();
      UI.tab = b.dataset.tab;
      [...$('tabs').children].forEach((x) => x.classList.toggle('on', x === b));
      renderPanel();
      rebuildHero();
    });
    $('btn-play').addEventListener('click', () => UI.play());
    $('btn-random').addEventListener('click', () => {
      Sound.click();
      UI.look = Character.randomLook();
      UI.name = U.pick(['Олег', 'Марія', 'Сергій', 'Анна', 'Дмитро', 'Оксана', 'Тарас', 'Ірина']);
      UI.carKind = U.pick(Object.keys(Vehicles.kinds));
      UI.carColor = null;
      renderPanel();
      rebuildHero();
    });

const resumeBtn = $('btn-resume');
if (resumeBtn) {
    resumeBtn.addEventListener('click', () => togglePause(false));
}

const menuBtn = $('btn-menu');
if (menuBtn) {
    menuBtn.addEventListener('click', () => {
        location.reload();
    });
}
const helpBtn = $('btn-help');
if (helpBtn) {
    helpBtn.addEventListener('click', () => {
        document.body.classList.toggle('hidehelp');
        togglePause(false);
    });
}
const vol = $('vol');
if (vol) {
    vol.addEventListener('input', (e) =>
        Sound.setVolume(parseFloat(e.target.value) / 100)
    );
}

    $('modal').addEventListener('click', (e) => {
      if (e.target.id === 'modal') UI.closeModal();
    });

    const canvas = $('view');
    canvas.addEventListener('click', () => {
      if (Game.mode !== 'menu' && !UI._paused && !UI.modalOpen() && !Player.locked) {
        canvas.requestPointerLock && canvas.requestPointerLock();
      }
    });

    /* вибір цілі кліком по великій карті */
   const bm = $('bigmap-canvas');

if (bm) {
    bm.addEventListener('click', (e) => {
        const r = bm.getBoundingClientRect();
        if (r.width < 2) return;

        const cx = (e.clientX - r.left) * (bm.width / r.width);
        const cy = (e.clientY - r.top) * (bm.height / r.height);

        const mc = City.center;
        let x = mc.x + (cx - bm.width / 2) / MAP_ZOOM;
        let z = mc.z + (cy - bm.height / 2) / MAP_ZOOM;

        const b = City.bounds;
        x = U.clamp(x, b.x0 + 3, b.x1 - 3);
        z = U.clamp(z, b.z0 + 3, b.z1 - 3);

        const spot = freeSpot(x, z);
        if (!spot) {
            UI.toast('Сюди не дійти', 'bad');
            return;
        }

        UI.destination = spot;
        Sound.click();
        drawBigMap();
        mapLegend();
    });

    bm.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (!UI.destination) return;
        UI.destination = null;
        drawBigMap();
        mapLegend();
    });
}
    bm.addEventListener('click', (e) => {
      const r = bm.getBoundingClientRect();
      if (r.width < 2) return;
      const cx = (e.clientX - r.left) * (bm.width / r.width);
      const cy = (e.clientY - r.top) * (bm.height / r.height);
      const mc = City.center;
      let x = mc.x + (cx - bm.width / 2) / MAP_ZOOM;
      let z = mc.z + (cy - bm.height / 2) / MAP_ZOOM;
      const b = City.bounds;
      x = U.clamp(x, b.x0 + 3, b.x1 - 3);
      z = U.clamp(z, b.z0 + 3, b.z1 - 3);
      const spot = freeSpot(x, z);
      if (!spot) {
        UI.toast('Сюди не дійти', 'bad');
        return;
      }
      UI.destination = spot;
      Sound.click();
      drawBigMap();
      mapLegend();
    });
    bm.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (!UI.destination) return;
      UI.destination = null;
      drawBigMap();
      mapLegend();
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (UI.modalOpen()) UI.closeModal();
        else if (Game.mode !== 'menu') togglePause();
        return;
      }
      if (Game.mode === 'menu') return;
      if (UI.modalOpen() && e.code !== 'KeyI') return;
      if (e.code === 'KeyI') {
        Sound.click();
        if (UI.modalOpen()) UI.closeModal();
        else if (!Game.state.busy) UI.showInventory();
      } else if (e.code === 'KeyM') {
        UI.toggleBigMap();
      } else if (e.code === 'KeyE' && !UI.modalOpen() && !e.repeat) {
        if (Game.state.shift && Game.state.shift.taskOpen) return;
        Game.interact();
      } else if (e.code === 'KeyV') {
        Player.firstPerson = !Player.firstPerson;
        if (Player.model) Player.model.root.visible = !Player.firstPerson;
      }
    });

    window.addEventListener('resize', () => {
      resizeHero();
      if (Game.renderer) {
        Game.renderer.setSize(window.innerWidth, window.innerHeight);
        Game.camera.aspect = window.innerWidth / window.innerHeight;
        Game.camera.updateProjectionMatrix();
      }
    });
  };

  window.UI = UI;
})();
