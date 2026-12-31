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
    sp.scale.set(1.9, 0.53, 1); sp.position.y = 2.2; sp.renderOrder = 10;
    return sp;
  }

  function figure(color, scale) {
    var g = new THREE.Group();
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.27 * scale, 0.32 * scale, 1.25 * scale, 10), new THREE.MeshLambertMaterial({ color: color }));
    body.position.y = 0.68 * scale; body.castShadow = true;
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.2 * scale, 10, 8), new THREE.MeshLambertMaterial({ color: 0x5b3d2e }));
    head.position.y = 1.5 * scale; head.castShadow = true;
    g.add(body); g.add(head);
    return g;
  }

  function anchorOf(d) {
    if (d.channel) { var x = d.channel[0]; return [x, K.cz(x) + d.channel[1]]; }
    return d.at;
  }

  function makeNpc(d) {
    var a = anchorOf(d);
    var g = figure(new THREE.Color(d.color), 1);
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
    var g = figure(palette[i % palette.length], 0.97 + (i % 3) * 0.03);
    var can = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.14), new THREE.MeshLambertMaterial({ color: 0xe0b020 }));
    can.position.set(0.38, 0.55, 0.05); g.add(can);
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
      var near = Math.hypot(n.x - P.x, n.z - P.z) < 16;
      n.label.visible = near;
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
