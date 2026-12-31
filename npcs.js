/* The eleven successors (plus one elder) and the ambient villagers.
   Placeholder figures: a coloured body, a head, a name label. Each has a work spot,
   a focus they face while working, and a simple wander-and-pause routine.
   Everything about them comes from data/characters.js so names can change freely. */
(function (K) {
  var THREE = window.THREE;
  K.npcs = {};
  K.villagers = [];

  function label(text, sub) {
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 72;
    var c = cv.getContext('2d');
    c.fillStyle = 'rgba(20,16,12,0.62)'; c.fillRect(0, 0, 256, 72);
    c.fillStyle = '#f4ead6'; c.font = 'bold 30px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(text, 128, 34);
    c.fillStyle = '#d7c59f'; c.font = '20px system-ui, sans-serif'; c.fillText(sub || '', 128, 60);
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false }));
    sp.scale.set(1.9, 0.53, 1); sp.position.y = 2.75; sp.renderOrder = 10;
    return sp;
  }

  var glowMat = new THREE.MeshBasicMaterial({ color: 0x5fe0c8 });
  var goldMat = new THREE.MeshBasicMaterial({ color: 0xf0c060 });
  var matCache = {};
  var toonGrad = (function () {
    var d = new Uint8Array([70, 70, 70, 255, 140, 140, 140, 255, 205, 205, 205, 255, 255, 255, 255, 255]);
    var t = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
  })();
  var outlineMat = new THREE.MeshBasicMaterial({ color: 0x1c120d, side: THREE.BackSide });
  function lam(hex) { if (!matCache[hex]) matCache[hex] = new THREE.MeshToonMaterial({ color: hex, gradientMap: toonGrad }); return matCache[hex]; }

  function add(g, geo, m, x, y, z, o) {
    var me = new THREE.Mesh(geo, m); me.position.set(x, y, z);
    if (o && o.rot) me.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    if (o && o.sc) me.scale.set(o.sc[0], o.sc[1], o.sc[2]);
    me.castShadow = !(o && o.noshadow);
    if (!(o && o.noshadow) && !(o && o.noline)) { var ol = new THREE.Mesh(geo, outlineMat); ol.scale.setScalar(1.09); me.add(ol); }
    g.add(me); return me;
  }

  /* A stylised person: tapered robe, wrapped torso, swinging arms and legs, a real face
     (eyes, brows, nose, mouth), hair or headwear, a glowing inlay sash, and a prop that
     says what they do. Everything is a primitive. Facing is -z. */
  function figure(color, scale, look) {
    look = look || {};
    var g = new THREE.Group(), body = new THREE.Group();
    g.add(body);
    var col = new THREE.Color(color).getHex();
    var skin = lam(new THREE.Color(look.skin || '#5b3d2e').getHex());
    var accent = lam(new THREE.Color(look.accent || '#6b5a4a').getHex());
    var hairM = lam(new THREE.Color(look.hairColor || '#1a1210').getHex());
    var robe = lam(col), dark = lam(new THREE.Color(col).multiplyScalar(0.62).getHex());
    // legs (pivot at hip)
    var legs = [];
    [-0.11, 0.11].forEach(function (x) {
      var p = new THREE.Group(); p.position.set(x, 0.62, 0);
      add(p, new THREE.CylinderGeometry(0.085, 0.075, 0.62, 8), skin, 0, -0.31, 0);
      add(p, new THREE.SphereGeometry(0.1, 8, 6), dark, 0, -0.6, -0.04, { sc: [1, 0.6, 1.5] });
      body.add(p); legs.push(p);
    });
    // robe skirt, torso, shoulders
    add(body, new THREE.CylinderGeometry(0.2, 0.36, 0.78, 12), robe, 0, 0.82, 0);
    add(body, new THREE.CylinderGeometry(0.2, 0.2, 0.46, 12), robe, 0, 1.28, 0, { sc: [1.1, 1, 0.78] });
    add(body, new THREE.CylinderGeometry(0.205, 0.205, 0.09, 12), accent, 0, 0.96, 0, { sc: [1.14, 1, 0.9] });   // belt
    // hem band and a glowing inlay strip across the chest ("ancient intelligence")
    add(body, new THREE.CylinderGeometry(0.352, 0.362, 0.06, 14), accent, 0, 0.47, 0, { noshadow: true });
    add(body, new THREE.BoxGeometry(0.05, 0.5, 0.02), glowMat, -0.06, 1.28, -0.175, { rot: [0, 0, 0.5], noshadow: true });
    add(body, new THREE.BoxGeometry(0.2, 0.025, 0.02), goldMat, 0.04, 1.4, -0.17, { noshadow: true });
    // neck and head
    add(body, new THREE.CylinderGeometry(0.07, 0.08, 0.1, 8), skin, 0, 1.55, 0);
    var head = new THREE.Group(); head.position.set(0, 1.78, 0); head.scale.setScalar(1.45); body.add(head);
    add(head, new THREE.SphereGeometry(0.17, 14, 12), skin, 0, 0, 0, { sc: [0.92, 1.1, 0.95] });
    add(head, new THREE.SphereGeometry(0.035, 6, 6), skin, -0.165, -0.01, 0.0);       // ears
    add(head, new THREE.SphereGeometry(0.035, 6, 6), skin, 0.165, -0.01, 0.0);
    var eyeM = new THREE.MeshBasicMaterial({ color: 0x120c0a }), whiteM = new THREE.MeshBasicMaterial({ color: 0xf3ead8 });
    [-0.065, 0.065].forEach(function (x) {
      add(head, new THREE.SphereGeometry(0.043, 10, 8), whiteM, x * 1.05, 0.02, -0.14, { sc: [1, 1.2, 0.5], noshadow: true });
      add(head, new THREE.SphereGeometry(0.027, 8, 8), eyeM, x * 1.05, 0.015, -0.153, { sc: [1, 1.2, 0.6], noshadow: true });
      add(head, new THREE.SphereGeometry(0.01, 5, 5), whiteM, x * 1.05 + 0.01, 0.03, -0.17, { noshadow: true });
      add(head, new THREE.BoxGeometry(0.08, 0.018, 0.02), hairM, x * 1.05, 0.095, -0.145, { rot: [0, 0, x < 0 ? 0.12 : -0.12], noshadow: true });
    });
    add(head, new THREE.ConeGeometry(0.026, 0.07, 6), skin, 0, -0.025, -0.158, { rot: [-1.2, 0, 0], noshadow: true });
    add(head, new THREE.TorusGeometry(0.04, 0.009, 5, 10, 3.0), lam(0x3a1f18), 0, -0.065, -0.15, { rot: [0, 0, Math.PI + 0.07], noshadow: true });
    [-0.1, 0.1].forEach(function (cx) { add(head, new THREE.SphereGeometry(0.03, 6, 5), new THREE.MeshBasicMaterial({ color: 0xd9735a, transparent: true, opacity: 0.35 }), cx, -0.04, -0.135, { sc: [1, 0.7, 0.4], noshadow: true }); });
    // hair / headwear
    var hs = look.hair || 'none';
    if (hs === 'wrap') {
      add(head, new THREE.SphereGeometry(0.19, 12, 8, 0, 6.3, 0, 1.45), accent, 0, 0.035, 0.01, { sc: [1, 1.0, 1.05] });
      add(head, new THREE.CylinderGeometry(0.09, 0.15, 0.2, 10), accent, 0, 0.23, 0.02);
      add(head, new THREE.SphereGeometry(0.07, 8, 6), accent, 0, 0.35, 0.02);
    } else if (hs === 'crown') {
      add(head, new THREE.SphereGeometry(0.235, 12, 10), hairM, 0, 0.1, 0.06, { sc: [1, 0.92, 0.95] });
    } else if (hs === 'braids') {
      add(head, new THREE.SphereGeometry(0.19, 12, 8, 0, 6.3, 0, 1.45), hairM, 0, 0.035, 0.015);
      [-0.15, -0.09, -0.03, 0.03, 0.09, 0.15].forEach(function (x, i) {
        add(head, new THREE.CylinderGeometry(0.014, 0.01, 0.42, 5), hairM, x, -0.16, 0.08 + Math.abs(x) * 0.2, { rot: [0.08, 0, x * -0.25] });
        add(head, new THREE.SphereGeometry(0.02, 5, 5), i % 2 ? goldMat : accent, x * 1.05, -0.36, 0.09 + Math.abs(x) * 0.2, { noshadow: true });
      });
    } else if (hs === 'leaf') {
      add(head, new THREE.SphereGeometry(0.19, 12, 8, 0, 6.3, 0, 1.45), hairM, 0, 0.035, 0.015);
      for (var i = 0; i < 7; i++) {
        var a = -1.1 + i * 0.37;
        add(head, new THREE.ConeGeometry(0.035, 0.2, 5), accent, Math.sin(a) * 0.16, 0.2 + Math.cos(a) * 0.04, 0.02, { rot: [0, 0, -a * 0.9] });
      }
    } else if (hs === 'cap') {
      add(head, new THREE.CylinderGeometry(0.175, 0.185, 0.1, 12), lam(0xeef1ea), 0, 0.14, 0);
      add(head, new THREE.BoxGeometry(0.05, 0.05, 0.02), glowMat, 0, 0.14, -0.18, { noshadow: true });
    } else if (hs === 'tall') {
      add(head, new THREE.SphereGeometry(0.19, 12, 8, 0, 6.3, 0, 1.45), hairM, 0, 0.035, 0.015);
      add(head, new THREE.CylinderGeometry(0.1, 0.14, 0.34, 10), accent, 0, 0.3, 0.02);
      add(head, new THREE.TorusGeometry(0.115, 0.018, 6, 14), goldMat, 0, 0.2, 0.02, { rot: [Math.PI / 2, 0, 0], noshadow: true });
    } else if (hs === 'bald') {
      add(head, new THREE.TorusGeometry(0.17, 0.016, 6, 16), goldMat, 0, 0.1, 0, { rot: [Math.PI / 2, 0, 0], noshadow: true });
    } else if (hs === 'elder') {
      add(head, new THREE.SphereGeometry(0.19, 12, 8, 0, 6.3, 0, 1.3), hairM, 0, 0.03, 0.03);
      add(head, new THREE.ConeGeometry(0.07, 0.2, 7), hairM, 0, -0.17, -0.1, { rot: [0.2, 0, 0] });         // beard
    }
    // arms (pivot at shoulder)
    var arms = [];
    [-1, 1].forEach(function (sgn) {
      var p = new THREE.Group(); p.position.set(sgn * 0.27, 1.46, 0);
      add(p, new THREE.CylinderGeometry(0.075, 0.065, 0.5, 8), robe, 0, -0.24, 0);
      add(p, new THREE.SphereGeometry(0.075, 8, 7), skin, 0, -0.53, 0);
      add(p, new THREE.CylinderGeometry(0.065, 0.065, 0.05, 8), accent, 0, -0.38, 0, { noshadow: true });
      body.add(p); arms.push(p);
    });
    // prop that says what they do
    var ac = look.acc;
    if (ac === 'staff') { add(body, new THREE.CylinderGeometry(0.02, 0.02, 1.7, 6), lam(0x6b4a2c), 0.38, 0.85, -0.12); add(body, new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0x59b8e8 }), 0.38, 1.72, -0.12); }
    else if (ac === 'coil') { for (var k = 0; k < 5; k++) add(body, new THREE.TorusGeometry(0.13, 0.025, 6, 12), lam(0xc47a3a), 0, 1.12 + k * 0.06, 0.2, { rot: [Math.PI / 2, 0, 0] }); }
    else if (ac === 'tablet') { add(arms[1], new THREE.BoxGeometry(0.2, 0.26, 0.03), lam(0x2a2630), 0, -0.55, -0.12, { rot: [0.3, 0, 0] }); add(arms[1], new THREE.BoxGeometry(0.14, 0.02, 0.01), glowMat, 0, -0.52, -0.14, { rot: [0.3, 0, 0], noshadow: true }); }
    else if (ac === 'pouch') { add(body, new THREE.SphereGeometry(0.11, 8, 7), lam(0x8a6a3a), 0.3, 0.9, -0.08, { sc: [1, 1.2, 0.8] }); add(body, new THREE.BoxGeometry(0.03, 0.8, 0.02), lam(0x6b4a2c), 0, 1.2, -0.2, { rot: [0, 0, -0.55], noshadow: true }); }
    else if (ac === 'satchel') { add(body, new THREE.BoxGeometry(0.22, 0.18, 0.1), lam(0xcfd6cf), -0.3, 0.95, -0.06); add(body, new THREE.BoxGeometry(0.07, 0.07, 0.02), lam(0xc23b3b), -0.3, 0.97, -0.12, { noshadow: true }); }
    else if (ac === 'beads') { for (var b = 0; b < 9; b++) { var ba = -0.9 + b * 0.225; add(body, new THREE.SphereGeometry(0.022, 5, 5), b % 2 ? goldMat : glowMat, Math.sin(ba) * 0.17, 1.42 - Math.cos(ba) * 0.1, -0.15, { noshadow: true }); } }
    else if (ac === 'hammer') { add(arms[1], new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), lam(0x6b4a2c), 0, -0.55, -0.1, { rot: [0.5, 0, 0] }); add(arms[1], new THREE.BoxGeometry(0.16, 0.1, 0.1), lam(0x4a4f56), 0, -0.76, -0.22); for (var sh = -1; sh <= 1; sh += 2) add(body, new THREE.SphereGeometry(0.13, 8, 6), lam(0x4a4f56), sh * 0.28, 1.5, 0, { sc: [1, 0.6, 1] }); }
    else if (ac === 'compass') { var cp = add(body, new THREE.TorusGeometry(0.17, 0.02, 6, 20), goldMat, 0, 1.3, 0.2, { noshadow: true }); add(body, new THREE.BoxGeometry(0.015, 0.28, 0.015), glowMat, 0, 1.3, 0.2, { rot: [0, 0, 0.5], noshadow: true }); }
    else if (ac === 'antenna') { add(body, new THREE.CylinderGeometry(0.012, 0.012, 0.7, 5), lam(0x2a2a2e), 0.12, 1.95, 0.12); add(body, new THREE.SphereGeometry(0.035, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff5fa0 }), 0.12, 2.3, 0.12); add(body, new THREE.TorusGeometry(0.06, 0.012, 5, 12), glowMat, 0.12, 2.1, 0.12, { rot: [Math.PI / 2, 0, 0], noshadow: true }); }
    else if (ac === 'cloak') { add(body, new THREE.CylinderGeometry(0.25, 0.42, 1.05, 12, 1, true, 0.9, 4.5), lam(0x4b1828), 0, 0.88, 0.06, { sc: [1, 1, 1.0] }); var ck = body.children[body.children.length - 1]; ck.material = new THREE.MeshLambertMaterial({ color: 0x4b1828, side: THREE.DoubleSide }); }
    else if (ac === 'halo') { add(head, new THREE.TorusGeometry(0.22, 0.012, 6, 24), glowMat, 0, 0.36, 0.04, { rot: [Math.PI / 2, 0, 0], noshadow: true }); }
    else if (ac === 'cane') { add(arms[1], new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6), lam(0x6b4a2c), 0.0, -0.9, -0.1); }
    g.scale.setScalar(scale);
    g.userData = { legs: legs, arms: arms, body: body };
    return g;
  }

  // gentle walk / idle limb animation
  function animate(o, now) {
    var u = o.group.userData; if (!u.legs) return;
    var ph = now * 0.009 + o.x * 0.7;
    if (o.moving) {
      var sw = Math.sin(ph) * 0.55;
      u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw;
      u.arms[0].rotation.x = -sw * 0.7; u.arms[1].rotation.x = sw * 0.7;
    } else {
      var br = Math.sin(now * 0.0016 + o.x) * 0.03;
      u.legs[0].rotation.x *= 0.8; u.legs[1].rotation.x *= 0.8;
      u.arms[0].rotation.x = br; u.arms[1].rotation.x = -br;
    }
  }

  function anchorOf(d) {
    if (d.channel) { var x = d.channel[0]; return [x, K.cz(x) + d.channel[1]]; }
    return d.at;
  }

  function makeNpc(d) {
    var a = anchorOf(d);
    var g = figure(d.color, 1, d.look);
    if (!d.isElder) g.add(label(d.name, d.title)); else g.add(label('Elder', ''));
    g.children[g.children.length - 1].visible = false;
    var n = {
      id: d.id, data: d, group: g, ax: a[0], az: a[1], x: a[0], z: a[1], yaw: 0, state: 'work', timer: K.rand(1, 4),
      tx: a[0], tz: a[1], moving: false, label: g.children[g.children.length - 1], talkUntil: 0, reactUntil: 0
    };
    if (d.focusChannel) n.focus = [a[0], K.cz(a[0])]; else n.focus = d.focus || [a[0], a[1] + 1];
    g.position.set(n.x, K.height(n.x, n.z), n.z);
    K.scene.add(g);
    K.npcs[d.id] = n;
    return n;
  }

  function villager(i) {
    var palette = [0x8a6e57, 0x7a7d5e, 0x9a7656, 0x6e6a58, 0x8c6a62, 0x6f7a70, 0x9b8460, 0x7d6150];
    var hairs = ['wrap', 'braids', 'crown', 'tall', 'bald', 'cap'], skins = ['#6b4430', '#4a2e22', '#7a5238', '#5a3a28', '#8a5e42', '#3f261c'], accs = ['#8a5a2a', '#4a6a5a', '#7a3a3a', '#5a5a7a', '#a08a4a', '#3a6a7a'];
    var g = figure(palette[i % palette.length], 0.95 + (i % 3) * 0.04, { skin: skins[i % 6], hair: hairs[(i * 5) % 6], hairColor: '#1a1210', accent: accs[(i * 3) % 6], acc: i % 3 === 0 ? 'pouch' : null });
    var can = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.14), new THREE.MeshLambertMaterial({ color: 0xe0b020 }));
    can.position.set(0.38, 0.55, 0.05); g.userData.body.add(can);
    var homes = [[-18, 12.5], [-1, 13.5], [14, 13.5], [30, 15.5], [46, 14.5], [-38, 6.5], [-30, -9.5], [6.5, -9.5]];
    var h = homes[i % homes.length];
    var v = { group: g, x: h[0], z: h[1], home: h, yaw: 0, state: 'atHome', timer: K.rand(1, 6), tx: h[0], tz: h[1], speed: 1.15 + (i % 3) * 0.1, reactUntil: 0, moving: false };
    g.position.set(v.x, K.height(v.x, v.z), v.z); K.scene.add(g);
    K.villagers.push(v);
  }

  K.buildNpcs = function () {
    K.DATA.characters.forEach(makeNpc);
    for (var i = 0; i < 8; i++) villager(i);
  };

  function moveToward(o, tx, tz, speed, dt) {
    var dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz);
    if (d < 0.15) return true;
    var st = Math.min(d, speed * dt);
    var nx = o.x + dx / d * st, nz = o.z + dz / d * st;
    if (!K.blocked(nx, nz, 0.3)) { o.x = nx; o.z = nz; }
    else {                                   // slide around thin obstacles
      if (!K.blocked(nx, o.z, 0.3)) o.x = nx; else if (!K.blocked(o.x, nz, 0.3)) o.z = nz;
    }
    o.yaw = K.angleLerp(o.yaw, Math.atan2(-dx, -dz), 0.12);
    o.moving = true;
    return false;
  }

  function faceToward(o, tx, tz) {
    o.yaw = K.angleLerp(o.yaw, Math.atan2(-(tx - o.x), -(tz - o.z)), 0.08);
  }

  function pickSpot(n) {
    for (var k = 0; k < 8; k++) {
      var a = Math.random() * Math.PI * 2, r = Math.random() * n.data.radius;
      var x = n.ax + Math.cos(a) * r, z = n.az + Math.sin(a) * r;
      if (!K.blocked(x, z, 0.5)) return [x, z];
    }
    return [n.ax, n.az];
  }

  function placeOn(o) {
    var y = K.height(o.x, o.z);
    var bob = o.moving ? Math.abs(Math.sin(performance.now() * 0.008 + o.x)) * 0.05 : Math.sin(performance.now() * 0.002 + o.x) * 0.008;
    o.group.position.set(o.x, y + bob, o.z);
    o.group.rotation.y = o.yaw;
    animate(o, performance.now());
  }

  K.updateNpcs = function (dt, now) {
    var P = K.player;
    var changing = K.S.changeDone;
    K.DATA.characters.forEach(function (d) {
      var n = K.npcs[d.id];
      n.moving = false;
      if (now < n.talkUntil) { faceToward(n, P.x, P.z); }
      else if (now < n.reactUntil) { faceToward(n, n.x, K.cz(n.x)); }
      else if (n.state === 'work') {
        faceToward(n, n.focus[0], n.focus[1]);
        n.timer -= dt;
        if (n.timer <= 0 && d.radius > 0.3) { var s = pickSpot(n); n.tx = s[0]; n.tz = s[1]; n.state = 'walk'; }
        else if (n.timer <= 0) n.timer = K.rand(4, 8);
      } else {
        if (moveToward(n, n.tx, n.tz, 1.0, dt)) { n.state = 'work'; n.timer = K.rand(4, 9); }
      }
      placeOn(n);
      var pdist = Math.hypot(n.x - P.x, n.z - P.z);
      n.label.visible = pdist < 16 && pdist > 3.6;
    });
    K.villagers.forEach(function (v) {
      v.moving = false;
      if (now < v.reactUntil) { faceToward(v, v.x, K.cz(v.x)); placeOn(v); return; }
      v.timer -= dt;
      if (v.state === 'atHome' && v.timer <= 0) {
        if (K.S.changeDone) { v.tx = K.rand(-8, 24); v.tz = K.cz(v.tx) + (Math.random() < 0.5 ? -2.6 : 2.6); v.state = 'toChannel'; }
        else { v.tx = -8 + K.rand(-2.2, 2.2); v.tz = 9.6 + K.rand(-0.8, 0.5); v.state = 'toWell'; }
      } else if (v.state === 'toWell' || v.state === 'toChannel') {
        if (moveToward(v, v.tx, v.tz, v.speed, dt)) { v.state = v.state === 'toWell' ? 'atWell' : 'atChannel'; v.timer = K.S.wellOutput < 0.3 && v.state === 'atWell' ? K.rand(10, 18) : K.rand(6, 12); }
      } else if (v.state === 'atWell' && v.timer <= 0) { v.tx = v.home[0]; v.tz = v.home[1]; v.state = 'toHome'; }
      else if (v.state === 'toHome') {
        if (moveToward(v, v.tx, v.tz, v.speed, dt)) { v.state = 'atHome'; v.timer = K.rand(4, 10); }
      } else if (v.state === 'atChannel' && v.timer <= 0) {
        v.tx = K.rand(-8, 24); v.tz = K.cz(v.tx) + (Math.random() < 0.5 ? -2.6 : 2.6); v.state = 'toChannel';
      }
      if (v.state === 'atWell') faceToward(v, -8, 15);
      if (v.state === 'atChannel') faceToward(v, v.x, K.cz(v.x));
      placeOn(v);
    });
  };

  // the whole settlement stops and looks at the water
  K.settlementReacts = function (now) {
    K.DATA.characters.forEach(function (d) { K.npcs[d.id].reactUntil = now + 7000 + Math.random() * 2500; });
    K.villagers.forEach(function (v, i) { v.reactUntil = now + 5000 + Math.random() * 3000; });
  };
})(window.KESA);
