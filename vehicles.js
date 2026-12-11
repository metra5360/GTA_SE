/* ============ vehicles.js — машини: модель, керування, скло, двигун ============ */
(function () {
  const T = THREE;
  const U = Util;
  const V = {};

  V.kinds = {
    hatch: {
      id: 'hatch', name: 'Салтів Хетч', tag: 'Міський хетчбек',
      length: 4.0, width: 1.78, height: 1.5, wheelbase: 2.5, track: 1.55,
      accel: 7.4, maxSpeed: 46, grip: 0.92, clearance: 0.34,
      colors: ['#b9453f', '#e7e3da', '#3c6e8f', '#2b2f36', '#7a8c5e', '#d0a13a'],
      note: 'Легкий, жвавий у дворі. Добре тримається вулиці.',
      stats: { швидкість: 0.55, розгін: 0.66, кермо: 0.8 },
    },
    sedan: {
      id: 'sedan', name: 'Дніпро S', tag: 'Комфортний седан',
      length: 4.62, width: 1.85, height: 1.47, wheelbase: 2.72, track: 1.6,
      accel: 8.6, maxSpeed: 55, grip: 0.9, clearance: 0.32,
      colors: ['#2c3440', '#d8d4cb', '#5c6b7a', '#7c2f2f', '#394d3f'],
      note: 'Тихий салон, м\'яка підвіска. Для спокійних поїздок містом.',
      stats: { швидкість: 0.66, розгін: 0.72, кермо: 0.7 },
    },
    suv: {
      id: 'suv', name: 'Трактор 4×4', tag: 'Позашляховик',
      length: 4.78, width: 1.95, height: 1.78, wheelbase: 2.85, track: 1.68,
      accel: 6.6, maxSpeed: 50, grip: 0.97, clearance: 0.46,
      colors: ['#3a4a3e', '#6e6a5e', '#1f262e', '#8a6b3f', '#b23a35'],
      note: 'Високий кліренс. Легко бере пагорби та бордюри.',
      stats: { швидкість: 0.6, розгін: 0.58, кермо: 0.62 },
    },
    sport: {
      id: 'sport', name: 'Вітер GT', tag: 'Спорткар',
      length: 4.32, width: 1.9, height: 1.26, wheelbase: 2.6, track: 1.64,
      accel: 12.5, maxSpeed: 72, grip: 0.86, clearance: 0.26,
      colors: ['#d8223a', '#1b1f26', '#e8e4dc', '#2f6fb0', '#c9a227'],
      note: 'Найшвидша машина району. Тримай кермо міцно.',
      stats: { швидкість: 0.95, розгін: 0.95, кермо: 0.55 },
    },
  };

  function mat(color, rough, metal) {
    return new T.MeshStandardMaterial({ color: new T.Color(color), roughness: rough, metalness: metal || 0 });
  }

  function glassMat() {
    return new T.MeshPhysicalMaterial({
      color: 0x9fc3d4, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.42,
      side: T.DoubleSide, clearcoat: 1,
    });
  }

  function bodyShape(kind) {
    const s = new T.Shape();
    const L = kind.length, H = kind.height;
    const hw = L / 2;
    const roofY = H - 0.06;
    const beltY = H * 0.66;
    const floorY = 0.36 + (kind.id === 'suv' ? 0.1 : 0);
    if (kind.id === 'sport') {
      s.moveTo(-hw + 0.05, floorY);
      s.quadraticCurveTo(-hw - 0.02, beltY * 0.9, -hw + 0.18, beltY + 0.04);
      s.quadraticCurveTo(-hw + 0.5, roofY, -hw + 1.1, roofY);
      s.quadraticCurveTo(0.1, roofY + 0.02, 0.55, roofY - 0.06);
      s.quadraticCurveTo(1.35, beltY * 0.9, hw - 0.42, beltY - 0.16);
      s.quadraticCurveTo(hw + 0.02, beltY - 0.24, hw - 0.02, floorY + 0.05);
      s.lineTo(-hw + 0.05, floorY);
    } else if (kind.id === 'suv') {
      s.moveTo(-hw + 0.04, floorY);
      s.quadraticCurveTo(-hw - 0.04, beltY, -hw + 0.06, beltY + 0.14);
      s.quadraticCurveTo(-hw + 0.12, roofY - 0.02, -hw + 0.24, roofY);
      s.lineTo(hw - 1.2, roofY);
      s.quadraticCurveTo(hw - 0.55, roofY - 0.1, hw - 0.34, beltY + 0.08);
      s.quadraticCurveTo(hw - 0.04, beltY - 0.06, hw - 0.02, floorY + 0.06);
      s.lineTo(-hw + 0.04, floorY);
    } else if (kind.id === 'hatch') {
      s.moveTo(-hw + 0.04, floorY);
      s.quadraticCurveTo(-hw - 0.04, beltY * 0.95, -hw + 0.06, beltY + 0.02);
      s.quadraticCurveTo(-hw + 0.3, roofY, -hw + 0.8, roofY);
      s.lineTo(hw - 1.18, roofY);
      s.quadraticCurveTo(hw - 0.58, roofY - 0.16, hw - 0.36, beltY + 0.02);
      s.quadraticCurveTo(hw - 0.1, beltY - 0.14, hw - 0.02, beltY - 0.28);
      s.quadraticCurveTo(hw + 0.02, floorY + 0.06, hw - 0.12, floorY + 0.02);
      s.lineTo(-hw + 0.04, floorY);
    } else {
      s.moveTo(-hw + 0.04, floorY);
      s.quadraticCurveTo(-hw - 0.05, beltY * 0.92, -hw + 0.04, beltY - 0.02);
      s.lineTo(-hw + 0.16, beltY + 0.04);
      s.quadraticCurveTo(-hw + 0.34, roofY - 0.06, -hw + 0.68, roofY);
      s.lineTo(hw - 1.55, roofY);
      s.quadraticCurveTo(hw - 0.92, roofY - 0.18, hw - 0.7, beltY + 0.02);
      s.quadraticCurveTo(hw - 0.2, beltY - 0.1, hw - 0.02, beltY - 0.2);
      s.quadraticCurveTo(hw + 0.03, floorY + 0.05, hw - 0.14, floorY + 0.02);
      s.lineTo(-hw + 0.04, floorY);
    }
    return s;
  }

  function quad(p1, p2, p3, p4, m) {
    const g = new T.BufferGeometry();
    const a = new T.Vector3().fromArray(p1), b = new T.Vector3().fromArray(p2);
    const c = new T.Vector3().fromArray(p3), d = new T.Vector3().fromArray(p4);
    const n = new T.Vector3().subVectors(b, a).cross(new T.Vector3().subVectors(c, a)).normalize();
    const pos = [...a.toArray(), ...b.toArray(), ...c.toArray(), ...a.toArray(), ...c.toArray(), ...d.toArray()];
    const nor = [];
    for (let i = 0; i < 6; i++) nor.push(n.x, n.y, n.z);
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
    return new T.Mesh(g, m);
  }

  V.create = function (kindId, color, opts) {
    const kind = V.kinds[kindId] || V.kinds.sedan;
    opts = opts || {};
    const group = new T.Group();
    const bodyMat = new T.MeshStandardMaterial({
      color: new T.Color(color || kind.colors[0]), roughness: 0.28, metalness: 0.55,
    });
    const L = kind.length, W = kind.width, H = kind.height;

    const shape = bodyShape(kind);
    const bodyGeo = new T.ExtrudeGeometry(shape, {
      depth: W - 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05,
      bevelSegments: 2, curveSegments: 8, steps: 1,
    });
    bodyGeo.translate(0, 0, -(W - 0.1) / 2);
    const body = new T.Mesh(bodyGeo, bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    /* нижня частина/поріг */
    const skirt = new T.Mesh(U.roundedBox(L - 0.5, 0.24, W - 0.12, 0.12, 0.04), mat(0x1b1f24, 0.6, 0.3));
    skirt.position.y = 0.38;
    group.add(skirt);

    /* скло кабіни */
    const glass = glassMat();
    const glassGroup = new T.Group();
    const roofY = H - 0.04, belt = H * 0.64;
    const cabFront = kind.id === 'sport' ? 0.45 : kind.id === 'sedan' ? -0.1 : -0.2;
    const cabBack = kind.id === 'sport' ? -1.55 : kind.id === 'sedan' ? -1.5 : -1.35;
    /* боки */
    for (const s of [-1, 1]) {
      const z = s * (W / 2 - 0.045);
      const g1 = quad(
        [cabBack + 0.22, belt + 0.04, z], [cabBack - 0.28, belt - 0.02, z],
        [cabFront + 0.3, belt - 0.02, z], [cabFront + 0.02, belt + 0.04, z], glass
      );
      glassGroup.add(g1);
      /* задні двері */
      const g2 = quad(
        [cabFront - 0.55, belt + 0.02, z], [cabFront - 0.02, belt + 0.02, z],
        [cabFront - 0.02, roofY - 0.1, z], [cabFront - 0.5, roofY - 0.18, z], glass
      );
      glassGroup.add(g2);
      /* дзеркала */
      const mir = new T.Mesh(U.roundedBox(0.16, 0.09, 0.1, 0.04, 0.02), bodyMat);
      mir.position.set(cabFront + 0.2, belt + 0.1, s * (W / 2 + 0.06));
      group.add(mir);
    }
    /* лобове */
    const w1 = quad(
      [cabFront + 0.02, belt + 0.04, -W / 2 + 0.28], [cabFront + 0.02, belt + 0.04, W / 2 - 0.28],
      [cabFront - 0.62, roofY - 0.12, W / 2 - 0.34], [cabFront - 0.62, roofY - 0.12, -W / 2 + 0.34], glass
    );
    glassGroup.add(w1);
    /* заднє */
    const w2 = quad(
      [cabBack + 0.02, belt + 0.02, W / 2 - 0.3], [cabBack + 0.02, belt + 0.02, -W / 2 + 0.3],
      [cabBack + 0.5, roofY - 0.14, -W / 2 + 0.36], [cabBack + 0.5, roofY - 0.14, W / 2 - 0.36], glass
    );
    glassGroup.add(w2);
    group.add(glassGroup);

    /* дах з підсвіткою */
    const roof = new T.Mesh(U.roundedBox(L * 0.33, 0.06, W - 0.42, 0.14, 0.02), bodyMat);
    roof.position.set((cabFront + cabBack) / 2 + 0.25, roofY - 0.04, 0);
    group.add(roof);

    /* колеса */
    const wheelR = kind.id === 'suv' ? 0.38 : kind.id === 'sport' ? 0.33 : 0.32;
    const wheels = [];
    const steerWheels = [];
    const tireMat = mat(0x14171a, 0.95);
    const rimMat = mat(0xc2c7cc, 0.28, 0.9);
    const wb = kind.wheelbase / 2, tr = kind.track / 2;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const wg = new T.Group();
        wg.position.set(sx * wb, wheelR, sz * tr);
        const tire = new T.Mesh(new T.CylinderGeometry(wheelR, wheelR, 0.24, 22), tireMat);
        tire.rotation.x = Math.PI / 2;
        wg.add(tire);
        const rim = new T.Mesh(new T.CylinderGeometry(wheelR * 0.6, wheelR * 0.6, 0.26, 16), rimMat);
        rim.rotation.x = Math.PI / 2;
        wg.add(rim);
        for (let i = 0; i < 5; i++) {
          const spoke = new T.Mesh(U.roundedBox(wheelR * 0.9, 0.05, 0.02, 0.015, 0.005), rimMat);
          spoke.rotation.z = (i / 5) * Math.PI;
          spoke.position.z = sz * 0.13;
          wg.add(spoke);
        }
        /* крило */
        group.add(wg);
        wheels.push({ g: wg, spin: 0, front: sx > 0, radius: wheelR });
        if (sx > 0) steerWheels.push(wg);
      }
    }
    /* арки */
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const arch = new T.Mesh(new T.TorusGeometry(wheelR + 0.07, 0.055, 6, 14, Math.PI), mat(0x2a2e33, 0.7));
        arch.position.set(sx * wb, wheelR + 0.04, sz * (tr + 0.06));
        arch.rotation.y = Math.PI / 2;
        group.add(arch);
      }

    /* фари */
    const headMat = new T.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xfff2d0, emissiveIntensity: 0.6, roughness: 0.3 });
    const tailMat = new T.MeshStandardMaterial({ color: 0x9e1f28, emissive: 0xff2b3a, emissiveIntensity: 0.35, roughness: 0.4 });
    const headlights = [];
    for (const sz of [-1, 1]) {
      const hl = new T.Mesh(U.roundedBox(0.14, 0.16, 0.34, 0.06, 0.02), headMat.clone());
      hl.position.set(L / 2 - 0.16, 0.82, sz * (W / 2 - 0.36));
      group.add(hl);
      headlights.push(hl);
      const tl = new T.Mesh(U.roundedBox(0.1, 0.16, 0.32, 0.05, 0.02), tailMat.clone());
      tl.position.set(-L / 2 + 0.1, 0.85, sz * (W / 2 - 0.34));
      group.add(tl);
    }
    /* ґрати радіатора */
    const grille = new T.Mesh(U.roundedBox(0.09, 0.2, W - 0.7, 0.05, 0.01), mat(0x1a1e23, 0.5, 0.6));
    grille.position.set(L / 2 - 0.06, 0.74, 0);
    group.add(grille);
    /* номер */
    const plateTex = U.canvasTex(128, 32, (ctx, w, h) => {
      ctx.fillStyle = '#f1f1ee';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#16243a';
      ctx.font = 'bold 22px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('СХ ' + Math.floor(1000 + Math.random() * 8999) + ' АК', w / 2, 24);
      ctx.strokeStyle = '#16243a';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
    });
    const plate = new T.Mesh(new T.PlaneGeometry(0.42, 0.11), new T.MeshStandardMaterial({ map: plateTex, roughness: 0.6 }));
    plate.position.set(-L / 2 - 0.015, 0.62, 0);
    plate.rotation.y = -Math.PI / 2;
    group.add(plate);

    /* вихлоп */
    const exhaust = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 0.16, 10), mat(0x6a7078, 0.3, 0.9));
    exhaust.rotation.z = Math.PI / 2;
    exhaust.position.set(-L / 2 - 0.05, 0.38, -W / 2 + 0.4);
    group.add(exhaust);

    const car = {
      kind, spec: kind, group, wheels, steerWheels, glassGroup, headlights, bodyMat,
      speed: 0, heading: opts.heading || 0, pos: new T.Vector3(), throttle: 0, steer: 0,
      locked: !!opts.locked, broken: false, occupied: false, shards: [], lightsOn: false,
      radius: L / 2,
    };
    group.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    group.userData.car = car;
    return car;
  };

  V.settleOnGround = function (car, x, z, heading) {
    car.pos.set(x, City.groundInfo(x, z).y, z);
    car.heading = heading || 0;
    car.group.position.copy(car.pos);
    car.group.rotation.y = car.heading - Math.PI / 2;
  };

  V.breakGlass = function (car) {
    if (car.broken) return false;
    car.broken = true;
    car.glassGroup.visible = false;
    /* скалки */
    const matGlass = new T.MeshPhysicalMaterial({ color: 0xcde8f2, transparent: true, opacity: 0.7, roughness: 0.1 });
    for (let i = 0; i < 26; i++) {
      const sh = new T.Mesh(new T.TetrahedronGeometry(0.035 + Math.random() * 0.04), matGlass);
      sh.position.set((Math.random() - 0.5) * 1.6, 0.9 + Math.random() * 0.5, (Math.random() - 0.5) * 1.7);
      car.group.add(sh);
      car.shards.push({
        mesh: sh, life: 2.5 + Math.random() * 2,
        v: new T.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 3, (Math.random() - 0.5) * 3),
        spin: new T.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8),
      });
    }
    Sound.glass();
    return true;
  };

  V.updateShards = function (car, dt) {
    for (let i = car.shards.length - 1; i >= 0; i--) {
      const s = car.shards[i];
      s.life -= dt;
      s.v.y -= 9.8 * dt;
      s.mesh.position.addScaledVector(s.v, dt);
      s.mesh.rotation.x += s.spin.x * dt;
      s.mesh.rotation.y += s.spin.y * dt;
      if (s.mesh.position.y < 0.05) {
        s.mesh.position.y = 0.05;
        s.v.y *= -0.3;
        s.v.x *= 0.7;
        s.v.z *= 0.7;
      }
      if (s.life <= 0) {
        car.group.remove(s.mesh);
        car.shards.splice(i, 1);
      }
    }
  };

  /* фізика керування */
  V.drive = function (car, dt, input) {
    const spec = car.spec;
    const throttle = input.throttle;
    const brake = input.brake;
    const steerIn = input.steer;
    car.throttle = throttle;

    /* розгін/гальмування */
    if (throttle > 0) {
      const t = U.clamp(car.speed / (spec.maxSpeed), 0, 1);
      car.speed += spec.accel * throttle * (1 - t * 0.75) * dt;
    } else if (brake > 0) {
      car.speed -= 16 * brake * dt;
    }
    /* опір */
    car.speed -= car.speed * (0.35 + Math.abs(car.speed) * 0.012) * dt;
    car.speed = U.clamp(car.speed, -spec.maxSpeed * 0.22, spec.maxSpeed);

    /* кермо: на швидкості менше кута */
    const speedFactor = 1 - U.clamp(Math.abs(car.speed) / (spec.maxSpeed * 1.1), 0, 0.75);
    car.steer = U.damp(car.steer, steerIn, 8, dt);
    const yawRate = car.steer * 1.9 * speedFactor * U.clamp(Math.abs(car.speed) / 6, 0, 1) * Math.sign(car.speed || 1);
    car.heading += yawRate * dt;

    /* рух */
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    const nx = car.pos.x + fx * car.speed * dt;
    const nz = car.pos.z + fz * car.speed * dt;
    /* колізії з будинками */
    const blocked = City.blocked(nx, nz, 1.0);
    if (blocked) {
      car.speed *= -0.24;
      if (Math.abs(car.speed) > 4) Sound.noiseBurst({ type: 'lowpass', freq: 200, dur: 0.22, gain: 0.2 });
    } else {
      car.pos.x = nx;
      car.pos.z = nz;
    }
    /* межі міста */
    const B = City.bounds;
    car.pos.x = U.clamp(car.pos.x, B.x0 + 8, B.x1 - 8);
    car.pos.z = U.clamp(car.pos.z, B.z0 + 8, B.z1 - 8);

    /* висота та нахил по рельєфу */
    const gi = City.groundInfo(car.pos.x, car.pos.z);
    car.pos.y = U.damp(car.pos.y, gi.y + 0.02, 12, dt);
    const fl = City.groundInfo(car.pos.x + fx * 1.4, car.pos.z + fz * 1.4).y;
    const bl = City.groundInfo(car.pos.x - fx * 1.4, car.pos.z - fz * 1.4).y;
    const pitch = Math.atan2(fl - bl, 2.8);
    const rx = Math.cos(car.heading), rz = -Math.sin(car.heading);
    const ll = City.groundInfo(car.pos.x - rx * 0.9, car.pos.z - rz * 0.9).y;
    const rr = City.groundInfo(car.pos.x + rx * 0.9, car.pos.z + rz * 0.9).y;
    const roll = Math.atan2(ll - rr, 1.8);
    car.group.position.copy(car.pos);
    car.group.rotation.set(0, car.heading - Math.PI / 2, 0);
    car.group.rotateZ(-roll * 0.7);
    car.group.rotateX(-pitch * 0.8);

    /* колеса */
    const spin = (car.speed * dt) / 0.33;
    for (const w of car.wheels) {
      w.spin += spin;
      w.g.children[0].rotation.y = w.spin;
      w.g.children[1].rotation.y = w.spin;
      if (w.front) w.g.rotation.y = U.damp(w.g.rotation.y, car.steer * 0.45, 8, dt);
    }
    V.updateShards(car, dt);
  };

  /* ===== стоянка: чужі машини ===== */
  V.spawnParked = function (scene, playerCar) {
    const cars = [];
    const kinds = Object.keys(V.kinds);
    let placed = 0;
    const spot = City.homeCarSpot;
    const roads = City.roads;
    for (const r of roads) {
      if (placed > 34) break;
      for (let i = 0; i < r.pts.length - 1 && placed <= 34; i++) {
        const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 24) continue;
        const side = Math.random() < 0.5 ? -1 : 1;
        const off = Math.max(0.1, r.w / 2 - 1.6) * side;
        const heading = Math.atan2(bx - ax, bz - az) + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
        const t = 0.5;
        const x = ax + (bx - ax) * t + Math.cos(heading) * off;
        const z = az + (bz - az) * t + -Math.sin(heading) * off;
        if (Math.hypot(x - spot.x, z - spot.z) < 9) continue;
        if (City.blocked(x, z, 2.2)) continue;
        if (Math.random() < 0.55) continue;
        const kind = U.pick(kinds);
        const car = V.create(kind, U.pick(V.kinds[kind].colors), { locked: true, heading });
        V.settleOnGround(car, x, z, heading);
        car.group.rotation.y = heading - Math.PI / 2;
        scene.add(car.group);
        cars.push(car);
        placed++;
      }
    }
    return cars;
  };

  V.updateWheelVisual = function (car, dt) {
    const spin = (car.speed * dt) / (car.wheels[0] ? car.wheels[0].radius : 0.33);
    for (const w of car.wheels) {
      w.spin += spin;
      w.g.children[0].rotation.y = w.spin;
      w.g.children[1].rotation.y = w.spin;
      if (w.front) w.g.rotation.y = U.damp(w.g.rotation.y, car.steer * 0.45, 8, dt);
    }
  };

  V.headlights = function (car, on) {
    car.lightsOn = on;
    for (const h of car.headlights) {
      h.material.emissiveIntensity = on ? 2.2 : 0.25;
    }
  };

  window.Vehicles = V;
})();
