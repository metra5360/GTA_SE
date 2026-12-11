/* ============ character.js — модель людини (гравець, NPC) ============ */
(function () {
  const T = THREE;
  const U = Util;
  const C = {};

  const PAL = {
    skin: ['#f0c9a4', '#e8b891', '#dcab84', '#cf9a72', '#b07d57', '#8e6142', '#6d4830', '#f4d3b4', '#e0b48f'],
    hair: ['#161210', '#2c1d14', '#4a2f1c', '#6b4423', '#a06b35', '#c99a4e', '#e3c98a', '#8a8a8a', '#d8d8d8', '#7c2f2f', '#3f2a52', '#1f3a52'],
  };
  C.skinTones = ['#f4d3b4', '#f0c9a4', '#e8b891', '#dcab84', '#cf9a72', '#b07d57', '#8e6142', '#6d4830'];
  C.hairColors = ['#161210', '#2c1d14', '#4a2f1c', '#6b4423', '#a06b35', '#c99a4e', '#e3c98a', '#8a8a8a', '#d8d8d8', '#7c2f2f', '#3f2a52'];
  C.hairStyles = [
    { id: 'short', name: 'Коротке' },
    { id: 'buzz', name: 'Їжачок' },
    { id: 'long', name: 'Довге' },
    { id: 'bun', name: 'Пучок' },
    { id: 'ponytail', name: 'Хвіст' },
    { id: 'curly', name: 'Кучері' },
    { id: 'bald', name: 'Лиса' },
  ];

  C.defaultLook = function () {
    return {
      gender: 'm', height: 1.0, build: 1.0, skin: '#e8b891', hair: 'short', hairColor: '#2c1d14',
      shirt: '#3d6fa8', pants: '#2e3842', shoes: '#1a1e24',
      hat: false, glasses: false, beard: false, apron: false, tie: false,
    };
  };

  function mat(color, rough, metal) {
    return new T.MeshStandardMaterial({ color: new T.Color(color), roughness: rough === undefined ? 0.85 : rough, metalness: metal || 0 });
  }

  C.build = function (lookIn) {
    const look = Object.assign(C.defaultLook(), lookIn || {});
    const g = new T.Group();
    const hm = U.clamp(look.height || 1, 0.88, 1.12);
    const bd = U.clamp(look.build || 1, 0.82, 1.3);
    const skinMat = mat(look.skin, 0.72);
    const shirtMat = mat(look.shirt, 0.9);
    const pantsMat = mat(look.pants, 0.92);
    const shoeMat = mat(look.shoes, 0.55);
    const hairMat = mat(look.hairColor, 0.9);

    const hipY = 0.92 * hm;
    const legs = new T.Group();
    legs.position.y = hipY;
    g.add(legs);

    const legParts = [];
    for (const s of [-1, 1]) {
      const leg = new T.Group();
      leg.position.set(s * 0.105 * bd, 0, 0);
      const thigh = new T.Mesh(U.capsule(0.078 * bd, 0.34, 9), pantsMat);
      thigh.position.y = -0.22;
      leg.add(thigh);
      const shin = new T.Mesh(U.capsule(0.066 * bd, 0.3, 9), pantsMat);
      shin.position.y = -0.63;
      leg.add(shin);
      const shoe = new T.Mesh(U.roundedBox(0.135 * bd, 0.09, 0.3, 0.045, 0.02), shoeMat);
      shoe.position.set(0, -0.85, 0.035);
      leg.add(shoe);
      leg.userData.side = s;
      legs.add(leg);
      legParts.push(leg);
    }

    const torso = new T.Group();
    torso.position.y = hipY;
    g.add(torso);
    const chest = new T.Mesh(U.roundedBox(0.42 * bd, 0.6, 0.25 * bd, 0.11, 0.04), shirtMat);
    chest.position.y = 0.33;
    torso.add(chest);
    /* плечі */
    const shoulders = new T.Mesh(U.roundedBox(0.47 * bd, 0.14, 0.23 * bd, 0.07, 0.03), shirtMat);
    shoulders.position.y = 0.6;
    torso.add(shoulders);
    /* таз */
    const hips = new T.Mesh(U.roundedBox(0.36 * bd, 0.2, 0.24 * bd, 0.09, 0.03), pantsMat);
    hips.position.y = 0.02;
    torso.add(hips);
    if (look.apron) {
      const apron = new T.Mesh(U.roundedBox(0.36 * bd, 0.7, 0.03, 0.03, 0.01), mat(0xf5f2e9, 0.95));
      apron.position.set(0, 0.22, 0.15 * bd);
      torso.add(apron);
    }
    if (look.tie) {
      const tie = new T.Mesh(U.roundedBox(0.07, 0.34, 0.02, 0.02, 0.01), mat(0x8f2230, 0.7));
      tie.position.set(0, 0.46, 0.145 * bd);
      torso.add(tie);
    }
    /* шия */
    const neck = new T.Mesh(U.cyl(0.055, 0.06, 0.1, 10), skinMat);
    neck.position.y = 0.7;
    torso.add(neck);

    const head = new T.Group();
    head.position.y = 0.8;
    torso.add(head);
    const skull = new T.Mesh(U.sphere(0.115, 16), skinMat);
    skull.scale.set(0.94, 1.1, 0.98);
    head.add(skull);
    const jaw = new T.Mesh(U.roundedBox(0.14, 0.09, 0.14, 0.05, 0.02), skinMat);
    jaw.position.set(0, -0.065, 0.012);
    head.add(jaw);
    /* очі */
    const eyeMat = mat(0x20262c, 0.4);
    for (const s of [-1, 1]) {
      const eye = new T.Mesh(U.sphere(0.017, 8), eyeMat);
      eye.position.set(s * 0.042, 0.012, 0.104);
      head.add(eye);
      const brow = new T.Mesh(U.roundedBox(0.045, 0.012, 0.014, 0.006, 0.004), hairMat);
      brow.position.set(s * 0.042, 0.048, 0.104);
      head.add(brow);
    }
    const nose = new T.Mesh(U.capsule(0.017, 0.03, 7), skinMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, -0.015, 0.108);
    head.add(nose);
    if (look.beard) {
      const beard = new T.Mesh(U.roundedBox(0.16, 0.09, 0.13, 0.05, 0.02), hairMat);
      beard.position.set(0, -0.075, 0.026);
      head.add(beard);
    }
    if (look.glasses) {
      const gm = mat(0x1b2026, 0.3, 0.4);
      for (const s of [-1, 1]) {
        const lens = new T.Mesh(new T.TorusGeometry(0.032, 0.006, 6, 14), gm);
        lens.position.set(s * 0.045, 0.012, 0.108);
        head.add(lens);
        const glass = new T.Mesh(new T.CircleGeometry(0.03, 12), new T.MeshStandardMaterial({ color: 0xbcd8e6, transparent: true, opacity: 0.28, roughness: 0.1 }));
        glass.position.set(s * 0.045, 0.012, 0.107);
        head.add(glass);
      }
      const bridge = new T.Mesh(U.roundedBox(0.028, 0.008, 0.01, 0.004, 0.002), gm);
      bridge.position.set(0, 0.014, 0.11);
      head.add(bridge);
    }

    /* волосся */
    const hStyle = look.hair;
    if (hStyle !== 'bald') {
      const cap = new T.Mesh(new T.SphereGeometry(0.123, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.46), hairMat);
      cap.scale.set(0.99, 1.06, 1.02);
      cap.position.set(0, 0.018, -0.006);
      head.add(cap);
      if (hStyle === 'buzz') {
        cap.scale.set(0.985, 0.72, 1.0);
        cap.position.set(0, 0.012, -0.004);
      } else if (hStyle === 'long') {
        for (const s of [-1, 1]) {
          const side = new T.Mesh(U.roundedBox(0.05, 0.34, 0.11, 0.03, 0.015), hairMat);
          side.position.set(s * 0.1, -0.12, 0.0);
          head.add(side);
        }
        const back = new T.Mesh(U.roundedBox(0.2, 0.3, 0.06, 0.05, 0.02), hairMat);
        back.position.set(0, -0.1, -0.1);
        head.add(back);
        const fringe = new T.Mesh(U.roundedBox(0.22, 0.06, 0.04, 0.02, 0.01), hairMat);
        fringe.position.set(0, 0.075, 0.1);
        head.add(fringe);
      } else if (hStyle === 'bun') {
        const bun = new T.Mesh(U.sphere(0.07, 10), hairMat);
        bun.position.set(0, 0.13, -0.06);
        head.add(bun);
      } else if (hStyle === 'ponytail') {
        const tail = new T.Mesh(U.capsule(0.038, 0.26, 9), hairMat);
        tail.position.set(0, -0.04, -0.16);
        tail.rotation.x = 0.4;
        head.add(tail);
      } else if (hStyle === 'curly') {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2;
          const cube = new T.Mesh(U.sphere(0.045, 8), hairMat);
          cube.position.set(Math.cos(a) * 0.1, 0.06 + Math.sin(i * 2.1) * 0.04, Math.sin(a) * 0.1);
          head.add(cube);
        }
      }
    }
    if (look.hat) {
      const capMat = mat(0x232a33, 0.85);
      const dome = new T.Mesh(new T.SphereGeometry(0.125, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat);
      dome.position.y = 0.035;
      head.add(dome);
      const brim = new T.Mesh(U.roundedBox(0.2, 0.018, 0.14, 0.05, 0.01), capMat);
      brim.position.set(0, 0.035, 0.14);
      head.add(brim);
    }

    /* руки */
    const arms = [];
    for (const s of [-1, 1]) {
      const arm = new T.Group();
      arm.position.set(s * 0.255 * bd, 0.6, 0);
      const sleeve = new T.Mesh(U.roundedBox(0.12 * bd, 0.2, 0.16 * bd, 0.05, 0.02), shirtMat);
      sleeve.position.y = -0.06;
      arm.add(sleeve);
      const upper = new T.Mesh(U.capsule(0.05 * bd, 0.28, 9), skinMat);
      upper.position.y = -0.24;
      arm.add(upper);
      const hand = new T.Mesh(U.sphere(0.055, 10), skinMat);
      hand.position.y = -0.44;
      hand.scale.set(1, 1.2, 0.7);
      arm.add(hand);
      arm.userData.side = s;
      torso.add(arm);
      arms.push(arm);
    }

    g.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });

    const model = {
      root: g,
      legs,
      torso,
      head,
      arms,
      legParts,
      look,
      phase: 0,
      cooldown: 0,
    };
    g.userData.model = model;
    return model;
  };

  C.animate = function (model, dt, speed, sitting) {
    if (!model) return;
    const amp = U.clamp(speed / 4.2, 0, 1.15);
    model.phase += dt * (3.2 + speed * 1.75);
    const p = model.phase;
    if (sitting) {
      model.legParts[0].rotation.x = -1.35;
      model.legParts[1].rotation.x = -1.35;
      model.arms[0].rotation.x = -0.4;
      model.arms[1].rotation.x = -0.4;
      model.root.position.y += 0;
      return;
    }
    const sw = Math.sin(p) * 0.62 * amp;
    model.legParts[0].rotation.x = sw;
    model.legParts[1].rotation.x = -sw;
    model.arms[0].rotation.x = -sw * 0.8;
    model.arms[1].rotation.x = sw * 0.8;
    model.arms[0].rotation.z = 0.08 + amp * 0.05;
    model.arms[1].rotation.z = -0.08 - amp * 0.05;
    model.torso.position.y = model.torso.position.y; // базовий
    model.root.children[0].position.y = model.look ? 0.92 * model.look.height : 0.92;
    /* погойдування */
    model.torso.rotation.x = amp * 0.06;
    model.head.rotation.x = -amp * 0.03;
    model.head.rotation.y = Math.sin(p * 0.3) * 0.05;
  };

  C.randomLook = function () {
    return {
      gender: Math.random() < 0.5 ? 'm' : 'f',
      height: 0.94 + Math.random() * 0.12,
      build: 0.88 + Math.random() * 0.28,
      skin: U.pick(C.skinTones),
      hair: U.pick(['short', 'short', 'buzz', 'long', 'bun', 'ponytail', 'curly', 'bald']),
      hairColor: U.pick(C.hairColors),
      shirt: U.pick(['#3d6fa8', '#a8433d', '#4d8c5f', '#c9a227', '#6b5b8c', '#2f3a45', '#e0e0e0', '#c96a2f', '#8a4f6d', '#3f7f8f']),
      pants: U.pick(['#2e3842', '#3b3b3b', '#54606b', '#4a3f35', '#1f2933', '#6a6257']),
      shoes: U.pick(['#1a1e24', '#2b2b2b', '#4a3a2a', '#e8e4dc']),
      hat: Math.random() < 0.15,
      glasses: Math.random() < 0.12,
      beard: Math.random() < 0.25,
    };
  };

  window.Character = C;
})();
