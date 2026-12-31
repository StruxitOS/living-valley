/* The world: greybox architecture (OLD BONES, NEW SKIN).
   Old pre-collapse concrete is pale grey and curved. New survivor building is
   ochre earth, timber and woven fibre. Everything here is a simple shape on
   purpose: this build tests layout, scale and the water loop, not final art. */
(function (K) {
  var THREE = window.THREE;
  K.colliders = [];
  K.lamps = [];
  K.refs = {};          // named objects other modules need (door, console, sockets, ...)

  var matCache = {};
  function mat(hex, opts) {
    var key = hex + (opts ? JSON.stringify(opts) : '');
    if (!matCache[key]) matCache[key] = new THREE.MeshLambertMaterial(Object.assign({ color: hex }, opts || {}));
    return matCache[key];
  }
  K.mat = mat;
  var C = {
    earth: 0xb5703c, earthDark: 0x9a5c32, concrete: 0xbab7ae, concreteDark: 0x8f8c84,
    solar: 0x2b3340, timber: 0x6b4a2c, fibre: 0xc9b27a, rust: 0x7a4a36, metal: 0x5a5f66,
    plaza: 0xb09a76, stone: 0x8a8070
  };

  function groundMin(x, z, w, d) {
    var m = K.height(x, z);
    for (var i = -1; i <= 1; i += 2) for (var j = -1; j <= 1; j += 2) m = Math.min(m, K.height(x + i * w / 2, z + j * d / 2));
    return m;
  }

  // axis-aligned box standing on the terrain
  function box(x, z, w, h, d, material, o) {
    o = o || {};
    var base = (o.y !== undefined) ? o.y : groundMin(x, z, w, d);
    var sink = (o.y !== undefined) ? 0 : 0.6;
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h + sink, d), material);
    mesh.position.set(x, base - sink + (h + sink) / 2, z);
    mesh.castShadow = o.cast !== false;
    mesh.receiveShadow = true;
    K.scene.add(mesh);
    if (o.collide) K.colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, active: true, id: o.id || null });
    mesh.userData.top = base + h;
    mesh.userData.base = base;
    return mesh;
  }
  K.box = box;

  function addCollider(x0, x1, z0, z1, id) {
    var c = { x0: x0, x1: x1, z0: z0, z1: z1, active: true, id: id || null };
    K.colliders.push(c);
    return c;
  }

  // true if a circle at (x,z) with radius r overlaps any active collider
  K.blocked = function (x, z, r) {
    r = r || 0.4;
    for (var i = 0; i < K.colliders.length; i++) {
      var c = K.colliders[i];
      if (!c.active) continue;
      if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return true;
    }
    return false;
  };

  function canvasTex(w, h, draw, repeat) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(cv);
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    return t;
  }

  // a house of packed earth with a lamp-window that lights up later
  function house(x, z, w, d, h, o) {
    o = o || {};
    var b = box(x, z, w, h, d, mat(o.dark ? C.earthDark : C.earth), { collide: true });
    // flat roof lip and a woven awning on the south side
    box(x, z, w + 0.5, 0.25, d + 0.5, mat(C.earthDark), { y: b.userData.top, collide: false });
    var aw = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.1, 1.8), mat(C.fibre));
    aw.position.set(x, b.userData.base + h * 0.72, z + d / 2 + 0.9);
    aw.rotation.x = 0.18; aw.castShadow = true; K.scene.add(aw);
    // lamp window
    var lampMat = new THREE.MeshBasicMaterial({ color: 0x2a1f18 });
    var win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), lampMat);
    win.position.set(x - w * 0.22, b.userData.base + 1.7, z + d / 2 + 0.02);
    K.scene.add(win);
    K.lamps.push({ mat: lampMat, x: x, on: false });
    // patterned frieze band, door arch, and roof beams (the "skin" of the new buildings)
    var fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.55, d + 0.06), friezeMat(o.dark));
    fr.position.set(x, b.userData.base + h - 0.55, z); K.scene.add(fr);
    var doorM = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0), new THREE.MeshBasicMaterial({ color: 0x241a12 }));
    doorM.position.set(x + w * 0.2, b.userData.base + 1.0, z + d / 2 + 0.03); K.scene.add(doorM);
    var arch = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 14, Math.PI), mat(C.fibre));
    arch.position.set(x + w * 0.2, b.userData.base + 2.0, z + d / 2 + 0.05); K.scene.add(arch);
    for (var bi = 0; bi < 4; bi++) {
      var bm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 6), mat(C.timber));
      bm.rotation.x = Math.PI / 2; bm.position.set(x - w / 2 + 0.6 + bi * (w - 1.2) / 3, b.userData.base + h - 0.2, z + d / 2 + 0.3); K.scene.add(bm);
    }
    return b;
  }

  var frTex = {};
  function friezeMat(dark) {
    var key = dark ? 'd' : 'l';
    if (!frTex[key]) {
      var t = canvasTex(256, 64, function (c, w, h) {
        c.fillStyle = dark ? '#6f3d20' : '#8a4c28'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#e8d9b4';
        for (var i = 0; i < 8; i++) { c.beginPath(); c.moveTo(i * 32, h); c.lineTo(i * 32 + 16, 10); c.lineTo(i * 32 + 32, h); c.closePath(); c.fill(); }
        c.fillStyle = dark ? '#6f3d20' : '#8a4c28';
        for (var j = 0; j < 8; j++) { c.beginPath(); c.moveTo(j * 32 + 8, h); c.lineTo(j * 32 + 16, 30); c.lineTo(j * 32 + 24, h); c.closePath(); c.fill(); }
        c.fillStyle = '#5fe0c8'; c.fillRect(0, 4, w, 3);       // faint glowing seam
        c.fillStyle = '#2a1a10'; c.fillRect(0, h - 5, w, 5);
      }, true);
      t.repeat.set(2, 1);
      frTex[key] = new THREE.MeshLambertMaterial({ map: t, emissive: 0x0b2b26 });
    }
    return frTex[key];
  }

  // an old concrete vault (half cylinder) with dead solar cladding patches
  function vault(cx, cz, len, r) {
    var base = K.height(cx, cz) - 0.5;
    var g = new THREE.CylinderGeometry(r, r, len, 28, 1, true, 0, Math.PI);
    g.rotateZ(Math.PI / 2);
    var m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: C.concrete, side: THREE.DoubleSide }));
    m.position.set(cx, base, cz); m.castShadow = true; m.receiveShadow = true; K.scene.add(m);
    // dead cladding patches
    for (var i = 0; i < 3; i++) {
      var pl = len * 0.22;
      var pg = new THREE.CylinderGeometry(r + 0.1, r + 0.1, pl, 8, 1, true, 0.35 + i * 0.2, 0.9);
      pg.rotateZ(Math.PI / 2);
      var pm = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ color: C.solar, side: THREE.DoubleSide }));
      pm.position.set(cx - len / 2 + len * (0.2 + i * 0.3), base, cz); K.scene.add(pm);
    }
    // the two walls where the arch meets the ground (ends stay open)
    addCollider(cx - len / 2, cx + len / 2, cz - r - 0.4, cz - r + 0.4);
    addCollider(cx - len / 2, cx + len / 2, cz + r - 0.4, cz + r + 0.4);
    return m;
  }

  function stall(x, z) {
    box(x, z, 2.4, 0.9, 1.0, mat(C.timber), { collide: true });
    var gy = K.height(x, z);
    var roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 2.4), mat(C.fibre));
    roof.position.set(x, gy + 2.4, z); roof.castShadow = true; K.scene.add(roof);
    [[-1.4, -1], [1.4, -1], [-1.4, 1], [1.4, 1]].forEach(function (p) {
      var po = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.12), mat(C.timber));
      po.position.set(x + p[0], gy + 1.2, z + p[1]); K.scene.add(po);
    });
  }

  K.buildWorld = function () {
    var scene = K.scene;

    // ---- plaza ----
    var plazaTex = canvasTex(512, 512, function (c, w, h) {
      c.fillStyle = '#b09a76'; c.fillRect(0, 0, w, h);
      c.translate(w / 2, h / 2);
      for (var r = 235; r > 20; r -= 46) { c.strokeStyle = (r / 46 | 0) % 2 ? '#6e5a3c' : '#e3d3a8'; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, r, 0, 6.29); c.stroke(); }
      for (var i = 0; i < 12; i++) { c.save(); c.rotate(i * Math.PI / 6); c.fillStyle = i % 2 ? '#5fe0c8' : '#e3d3a8'; c.beginPath(); c.moveTo(0, -60); c.lineTo(12, -110); c.lineTo(-12, -110); c.closePath(); c.fill(); c.restore(); }
      c.fillStyle = '#6e5a3c'; c.beginPath(); c.arc(0, 0, 38, 0, 6.29); c.fill();
      c.fillStyle = '#f0c060'; c.beginPath(); c.arc(0, 0, 14, 0, 6.29); c.fill();
    });
    var plaza = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshLambertMaterial({ map: plazaTex }));
    plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, K.height(0, -6) + 0.04, -6);
    plaza.receiveShadow = true; scene.add(plaza);

    // ---- old concrete (the bones) ----
    vault(-6, -16, 14, 5);
    vault(24, -17, 12, 4.5);
    // Lulu's measured wall
    var wallTex = canvasTex(256, 64, function (c, w, h) {
      c.fillStyle = '#bab7ae'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#6c6962'; c.lineWidth = 2;
      for (var i = 0; i < 41; i++) { var x = 8 + i * 6; c.beginPath(); c.moveTo(x, h * 0.4); c.lineTo(x, h * (i % 5 === 0 ? 0.8 : 0.6)); c.stroke(); }
    });
    var lw = box(-34, -24, 10, 4, 0.8, new THREE.MeshLambertMaterial({ map: wallTex }), { collide: true });
    // broken elevated road piers (skyline of the old world)
    box(46, -10, 1.2, 12, 1.2, mat(C.concrete), { collide: true });
    box(56, -10, 1.2, 12, 1.2, mat(C.concrete), { collide: true });
    var beam = box(51, -10, 12.5, 1.1, 2.4, mat(C.concreteDark), { y: K.height(51, -10) + 11, collide: false });
    box(68, -8, 1.2, 7, 1.2, mat(C.concrete), { collide: true });
    // comms mast with a dish
    box(-30, 19, 0.7, 9, 0.7, mat(C.metal), { collide: true });
    var dish = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 0.2, 0.5, 16), mat(C.concreteDark));
    dish.position.set(-30, K.height(-30, 19) + 8.4, 19.7); dish.rotation.x = -1.2; dish.castShadow = true; scene.add(dish);

    // ---- new construction (the skin) ----
    [[-30, -13, 6, 5, 3.4], [-18, -18, 5, 5, 3.2], [6.5, -13, 5, 5, 3.4], [36, -14, 5, 5, 3.2],
     [-18, 16, 5, 5, 3.2], [-1, 17, 5, 5, 3.4], [14, 17, 5, 5, 3.2], [30, 19, 5, 5, 3.4], [46, 18, 5, 5, 3.2], [-38, 10, 5, 5, 3.2]
    ].forEach(function (h, i) { house(h[0], h[1], h[2], h[3], h[4], { dark: i % 2 === 1 }); });
    house(-22, -10, 6, 5, 3.2);       // Zuri's workshop
    house(14, -9, 6, 5, 3.4);         // Orion's clinic
    house(28, -7, 6, 5, 3.2, { dark: true });  // Bokang's workshop
    // earth annexes built into the old vaults
    box(-13.5, -16, 3, 3.2, 5, mat(C.earth), { collide: true });
    box(18.4, -17, 3, 3.2, 4.5, mat(C.earthDark), { collide: true });

    // workbenches
    box(-23, -5.8, 2.4, 0.9, 0.9, mat(C.timber), { collide: true });     // Zuri's bench (coupling)
    var scrap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 12), mat(C.rust));
    scrap.rotation.z = Math.PI / 2; scrap.position.set(-23.3, K.height(-23, -5.8) + 1.15, -5.8); scrap.castShadow = true; scene.add(scrap);
    K.refs.couplingMesh = scrap;
    box(28.5, -3.8, 2.4, 0.9, 0.9, mat(C.timber), { collide: true });     // Bokang's bench
    var anvil = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.7, 8), mat(C.metal));
    anvil.position.set(30.8, K.height(30.8, -3.6) + 0.35, -3.6); anvil.castShadow = true; scene.add(anvil);

    // market stalls around the plaza
    stall(-6, -8.5); stall(5, -9.4); stall(-4, -2); stall(9, -3.2);

    // ---- the well pump (the settlement's only water) ----
    var pump = box(-8, 12, 2.4, 2.2, 2.4, mat(C.concreteDark), { collide: true });
    var valveGrp = new THREE.Group();
    var vt = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.1, 8, 16), mat(0x8a2f22));
    var vc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.7, 10), mat(0x8a2f22));
    vc.rotation.x = Math.PI / 2; vt.position.z = 0.35; valveGrp.add(vt); valveGrp.add(vc);
    valveGrp.position.set(-8, K.height(-8, 12) + 1.3, 10.65);
    valveGrp.traverse(function (m) { if (m.isMesh) m.castShadow = true; });
    scene.add(valveGrp);
    K.refs.pumpValve = valveGrp;
    // the well basin whose level shows how much water is left
    var basin = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.6, 20), mat(C.stone));
    basin.position.set(-8, K.height(-8, 15) + 0.3, 15); basin.castShadow = true; scene.add(basin);
    var wellWater = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.12, 20), new THREE.MeshLambertMaterial({ color: 0x4a90b8 }));
    wellWater.position.set(-8, K.height(-8, 15) + 0.62, 15); scene.add(wellWater);
    K.refs.wellWater = wellWater;
    addCollider(-9.5, -6.5, 13.5, 16.5);
    K.refs.pumpPos = new THREE.Vector3(-8, 1.4, 10.6);

    // ---- baobab-like trees, rocks and prayer-flag lines ----
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var placed = 0;
    for (var tries = 0; tries < 200 && placed < 16; tries++) {
      var tx = -52 + rnd() * 128, tz = -62 + rnd() * 108;
      if (Math.abs(tz - K.cz(tx)) < 8 || K.blocked(tx, tz, 3.5) || K.dist(tx, tz, 0, -6) < 14) continue;
      if (tx < -50 && tz > -6 && tz < 14) continue;
      baobab(tx, tz, 0.8 + rnd() * 0.7); placed++;
    }
    for (var rk = 0; rk < 40; rk++) {
      var rx = -60 + rnd() * 140, rz = -70 + rnd() * 120;
      if (Math.abs(rz - K.cz(rx)) < 3 || K.blocked(rx, rz, 1.5)) continue;
      var rs = 0.3 + rnd() * 0.7, rm = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), mat(rnd() < 0.5 ? C.stone : C.concreteDark));
      rm.position.set(rx, K.height(rx, rz) + rs * 0.3, rz); rm.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); rm.castShadow = true; scene.add(rm);
      if (rs > 0.55) addCollider(rx - rs * 0.8, rx + rs * 0.8, rz - rs * 0.8, rz + rs * 0.8);
    }
    flagLine(-6, -8.5, 5, -9.4); flagLine(-4, -2, 9, -3.2); flagLine(-18, -18, -6, -8.5);

    // ---- terrace retaining marks, viewpoint, ruin, facility, hook ----
    buildViewpoint();
    buildRuin();
    buildFacility();
    buildWater();
    buildHook();
  };

  function baobab(x, z, sc) {
    var y = K.height(x, z);
    var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.7 * sc, 1.15 * sc, 4.2 * sc, 10), mat(0x7d6650));
    trunk.position.set(x, y + 2.0 * sc, z); trunk.castShadow = true; K.scene.add(trunk);
    for (var i = 0; i < 5; i++) {
      var a = i / 5 * 6.28, br = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * sc, 0.22 * sc, 2.2 * sc, 6), mat(0x6e5a44));
      br.position.set(x + Math.cos(a) * 0.9 * sc, y + 4.6 * sc, z + Math.sin(a) * 0.9 * sc);
      br.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); br.castShadow = true; K.scene.add(br);
    }
    var crown = new THREE.Mesh(new THREE.SphereGeometry(2.1 * sc, 10, 7), mat(0x5d7a45));
    crown.scale.y = 0.45; crown.position.set(x, y + 5.8 * sc, z); crown.castShadow = true; K.scene.add(crown);
    addCollider(x - 0.9 * sc, x + 0.9 * sc, z - 0.9 * sc, z + 0.9 * sc);
  }

  function flagLine(x0, z0, x1, z1) {
    var cols = [0xd94f8a, 0xf2b134, 0x3d9bd0, 0x5da05a, 0xc9743f, 0x9a7bd1];
    for (var i = 1; i < 9; i++) {
      var t = i / 9, fx = x0 + (x1 - x0) * t, fz = z0 + (z1 - z0) * t, fy = K.height(fx, fz) + 3.2 - Math.sin(t * Math.PI) * 0.4;
      var f = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.55), new THREE.MeshLambertMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide }));
      f.position.set(fx, fy - 0.3, fz); f.rotation.y = Math.atan2(x1 - x0, z1 - z0) + 1.57; K.scene.add(f);
    }
  }

  function buildViewpoint() {
    var vx = 14, vz = -80, vy = K.height(vx, vz);
    for (var i = 0; i < 10; i++) {
      var a = i / 10 * Math.PI * 2;
      var s = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.7), mat(C.stone));
      s.position.set(vx + Math.cos(a) * 2.6, K.height(vx + Math.cos(a) * 2.6, vz + Math.sin(a) * 2.6) + 0.25, vz + Math.sin(a) * 2.6);
      s.rotation.y = a; s.castShadow = true; scene_add(s);
    }
    var bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 0.7), mat(C.timber));
    bench.position.set(vx, vy + 0.25, vz + 1.0); scene_add(bench);
    K.refs.viewpoint = new THREE.Vector3(vx, vy, vz);
  }
  function scene_add(o) { K.scene.add(o); }

  function buildRuin() {
    var rx = 52, rz = 30;
    // walls forming a corridor, with a passage past a cracked patch
    var segs = [[47, 24.5, 8, 0.8], [55, 24.5, 8, 0.8], [51, 35.5, 14, 0.8], [43.5, 29.5, 0.8, 11], [59.5, 31, 0.8, 8]];
    segs.forEach(function (s) {
      box(s[0], s[1], s[2], 3.2 + Math.random() * 0.8, s[3], mat(C.concrete), { collide: true });
    });
    // fallen slabs (decoration, tilted)
    for (var i = 0; i < 6; i++) {
      var sl = new THREE.Mesh(new THREE.BoxGeometry(2.5 + Math.random() * 2, 0.4, 1.5 + Math.random()), mat(C.concreteDark));
      var sx = rx + K.rand(-6, 6), sz = rz + K.rand(-4, 7);
      sl.position.set(sx, K.height(sx, sz) + 0.3, sz); sl.rotation.set(K.rand(-0.2, 0.2), K.rand(0, 3), K.rand(-0.25, 0.25));
      sl.castShadow = true; scene_add(sl);
    }
    // the cracked patch (loose floor)
    var patch = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20), new THREE.MeshLambertMaterial({ color: 0x544a3e }));
    patch.rotation.x = -Math.PI / 2; patch.position.set(51.5, K.height(51.5, 29.5) + 0.05, 29.5);
    scene_add(patch);
    K.refs.patch = patch;
    K.refs.patchPos = { x: 51.5, z: 29.5, r: 2.2 };
    // three cabinets: A corroded, B collapsed, C intact (holds a valve)
    function cabinet(x, z, color) {
      var b = box(x, z, 1.4, 1.6, 0.9, mat(color), { collide: true });
      return b;
    }
    K.refs.cabA = cabinet(46, 28, 0x6a4a3a);
    K.refs.cabB = cabinet(55.5, 33, 0x55524c);
    K.refs.cabC = cabinet(57.5, 28, 0x58626a);
    K.refs.cabPos = { A: [46, 28], B: [55.5, 33], C: [57.5, 28] };
    var cValve = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.08, 8, 16), mat(0x8a2f22));
    cValve.position.set(57.5, K.height(57.5, 28) + 1.9, 27.4); scene_add(cValve);
    K.refs.ruinValveMesh = cValve;
  }

  function buildFacility() {
    var X0 = -70, X1 = -54, Z0 = -4, Z1 = 12, T = 0.8, H = 5.5;
    var wallMat = mat(C.concrete);
    var DZ = 0.8, HW = 1.3;                   // door centre z and half width
    var base = -0.5;
    function wall(cx, cz, w, d, id) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, H - base, d), wallMat);
      m.position.set(cx, base + (H - base) / 2, cz); m.castShadow = true; m.receiveShadow = true; scene_add(m);
      addCollider(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, id);
      return m;
    }
    wall(-62, Z0 + T / 2, X1 - X0, T);                              // north
    wall(-62, Z1 - T / 2, X1 - X0, T);                              // south
    wall(X0 + T / 2, 4, T, Z1 - Z0);                                // west
    wall(X1 - T / 2, (Z0 + (DZ - HW)) / 2, T, (DZ - HW) - Z0);      // east, north of door
    wall(X1 - T / 2, ((DZ + HW) + Z1) / 2, T, Z1 - (DZ + HW));      // east, south of door
    var roof = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0 + 0.4, 0.6, Z1 - Z0 + 0.4), mat(C.concreteDark));
    roof.position.set(-62, H + 0.3, 4); roof.castShadow = true; roof.receiveShadow = true; scene_add(roof);
    // lintel above the door
    var lint = new THREE.Mesh(new THREE.BoxGeometry(T, H - 3, HW * 2), wallMat);
    lint.position.set(X1 - T / 2, 3 + (H - 3) / 2, DZ); scene_add(lint);
    // the door that has to be forced
    var door = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3, HW * 2), mat(C.rust));
    door.position.set(X1 - T / 2 + 0.05, 1.5, DZ); door.castShadow = true; scene_add(door);
    var doorCol = addCollider(X1 - T, X1, DZ - HW, DZ + HW, 'door');
    K.refs.door = door; K.refs.doorCol = doorCol; K.refs.doorPos = new THREE.Vector3(X1 + 0.9, 1.4, DZ);
    // drifted earth against the walls (half-buried look)
    for (var i = 0; i < 6; i++) {
      var dr = new THREE.Mesh(new THREE.SphereGeometry(1.6 + Math.random(), 8, 6), mat(0xa08760));
      dr.scale.y = 0.45; dr.position.set(X1 + 0.8 + Math.random() * 1.2, 0.1, K.rand(-3, 11)); scene_add(dr);
    }
    // outlet pipes on the east face that feed the channel
    [-0.9, 0.9, 2.2].forEach(function (zz) {
      if (Math.abs(zz - DZ) < 0.6) return;
      var p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 3, 12), mat(C.rust));
      p.rotation.z = Math.PI / 2; p.position.set(X1 + 1.5, 0.6, zz + 6); p.castShadow = true; scene_add(p);
    });

    // ---- interior ----
    // console (the central mechanism)
    var cons = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 3.6), mat(C.metal));
    cons.position.set(-67.9, 0.5, 4); cons.castShadow = true; scene_add(cons);
    addCollider(-68.6, -67.2, 2.2, 5.8);
    var panelMat = new THREE.MeshBasicMaterial({ color: 0x1b2024 });
    var panel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 3.2), panelMat);
    panel.position.set(-67.7, 1.12, 4); panel.rotation.z = 0.35; scene_add(panel);
    K.refs.panelMat = panelMat;
    K.refs.consolePos = new THREE.Vector3(-67.0, 1.2, 4);
    // pipes with a gap for the valve
    function pipe(x0, x1, y, zz) {
      var p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, x1 - x0, 14), mat(C.rust));
      p.rotation.z = Math.PI / 2; p.position.set((x0 + x1) / 2, y, zz); p.castShadow = true; scene_add(p);
    }
    pipe(-69.3, -62.7, 3.8, -3.1); pipe(-61.3, -54.8, 3.8, -3.1);
    [-64.2, -59.5].forEach(function (rx) {
      var r = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 3.8, 12), mat(C.rust));
      r.position.set(rx, 1.9, -3.1); r.castShadow = true; scene_add(r);
    });
    var fl1 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 14), mat(C.metal)); fl1.rotation.z = Math.PI / 2; fl1.position.set(-62.7, 3.8, -3.1); scene_add(fl1);
    var fl2 = fl1.clone(); fl2.position.set(-61.3, 3.8, -3.1); scene_add(fl2);
    K.refs.valveSocketPos = new THREE.Vector3(-62, 3.0, -2.6);
    // valve (appears when installed)
    var instValve = new THREE.Group();
    var ivt = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.1, 8, 16), mat(0x8a2f22)); ivt.position.y = 0.45;
    var ivc = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.3, 14), mat(0x8a2f22)); ivc.rotation.z = Math.PI / 2;
    instValve.add(ivt); instValve.add(ivc); instValve.position.set(-62, 3.8, -3.1); instValve.visible = false; scene_add(instValve);
    K.refs.instValve = instValve;
    // mural (half worn schematic)
    var murTex = canvasTex(256, 128, function (c, w, h) {
      c.fillStyle = '#9d9a92'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#6a675f'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(10, 100); c.bezierCurveTo(70, 20, 130, 110, 245, 30); c.stroke();
      for (var i = 0; i < 7; i++) { c.beginPath(); c.arc(30 + i * 32, 64 + Math.sin(i) * 20, 10 + (i % 3) * 4, 0, 6.3); c.stroke(); }
      c.clearRect(160, 0, 100, 50);
    });
    var mural = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.2), new THREE.MeshLambertMaterial({ map: murTex }));
    mural.position.set(-67.3, 2.2, -3.18); scene_add(mural);
    // shelf with the seal ring
    box(-66.5, 10.8, 2.2, 1.1, 0.7, mat(C.timber), { y: 0, collide: true });
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 8, 18), mat(0xb08a3a));
    ring.rotation.x = Math.PI / 2; ring.position.set(-66.5, 1.2, 10.8); scene_add(ring);
    K.refs.sealMesh = ring; K.refs.sealPos = new THREE.Vector3(-66.5, 1.2, 10.3);
    // pressure hatch on the south wall (seal socket)
    var hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.15, 20), mat(C.metal));
    hatch.rotation.x = Math.PI / 2; hatch.position.set(-60.5, 1.7, 11.12); scene_add(hatch);
    K.refs.hatchPos = new THREE.Vector3(-60.5, 1.7, 10.4);
    var instSeal = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.09, 8, 20), mat(0xb08a3a));
    instSeal.position.set(-60.5, 1.7, 11.0); instSeal.visible = false; scene_add(instSeal);
    K.refs.instSeal = instSeal;
    // power panel on the west wall (coupling socket)
    var pp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.7, 1.7), mat(C.metal));
    pp.position.set(-69.1, 1.6, 8.6); scene_add(pp);
    K.refs.panelPos = new THREE.Vector3(-68.2, 1.6, 8.6);
    var instCoup = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.6, 12), mat(C.rust));
    instCoup.rotation.z = Math.PI / 2; instCoup.position.set(-68.8, 1.6, 8.6); instCoup.visible = false; scene_add(instCoup);
    K.refs.instCoup = instCoup;
    // status lights on each socket (red until fitted)
    K.refs.statusMats = {};
    [['valve', -62, 4.7, -3.0], ['seal', -60.5, 2.9, 11.0], ['coupling', -68.9, 2.7, 8.6]].forEach(function (s) {
      var m = new THREE.MeshBasicMaterial({ color: 0x5a1a14 });
      var l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), m); l.position.set(s[1], s[2], s[3]); scene_add(l);
      K.refs.statusMats[s[0]] = m;
    });
    // inscription panel outside the east wall (Aya studies it)
    var insTex = canvasTex(256, 96, function (c, w, h) {
      c.fillStyle = '#8f8c84'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#5e5b54';
      for (var r = 0; r < 4; r++) for (var q = 0; q < 12; q++) { if ((q * 7 + r * 3) % 4) c.fillRect(10 + q * 20, 10 + r * 20, 8 + (q % 3) * 3, 6); }
    });
    var insMat = new THREE.MeshLambertMaterial({ map: insTex, emissive: 0x000000 });
    var ins = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.3), insMat);
    ins.rotation.y = Math.PI / 2; ins.position.set(X1 + 0.02, 2.0, 8); scene_add(ins);
    K.refs.insMat = insMat;
  }

  // the channel water: a ribbon that fills from the facility eastwards
  var water = { geo: null, mesh: null, tex: null, xs: [], beds: [], n: 0 };
  function buildWater() {
    var x0 = -53.5, x1 = 86, step = 1.5;
    var n = Math.floor((x1 - x0) / step) + 1;
    water.n = n;
    var pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), idx = [];
    for (var i = 0; i < n; i++) {
      var x = x0 + i * step, z = K.cz(x);
      water.xs.push(x); water.beds.push(K.height(x, z));
      pos[(i * 2) * 3] = x; pos[(i * 2) * 3 + 2] = z - 1.8;
      pos[(i * 2 + 1) * 3] = x; pos[(i * 2 + 1) * 3 + 2] = z + 1.8;
      uv[(i * 2) * 2] = x * 0.25; uv[(i * 2) * 2 + 1] = 0;
      uv[(i * 2 + 1) * 2] = x * 0.25; uv[(i * 2 + 1) * 2 + 1] = 1;
      if (i < n - 1) { var a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    var nrm = new Float32Array(n * 2 * 3); for (var ni = 0; ni < n * 2; ni++) nrm[ni * 3 + 1] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setIndex(idx);
    function rippleTex(seed, w, h, base, lines) {
      var rnd = K.seeded ? K.seeded(seed) : Math.random;
      return canvasTex(w, h, function (c, w, h) {
        c.fillStyle = base; c.fillRect(0, 0, w, h);
        // soft blobs (depth variation) then thin bright ripple arcs; all tile horizontally and vertically
        for (var i = 0; i < 26; i++) {
          var x = Math.random() * w, y = Math.random() * h, r = 8 + Math.random() * 16;
          [-w, 0, w].forEach(function (ox) { [-h, 0, h].forEach(function (oy) {
            var gr = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
            gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
            c.fillStyle = gr; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
          }); });
        }
        c.lineCap = 'round';
        for (var j = 0; j < lines; j++) {
          var lx = Math.random() * w, ly = Math.random() * h, len = 8 + Math.random() * 20;
          c.strokeStyle = 'rgba(235,248,255,' + (0.25 + Math.random() * 0.4) + ')'; c.lineWidth = 1 + Math.random() * 1.6;
          [-w, 0, w].forEach(function (ox) {
            c.beginPath(); c.moveTo(lx + ox, ly); c.quadraticCurveTo(lx + ox + len / 2, ly - 2.5, lx + ox + len, ly + (Math.random() - 0.5) * 2); c.stroke();
          });
        }
      }, true);
    }
    water.tex = rippleTex(1, 128, 64, '#3f86ae', 46);
    water.tex2 = rippleTex(2, 128, 64, 'rgba(60,120,160,0)', 34);
    water.tex2.offset.set(0.3, 0.2); water.tex.repeat.set(1, 1);
    var m = new THREE.MeshLambertMaterial({ map: water.tex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, emissive: 0x0a2230 });
    water.mat = m;
    water.mesh = new THREE.Mesh(g, m); water.geo = g; water.mesh.receiveShadow = false; water.mesh.frustumCulled = false;
    // a second layer of ripples drifting the other way, a hair above the first
    var m2 = new THREE.MeshBasicMaterial({ map: water.tex2, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: true });
    water.mat2 = m2;
    water.mesh2 = new THREE.Mesh(g, m2); water.mesh2.frustumCulled = false; water.mesh2.position.y = 0.025; water.mesh2.renderOrder = 2;
    scene_add(water.mesh2);
    K.waterClarity = 0;
    scene_add(water.mesh);
    K.water = water;
    K.waterFront = -9999;     // x position of the leading edge
    K.updateWater(0);
  }
  K.updateWater = function (dt) {
    var pos = water.geo.attributes.position;
    for (var i = 0; i < water.n; i++) {
      var lvl = K.clamp((K.waterFront - water.xs[i]) / 5, 0, 1);
      var y = lvl > 0.001 ? water.beds[i] + 0.08 + 0.27 * lvl : water.beds[i] - 1.5;
      pos.setY(i * 2, y); pos.setY(i * 2 + 1, y);
    }
    pos.needsUpdate = true;
    if (K.waterFront > -53) { water.tex.offset.x -= dt * 0.55; water.tex.offset.y += dt * 0.05; water.tex2.offset.x += dt * 0.35; water.tex2.offset.y -= dt * 0.08; }
    // clarity: 0 = black and oily, 1 = clean blue
    var c = K.waterClarity || 0, mm = water.mat;
    mm.color.setRGB(K.lerp(0.06, 0.62, c), K.lerp(0.07, 0.82, c), K.lerp(0.06, 1.0, c));
    mm.emissive.setRGB(0, K.lerp(0.0, 0.05, c), K.lerp(0.0, 0.10, c));
    mm.opacity = K.lerp(0.97, 0.86, c);
    water.mat2.opacity = K.lerp(0.10, 0.22, c);
  };

  function buildHook() {
    var g = new THREE.Group();
    var tower = new THREE.Mesh(new THREE.CylinderGeometry(3, 5.5, 70, 10), new THREE.MeshLambertMaterial({ color: 0x2f353a, transparent: true, opacity: 0 }));
    tower.position.y = 35;
    var ring = new THREE.Mesh(new THREE.TorusGeometry(8, 1, 6, 20), new THREE.MeshLambertMaterial({ color: 0x40484e, transparent: true, opacity: 0 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 52;
    var glint = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, fog: false }));
    glint.position.y = 73;
    g.add(tower); g.add(ring); g.add(glint);
    g.position.set(110, 34, -300);
    g.visible = false;
    scene_add(g);
    K.refs.hook = { group: g, tower: tower, ring: ring, glint: glint, x: 110, z: -300, fade: 0 };
  }
  K.revealHook = function () { K.refs.hook.group.visible = true; K.refs.hook.revealing = true; };
  K.updateHook = function (dt, time) {
    var h = K.refs.hook;
    if (!h.revealing) return;
    h.fade = Math.min(1, h.fade + dt / 8);
    h.tower.material.opacity = h.fade; h.ring.material.opacity = h.fade;
    h.glint.material.opacity = h.fade * (0.55 + 0.45 * Math.sin(time * 2.2));
  };
})(window.KESA);
