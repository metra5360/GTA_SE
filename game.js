/* ============ game.js — стан гри, потреби, магазини, банк, роботи, погода ============ */
(function () {
  const T = THREE;
  const U = Util;
  const G = {};

  const DAY_LENGTH = 1200; // секунд на добу

  G.ITEMS = {
    water: { name: 'Вода', icon: '💧', price: 15, thirst: 42, desc: 'Пляшка води 0.5 л' },
    juice: { name: 'Сік', icon: '🧃', price: 26, thirst: 36, hunger: 6, desc: 'Яблучний сік' },
    bread: { name: 'Хліб', icon: '🍞', price: 25, hunger: 30, desc: 'Свіжий хліб із пекарні' },
    bun: { name: 'Булочка', icon: '🥐', price: 20, hunger: 20, thirst: 4, desc: 'Здобна булочка' },
    pie: { name: 'Пиріг', icon: '🥧', price: 60, hunger: 46, desc: 'Пиріг з вишнями' },
    lunch: { name: 'Готовий обід', icon: '🍱', price: 92, hunger: 62, thirst: 18, desc: 'Суп, гарнір і салат' },
    coffee: { name: 'Кава', icon: '☕', price: 35, thirst: 16, energy: 24, desc: 'Гаряча кава з собою' },
    chips: { name: 'Чипси', icon: '🍟', price: 30, hunger: 18, health: -5, desc: 'Смачно, але не корисно' },
    bandage: { name: 'Бинт', icon: '🩹', price: 40, health: 22, desc: 'Перев\'язка' },
    pills: { name: 'Анальгін', icon: '💊', price: 60, health: 34, desc: 'Від болю' },
    vitamins: { name: 'Вітаміни', icon: '🧪', price: 90, health: 14, energy: 22, desc: 'Курс вітамінів' },
    medkit: { name: 'Аптечка', icon: '🧰', price: 220, health: 72, desc: 'Повний набір' },
    energy: { name: 'Енергетик', icon: '🥤', price: 55, energy: 46, thirst: 10, desc: 'Бадьорість на пару годин' },
    meal: { name: 'Сніданок', icon: '🍳', price: 0, hunger: 55, thirst: 10, desc: 'Приготований вдома' },
  };

  G.SHOPS = {
    pharmacy: { name: 'Аптека «Здоров\'я»', sub: 'Ліки, вітаміни та перша допомога', items: ['bandage', 'pills', 'vitamins', 'medkit', 'energy'] },
    bakery: { name: 'Пекарня «Теплий хліб»', sub: 'Хліб із печі щоранку', items: ['bread', 'bun', 'pie', 'coffee'] },
    market: { name: 'Маркет «Салтівський»', sub: 'Вода, їжа та дрібниці', items: ['water', 'juice', 'bread', 'lunch', 'coffee', 'chips', 'energy'] },
  };

  G.JOBS = [
    { id: 'barista', poi: 'cafe', title: 'Бариста', pay: 420, place: 'Кав\'ярня «Ранок»', task: 'Звари каву' },
    { id: 'mechanic', poi: 'garage', title: 'Автомеханік', pay: 760, place: 'Автомайстерня', task: 'Закрути болт' },
    { id: 'loader', poi: 'warehouse', title: 'Вантажник', pay: 540, place: 'Склад «Логістик»', task: 'Перенеси коробку' },
    { id: 'dev', poi: 'office', title: 'Програміст', pay: 1250, place: 'IT-офіс «Код»', task: 'Закрий задачу' },
    { id: 'nurse', poi: 'clinic', title: 'Медсестра', pay: 900, place: 'Лікарня', task: 'Дай ліки' },
    { id: 'teacher', poi: 'school', title: 'Вчитель', pay: 780, place: 'Школа №47', task: 'Поясни тему' },
    { id: 'courier', poi: 'courier', title: 'Кур\'єр', pay: 620, place: 'Кур\'єрська «Швидко»', task: 'Віддай посилку' },
    { id: 'pizza', poi: 'pizza', title: 'Піцайоло', pay: 660, place: 'Піцерія «Дрова»', task: 'Дістань піцу' },
    { id: 'taxi', poi: 'taxi', title: 'Таксист', pay: 880, place: 'Таксопарк', task: 'Висади пасажира' },
    { id: 'builder', poi: 'site', title: 'Будівельник', pay: 700, place: 'Будмайданчик', task: 'Поклади цеглу' },
  ];

  /* ---------- стан ---------- */
  G.state = null;
  G.mode = 'menu'; // menu | city | indoor | car
  G.cars = [];
  G.interior = null;

  function freshState(look) {
    return {
      look,
      money: 1500,
      bank: 0,
      health: 100, energy: 100, hunger: 100, thirst: 100,
      staminaMax: 100,
      hour: 8, day: 1, weather: 'clear',
      inv: { water: 1, bread: 1 },
      carKind: 'sedan', carColor: null,
      stats: { strength: 3, endurance: 3, agility: 3, charisma: 3 },
      job: null,
      shift: null,
      busy: false,
      slept: 0,
      distance: 0,
      earnings: 0,
      indoors: 'home',
      car: null,
      weatherTimer: 0,
      dayNames: ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П\'ятниця', 'Субота', 'Неділя'],
    };
  }

  G.DAYS = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П\'ятниця', 'Субота', 'Неділя'];

  /* ---------- сцена ---------- */
  G.camera = new T.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.08, 2200);
  G.camera.position.set(0, 3, 8);

  let sky, sun, hemi, rain, rainPos;
  let nightFactor = 0;
  let sunDir = new T.Vector3(0.4, 0.8, 0.3);

  G.init = function (renderer, progress) {
    G.renderer = renderer;
    G.scene = new T.Scene();
    G.scene.background = new T.Color(0x9fc3dd);
    G.scene.fog = new T.Fog(0xbcd3e2, 120, 620);

    /* небо */
    const skyGeo = new T.SphereGeometry(1600, 40, 24);
    const skyMat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false,
      uniforms: {
        top: { value: new T.Color(0x3f7fb5) },
        bottom: { value: new T.Color(0xd6e6f0) },
        sunDir: { value: sunDir },
        sunColor: { value: new T.Color(0xffe8c0) },
        sunStr: { value: 1 },
      },
      vertexShader: `varying vec3 vW; void main(){ vW = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunColor; uniform float sunStr;
        varying vec3 vW;
        void main(){
          float h = clamp(vW.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 c = mix(bottom, top, pow(h, 0.75));
          float d = max(dot(normalize(vW), normalize(sunDir)), 0.0);
          c += sunColor * pow(d, 48.0) * 1.4 * sunStr;
          c += sunColor * pow(d, 6.0) * 0.16 * sunStr;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    sky = new T.Mesh(skyGeo, skyMat);
    sky.frustumCulled = false;
    G.scene.add(sky);

    hemi = new T.HemisphereLight(0xdff0ff, 0x5b5346, 0.7);
    G.scene.add(hemi);

    sun = new T.DirectionalLight(0xfff3dc, 1.7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 300;
    sun.shadow.camera.left = -55;
    sun.shadow.camera.right = 55;
    sun.shadow.camera.top = 55;
    sun.shadow.camera.bottom = -55;
    sun.shadow.bias = -0.0012;
    sun.shadow.normalBias = 0.05;
    G.scene.add(sun);
    G.scene.add(sun.target);

    /* дощ */
    const rainGeo = new T.BufferGeometry();
    const n = 7000;
    rainPos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 120;
      rainPos[i * 3 + 1] = Math.random() * 40;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 120;
    }
    rainGeo.setAttribute('position', new T.BufferAttribute(rainPos, 3));
    rain = new T.Points(rainGeo, new T.PointsMaterial({
      color: 0xcfe3ee, size: 0.09, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true,
    }));
    rain.frustumCulled = false;
    rain.visible = false;
    G.scene.add(rain);

    /* місто */
    City.build(G.scene, progress);

    /* машини */
    G.cars = Vehicles.spawnParked(G.scene);
    G.npcs = NPCs.spawnCity(G.scene, 46);
    G.jobNPCs = [];
    for (const job of G.JOBS) {
      const poi = City.pois.find((p) => p.id === job.poi);
      if (!poi) continue;
      const look = Character.randomLook();
      look.shirt = '#c9a227';
      look.hat = true;
      const model = Character.build(look);
      const sx = poi.stand.x + (poi.stand.x - poi.door.x) * 0.85;
      const sz = poi.stand.z + (poi.stand.z - poi.door.z) * 0.85;
      model.root.position.set(sx, City.groundInfo(sx, sz).y, sz);
      model.root.rotation.y = Math.atan2(poi.door.x - sx, poi.door.z - sz);
      G.scene.add(model.root);
      G.jobNPCs.push({ job, model, pos: new T.Vector3(sx, 0, sz), npc: true, frozen: true, look });
    }

    G.playerCar = Vehicles.create(G.state ? G.state.carKind : 'sedan', null, { locked: false });
    G.scene.add(G.playerCar.group);
    const spot = City.homeCarSpot;
    Vehicles.settleOnGround(G.playerCar, spot.x, spot.z, spot.ry);
    G.playerCar.isPlayer = true;

    /* інтер\'єри кешуємо */
    G.interiors = {};
    if (progress) progress(0.78, 'Останні приготування…');
  };

  /* ---------- запуск нової гри ---------- */
  G.newGame = function (look, carKind) {
    G.state = freshState(look);
    G.state.carKind = carKind || 'sedan';
    G.state.stamina = 100;
    Player.camera = G.camera;
    Player.setLook(look);
    Player.cameraDist = 4.6;
    /* машина гравця */
    if (G.playerCar) G.scene.remove(G.playerCar.group);
    G.playerCar = Vehicles.create(G.state.carKind, G.carColors ? G.carColors[0] : null, { locked: false });
    G.playerCar.isPlayer = true;
    G.playerCar.colorPicked = G.carColor;
    G.scene.add(G.playerCar.group);
    const spot = City.homeCarSpot;
    Vehicles.settleOnGround(G.playerCar, spot.x, spot.z, spot.ry || 0);
    G.playerCar.group.rotation.y = (spot.ry || 0) - Math.PI / 2;

    G.enterInterior('home', true);
    G.mode = 'indoor';
    G.setTime(8, 0);
    G.setWeather('clear');
    UI.updateHUD();
    UI.toast('Ти прокинувся вдома. Роздивись — далі твоє життя.', 'good');
  };

  /* ---------- час і погода ---------- */
  const SKY_KEYS = [
    { h: 0, top: 0x070d18, bot: 0x131c2a, sun: 0x3a4a6a, si: 0.03, hemi: 0.13, fog: 0x16202d },
    { h: 5, top: 0x122036, bot: 0x2b3348, sun: 0x6a6a90, si: 0.1, hemi: 0.2, fog: 0x2a3444 },
    { h: 6.6, top: 0x2c4066, bot: 0xd08a63, sun: 0xffb27a, si: 0.7, hemi: 0.4, fog: 0xb08a7a },
    { h: 8.5, top: 0x4b8dc4, bot: 0xd8e8f2, sun: 0xfff0d8, si: 1.5, hemi: 0.75, fog: 0xc2d8e6 },
    { h: 13, top: 0x3f86c6, bot: 0xd2e7f3, sun: 0xfffdf4, si: 1.75, hemi: 0.8, fog: 0xc8dce8 },
    { h: 17.5, top: 0x4a7aae, bot: 0xe8cba4, sun: 0xffd9a0, si: 1.4, hemi: 0.65, fog: 0xd8c4ae },
    { h: 19.4, top: 0x2b3350, bot: 0xe07a44, sun: 0xff9b4f, si: 0.7, hemi: 0.35, fog: 0xa9764f },
    { h: 21, top: 0x141c30, bot: 0x30394f, sun: 0x556080, si: 0.12, hemi: 0.2, fog: 0x2a3244 },
    { h: 24, top: 0x070d18, bot: 0x131c2a, sun: 0x3a4a6a, si: 0.03, hemi: 0.13, fog: 0x16202d },
  ];

  function lerpColor(a, b, t) {
    return new T.Color(a).lerp(new T.Color(b), t);
  }

  G.setTime = function (hour, day) {
    G.state.hour = ((hour % 24) + 24) % 24;
    if (day !== undefined) G.state.day = day;
    G.applySky();
  };

  G.applySky = function () {
    if (!G.state) return;
    const h = G.state.hour;
    let a = SKY_KEYS[0], b = SKY_KEYS[1];
    for (let i = 0; i < SKY_KEYS.length - 1; i++) {
      if (h >= SKY_KEYS[i].h && h <= SKY_KEYS[i + 1].h) {
        a = SKY_KEYS[i];
        b = SKY_KEYS[i + 1];
        break;
      }
    }
    const t = U.clamp((h - a.h) / Math.max(0.001, b.h - a.h), 0, 1);
    const top = lerpColor(a.top, b.top, t);
    const bot = lerpColor(a.bot, b.bot, t);
    const sunC = lerpColor(a.sun, b.sun, t);
    const fogC = lerpColor(a.fog, b.fog, t);
    let si = U.lerp(a.si, b.si, t);
    let hemiI = U.lerp(a.hemi, b.hemi, t);

    nightFactor = U.clamp(1 - Math.sin(U.clamp((h - 5.6) / 13.4, 0, 1) * Math.PI) * 1.6, 0, 1);

    const weather = G.state.weather;
    if (weather === 'cloudy') {
      top.lerp(new T.Color(0x6d7b88), 0.55);
      bot.lerp(new T.Color(0xa8b4bd), 0.55);
      si *= 0.55;
      hemiI *= 0.8;
    } else if (weather === 'rain') {
      top.lerp(new T.Color(0x424d5a), 0.75);
      bot.lerp(new T.Color(0x76828c), 0.75);
      si *= 0.3;
      hemiI *= 0.65;
    } else if (weather === 'fog') {
      top.lerp(new T.Color(0x8c98a2), 0.5);
      bot.lerp(new T.Color(0xdfe3e5), 0.6);
      si *= 0.45;
      hemiI *= 0.9;
    }

    sky.material.uniforms.top.value.copy(top);
    sky.material.uniforms.bottom.value.copy(bot);
    sky.material.uniforms.sunColor.value.copy(sunC);
    sky.material.uniforms.sunStr.value = U.clamp(si, 0, 2);
    G.scene.background = fogC.clone();
    G.scene.fog.color.copy(fogC);
    const fogNear = weather === 'fog' ? 12 : weather === 'rain' ? 40 : 90;
    const fogFar = weather === 'fog' ? 140 : weather === 'rain' ? 260 : 700;
    G.scene.fog.near = U.damp(G.scene.fog.near, fogNear, 1.6, 1 / 60);
    G.scene.fog.far = U.damp(G.scene.fog.far, fogFar, 1.6, 1 / 60);

    /* сонце */
    const ang = ((h - 6) / 12) * Math.PI;
    sunDir.set(Math.cos(ang) * 0.75, Math.max(0.06, Math.sin(ang)) * 1.1, 0.45).normalize();
    sun.position.copy(sunDir).multiplyScalar(160);
    sun.intensity = si * 0.78;
    sun.color.copy(sunC);
    hemi.intensity = hemiI * 0.85;
    hemi.color.copy(top).lerp(new T.Color(0xffffff), 0.55);
    hemi.groundColor.set(0x4c4438);

    /* вікна та ліхтарі */
    for (const wm of City.windowMats) {
      if (wm.lit) wm.mat.emissiveIntensity = nightFactor * 0.95;
    }
    for (const sp of City.glowSprites) sp.material.opacity = nightFactor * 0.85;

    rain.visible = weather === 'rain';
    G.rain = weather === 'rain';
    if (UI && UI.setWeather) UI.setWeather(weather, h, G.state.day);
  };

  G.setWeather = function (w) {
    if (!G.state) return;
    G.state.weather = w;
    G.applySky();
  };

  G.weatherName = function (w) {
    return w === 'rain' ? 'Дощ' : w === 'cloudy' ? 'Хмарно' : w === 'fog' ? 'Туман' : 'Ясно';
  };

  /* ---------- потреби ---------- */
  G.updateNeeds = function (dt) {
    const s = G.state;
    if (!s || G.mode === 'menu' || s.busy) return;
    const hours = dt / (DAY_LENGTH / 24);
    const moving = Player.speed > 0.4;
    const run = Player.speed > 4.5;
    let hungerRate = 6.5 + (moving ? 1.6 : 0) + (run ? 2.2 : 0);
    let thirstRate = 8.5 + (moving ? 2.2 : 0) + (run ? 3.4 : 0);
    let energyRate = 4.2 + (run ? 3.5 : moving ? 0.8 : 0);
    if (s.indoors && G.mode === 'indoor') energyRate *= 0.85;
    s.hunger = U.clamp(s.hunger - hungerRate * hours, 0, 100);
    s.thirst = U.clamp(s.thirst - thirstRate * hours, 0, 100);
    s.energy = U.clamp(s.energy - energyRate * hours, 0, 100);
    if (s.hunger <= 0 || s.thirst <= 0) {
      s.health = U.clamp(s.health - 5.5 * hours * ((s.hunger <= 0) + (s.thirst <= 0)), 0, 100);
    }
    if (s.health < 22) s.energy = U.clamp(s.energy - 2 * hours, 0, 100);
    if (s.energy <= 0) s.health = U.clamp(s.health - 2.2 * hours, 0, 100);

    Player.stamina = U.lerp(Player.stamina, Player.stamina, 1);
    /* повіки */
    const drowsy = U.clamp((42 - s.energy) / 42, 0, 1);
    UI.eyelids(drowsy * 0.92);
    if (drowsy > 0.4) document.getElementById('drowsy').style.opacity = String((drowsy - 0.4) * 1.2);
    else document.getElementById('drowsy').style.opacity = '0';
    if (s.health <= 0 && !s.busy) G.faint();
  };

  G.faint = function () {
    const s = G.state;
    s.busy = true;
    UI.fade(true);
    setTimeout(() => {
      G.teleportHome();
      s.health = Math.max(28, s.health);
      s.energy = Math.max(35, s.energy);
      s.hunger = Math.max(20, s.hunger);
      s.thirst = Math.max(20, s.thirst);
      G.setTime(G.state.hour + 5, G.state.day + (G.state.hour + 5 > 24 ? 1 : 0));
      UI.fade(false);
      UI.updateHUD();
      s.busy = false;
      UI.toast('Ти знепритомнів. Хтось довів тебе додому.', 'warn');
    }, 700);
  };

  G.sleep = function () {
    const s = G.state;
    if (s.busy) return;
    s.busy = true;
    Sound.sleep();
    UI.fade(true);
    setTimeout(() => {
      const hoursToMorning = G.state.hour < 7 ? 7 - G.state.hour : 24 - G.state.hour + 7;
      let newHour = G.state.hour + hoursToMorning;
      let day = G.state.day;
      if (newHour >= 24) { newHour -= 24; day++; }
      G.setTime(newHour, day);
      s.energy = 100;
      s.health = Math.min(100, s.health + 16);
      s.hunger = U.clamp(s.hunger - hoursToMorning * 4, 0, 100);
      s.thirst = U.clamp(s.thirst - hoursToMorning * 5, 0, 100);
      UI.fade(false);
      UI.updateHUD();
      s.busy = false;
      UI.toast('Ти добре виспався. Новий день у районі.', 'good');
    }, 900);
  };

  /* ---------- інвентар ---------- */
  G.addItem = function (id, qty) {
    const s = G.state;
    s.inv[id] = (s.inv[id] || 0) + (qty || 1);
  };
  G.itemCount = function (id) {
    return (G.state && G.state.inv[id]) || 0;
  };
  G.useItem = function (id) {
    const s = G.state;
    if (!s.inv[id]) return false;
    const it = G.ITEMS[id];
    s.inv[id]--;
    if (s.inv[id] <= 0) delete s.inv[id];
    if (it.health) s.health = U.clamp(s.health + it.health, 0, 100);
    if (it.hunger) s.hunger = U.clamp(s.hunger + it.hunger, 0, 100);
    if (it.thirst) s.thirst = U.clamp(s.thirst + it.thirst, 0, 100);
    if (it.energy) s.energy = U.clamp(s.energy + it.energy, 0, 100);
    if (id === 'water' || id === 'juice' || id === 'energy') Sound.drink();
    else Sound.eat();
    UI.updateHUD();
    UI.toast(it.name + ' — вжито', 'good');
    return true;
  };

  G.buy = function (id) {
    const s = G.state;
    const it = G.ITEMS[id];
    if (!it) return false;
    const discount = 1 - (s.stats.charisma - 1) * 0.02;
    const price = Math.round(it.price * discount);
    if (s.money < price) {
      Sound.error();
      UI.modalNote('Недостатньо грошей', true);
      return false;
    }
    s.money -= price;
    G.addItem(id);
    Sound.cash();
    UI.updateHUD();
    UI.modalNote('Куплено: ' + it.name + ' (−₴' + price + ')');
    return true;
  };

  G.deposit = function (n) {
    const s = G.state;
    n = Math.min(Math.max(0, Math.floor(n)), s.money);
    if (!n) return false;
    s.money -= n;
    s.bank += n;
    Sound.cash();
    UI.updateHUD();
    return true;
  };
  G.withdraw = function (n) {
    const s = G.state;
    n = Math.min(Math.max(0, Math.floor(n)), s.bank);
    if (!n) return false;
    s.bank -= n;
    s.money += n;
    Sound.cash();
    UI.updateHUD();
    return true;
  };

  /* ---------- робота ---------- */
  G.startShift = function (jobId) {
    const s = G.state;
    const job = G.JOBS.find((j) => j.id === jobId);
    if (!job || s.shift) return;
    s.shift = {
      job, t: 0, dur: 34, tasks: 0, needed: 4, nextAt: 3.2, taskOpen: false, taskLeft: 0, done: false,
      quality: 1,
    };
    UI.closeModal();
    Sound.click();
    UI.toast('Зміна почалась: ' + job.title, 'good');
    UI.jobProgress(true, s.shift);
  };

  G.updateShift = function (dt) {
    const s = G.state;
    const sh = s && s.shift;
    if (!sh) return;
    sh.t += dt;
    if (sh.taskOpen) {
      sh.taskLeft -= dt;
      if (sh.taskLeft <= 0) {
        sh.taskOpen = false;
        sh.quality -= 0.12;
        UI.toast('Ти не встиг. Клієнт незадоволений.', 'warn');
      }
    } else if (sh.t > sh.nextAt && sh.tasks < sh.needed) {
      sh.taskOpen = true;
      sh.taskLeft = 4.2;
      UI.toast('Завдання: ' + sh.job.task + ' — натисни E', 'warn');
    }
    if (sh.t >= sh.dur) {
      G.finishShift();
    }
    UI.jobProgress(true, sh);
  };

  G.doShiftTask = function () {
    const s = G.state;
    const sh = s && s.shift;
    if (!sh || !sh.taskOpen) return false;
    sh.taskOpen = false;
    sh.tasks++;
    sh.nextAt = sh.t + 5.2;
    Sound.pick();
    UI.toast('Добре: ' + sh.job.task, 'good');
    return true;
  };

  G.finishShift = function () {
    const s = G.state;
    const sh = s.shift;
    if (!sh) return;
    const ratio = U.clamp(sh.tasks / sh.needed, 0, 1);
    const quality = U.clamp(0.55 + ratio * 0.45 + sh.quality * 0.12, 0.4, 1.35);
    const pay = Math.round(sh.job.pay * quality);
    s.money += pay;
    s.earnings += pay;
    s.energy = U.clamp(s.energy - 12, 0, 100);
    s.hunger = U.clamp(s.hunger - 6, 0, 100);
    s.thirst = U.clamp(s.thirst - 8, 0, 100);
    s.shift = null;
    Sound.cash();
    UI.jobProgress(false);
    UI.updateHUD();
    UI.showPay(pay, sh.job);
  };

  /* ---------- взаємодії ---------- */
  G.teleportHome = function () {
    G.enterInterior('home', true);
  };

  G.enterInterior = function (kind, noFade) {
    const s = G.state;
    if (!G.interiors[kind]) {
      const night = G.state ? nightFactor > 0.45 : false;
      let it;
      if (kind === 'home') it = Interiors.home();
      else if (kind === 'bank') it = Interiors.bank(night);
      else it = Interiors.get(kind, night);
      const indoorNPCs = it.npcSpots ? NPCs.spawnIndoor(it.scene, it.npcSpots) : [];
      it.indoors = indoorNPCs;
      G.interiors[kind] = it;
    }
    const it = G.interiors[kind];
    G.interior = it;
    G.mode = 'indoor';
    s.indoors = kind;
    Player.bounds = it.bounds || defaultBounds(it);
    Player.indoorColliders = it.colliders || [];
    const sp = it.spawn;
    Player.placeInScene(it.scene, sp.x, sp.z, sp.ry, true);
    if (!noFade) Sound.door();
    UI.setLocation(it.name);
    Player.camera.fov = 62;
    Player.camera.updateProjectionMatrix();
  };

  function defaultBounds(it) {
    const W = it.W || 14, D = it.D || 10;
    return { x0: -W / 2 + 0.35, x1: W / 2 - 0.35, z0: -D / 2 + 0.35, z1: D / 2 - 0.35 };
  }

  G.exitInterior = function () {
    const s = G.state;
    const kind = s.indoors;
    const it = G.interior;
    G.mode = 'city';
    G.interior = null;
    const poi = City.pois.find((p) => p.id === kind);
    let x, z, ry;
    if (kind === 'home' || !poi) {
      const st = City.home.stand;
      const d = City.home.door;
      x = st.x;
      z = st.z;
      ry = d.ry;
    } else {
      x = poi.stand.x;
      z = poi.stand.z;
      ry = Math.atan2(poi.door.x - poi.stand.x, poi.door.z - poi.stand.z);
    }
    Player.bounds = null;
    Player.indoorColliders = null;
    Player.placeInScene(G.scene, x, z, ry, false);
    Player.camera.fov = 64;
    Player.camera.updateProjectionMatrix();
    Sound.door();
    UI.setLocation(null);
  };

  G.getInteraction = function () {
    const s = G.state;
    if (!s) return null;
    if (G.mode === 'indoor') {
      const it = G.interior;
      let best = null, bd = 2.4;
      for (const ex of it.exits) {
        const d = Math.hypot(Player.pos.x - ex.x, Player.pos.z - ex.z);
        if (d < bd) { bd = d; best = ex; }
      }
      return best ? { label: best.label, action: 'interior', data: best } : null;
    }
    if (G.mode === 'car') {
      return { label: 'Вийти з машини', action: 'exitcar', key: 'E' };
    }
    /* місто */
    let best = null, bd = 1e9;
    const consider = (d, limit, obj) => {
      if (d < limit && d < bd) { bd = d; best = obj; }
    };
    /* робочі NPC мають пріоритет над дверима */
    for (const j of G.jobNPCs) {
      const d = Math.hypot(Player.pos.x - j.pos.x, Player.pos.z - j.pos.z);
      consider(d, 3.2, { label: 'Робота: ' + j.job.title, action: 'job', data: j });
    }
    /* двері магазинів */
    for (const poi of City.pois) {
      const d = Math.hypot(Player.pos.x - poi.door.x, Player.pos.z - poi.door.z);
      consider(d, 3.4, { label: 'Зайти: ' + poi.name, action: 'enter', data: poi });
    }
    /* домашні двері */
    const hd = City.home.door;
    consider(Math.hypot(Player.pos.x - hd.x, Player.pos.z - hd.z), 3.4, { label: 'Зайти додому', action: 'enterhome' });
    /* машини */
    for (const car of G.cars.concat([G.playerCar])) {
      if (!car || car.occupied) continue;
      const d = Math.hypot(Player.pos.x - car.pos.x, Player.pos.z - car.pos.z) - car.radius * 0.55;
      if (car.locked && !car.broken) {
        consider(d, 2.6, { label: 'Розбити скло (' + car.spec.name + ')', action: 'breakglass', data: car });
      } else {
        consider(d, 2.9, { label: 'Сісти в ' + car.spec.name, action: 'entercar', data: car });
      }
    }
    /* перехожі */
    const npc = NPCs.nearest(Player.pos, 2.6);
    if (npc) consider(Math.hypot(Player.pos.x - npc.pos.x, Player.pos.z - npc.pos.z), 2.6, { label: 'Поговорити', action: 'talk', data: npc });
    return best;
  };

  G.interact = function () {
    if (G.mode === 'car') {
      G.exitCar();
      return;
    }
    const it = G.getInteraction();
    if (!it) return;
    const s = G.state;
    if (it.action === 'interior') {
      const ex = it.data;
      if (ex.type === 'exit') {
        UI.fade(true);
        setTimeout(() => { G.exitInterior(); UI.fade(false); }, 220);
      } else if (ex.type === 'sleep') G.sleep();
      else if (ex.type === 'fridge') {
        s.thirst = U.clamp(s.thirst + 34, 0, 100);
        Sound.drink();
        UI.updateHUD();
        UI.toast('Ти випив склянку води з холодильника', 'good');
      } else if (ex.type === 'cook') {
        if (G.itemCount('bread') > 0) {
          s.inv.bread--;
          if (s.inv.bread <= 0) delete s.inv.bread;
          G.addItem('meal');
          Sound.eat();
          UI.updateHUD();
          UI.toast('Приготовлено сніданок', 'good');
        } else UI.toast('Потрібен хліб. Купи його в пекарні.', 'warn');
      } else if (ex.type === 'tv') {
        G.toggleTV();
      } else if (ex.type === 'mirror') {
        UI.showMirror();
      } else if (ex.type === 'shop') {
        UI.showShop(ex.shop);
      } else if (ex.type === 'bank') {
        UI.showBank();
      } else if (ex.type === 'talk') {
        Sound.click();
        UI.toast('Продавець: «Вітаю! Що вас цікавить?»', 'good');
      }
      return;
    }
    if (it.action === 'enter') {
      const poi = it.data;
      UI.fade(true);
      setTimeout(() => {
        G.enterInterior(poi.id);
        UI.fade(false);
      }, 220);
    } else if (it.action === 'enterhome') {
      UI.fade(true);
      setTimeout(() => { G.enterInterior('home'); UI.fade(false); }, 220);
    } else if (it.action === 'breakglass') {
      const car = it.data;
      Vehicles.breakGlass(car);
      UI.toast('Скло розбите. Тепер можна залізти всередину.', 'warn');
    } else if (it.action === 'entercar') {
      const car = it.data;
      G.enterCar(car);
    } else if (it.action === 'job') {
      G.openJob(it.data.job);
    } else if (it.action === 'talk') {
      const npc = it.data;
      Sound.click();
      UI.showTalk(npc);
    }
  };

  G.openJob = function (job) {
    const s = G.state;
    if (s.shift) {
      UI.toast('Спочатку закінчи поточну зміну', 'warn');
      return;
    }
    Sound.click();
    UI.showJobCard(job);
  };

  let tvOn = false;
  G.toggleTV = function () {
    tvOn = !tvOn;
    const it = G.interiors.home;
    if (it && it.tv) {
      it.tv.userData.screen.material.color.set(tvOn ? 0xd0e8ff : 0x2b5f7a);
    }
    Sound.click();
    UI.toast(tvOn ? 'Телевізор: новини району' : 'Телевізор вимкнено', 'good');
  };

  /* ---------- машина ---------- */
  G.enterCar = function (car) {
    const s = G.state;
    s.car = car;
    car.occupied = true;
    G.mode = 'car';
    if (Player.model) Player.model.root.visible = false;
    Player.car = car;
    Sound.door();
    Sound.engineStart();
    Vehicles.headlights(car, nightFactor > 0.4);
    if (car.locked) UI.toast('Ти заліз у чужу машину. Краще не затримуйся.', 'warn');
    else UI.toast(car.spec.name + ' — двигун працює', 'good');
  };

  G.exitCar = function () {
    const car = G.state.car;
    if (!car) return;
    car.occupied = false;
    car.speed = 0;
    G.mode = 'city';
    G.state.car = null;
    Sound.engineStop();
    Vehicles.headlights(car, false);
    const rx = Math.cos(car.heading), rz = -Math.sin(car.heading);
    const x = car.pos.x + rx * 2.0, z = car.pos.z + rz * 2.0;
    Player.placeInScene(G.scene, x, z, car.heading, false);
    if (Player.model) Player.model.root.visible = true;
    Sound.door();
    Player.cameraDist = 4.6;
  };

  G.updateCar = function (dt) {
    const car = G.state && G.state.car;
    if (!car) return;
    const k = Player.keys;
    const throttle = k['KeyW'] || k['ArrowUp'] ? 1 : 0;
    const brake = k['KeyS'] || k['ArrowDown'] ? 1 : 0;
    let steer = 0;
    if (k['KeyA'] || k['ArrowLeft']) steer -= 1;
    if (k['KeyD'] || k['ArrowRight']) steer += 1;
    if (k['Space']) {
      car.speed *= 1 - 2.4 * dt;
    }
    Vehicles.drive(car, dt, { throttle, brake, steer });
    if (k['KeyF']) {
      if (!G._fPressed) {
        G._fPressed = true;
        Vehicles.headlights(car, !car.lightsOn);
        Sound.click();
      }
    } else G._fPressed = false;

    /* світло фар */
    if (car.lightsOn) {
      if (!G.headLamp) {
        G.headLamp = new T.SpotLight(0xfff0d0, 2.6, 55, 0.55, 0.45, 1.2);
        G.headLamp.castShadow = false;
        G.scene.add(G.headLamp);
        G.scene.add(G.headLamp.target);
      }
      const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
      G.headLamp.position.set(car.pos.x + fx * 2, car.pos.y + 1, car.pos.z + fz * 2);
      G.headLamp.target.position.set(car.pos.x + fx * 22, car.pos.y + 0.2, car.pos.z + fz * 22);
      G.headLamp.intensity = 2.6;
    } else if (G.headLamp) G.headLamp.intensity = 0;

    /* камера */
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    const spd = Math.abs(car.speed);
    const back = 6.8 + spd * 0.09;
    const desired = new T.Vector3(car.pos.x - fx * back, car.pos.y + 2.9 + spd * 0.02, car.pos.z - fz * back);
    G.camera.position.lerp(desired, 1 - Math.exp(-6 * dt));
    const look = new T.Vector3(car.pos.x + fx * 6, car.pos.y + 1.3, car.pos.z + fz * 6);
    G.camera.lookAt(look);
    G.camera.fov = U.damp(G.camera.fov, 62 + U.clamp(spd / car.spec.maxSpeed, 0, 1) * 12, 3, dt);
    G.camera.updateProjectionMatrix();

    /* двигун */
    const rpm = U.clamp(spd / car.spec.maxSpeed, 0, 1);
    Sound.engineUpdate(0.12 + rpm * 0.9, throttle);
    /* колеса-візуал */
    Vehicles.updateWheelVisual(car, dt);
  };

  /* ---------- щоденний цикл ---------- */
  G.update = function (dt) {
    if (G.mode === 'menu') return;
    const s = G.state;
    if (!s) return;

    if (!s.busy) {
      s.hour += (dt / DAY_LENGTH) * 24;
      if (s.hour >= 24) {
        s.hour -= 24;
        s.day++;
        UI.toast('Новий день. ' + G.DAYS[(s.day - 1) % 7], 'good');
      }
    }
    s.weatherTimer += dt;
    if (s.weatherTimer > 260) {
      s.weatherTimer = 0;
      const opts = ['clear', 'clear', 'cloudy', 'rain', 'fog'];
      const w = U.pick(opts);
      if (w !== s.weather) {
        G.setWeather(w);
        UI.toast('Погода змінилась: ' + G.weatherName(w), 'warn');
      }
    }
    G.applySky();

    /* дощ */
    if (G.rain) {
      const p = rain.geometry.attributes.position;
      const cx = G.camera.position.x, cz = G.camera.position.z;
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) - dt * 26;
        let x = p.getX(i), z = p.getZ(i);
        if (y < 0) {
          y = 30 + Math.random() * 12;
          x = cx + (Math.random() - 0.5) * 110;
          z = cz + (Math.random() - 0.5) * 110;
        }
        p.setXYZ(i, x, y, z);
      }
      p.needsUpdate = true;
      if (Math.random() < dt * 2.4) Sound.noiseBurst({ freq: 1400, q: 0.5, dur: 0.5, gain: 0.02 });
    }

    if (G.mode === 'car') G.updateCar(dt);
    else if (!s.busy) Player.update(dt, UI.modalOpen() || UI.paused());

    /* тіні біля гравця */
    sun.position.set(Player.pos.x + sunDir.x * 120, Player.pos.y + sunDir.y * 160, Player.pos.z + sunDir.z * 120);
    sun.target.position.set(Player.pos.x, Player.pos.y, Player.pos.z);
    sun.target.updateMatrixWorld();

    sky.position.set(G.camera.position.x, 0, G.camera.position.z);

    NPCs.update(dt, Player.pos);
    G.updateNeeds(dt);
    G.updateShift(dt);

    /* підказка взаємодії */
    if (!s.busy && !UI.modalOpen() && G.mode !== 'menu') {
      let inter = G.getInteraction();
      if (s.shift && s.shift.taskOpen) {
        UI.setPrompt(s.shift.job.task, 'E');
      } else if (s.shift && s.shift.taskOpen === false && s.shift) {
        UI.setPrompt(null);
      } else if (inter && G.mode !== 'car') {
        UI.setPrompt(inter.label, 'E');
      } else {
        UI.setPrompt(null);
      }
    }
    if (s.shift && s.shift.taskOpen && Player.keys['KeyE']) {
      if (!G._ePressed) {
        G._ePressed = true;
        G.doShiftTask();
      }
    } else if (!Player.keys['KeyE']) G._ePressed = false;

    UI.updateHUD();
  };

  G.render = function () {
    if (!G.renderer) return;
    const scene = G.mode === 'indoor' && G.interior ? G.interior.scene : G.scene;
    G.renderer.render(scene, G.camera);
  };

  window.Game = G;
})();
