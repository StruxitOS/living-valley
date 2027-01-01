/* Combat and enemies.
   Player: STRIKE (F / click / STRIKE button) with fists or the ironwood staff; BLOCK (Q / right mouse / BLOCK button, hold) with the shield.
   A block taken within 0.3 s of a hit is a PERFECT block: no damage, and a Rust Guard is stunned.
   Enemies: dust wraith (night), silt crawler, Rust Guard, sludge spitter (the Defence of the Filter). Cartoon creatures, no blood; they fade away. */
(function (K) {
  var THREE = window.THREE, W = K.Wraiths = K.Enemies = { list: [], shots: [], cd: 0, kills: 0, def: { active: false, t: 0, wave: 0 } }, S;
  var C = K.Combat = { blocking: false, blockT: 0, broken: 0, strikeT: 0, speedMul: 1 };
  var PLAZA = { x: 0, z: -6, r: 15 };
  var glow = new THREE.MeshBasicMaterial({ color: 0xff8a3a }), mats = {};
  function lam(c, e) { var k = c + '_' + (e || 0); return mats[k] || (mats[k] = new THREE.MeshLambertMaterial({ color: c, emissive: e || 0 })); }
  function mesh(geo, mat, x, y, z, g, sc) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (sc) m.scale.set(sc[0], sc[1], sc[2]); g.add(m); return m; }

  // ---------- creature models ----------
  // Organic creatures. Shapes are noise-warped spheres and tapered limbs, so nothing reads as a machine.
  function warp(geo, amp, seed) {
    var p = geo.attributes.position, v = new THREE.Vector3();
    for (var i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); var n = Math.sin(v.x * 7.3 + seed) * Math.cos(v.y * 6.1 + seed * 1.7) + Math.sin(v.z * 8.9 + seed * 0.6); var k = 1 + amp * n * 0.5;
      p.setXYZ(i, v.x * k, v.y * k, v.z * k);
    }
    geo.computeVertexNormals(); return geo;
  }
  function blob(r, seg, amp, seed) { return warp(new THREE.SphereGeometry(r, seg || 10, Math.max(6, (seg || 10) - 3)), amp == null ? 0.35 : amp, seed || 1); }
  function tube(r0, r1, len, seg) { return new THREE.CylinderGeometry(r1, r0, len, seg || 6); }
  function claws(parent, n, x, y, z, len, mat, spread) { for (var i = 0; i < n; i++) { var c = mesh(new THREE.ConeGeometry(0.035, len, 4), mat, x + (i - (n - 1) / 2) * (spread || 0.06), y, z, parent); c.rotation.x = Math.PI; } }
  var eyeGlow = new THREE.MeshBasicMaterial({ color: 0xffb040 }), bone = lam(0xd8cdb0), ember = new THREE.MeshBasicMaterial({ color: 0xff5a20 });

  // Dust wraith: a tall starved figure of ash and torn cloth. It drifts above the ground.
  function makeWraith() {
    var g = new THREE.Group(), bm = new THREE.MeshLambertMaterial({ color: 0x57514f, emissive: 0x1a1412, transparent: true, opacity: 0.93 }), cloth = new THREE.MeshLambertMaterial({ color: 0x2c2624, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    var torso = mesh(blob(0.42, 10, 0.3, 2), bm, 0, 1.25, 0, g, [0.75, 1.35, 0.55]);
    var skull = mesh(blob(0.24, 10, 0.18, 5), bm, 0, 2.0, -0.05, g, [0.9, 1.3, 1.0]);
    mesh(new THREE.ConeGeometry(0.12, 0.3, 5), bm, 0, 1.78, -0.2, g).rotation.x = -Math.PI / 2;   // long jaw
    [-1, 1].forEach(function (s) {
      mesh(new THREE.SphereGeometry(0.06, 6, 5), eyeGlow, s * 0.1, 2.03, -0.22, g);
      var arm = new THREE.Group(); arm.position.set(s * 0.32, 1.7, 0); g.add(arm); arm.rotation.z = s * 0.25; arm.rotation.x = -0.5;
      mesh(tube(0.07, 0.045, 0.9, 6), bm, 0, -0.45, 0, arm); mesh(tube(0.045, 0.035, 0.8, 5), bm, 0, -1.2, 0.05, arm).rotation.x = -0.35; claws(arm, 4, 0, -1.65, 0.12, 0.3, bone, 0.05);
      mesh(new THREE.ConeGeometry(0.14, 0.55, 5), bm, s * 0.14, 2.25, 0.02, g).rotation.z = -s * 0.35;   // horns
    });
    // a ragged cloak that trails behind instead of legs
    for (var i = 0; i < 5; i++) { var a = i / 5 * 6.28, r = mesh(new THREE.ConeGeometry(0.16, 1.5 + (i % 2) * 0.5, 4), cloth, Math.cos(a) * 0.26, 0.55, Math.sin(a) * 0.2, g); r.rotation.x = Math.PI + Math.sin(a) * 0.15; r.rotation.z = Math.cos(a) * 0.15; }
    g.userData = { body: torso, mat: bm, base: 0x57514f, lift: 1.0 }; return g;
  }
  // Silt crawler: a six-legged mud beetle with a barbed tail.
  function makeCrawler() {
    var g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x5d4a2c }), shell = lam(0x3a2e1c), legs = [];
    mesh(blob(0.42, 10, 0.25, 3), m, 0, 0.42, 0.15, g, [0.95, 0.6, 1.25]);
    mesh(blob(0.34, 9, 0.3, 6), shell, 0, 0.5, -0.45, g, [0.9, 0.7, 1.0]);
    mesh(blob(0.28, 9, 0.3, 9), shell, 0, 0.44, 0.75, g, [0.9, 0.7, 1.1]);
    mesh(blob(0.22, 8, 0.2, 4), lam(0x2e2416), 0, 0.42, -0.82, g);
    [-1, 1].forEach(function (s) {
      mesh(new THREE.SphereGeometry(0.06, 6, 5), eyeGlow, s * 0.1, 0.5, -0.95, g);
      var mand = mesh(new THREE.ConeGeometry(0.05, 0.38, 5), bone, s * 0.1, 0.32, -1.02, g); mand.rotation.set(-1.3, 0, s * 0.35);
      for (var i = 0; i < 3; i++) {
        var pv = new THREE.Group(); pv.position.set(s * 0.32, 0.5, -0.4 + i * 0.4); g.add(pv);
        mesh(tube(0.05, 0.035, 0.55, 5), m, s * 0.24, -0.02, 0, pv).rotation.z = s * 1.0;
        var lo = mesh(tube(0.035, 0.02, 0.6, 5), shell, s * 0.56, -0.3, 0, pv); lo.rotation.z = -s * 0.25;
        legs.push({ g: pv, ph: i * 2.1 + (s > 0 ? 3.1 : 0), amp: 0.3 });
      }
    });
    var tail = new THREE.Group(); tail.position.set(0, 0.5, 1.0); g.add(tail); tail.rotation.x = -0.9;
    mesh(tube(0.1, 0.05, 0.8, 6), m, 0, 0.3, 0, tail); mesh(new THREE.ConeGeometry(0.07, 0.3, 5), bone, 0, 0.8, 0, tail);
    g.userData = { mat: m, base: 0x5d4a2c, lift: 0, legs: legs }; return g;
  }
  // Ironback brute: a hunched beast with rusted plates grown into its back. Big arms, small head, tusks.
  function makeGuard() {
    var g = new THREE.Group(), skin = new THREE.MeshLambertMaterial({ color: 0x6b4a3a }), rust = lam(0x7a4a2a), dark = lam(0x2e2422), legs = [];
    var torso = mesh(blob(0.7, 12, 0.22, 7), skin, 0, 1.55, 0.05, g, [1.2, 1.05, 0.95]); torso.rotation.x = 0.25;
    mesh(blob(0.36, 10, 0.25, 11), skin, 0, 2.2, -0.45, g, [1.0, 0.9, 1.0]);
    [-1, 1].forEach(function (s) {
      mesh(new THREE.SphereGeometry(0.07, 6, 5), ember, s * 0.14, 2.26, -0.78, g);
      var tusk = mesh(new THREE.ConeGeometry(0.06, 0.4, 5), bone, s * 0.16, 2.0, -0.72, g); tusk.rotation.set(-0.6, 0, s * 0.3);
      var leg = new THREE.Group(); leg.position.set(s * 0.32, 1.0, 0.05); g.add(leg); mesh(tube(0.2, 0.14, 1.0, 7), dark, 0, -0.5, 0, leg); mesh(blob(0.22, 7, 0.2, 2), dark, 0, -1.0, -0.08, leg, [1.0, 0.5, 1.4]); legs.push({ g: leg, ph: s > 0 ? 0 : 3.14, amp: 0.4 });
    });
    for (var i = 0; i < 5; i++) { var pl = mesh(new THREE.ConeGeometry(0.18, 0.6, 4), rust, (i - 2) * 0.28, 2.1 - Math.abs(i - 2) * 0.12, 0.5, g); pl.rotation.x = 0.5; }
    mesh(new THREE.BoxGeometry(1.0, 0.45, 0.2), rust, 0, 1.75, 0.62, g).rotation.x = 0.25;   // a slab of old plate in its back
    var arm = new THREE.Group(); arm.position.set(0.85, 2.0, -0.05); g.add(arm);
    mesh(tube(0.22, 0.16, 1.1, 7), skin, 0, -0.55, 0, arm); mesh(blob(0.24, 8, 0.2, 13), skin, 0, -1.2, 0, arm);
    mesh(tube(0.07, 0.2, 1.4, 6), lam(0x3a2a20), 0, -1.55, -0.1, arm);                        // a wrapped club
    var off = mesh(tube(0.2, 0.14, 1.0, 7), skin, -0.85, 1.4, -0.05, g); off.rotation.z = 0.15; mesh(blob(0.24, 8, 0.2, 17), skin, -0.9, 0.85, -0.05, g);
    g.userData = { mat: skin, base: 0x6b4a3a, arm: arm, lift: 0, legs: legs }; g.scale.setScalar(1.05); return g;
  }
  // Bile toad: a warty toad with a swollen green throat.
  function makeSpitter() {
    var g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x5a6b34 }), belly = lam(0x9a9a55), sac = new THREE.MeshLambertMaterial({ color: 0x9acb4a, emissive: 0x2a4010 }), legs = [];
    mesh(blob(0.6, 11, 0.3, 4), m, 0, 0.55, 0.1, g, [1.15, 0.8, 1.05]);
    mesh(blob(0.4, 9, 0.2, 8), m, 0, 0.62, -0.5, g, [1.15, 0.75, 0.9]);
    mesh(blob(0.3, 8, 0.15, 2), sac, 0, 0.36, -0.7, g, [1.0, 0.8, 0.8]);
    mesh(new THREE.BoxGeometry(0.62, 0.05, 0.04), dark2(), 0, 0.5, -0.86, g);
    for (var w = 0; w < 7; w++) mesh(new THREE.SphereGeometry(0.07, 5, 4), lam(0x3f4c22), Math.sin(w * 2.1) * 0.5, 0.92 - Math.abs(Math.sin(w)) * 0.1, 0.2 + Math.cos(w * 1.7) * 0.3, g);
    [-1, 1].forEach(function (s) {
      mesh(new THREE.SphereGeometry(0.14, 8, 6), lam(0xd0d060), s * 0.24, 0.96, -0.55, g); mesh(new THREE.SphereGeometry(0.06, 6, 5), eyeGlow, s * 0.24, 0.98, -0.66, g);
      var hl = new THREE.Group(); hl.position.set(s * 0.55, 0.45, 0.3); g.add(hl); mesh(blob(0.3, 7, 0.2, 5), m, 0, 0.0, 0.1, hl, [0.6, 0.9, 1.3]); mesh(tube(0.1, 0.06, 0.6, 5), belly, s * 0.12, -0.2, -0.35, hl).rotation.x = 1.1; legs.push({ g: hl, ph: s > 0 ? 0 : 3.14, amp: 0.18 });
    });
    g.userData = { mat: m, base: 0x5a6b34, lift: 0, legs: legs }; return g;
  }
  function dark2() { return lam(0x1e2410); }
  var MAKE = { wraith: makeWraith, crawler: makeCrawler, guard: makeGuard, spitter: makeSpitter,
    raider: function () { return K.Heroes.buildRaider('raider'); }, soldier: function () { return K.Heroes.buildRaider('soldier'); }, marksman: function () { return K.Heroes.buildRaider('marksman'); } };
  var STATS = {
    wraith: function () { return { hp: 30 + 5 * K.Stats.lv, sp: 3.1 + 0.15 * K.Stats.lv, xp: 25, marks: [5, 12] }; },
    crawler: function () { return { hp: 18, sp: 3.5, xp: 10, marks: [2, 5] }; },
    guard: function () { return { hp: 75 + 8 * K.Stats.lv, sp: 2.3, xp: 60, marks: [18, 26] }; },
    spitter: function () { return { hp: 26, sp: 2.4, xp: 20, marks: [6, 10] }; },
    raider: function () { return { hp: 26 + 3 * K.Stats.lv, sp: 3.7, xp: 22, marks: [6, 12] }; },
    soldier: function () { return { hp: 55 + 6 * K.Stats.lv, sp: 3.0, xp: 45, marks: [12, 22] }; },
    marksman: function () { return { hp: 28 + 3 * K.Stats.lv, sp: 2.7, xp: 35, marks: [10, 18] }; }
  };
  var RC = { raider: { reach: 1.9, dmg: 8, cd: 1.0, drain: 2.2, label: 'an ashen raider' }, soldier: { reach: 2.8, dmg: 14, cd: 1.5, drain: 3.2, label: 'an ashen soldier' }, marksman: { reach: 0, dmg: 7, cd: 1.7, drain: 2.0, ranged: true, label: 'an arc bolt' } };

  function add(type, x, z, extra) {
    var g = MAKE[type](), st = STATS[type](); K.scene.add(g);
    var e = { type: type, g: g, x: x, z: z, hp: st.hp, maxhp: st.hp, sp: st.sp, xp: st.xp, mk: st.marks, cd: 0, stun: 0, flash: 0, dead: false, fade: 1, ph: Math.random() * 6, wind: 0, def: !!(extra && extra.def), raid: !!(extra && extra.raid), home: extra && extra.home };
    g.position.set(x, K.height(x, z) + g.userData.lift, z); W.list.push(e); return e;
  }
  W.spawn = function (type, x, z, extra) { return add(type, x, z, extra); };
  function remove(w) { K.scene.remove(w.g); }
  function clampB(x, z) { return [K.clamp(x, K.bounds.x0 + 4, K.bounds.x1 - 4), K.clamp(z, K.bounds.z0 + 4, K.bounds.z1 - 4)]; }

  // ---------- wraiths at night ----------
  function trySpawnWraith() {
    for (var i = 0; i < 12; i++) {
      var P = K.player, a = Math.random() * 6.28, d = 34 + Math.random() * 22, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d;
      if (x < K.bounds.x0 + 4 || x > K.bounds.x1 - 4 || z < K.bounds.z0 + 4 || z > K.bounds.z1 - 4) continue;
      if (K.dist(x, z, PLAZA.x, PLAZA.z) < PLAZA.r + 6) continue;
      var ok = true; K.households.forEach(function (h) { if (h.served && K.dist(x, z, h.x, h.z) < 16) ok = false; else if (K.dist(x, z, h.x, h.z) < 9) ok = false; }); if (!ok) continue;
      add('wraith', x, z); return;
    }
  }

  // ---------- player combat ----------
  C.init = function () {
    K.scene.add(K.camera);
    var cam = K.camera, st = new THREE.Group(), sh = new THREE.Group(), fist = new THREE.Group();
    var wood = lam(0x6a4a2a), rim = lam(0x3a9a90, 0x0a2a28);
    mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.55, 6), wood, 0, 0, 0, st); mesh(new THREE.SphereGeometry(0.06, 7, 6), rim, 0, 0.8, 0, st); mesh(new THREE.TorusGeometry(0.07, 0.015, 5, 10), lam(0xe8c27a), 0, 0.62, 0, st);
    var disc = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 14), lam(0x7a4a2a), 0, 0, 0, sh); disc.rotation.x = Math.PI / 2;
    var ring = mesh(new THREE.TorusGeometry(0.27, 0.025, 5, 16), rim, 0, 0, 0.02, sh); mesh(new THREE.SphereGeometry(0.06, 6, 5), lam(0xd0b070), 0, 0, 0.04, sh);
    mesh(new THREE.SphereGeometry(0.09, 8, 6), lam(0xa8734a), 0, 0, 0, fist);
    C.wpn = {};
    ['knife', 'sword', 'gun'].forEach(function (k) { C.wpn[k] = K.Heroes.weaponMesh(k); });
    var spear = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.9, 6), wood, 0, 0, 0, spear); mesh(new THREE.ConeGeometry(0.055, 0.32, 5), lam(0x9aa0a4), 0, 1.05, 0, spear); C.wpn.spear = spear;
    var ham = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.95, 6), wood, 0, 0, 0, ham); mesh(new THREE.BoxGeometry(0.34, 0.2, 0.2), lam(0x4a4a4e), 0, 0.5, 0, ham); C.wpn.hammer = ham;
    var rifle = K.Heroes.weaponMesh('gun'); rifle.scale.set(1, 1, 1.5); C.wpn.rifle = rifle; C.wpn.pistol = C.wpn.gun;
    Object.keys(C.wpn).forEach(function (k) { C.wpn[k].traverse(function (m) { m.frustumCulled = false; }); C.wpn[k].visible = false; cam.add(C.wpn[k]); });
    [st, sh, fist].forEach(function (o) { o.traverse(function (m) { m.frustumCulled = false; }); o.visible = false; cam.add(o); });
    C.staff = st; C.shield = sh; C.fist = fist;
    // controls
    document.addEventListener('keydown', function (e) { var k = e.key.toLowerCase(); if (k === 'q' && !e.repeat) C.setBlock(true); });
    document.addEventListener('keyup', function (e) { if (e.key.toLowerCase() === 'q') C.setBlock(false); });
    window.addEventListener('mousedown', function (e) { if (e.button === 2 && document.pointerLockElement) C.setBlock(true); });
    window.addEventListener('mouseup', function (e) { if (e.button === 2) C.setBlock(false); });
    window.addEventListener('contextmenu', function (e) { if (K.started) e.preventDefault(); });
    function btn(id, label, on, off) {
      var b = document.createElement('div'); b.id = id; b.textContent = label; document.body.appendChild(b);
      b.addEventListener('touchstart', function (e) { K.touchMode = true; on(); e.preventDefault(); e.stopPropagation(); }, { passive: false });
      ['touchend', 'touchcancel'].forEach(function (n) { b.addEventListener(n, function (e) { if (off) off(); e.preventDefault(); }, { passive: false }); });
      b.addEventListener('mousedown', function (e) { on(); e.stopPropagation(); }); if (off) { b.addEventListener('mouseup', off); b.addEventListener('mouseleave', off); }
      return b;
    }
    btn('btnStrike', 'STRIKE', function () { W.strike(); });
    btn('btnSwap', 'SWAP', function () { W.swap(); });
    document.addEventListener('keydown', function (e) { if (e.key.toLowerCase() === 'r' && !e.repeat && K.started && !K.paused && !K.invOpen) W.swap(); });
    btn('btnBlock', 'BLOCK', function () { C.setBlock(true); }, function () { C.setBlock(false); });
  };
  C.setBlock = function (on) {
    S = K.S;
    if (on) {
      if (!K.started || K.paused || K.invOpen || S.busy || K.Dialog.active || K.QTE.active || K.Stats.down) return;
      if (!S.shield) { if (!C.warned) { C.warned = true; K.HUD.toast('You have no shield yet. Zuri can make one.', 2600); } return; }
      if (C.broken > 0) return;
      if (!C.blocking) { C.blocking = true; C.blockT = 0; K.Log.event('block_start'); }
    } else C.blocking = false;
  };
  // an enemy's hit arrives here. returns damage actually taken (0 when blocked perfectly)
  C.incoming = function (e, dmg, label, fx, fz) {
    var P = K.player, St = K.Stats, S2 = K.S;
    if (C.blocking && S2.shield && St.ep > 0) {
      var ex = (fx !== undefined ? fx : e.x) - P.x, ez = (fz !== undefined ? fz : e.z) - P.z, d = Math.hypot(ex, ez) || 1, fwdx = -Math.sin(P.yaw), fwdz = -Math.cos(P.yaw);
      if ((ex * fwdx + ez * fwdz) / d > -0.2) {
        if (C.blockT < 0.3) { K.HUD.toast('Perfect block!', 900); K.Log.event('perfect_block'); K.Stats.once('perfect_block', 20); if (e && e.type !== undefined) { e.stun = 1.6; e.wind = 0; } C.bump = 0.2; K.Audio.thud && K.Audio.thud(); return 0; }
        St.ep = Math.max(0, St.ep - 6); C.bump = 0.12; K.Log.event('block_hit');
        if (St.ep <= 0) { C.blocking = false; C.broken = 1.8; K.HUD.toast('Your guard breaks. Catch your breath.', 1800); }
        return St.damage(Math.ceil(dmg * 0.25) + K.Stats.df(), label);
      }
    }
    return St.damage(dmg, label);
  };

  // ---------- weapons ----------
  // Bokang's forge sells these. Every melee weapon hits everything in its reach; the arc guns use charges and hit the first enemy you are aiming at.
  W.WEAPONS = {
    fists: { name: 'Fists', cd: 0.45, reach: 2.7, cone: 0.15, dmg: function (l) { return 7 + l; } },
    staff: { name: 'Ironwood staff', cd: 0.45, reach: 2.7, cone: 0.15, dmg: function (l) { return 16 + 2 * l + (S.staffBound ? 8 : 0); } },
    knife: { name: 'Knife', cd: 0.28, reach: 2.1, cone: 0.1, dmg: function (l) { return 10 + 1.5 * l; } },
    sword: { name: 'Sword', cd: 0.5, reach: 2.8, cone: 0.1, dmg: function (l) { return 18 + 2.5 * l; } },
    spear: { name: 'Spear', cd: 0.62, reach: 4.3, cone: 0.55, dmg: function (l) { return 16 + 2 * l; } },
    hammer: { name: 'Forge hammer', cd: 0.95, reach: 2.6, cone: 0.1, stun: 1.4, dmg: function (l) { return 28 + 3 * l; } },
    pistol: { name: 'Arc pistol', cd: 0.55, range: 26, gun: true, dmg: function (l) { return 14 + 2 * l; } },
    rifle: { name: 'Arc rifle', cd: 0.22, range: 34, gun: true, minLv: 5, dmg: function (l) { return 9 + 1.5 * l; } }
  };
  W.owned = function (id) { S = K.S; return id === 'fists' || (id === 'staff' ? !!S.staff : !!(S.weapons && S.weapons[id])); };
  W.current = function () { S = K.S; var id = S.weapon || (S.staff ? 'staff' : 'fists'); return W.owned(id) ? id : (S.staff ? 'staff' : 'fists'); };
  W.equip = function (id) { S = K.S; if (!W.WEAPONS[id] || !W.owned(id)) return false; S.weapon = id; K.HUD.toast(W.WEAPONS[id].name + ' equipped.', 1400); return true; };
  W.swap = function () {
    var order = ['fists', 'staff', 'knife', 'sword', 'spear', 'hammer', 'pistol', 'rifle'].filter(W.owned), i = order.indexOf(W.current());
    if (order.length < 2) { K.HUD.toast('You carry only one weapon. Bokang\u2019s forge sells more.', 1800); return; }
    W.equip(order[(i + 1) % order.length]);
  };
  var tracers = [];
  function tracer(x0, y0, z0, x1, y1, z1) {
    var L = Math.hypot(x1 - x0, y1 - y0, z1 - z0), m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, L), new THREE.MeshBasicMaterial({ color: 0x7fe6ff }));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.lookAt(x1, y1, z1); K.scene.add(m); tracers.push({ m: m, t: 0.09 });
  }
  W.strike = function () {
    S = K.S; if (!K.started || K.paused || K.invOpen || S.busy || K.Dialog.active || K.QTE.active || K.Stats.down || W.cd > 0 || C.blocking) return;
    var St = K.Stats, id = W.current(), wp = W.WEAPONS[id];
    if (wp.gun && (S.charges || 0) <= 0) { K.HUD.toast('Out of arc charges. Buy more at Bokang\u2019s forge.', 1800); W.cd = 0.3; return; }
    W.cd = wp.cd; C.strikeT = wp.gun ? 0.12 : 0.3; K.Audio.thud && K.Audio.thud();
    var P = K.player, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), dmg = wp.dmg(St.lv) * (K.Villages ? K.Villages.dmgMul() : 1), hit = false;
    if (wp.gun) {
      S.charges--; var best = null, bd = 1e9;
      W.list.forEach(function (w) { if (w.dead) return; var dx = w.x - P.x, dz = w.z - P.z, d = Math.hypot(dx, dz); if (d > wp.range || d < 0.5) return; var dot = (dx * fx + dz * fz) / d; if (dot < 0.965 || d > bd) return; best = w; bd = d; });
      var ex = P.x + fx * (best ? bd : 18), ez = P.z + fz * (best ? bd : 18), ey = P.y + 1.3 - Math.sin(P.pitch) * (best ? bd : 18);
      tracer(P.x + fx * 0.5, P.y + 1.3, P.z + fz * 0.5, ex, ey, ez);
      if (best) { hit = true; best.hp -= dmg * (best.stun > 0 ? 2 : 1); best.flash = 0.18; if (best.type !== 'guard') { best.x += fx * 0.5; best.z += fz * 0.5; } if (best.hp <= 0) kill(best); }
      if (hit) K.Log.event('strike_hit'); return;
    }
    W.list.forEach(function (w) {
      if (w.dead) return; var dx = w.x - P.x, dz = w.z - P.z, d = Math.hypot(dx, dz), reach = wp.reach + (w.type === 'guard' ? 0.3 : 0);
      if (d > reach || (d > 0.9 && (dx * fx + dz * fz) / d < wp.cone)) return;
      hit = true; w.hp -= dmg * (w.stun > 0 ? 2 : 1); w.flash = 0.18; if (wp.stun) w.stun = Math.max(w.stun, wp.stun);
      if (w.type !== 'guard') { w.x += dx / Math.max(d, 0.1) * (wp.stun ? 2.0 : 1.4); w.z += dz / Math.max(d, 0.1) * (wp.stun ? 2.0 : 1.4); }
      if (w.hp <= 0) kill(w);
    });
    if (hit) K.Log.event('strike_hit');
  };
  function kill(w) {
    w.dead = true; w.fade = 1; W.kills++; S.kills = (S.kills || 0) + 1;
    var m = w.mk[0] + Math.floor(Math.random() * (w.mk[1] - w.mk[0] + 1)); K.Economy.earn(m, K.DATA.bestiary[w.type].name.toLowerCase()); K.Stats.award(w.xp); K.Log.event('enemy_down', w.type);
    if (w.type === 'wraith') K.Stats.once('first_wraith', 30);
  }

  // ---------- the Defence of the Filter ----------
  function fp() { var p = K.refs.filterPos; return { x: p.x, z: p.z }; }
  function ringSpawn(type, n) {
    var f = fp();
    for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, d = 32 + Math.random() * 16, c = clampB(f.x + Math.cos(a) * d, f.z + Math.sin(a) * d); if (K.dist(c[0], c[1], PLAZA.x, PLAZA.z) < PLAZA.r + 3) { i--; continue; } var ce = add(type, c[0], c[1], { def: true }); if (type === 'crawler') { W._fc = (W._fc || 0) + 1; if (W._fc % 2 === 0) ce.tgtFire = true; } }
  }
  W.defAlive = function () { var n = 0; W.list.forEach(function (e) { if (e.def && !e.dead) n++; }); return n; };
  W.startDefence = function () {
    var D = W.def; D.active = true; D.t = 0; D.wave = 0; D.spawned = false; K.Log.event('defence_start');
    K.HUD.toast('A horn sounds from the channel. Something is coming for the filter!', 4800);
    var f = fp(); add('guard', f.x + 3.5, f.z - 2.5, { def: true, home: { x: f.x + 3.5, z: f.z - 2.5 } }); add('guard', f.x - 3.5, f.z + 2.5, { def: true, home: { x: f.x - 3.5, z: f.z + 2.5 } });
    ringSpawn('crawler', 3); D.wave = 1;
  };
  function endDefence(ok) {
    var D = W.def; D.active = false;
    W.list.forEach(function (e) { if (e.def && !e.dead) { e.dead = true; e.fade = 1; e.quiet = true; } });
    if (ok) {
      S.flags.defended = true; K.Stats.once('defended', 150); K.Economy.earn(100, 'the filter held'); K.HUD.toast('The filter held through the night. The valley is safe for now.', 5500); K.Log.event('defence_won');
    } else {
      S.filterBroken = true; S.filterHP = 0; K.HUD.toast('The filter has failed. The water runs black again. Repair it at the channel.', 6000); K.Log.event('defence_lost');
    }
  }
  function updateDefence(dt) {
    var D = W.def, night = K.Sky.night;
    if (!D.active) {
      if (S.flags.allServed && !S.flags.defended && !S.filterBroken && night > 0.5 && !K.S.busy && K.S.waterClean) W.startDefence();
      return;
    }
    D.t += dt;
    if (D.wave === 1 && D.t > 28) { D.wave = 2; ringSpawn('crawler', 4); ringSpawn('spitter', 1); K.HUD.toast('More of them are coming.', 2600); }
    if (D.wave === 2 && D.t > 65) { D.wave = 3; ringSpawn('crawler', 5); ringSpawn('spitter', 2); K.HUD.toast('The last of them are coming. Hold the filter.', 3000); D.spawned = true; }
    if (D.spawned && W.defAlive() === 0) endDefence(true);
    else if (night < 0.12 && D.t > 20) endDefence(S.filterHP > 0);
    if (S.filterHP <= 0 && D.active) endDefence(false);
  }
  W.repairFilter = function () {
    K.QTE.start({ title: 'Repair the filter', type: 'seq', steps: 5, stepTime: 1.6, cost: 8, failCost: 6, hint: K.isTouch ? 'Tap the arrows shown' : 'Press the arrow keys shown',
      onDone: function (ok) { if (!ok) { K.HUD.toast('The cloth tears again. Try once more.', 2200); return; } S.filterBroken = false; S.filterHP = 70; K.HUD.toast('The filter is patched. The water begins to clear.', 3600); K.Log.event('filter_repaired'); } });
  };

  // ---------- update ----------
  function cardCheck(e, d) { if (d < 30 && !S.bestiary[e.type]) { S.bestiary[e.type] = true; if (K.Tips) K.Tips.card(e.type); } }

  W.update = function (dt) {
    S = K.S; var P = K.player, St = K.Stats, night = K.Sky.night;
    if (W.cd > 0) W.cd -= dt;
    if (K.Villages) K.Villages.update(dt);
    if (K.Emergency) K.Emergency.update(dt);
    // wraiths at night
    var cap = night > 0.55 ? Math.min(5, 2 + Math.floor(St.lv / 2)) : 0; W.spawnT = (W.spawnT || 0) - dt;
    var nWr = W.list.filter(function (w) { return w.type === 'wraith' && !w.dead; }).length;
    if (cap && S.knowledge && nWr < cap && W.spawnT <= 0) { W.spawnT = 3 + Math.random() * 3; trySpawnWraith(); }
    if (S.waterClean) { updateDefence(dt); if (K.Raids) K.Raids.update(dt); }
    // filter health drives the water colour once the defence has begun or the filter broke
    if (S.waterClean && (W.def.active || S.filterBroken || S.flags.defended || S.filterHP < 100)) {
      var target = K.clamp(S.filterHP / 100, 0, 1); K.waterClarity = K.lerp(K.waterClarity === undefined ? 1 : K.waterClarity, target, Math.min(1, dt * 0.6));
      if (S.filterHP < 100 && !W.def.active && !S.filterBroken) S.filterHP = Math.min(100, S.filterHP + dt * 1.0);
    }
    var f = S.waterClean && K.refs.filterPos ? fp() : null;
    var day = night < 0.15;
    for (var i = W.list.length - 1; i >= 0; i--) {
      var w = W.list[i];
      if (day && !w.dead && w.type === 'wraith') { w.dead = true; w.fade = 1; w.quiet = true; }
      if (w.dead) { w.fade -= dt * 1.6; w.g.scale.setScalar(Math.max(0.01, w.fade)); w.g.position.y += dt * 1.2; if (w.fade <= 0) { remove(w); W.list.splice(i, 1); } continue; }
      var dx = P.x - w.x, dz = P.z - w.z, d = Math.hypot(dx, dz) || 0.01, mvx = 0, mvz = 0, sp = w.sp;
      cardCheck(w, d); w.cd -= dt; w.ph += dt * 3; if (w.flash > 0) w.flash -= dt;
      if (w.stun > 0) { w.stun -= dt; sp = 0; }
      var U = w.g.userData;
      if (w.type === 'wraith') {
        var toP = K.dist(w.x, w.z, PLAZA.x, PLAZA.z);
        if (toP < PLAZA.r) { var px = w.x - PLAZA.x, pz = w.z - PLAZA.z, pl = Math.hypot(px, pz) || 1; w.x += px / pl * 5 * dt; w.z += pz / pl * 5 * dt; sp = 0; }
        else if (d < 32 && !St.down && sp) { if (d > 1.5) { mvx = dx / d; mvz = dz / d; } } else if (d > 90) { w.dead = true; w.fade = 0.01; }
        if (mvx) { var nx = w.x + mvx * sp * dt, nz = w.z + mvz * sp * dt; if (K.dist(nx, nz, PLAZA.x, PLAZA.z) >= PLAZA.r) { w.x = nx; w.z = nz; } }
        if (d < 1.7 && w.cd <= 0 && !St.down && toP >= PLAZA.r && !w.stun) { w.cd = 1.5; K.Combat.incoming(w, 10, 'a dust wraith'); }
        w.g.position.set(w.x, K.height(w.x, w.z) + 1.0 + Math.sin(w.ph) * 0.18, w.z);
      } else if (w.type === 'crawler') {
        var tx = w.x, tz = w.z, atFilter = false;
        var hpos = w.tgtFire && W.def.active ? K.Economy.hearthPos() : null;
        if (hpos && d > 6) { tx = hpos.x; tz = hpos.z; } else if (f && W.def.active && d > 6) { tx = f.x; tz = f.z; } else { tx = P.x; tz = P.z; }
        var tdx = tx - w.x, tdz = tz - w.z, td = Math.hypot(tdx, tdz) || 1;
        if (hpos && K.dist(w.x, w.z, hpos.x, hpos.z) < 2.4) { atFilter = true; K.Emergency.hit(4 * dt); }
        else if (f && W.def.active && !w.tgtFire && K.dist(w.x, w.z, f.x, f.z) < 2.6) { atFilter = true; S.filterHP = Math.max(0, S.filterHP - 3 * dt); }
        else if (d < 1.4 && w.cd <= 0 && !St.down && !w.stun) { w.cd = 1.2; K.Combat.incoming(w, 6, 'a silt crawler'); }
        if (!atFilter && td > 1.2 && sp && (W.def.active || d < 14)) { w.x += tdx / td * sp * dt; w.z += tdz / td * sp * dt; }
        w.g.position.set(w.x, K.height(w.x, w.z) + Math.abs(Math.sin(w.ph * 2)) * 0.06, w.z); w.g.rotation.y = Math.atan2(-tdx, -tdz);
      } else if (w.type === 'guard') {
        var h = w.home || { x: w.x, z: w.z }, engage = d < 15 && !St.down;
        if (f && W.def.active && !w.dead) S.filterHP = Math.max(0, S.filterHP - 1.2 * dt);
        if (engage) {
          if (d > 2.3 && !w.wind && sp) { w.x += dx / d * sp * dt; w.z += dz / d * sp * dt; }
          if (d < 2.8 && w.wind === 0 && w.cd <= 0 && !w.stun) { w.wind = 0.85; }
        } else { var hx = h.x - w.x, hz = h.z - w.z, hd = Math.hypot(hx, hz); if (hd > 0.6) { w.x += hx / hd * 1.6 * dt; w.z += hz / hd * 1.6 * dt; } }
        if (w.wind > 0) { w.wind -= dt; U.arm.rotation.x = -2.5 * (1 - Math.max(w.wind, 0) / 0.85); w.g.userData.mat.emissive && w.g.userData.mat.emissive.setHex(0xff6a10);
          if (w.wind <= 0) { w.wind = 0; w.cd = 2.4; U.arm.rotation.x = 0.9; if (K.dist(w.x, w.z, P.x, P.z) < 3.0 && !St.down) K.Combat.incoming(w, 16, 'a Rust Guard'); } }
        else { U.arm.rotation.x = K.lerp(U.arm.rotation.x, 0, dt * 6); if (U.mat.emissive) U.mat.emissive.setHex(w.stun > 0 ? 0x2a4a88 : 0x000000); }
        w.g.position.set(w.x, K.height(w.x, w.z), w.z); w.g.rotation.y = Math.atan2(-dx, -dz);
      } else if (RC[w.type]) {
        var rc = RC[w.type], tg = W.raidTarget, chase = d < 11 && !St.down, tx2 = chase || !tg ? P.x : tg.x, tz2 = chase || !tg ? P.z : tg.z;
        var tdx2 = tx2 - w.x, tdz2 = tz2 - w.z, td2 = Math.hypot(tdx2, tdz2) || 1, mv = 0;
        if (rc.ranged) mv = chase ? (d > 13 ? 1 : d < 8 ? -1 : 0) : (td2 > 10 ? 1 : 0); else mv = td2 > (chase ? rc.reach - 0.4 : 2.4) ? 1 : 0;
        if (sp && mv) { var slow = W.slow || 1, nx2 = w.x + tdx2 / td2 * sp * mv * slow * dt, nz2 = w.z + tdz2 / td2 * sp * mv * slow * dt; if (!K.blocked(nx2, nz2, 0.4)) { var c2 = clampB(nx2, nz2); w.x = c2[0]; w.z = c2[1]; } }
        w.moving = !!(sp && mv);
        if (w.swing > 0) w.swing -= dt;
        if (!rc.ranged) {
          if (chase && d < rc.reach && w.cd <= 0 && !St.down && !w.stun) { w.cd = rc.cd; w.swing = 0.3; K.Combat.incoming(w, rc.dmg, rc.label); }
          else if (!chase && tg && td2 < 2.8) tg.drain(rc.drain * dt);
        } else if (w.cd <= 0 && !w.stun && ((chase && d < 22) || (!chase && tg && td2 < 13))) {
          w.cd = rc.cd; w.swing = 0.2; bolt(w, tx2, tz2, chase); if (!chase && tg) tg.drain(rc.drain);
        }
        w.g.position.set(w.x, K.height(w.x, w.z), w.z); w.g.rotation.y = Math.atan2(-tdx2, -tdz2);
        if (U.wpn) U.wpn.children[0].rotation.x = -Math.PI / 2 - (w.swing > 0 ? 1.7 * Math.sin(w.swing / 0.3 * Math.PI) : 0);
        K.Heroes.tickRaider(w.g, w.moving);
      } else if (w.type === 'spitter') {
        var want = d > 13 ? 1 : d < 8 ? -1 : 0;
        if (sp && want) { w.x += dx / d * sp * want * dt; w.z += dz / d * sp * want * dt; var cc = clampB(w.x, w.z); w.x = cc[0]; w.z = cc[1]; }
        if (d < 22 && w.cd <= 0 && !St.down && !w.stun) { w.cd = 2.8; spit(w); }
        w.g.position.set(w.x, K.height(w.x, w.z) + Math.abs(Math.sin(w.ph)) * 0.08, w.z); w.g.rotation.y = Math.atan2(-dx, -dz);
      }
      if (w.type !== 'wraith') w.g.rotation.y += 0; 
      if (U.legs) U.legs.forEach(function (l) { l.g.rotation.x = Math.sin(w.ph * 2.2 + l.ph) * l.amp; });
      var bc = U.mat; if (bc && bc.color) bc.color.setHex(w.flash > 0 ? 0xffffff : U.base);
    }
    // mud balls
    for (var s = W.shots.length - 1; s >= 0; s--) {
      var b = W.shots[s]; b.t += dt; b.m.position.x += b.vx * dt; b.m.position.y += b.vy * dt; b.m.position.z += b.vz * dt; if (!b.flat) b.vy -= 2.5 * dt;
      var ph = Math.hypot(b.m.position.x - P.x, b.m.position.z - P.z), py = Math.abs(b.m.position.y - (P.y + 1.2));
      if (ph < 0.9 && py < 1.0 && !St.down) { K.Combat.incoming(null, b.dmg || 8, b.label || 'sludge', b.m.position.x - b.vx, b.m.position.z - b.vz); kill_shot(s); }
      else if (b.t > 3 || b.m.position.y < K.height(b.m.position.x, b.m.position.z)) kill_shot(s);
    }
    for (var ti = tracers.length - 1; ti >= 0; ti--) { tracers[ti].t -= dt; if (tracers[ti].t <= 0) { K.scene.remove(tracers[ti].m); tracers.splice(ti, 1); } }
    // player's held items
    C.update(dt);
  };
  function bolt(w, tx, tz, atPlayer) {
    var P = K.player, ox = w.x, oz = w.z, oy = K.height(w.x, w.z) + 1.35, ty = atPlayer ? P.y + 1.2 : K.height(tx, tz) + 1.0, dx = tx - ox, dz = tz - oz, dy = ty - oy, L = Math.hypot(dx, dz, dy) || 1, v = 17;
    var m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), new THREE.MeshBasicMaterial({ color: 0x7fe6ff })); m.position.set(ox, oy, oz); K.scene.add(m);
    W.shots.push({ m: m, vx: dx / L * v, vy: dy / L * v, vz: dz / L * v, t: 0, dmg: 7, label: 'an arc bolt', flat: true });
  }
  function spit(w) {
    var P = K.player, m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), lam(0x6a7a30, 0x203010)), ox = w.x, oz = w.z, oy = K.height(w.x, w.z) + 1.0;
    var tx = P.x, tz = P.z, ty = P.y + 1.2, dx = tx - ox, dz = tz - oz, dy = ty - oy, L = Math.hypot(dx, dz, dy), v = 10;
    m.position.set(ox, oy, oz); K.scene.add(m); W.shots.push({ m: m, vx: dx / L * v, vy: dy / L * v + 1.2, vz: dz / L * v, t: 0 });
  }
  function kill_shot(i) { K.scene.remove(W.shots[i].m); W.shots.splice(i, 1); }

  C.update = function (dt) {
    S = K.S; var St = K.Stats;
    if (C.blocking) { C.blockT += dt; St.ep = Math.max(0, St.ep - 2 * dt); St.sinceSpend = 0; if (St.ep <= 0) { C.blocking = false; C.broken = 1.8; } if (K.S.busy || K.Dialog.active || K.paused) C.blocking = false; } else C.blockT = 0;
    if (C.broken > 0) C.broken -= dt; if (C.strikeT > 0) C.strikeT -= dt; if (C.bump > 0) C.bump -= dt;
    C.speedMul = (C.blocking ? 0.55 : 1) * (K.Potions ? K.Potions.speedMul() : 1);
    if (!C.staff) return;
    var has = S.staff, sw = C.strikeT > 0 ? Math.sin((1 - C.strikeT / 0.3) * Math.PI) : 0;
    C.staff.visible = has; C.shield.visible = !!S.shield; C.fist.visible = !has && sw > 0.02;
    if (K.thirdPerson) { C.staff.visible = false; C.shield.visible = false; C.fist.visible = false; return; }
    C.staff.scale.setScalar(0.72); C.staff.position.set(0.46 - sw * 0.18, -0.46 + sw * 0.12, -0.8 - sw * 0.2); C.staff.rotation.set(-0.15 - sw * 1.25, 0, 0.3 - sw * 0.5);
    C.fist.position.set(0.3 - sw * 0.15, -0.3, -0.35 - sw * 0.3);
    var b = C.blocking ? 1 : 0, bump = Math.max(0, C.bump || 0) * 1.5;
    C.shield.scale.setScalar(0.5 + b * 0.2); C.shield.position.set(-0.46 + b * 0.38, -0.36 + b * 0.2, -0.78 + b * 0.04 + bump * 0.3); C.shield.rotation.set(0.1, 0.3 - b * 0.3, 0);
    if (!has) { C.staff.visible = false; }
    var cur = W.current(); var sb = document.getElementById('btnSwap'); if (sb) { var lab = W.WEAPONS[cur].name.split(' ').pop().toUpperCase() + (W.WEAPONS[cur].gun ? ' \u00B7 ' + (S.charges || 0) : ''); if (sb.textContent !== lab) sb.textContent = lab; }
    var vm = cur === 'pistol' ? C.wpn.pistol : C.wpn[cur];
    Object.keys(C.wpn).forEach(function (k) { C.wpn[k].visible = false; });
    if (cur !== 'staff' && cur !== 'fists') { C.staff.visible = false; C.fist.visible = false; }
    if (cur === 'fists') { C.staff.visible = false; C.fist.visible = sw > 0.02; }
    if (vm && !K.thirdPerson) {
      vm.visible = true;
      var gun = cur === 'pistol' || cur === 'rifle', rec = gun ? sw * 0.08 : 0;
      if (gun) { vm.position.set(0.3, -0.3, -0.5 + rec); vm.rotation.set(0, Math.PI, 0); }
      else { vm.position.set(0.42 - sw * 0.18, -0.4 + sw * 0.12, -0.7 - sw * 0.2); vm.rotation.set(-0.3 - sw * 1.25, 0, 0.25 - sw * 0.5); }
      if (cur === 'knife') vm.scale.setScalar(1.3); else if (cur === 'sword') vm.scale.setScalar(0.9); else if (cur === 'hammer') vm.scale.setScalar(0.8); else if (cur === 'spear') vm.scale.setScalar(0.7);
    }
  };
  W.clear = function () { W.list.forEach(remove); W.list.length = 0; W.shots.forEach(function (b) { K.scene.remove(b.m); }); W.shots.length = 0; W.def.active = false; };
  W.init = function () {
    C.init();
    document.addEventListener('keydown', function (e) { if (e.key.toLowerCase() === 'f' && !e.repeat) W.strike(); });
    window.addEventListener('mousedown', function (e) { if (e.button === 0 && document.pointerLockElement) W.strike(); });
  };
})(window.KESA);
