/* ============ player.js — контролер гравця, камера, колізії, кроки ============ */
(function () {
  const T = THREE;
  const U = Util;
  const P = {
    pos: new T.Vector3(0, 0, 0),
    vel: new T.Vector3(),
    yaw: 0,
    camYaw: 0,
    camPitch: -0.12,
    lookYaw: 0,
    speed: 0,
    radius: 0.36,
    onGround: true,
    indoor: false,
    firstPerson: true,
    stepAcc: 0,
    stamina: 100,
    staminaMax: 100,
    runBoost: 1,
    model: null,
    cameraDist: 5.0,
    surface: 'asphalt',
    walkTargets: null,
  };
  P.keys = {};
  P.mouse = { down: false, x: 0, y: 0, sensitivity: 0.0026 };
  P.locked = false;

  P.bind = function (canvas) {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Tab') e.preventDefault();
      P.keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => (P.keys[e.code] = false));
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        P.mouse.down = true;
        P.mouse.x = e.clientX;
        P.mouse.y = e.clientY;
      }
    });
    window.addEventListener('mouseup', () => (P.mouse.down = false));
    window.addEventListener('mousemove', (e) => {
      if (P.mouse.down && !P.locked) {
        P.camYaw -= (e.clientX - P.mouse.x) * P.mouse.sensitivity * 1.4;
        P.camPitch = U.clamp(P.camPitch - (e.clientY - P.mouse.y) * P.mouse.sensitivity * 1.1, -0.9, 0.65);
        P.mouse.x = e.clientX;
        P.mouse.y = e.clientY;
      }
      if (P.locked) {
        P.camYaw -= e.movementX * P.mouse.sensitivity;
        P.camPitch = U.clamp(P.camPitch - e.movementY * P.mouse.sensitivity, -0.9, 0.65);
      }
    });
    document.addEventListener('pointerlockchange', () => {
      P.locked = document.pointerLockElement === canvas;
    });
    canvas.addEventListener('wheel', (e) => {
      if (!document.body.classList.contains('playing')) return;
      P.cameraDist = U.clamp(P.cameraDist + Math.sign(e.deltaY) * 0.5, 2.4, 9);
    });
  };

  P.setLook = function (look) {
    P.look = look;
    if (P.model) {
      if (P.model.root.parent) P.model.root.parent.remove(P.model.root);
      P.model = null;
    }
    P.model = Character.build(look);
    P.model.root.visible = !P.firstPerson;
  };

  P.placeInScene = function (scene, x, z, ry, indoor) {
    P.scene = scene;
    const y = indoor ? 0 : City.groundInfo(x, z).y;
    P.pos.set(x, y, z);
    P.vel.set(0, 0, 0);
    P.yaw = ry || 0;
    P.camYaw = (ry || 0) + Math.PI;
    P.indoor = !!indoor;
    P.onGround = true;
    P.speed = 0;
    if (P.model) {
      if (P.model.root.parent) P.model.root.parent.remove(P.model.root);
      scene.add(P.model.root);
      P.model.root.visible = !P.firstPerson;
      P.model.root.position.set(x, y, z);
      P.model.root.rotation.y = P.yaw;
    }
  };

  /* колізія кола з прямокутником */
  function resolveCircle(px, pz, r, rect) {
    const cx = U.clamp(px, rect.x0, rect.x1);
    const cz = U.clamp(pz, rect.z0, rect.z1);
    let dx = px - cx, dz = pz - cz;
    let d = Math.hypot(dx, dz);
    if (d > r) return null;
    if (d < 1e-5) {
      /* центр усередині */
      const l = px - rect.x0, rr = rect.x1 - px, t = pz - rect.z0, b = rect.z1 - pz;
      const m = Math.min(l, rr, t, b);
      if (m === l) return { x: rect.x0 - r, z: pz };
      if (m === rr) return { x: rect.x1 + r, z: pz };
      if (m === t) return { x: px, z: rect.z0 - r };
      return { x: px, z: rect.z1 + r };
    }
    const push = (r - d) / d;
    return { x: px + dx * push, z: pz + dz * push };
  }
  P.resolveCircle = resolveCircle;

  P.collide = function (px, pz) {
    const r = P.radius;
    let x = px, z = pz;
    if (P.indoor && P.bounds) {
      const b = P.bounds;
      x = U.clamp(x, b.x0 + r, b.x1 - r);
      z = U.clamp(z, b.z0 + r, b.z1 - r);
      if (P.indoorColliders) {
        for (const c of P.indoorColliders) {
          const res = resolveCircle(x, z, r, c);
          if (res) { x = res.x; z = res.z; }
        }
      }
      return { x, z };
    }
    const res = City.pushOut(x, z, r);
    return { x: res.x, z: res.z };
  };

  P.update = function (dt, disabled) {
    if (!P.model) return;
    const run = !!P.keys['ShiftLeft'] || !!P.keys['ShiftRight'];
    let mx = 0, mz = 0;
    if (!disabled) {
      if (P.keys['KeyW'] || P.keys['ArrowUp']) mz -= 1;
      if (P.keys['KeyS'] || P.keys['ArrowDown']) mz += 1;
      if (P.keys['KeyA'] || P.keys['ArrowLeft']) mx -= 1;
      if (P.keys['KeyD'] || P.keys['ArrowRight']) mx += 1;
    }
    const moving = mx !== 0 || mz !== 0;
    const len = Math.hypot(mx, mz) || 1;
    mx /= len;
    mz /= len;
    const canRun = P.stamina > 4 && moving && run;
    const base = 2.9;
    const target = moving ? (canRun ? base * 2.35 * P.runBoost : base) : 0;
    P.speed = U.damp(P.speed, target, moving ? 9 : 12, dt);
    if (canRun) P.stamina = Math.max(0, P.stamina - dt * 8.4);
    else P.stamina = Math.min(P.staminaMax, P.stamina + dt * 6.5);

    /* напрямок відносно камери */
    const yaw = P.camYaw;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const vx = (fx * -mz + rx * mx) * P.speed;
    const vz = (fz * -mz + rz * mx) * P.speed;

    const nx = P.pos.x + vx * dt;
    const nz = P.pos.z + vz * dt;
    const c = P.collide(nx, nz);
    P.pos.x = c.x;
    P.pos.z = c.z;

    /* земля / гравітація */
    if (P.indoor) {
      P.pos.y = 0;
      P.onGround = true;
      P.surface = 'wood';
    } else {
      const gi = City.groundInfo(P.pos.x, P.pos.z);
      P.surface = gi.type;
      const gy = gi.y;
      if (P.keys['Space'] && P.onGround) {
        P.vel.y = 4.2;
        P.onGround = false;
      }
      P.vel.y -= 16 * dt;
      P.pos.y += P.vel.y * dt;
      if (P.pos.y <= gy) {
        P.pos.y = gy;
        P.vel.y = 0;
        P.onGround = true;
      }
    }

    /* поворот персонажа */
    if (moving) {
      const targetYaw = Math.atan2(vx, vz);
      let diff = ((targetYaw - P.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      P.yaw += diff * Math.min(1, dt * 12);
    }
    /* модель */
    P.model.root.position.set(P.pos.x, P.pos.y, P.pos.z);
    P.model.root.rotation.y = P.yaw;
    Character.animate(P.model, dt, P.speed * (moving ? 1 : 0.2), false);
    /* кроки */
    if (P.speed > 0.6) {
      P.stepAcc += P.speed * dt;
      const stride = canRun ? 1.05 : 0.82;
      if (P.stepAcc > stride) {
        P.stepAcc = 0;
        Sound.footstep(P.indoor ? 'wood' : P.surface, canRun);
      }
    }

    /* камера */
    if (P.firstPerson) {
      const eyeY = 1.66;
      P.model.root.visible = false;
      const cx = P.pos.x, cz = P.pos.z, cy = P.pos.y + eyeY;
      P.camera.position.set(cx, cy, cz);
      P.camera.rotation.set(P.camPitch, P.camYaw, 0, 'YXZ');
    } else {
      P.model.root.visible = true;
      let dist = P.indoor ? Math.min(2.5, P.cameraDist * 0.56) : P.cameraDist;
      const target = new T.Vector3(P.pos.x, P.pos.y + 1.3, P.pos.z);
      const dir = new T.Vector3(
        Math.sin(P.camYaw) * Math.cos(P.camPitch),
        Math.sin(P.camPitch) * -1 + 0.22,
        Math.cos(P.camYaw) * Math.cos(P.camPitch)
      ).normalize();
      let camPos = target.clone().add(dir.multiplyScalar(dist));
      /* не провалюватись під землю */
      const gy = P.indoor ? 0.25 : City.groundInfo(camPos.x, camPos.z).y;
      if (camPos.y < gy + 0.4) camPos.y = gy + 0.4;
      if (P.indoor && P.bounds) {
        const b = P.bounds;
        camPos.x = U.clamp(camPos.x, b.x0 + 0.35, b.x1 - 0.35);
        camPos.z = U.clamp(camPos.z, b.z0 + 0.35, b.z1 - 0.35);
        camPos.y = U.clamp(camPos.y, 0.55, 2.65);
      }
      /* перевірка стін */
      if (!P.indoor && City.blocked(camPos.x, camPos.z, 0.4)) {
        camPos.lerp(target, 0.55);
        camPos.y += 0.25;
      }
      P.camera.position.lerp(camPos, 1 - Math.exp(-14 * dt));
      P.camera.lookAt(target);
      if (P.indoor) {
        const near = P.camera.position.distanceTo(target);
        P.model.root.visible = near > 1.55;
      }
    }
  };

  window.Player = P;
})();
