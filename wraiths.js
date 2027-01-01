/* Night enemies: dust wraiths. Cartoon spirits of dust and dark. No blood. They come at night, keep away from the lamps of the plaza,
   and fade at dawn. The player strikes with F, a mouse click, or the STRIKE button (fists, or a staff from Bokang). */
(function (K) {
  var THREE = window.THREE, W = K.Wraiths = { list: [], cd: 0, kills: 0 }, S;
  var PLAZA = { x: 0, z: -6, r: 15 };
  var bodyMat = new THREE.MeshLambertMaterial({ color: 0x4a3a7a, emissive: 0x2a1a55, transparent: true, opacity: 0.9 });
  var glow = new THREE.MeshBasicMaterial({ color: 0xff8a3a });

  function make() {
    var g = new THREE.Group(), pts = [];
    for (var i = 0; i <= 8; i++) pts.push(new THREE.Vector2(0.15 + Math.sin(i / 8 * 3.1) * 0.62, i * 0.2));
    var body = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), bodyMat.clone()); body.position.y = -0.4; g.add(body);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), body.material); head.position.y = 1.35; head.scale.set(1, 1.1, 1); g.add(head);
    [-1, 1].forEach(function (s) { var e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), glow); e.position.set(s * 0.17, 1.42, -0.38); g.add(e); });
    for (var a = 0; a < 2; a++) { var arm = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.9, 6), body.material); arm.position.set(a ? 0.6 : -0.6, 0.6, -0.2); arm.rotation.x = -1.2; arm.rotation.z = a ? -0.6 : 0.6; g.add(arm); }
    g.userData.body = body; return g;
  }
  function trySpawn() { for (var i = 0; i < 12; i++) if (spawn()) return; }
  function spawn() {
    var P = K.player, a = Math.random() * 6.28, d = 34 + Math.random() * 22, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d;
    if (x < K.bounds.x0 + 4 || x > K.bounds.x1 - 4 || z < K.bounds.z0 + 4 || z > K.bounds.z1 - 4) return false;
    if (K.dist(x, z, PLAZA.x, PLAZA.z) < PLAZA.r + 6) return false;
    var ok = true; K.households.forEach(function (h) { if (h.served && K.dist(x, z, h.x, h.z) < 16) ok = false; else if (K.dist(x, z, h.x, h.z) < 9) ok = false; }); if (!ok) return false;
    var g = make(); g.position.set(x, K.height(x, z) + 1.1, z); K.scene.add(g);
    W.list.push({ g: g, x: x, z: z, hp: 30 + 5 * K.Stats.lv, state: 'hunt', cd: 0, fade: 0, dead: false, flash: 0, ph: Math.random() * 6 });
    return true;
  }
  function remove(w) { K.scene.remove(w.g); w.g.traverse(function (o) { if (o.material && o.material !== glow) o.material.dispose && o.material.dispose(); }); }

  W.strike = function () {
    S = K.S; if (!K.started || K.paused || K.invOpen || S.busy || K.Dialog.active || K.QTE.active || K.Stats.down || W.cd > 0) return;
    var St = K.Stats; if (St.ep < 4) { K.HUD.toast('Too tired to swing. Rest a moment.', 1400); return; }
    St.spend(4); W.cd = 0.45; K.Audio.thud && K.Audio.thud();
    var P = K.player, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), dmg = S.staff ? 16 + 2 * St.lv + (S.staffBound ? 8 : 0) : 7 + St.lv;
    W.swing = 0.25; var hit = false;
    W.list.forEach(function (w) {
      if (w.dead) return; var dx = w.x - P.x, dz = w.z - P.z, d = Math.hypot(dx, dz);
      if (d > 2.7 || (d > 0.8 && (dx * fx + dz * fz) / d < 0.15)) return;
      hit = true; w.hp -= dmg; w.flash = 0.18; w.x += dx / Math.max(d, 0.1) * 1.4; w.z += dz / Math.max(d, 0.1) * 1.4;
      if (w.hp <= 0) kill(w);
    });
    if (hit) K.Log.event('strike_hit');
  };
  function kill(w) {
    w.dead = true; w.fade = 1; W.kills++; S.kills = (S.kills || 0) + 1;
    var m = 5 + Math.floor(Math.random() * 8); K.Economy.earn(m, 'dust wraith'); K.Stats.once('first_wraith', 30); K.Stats.award(25); K.Log.event('wraith_down');
  }

  W.update = function (dt) {
    S = K.S; var P = K.player, St = K.Stats, night = K.Sky.night;
    if (W.cd > 0) W.cd -= dt;
    var cap = night > 0.55 ? Math.min(5, 2 + Math.floor(St.lv / 2)) : 0;
    W.spawnT = (W.spawnT || 0) - dt;
    if (cap && S.waterClean !== undefined && S.knowledge && W.list.filter(function (w) { return !w.dead; }).length < cap && W.spawnT <= 0) { W.spawnT = 3 + Math.random() * 3; trySpawn(); }
    var day = night < 0.15;
    for (var i = W.list.length - 1; i >= 0; i--) {
      var w = W.list[i];
      if (day && !w.dead) { w.dead = true; w.fade = 1; w.quiet = true; }
      if (w.dead) { w.fade -= dt * 1.6; w.g.scale.setScalar(Math.max(0.01, w.fade)); w.g.position.y += dt * 1.5; if (w.fade <= 0) { remove(w); W.list.splice(i, 1); } continue; }
      var dx = P.x - w.x, dz = P.z - w.z, d = Math.hypot(dx, dz), sp = 0;
      var toPlaza = K.dist(w.x, w.z, PLAZA.x, PLAZA.z);
      if (toPlaza < PLAZA.r) { var px = w.x - PLAZA.x, pz = w.z - PLAZA.z, pl = Math.hypot(px, pz) || 1; w.x += px / pl * 5 * dt; w.z += pz / pl * 5 * dt; sp = 0; }
      else if (d < 32 && !St.down) sp = d > 1.5 ? 3.1 + 0.15 * St.lv : 0;
      else if (d > 90) { w.dead = true; w.fade = 0.01; }
      if (sp && toPlaza >= PLAZA.r) { var nx = w.x + dx / d * sp * dt, nz = w.z + dz / d * sp * dt; if (K.dist(nx, nz, PLAZA.x, PLAZA.z) >= PLAZA.r) { w.x = nx; w.z = nz; } }
      w.cd -= dt;
      if (d < 1.7 && w.cd <= 0 && !St.down && toPlaza >= PLAZA.r) { w.cd = 1.5; St.damage(10, 'a dust wraith'); K.Audio.thud && K.Audio.thud(); }
      w.ph += dt * 3; if (w.flash > 0) w.flash -= dt;
      w.g.position.set(w.x, K.height(w.x, w.z) + 1.0 + Math.sin(w.ph) * 0.18, w.z); w.g.rotation.y = Math.atan2(-dx, -dz) + Math.PI;
      w.g.userData.body.material.color.setHex(w.flash > 0 ? 0xffffff : 0x4a3a7a);
    }
  };

  W.clear = function () { W.list.forEach(remove); W.list.length = 0; };

  W.init = function () {
    document.addEventListener('keydown', function (e) { if (e.key.toLowerCase() === 'f' && !e.repeat) W.strike(); });
    window.addEventListener('mousedown', function (e) { if (e.button === 0 && document.pointerLockElement) W.strike(); });
    var b = document.createElement('div'); b.id = 'btnStrike'; b.textContent = 'STRIKE'; document.body.appendChild(b);
    b.addEventListener('touchstart', function (e) { K.touchMode = true; W.strike(); e.preventDefault(); e.stopPropagation(); }, { passive: false });
    b.addEventListener('mousedown', function (e) { W.strike(); e.stopPropagation(); });
  };
})(window.KESA);
