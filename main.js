/* ============ main.js — запуск, цикл кадрів ============ */
(function () {
  const T = THREE;
  let renderer, last = performance.now(), acc = 0;

  function boot() {
    const canvas = document.getElementById('view');
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;

    Game.camera.aspect = window.innerWidth / window.innerHeight;
    Game.camera.updateProjectionMatrix();

    UI.setLoad(0.03, 'Готуємо район…');
    UI.showLoader(true);

    /* будуємо місто після першого кадру, щоб лоадер встиг намалюватись */
    {
      setTimeout(() => {
        Game.init(renderer, (p, tip) => UI.setLoad(0.06 + p * 0.88, tip));
        UI.setLoad(1, 'Готово');
        UI.init();
        Player.bind(canvas);
        Player.camera = Game.camera;
        setTimeout(() => {
          UI.showLoader(false);
          document.getElementById('menu').classList.remove('hide');
          loop();
        }, 260);
      }, 60);
    }
  }

  function loop() {
    const now = performance.now();
    let dt = (now - last) / 1000;
    last = now;
    dt = Math.min(0.05, dt);

    if (Game.mode === 'menu') {
      UI.heroFrame(dt);
    } else {
      Game.update(dt);
      Game.render();
      acc += dt;
      if (acc > 0.12) {
        acc = 0;
        UI.mapFrame();
      }
    }
    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
