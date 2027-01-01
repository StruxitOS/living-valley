/* The land: a Southern African bushveld valley in the dry season.
   Umbrella-thorn acacia and baobab on the plain, mopane scrub, aloes and euphorbia on the stony north slopes,
   quiver trees near the ridge, termite mounds, granite koppies, golden grass, and a dry river bed of sand and pebbles.
   Wildlife: springbok herds that graze and bolt, vultures circling the old ruin.
   All static props go through one merging builder (a handful of draw calls); grass and pebbles are instanced. */
(function (K) {
  var THREE = window.THREE;
  var Env = K.Env = { animals: [], birds: [] };

  // small deterministic random generator
  var seed = 1234;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function rr(a, b) { return a + rnd() * (b - a); }
  function vnoise(x, z) { return 0.5 + 0.25 * Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.05) + 0.15 * Math.sin(x * 0.11 + z * 0.09) + 0.1 * Math.sin(z * 0.2 - x * 0.13); }
  K.vnoise = vnoise;

  function tex(w, h, draw, rx, ry) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); return t;
  }

  // is this spot open ground? (not on a building, path, the channel, the plaza or near people)
  function free(x, z, r, strict) {
    if (x < K.bounds.x0 + 3 || x > K.bounds.x1 - 3 || z < K.bounds.z0 + 3 || z > K.bounds.z1 - 3) return false;
    if (Math.abs(z - K.cz(x)) < (strict ? 7 : 4.2) && x > -56) return false;
    if (K.dist(x, z, 0, -6) < 13) return false;
    if (K.Villages && K.Villages.inside(x, z)) return false;
    if (x < -44 && z > -8 && z < 16) return false;                                     // facility and its yard
    if (K.blocked(x, z, r + 0.6)) return false;
    for (var id in K.npcs) { var n = K.npcs[id]; if (K.dist(x, z, n.ax, n.az) < r + 2.2) return false; }
    return true;
  }
  Env.free = free;
  function slope(x, z) { return Math.max(Math.abs(K.height(x + 1, z) - K.height(x, z)), Math.abs(K.height(x, z + 1) - K.height(x, z))); }

  K.buildEnvironment = function () {
    var M = K.bmat(), flat = K.flat, E = new K.Builder(0, 0, 0, 0), scene = K.scene;

    // ---- materials ----
    var NA = K.Nature, bark = NA.barkMaterial(), LB = new NA.LeafBatch(), LBd = new NA.LeafBatch(), lightN = K.light ? 0.5 : 1;
    var barkD = flat(0x4a3a2c), leafA = flat(0x5a7a30), leafB = flat(0x6e8e3a), leafC = flat(0x48602a), leafDry = flat(0x8a8a44);
    var granite = NA.rockMaterial();
    var termite = flat(0xa8703e), aloeM = flat(0x5a8a50), aloeFl = flat(0xe0622a), euph = flat(0x5d8a4a), quiver = flat(0xb89a6a), quivLeaf = flat(0x98a84a);

    // ---- baobabs: bottle trunks with bulges, bare upturned branches, a thin crown (dry season) ----
    function baobab(x, z, sc) {
      var y = K.height(x, z) - 0.3;
      // a tall grey trunk: wide root flare, a long straight column, a swelling at the crown
      var prof = [[1.9, 0], [1.6, 0.5], [1.35, 1.6], [1.3, 3.2], [1.35, 4.6], [1.5, 5.6], [1.35, 6.3], [1.0, 6.7]].map(function (q) { return new THREE.Vector2(q[0] * sc, q[1] * sc); });
      E.add(NA.trunkGeo(prof.map(function (q) { return [q.x, q.y]; }), K.light ? 14 : 28, 0.05), bark, x, y, z, { ry: rnd() * 6 });
      // the crown: 5 big limbs that fork twice, thick where they leave the trunk and thin at the tips, leaves only on the outer twigs
      for (var i = 0; i < 5; i++) {
        var a = i / 5 * 6.28 + rnd() * 0.5, len = rr(2.6, 3.4) * sc, lean = rr(0.85, 1.1);
        var bx = x + Math.cos(a) * 0.5 * sc, bz = z + Math.sin(a) * 0.5 * sc, by = y + 6.0 * sc;
        var ex = bx + Math.cos(a) * len * Math.sin(lean), ey = by + len * Math.cos(lean) * 0.9, ez = bz + Math.sin(a) * len * Math.sin(lean);
        E.add(new THREE.CylinderGeometry(0.2 * sc, 0.42 * sc, len, 7), bark, (bx + ex) / 2, (by + ey) / 2, (bz + ez) / 2, { rz: -Math.cos(a) * lean, rx: Math.sin(a) * lean });
        for (var f = 0; f < 2; f++) {
          var a2 = a + (f ? 0.7 : -0.7), l2 = rr(1.5, 2.2) * sc, lean2 = lean * 0.75;
          var fx = ex + Math.cos(a2) * l2 * Math.sin(lean2), fy = ey + l2 * Math.cos(lean2), fz = ez + Math.sin(a2) * l2 * Math.sin(lean2);
          E.add(new THREE.CylinderGeometry(0.07 * sc, 0.2 * sc, l2, 6), bark, (ex + fx) / 2, (ey + fy) / 2, (ez + fz) / 2, { rz: -Math.cos(a2) * lean2, rx: Math.sin(a2) * lean2 });
          (i % 2 ? LBd : LB).canopy(fx, fy + 0.15 * sc, fz, 1.5 * sc, 0.42 * sc, 1.5 * sc, Math.round(11 * lightN), 1.0 * sc, { fill: true, upper: true });
        }
      }
      K.addCollider(x - 1.6 * sc, x + 1.6 * sc, z - 1.6 * sc, z + 1.6 * sc);
    }
    // ---- umbrella thorn acacia: thin leaning trunk, flat layered crown ----
    function acacia(x, z, sc) {
      var y = K.height(x, z) - 0.2, lean = rr(-0.18, 0.18), lx = rr(-0.18, 0.18), h = rr(3.6, 5.0) * sc;
      E.add(new THREE.CylinderGeometry(0.14 * sc, 0.3 * sc, h, 10, 4), bark, x + lean * h * 0.22, y + h / 2, z + lx * h * 0.22, { rz: -lean, rx: lx });
      var cx = x + lean * h * 0.55, cz2 = z + lx * h * 0.55, cy = y + h;
      E.add(new THREE.CylinderGeometry(0.1 * sc, 0.12 * sc, 1.3 * sc, 5), bark, cx - 0.6 * sc, cy - 0.2 * sc, cz2, { rz: 0.6 });
      E.add(new THREE.CylinderGeometry(0.1 * sc, 0.12 * sc, 1.3 * sc, 5), bark, cx + 0.6 * sc, cy - 0.2 * sc, cz2 + 0.3 * sc, { rz: -0.6 });
      var R = rr(2.6, 3.6) * sc;
      E.add(new THREE.SphereGeometry(1, 10, 6), leafC, cx, cy + 0.05 * sc, cz2, { sx: R * 0.86, sy: 0.22 * sc, sz: R * 0.8 });       // dark underside so the sky does not show through
      for (var tier = 0; tier < 3; tier++) {
        var tr = R * (1 - tier * 0.2), ty = cy + (0.15 + tier * 0.3) * sc;
        (rnd() < 0.3 ? LBd : LB).canopy(cx + (tier - 1) * 0.15, ty, cz2, tr, 0.3 * sc, tr * 0.92, Math.round((22 - tier * 5) * lightN), 1.5 * sc, { upper: true, fill: true, tilt: 0.5, lit: 1 });
      }
      K.addCollider(x - 0.35, x + 0.35, z - 0.35, z + 0.35);
    }
    function aloe(x, z, sc) {
      var y = K.height(x, z);
      for (var i = 0; i < 9; i++) { var a = i / 9 * 6.28; E.add(new THREE.ConeGeometry(0.1 * sc, 0.95 * sc, 5), aloeM, x + Math.cos(a) * 0.22 * sc, y + 0.42 * sc, z + Math.sin(a) * 0.22 * sc, { rz: -Math.cos(a) * 0.95, rx: Math.sin(a) * 0.95 }); }
      E.add(new THREE.CylinderGeometry(0.03 * sc, 0.04 * sc, 1.3 * sc, 5), aloeM, x, y + 1.0 * sc, z);
      for (var f = 0; f < 5; f++) E.add(new THREE.ConeGeometry(0.07 * sc, 0.28 * sc, 5), aloeFl, x, y + (1.45 + f * 0.06) * sc, z, { rz: (f - 2) * 0.22, ry: f });
    }
    function euphorbia(x, z, sc) {
      var y = K.height(x, z) - 0.1;
      E.add(new THREE.CylinderGeometry(0.2 * sc, 0.26 * sc, 1.6 * sc, 7), euph, x, y + 0.8 * sc, z);
      for (var i = 0; i < 5; i++) { var a = i / 5 * 6.28 + rnd(), up = rr(1.0, 1.8) * sc; E.add(new THREE.CylinderGeometry(0.14 * sc, 0.17 * sc, up, 7), euph, x + Math.cos(a) * 0.42 * sc, y + 1.5 * sc + up / 2, z + Math.sin(a) * 0.42 * sc); E.add(new THREE.CylinderGeometry(0.06 * sc, 0.09 * sc, 0.5 * sc, 5), euph, x + Math.cos(a) * 0.3 * sc, y + 1.45 * sc, z + Math.sin(a) * 0.3 * sc, { rz: -Math.cos(a) * 1.2, rx: Math.sin(a) * 1.2 }); }
    }
    function quiverTree(x, z, sc) {
      var y = K.height(x, z) - 0.1;
      E.add(new THREE.CylinderGeometry(0.28 * sc, 0.46 * sc, 2.6 * sc, 8), quiver, x, y + 1.3 * sc, z);
      for (var i = 0; i < 4; i++) { var a = i * 1.57 + rnd(), len = 1.8 * sc; var bx = x + Math.cos(a) * 0.5 * sc, bz = z + Math.sin(a) * 0.5 * sc;
        E.add(new THREE.CylinderGeometry(0.08 * sc, 0.16 * sc, len, 6), quiver, bx, y + 3.1 * sc, bz, { rz: -Math.cos(a) * 0.6, rx: Math.sin(a) * 0.6 });
        E.add(new THREE.SphereGeometry(0.55 * sc, 7, 5), quivLeaf, bx + Math.cos(a) * 0.7 * sc, y + 3.9 * sc, bz + Math.sin(a) * 0.7 * sc, { sy: 0.7 }); }
    }
    function termiteMound(x, z, sc) {
      var y = K.height(x, z) - 0.2;
      E.add(new THREE.CylinderGeometry(0.18 * sc, 0.7 * sc, 2.0 * sc, 7), termite, x, y + 1.0 * sc, z);
      E.add(new THREE.ConeGeometry(0.34 * sc, 0.6 * sc, 6), termite, x + 0.1, y + 2.2 * sc, z);
      E.add(new THREE.SphereGeometry(0.55 * sc, 7, 5), termite, x + 0.45 * sc, y + 0.2, z + 0.2, { sy: 0.55 });
      K.addCollider(x - 0.55 * sc, x + 0.55 * sc, z - 0.55 * sc, z + 0.55 * sc);
    }
    function boulder(x, z, s, collide) {
      var y = K.height(x, z), v = Math.floor(rnd() * 5);
      E.add(NA.rockGeo(v), granite, x, y + s * 0.3, z, { ry: rnd() * 6.3, sx: s * rr(0.95, 1.35), sy: s * rr(0.7, 1.0), sz: s * rr(0.9, 1.25) });
      if (collide && s > 0.7) K.addCollider(x - s * 0.8, x + s * 0.8, z - s * 0.8, z + s * 0.8);
    }
    function koppie(cx, cz, R, n) {
      for (var i = 0; i < n; i++) {
        var a = rnd() * 6.28, d = rnd() * R, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, s = rr(0.9, 2.2) * (1.2 - d / (R * 1.6));
        boulder(x, z, s, true);
        if (rnd() < 0.5) { var y = K.height(x, z); E.add(NA.rockGeo(Math.floor(rnd() * 5)), granite, x + rr(-0.4, 0.4), y + s * 0.95, z + rr(-0.4, 0.4), { ry: rnd() * 6.3, sx: s * 0.75, sy: s * 0.55, sz: s * 0.7 }); }
      }
      // a quiver tree or aloe growing out of the rock
      aloe(cx + rr(-2, 2), cz + rr(-2, 2), 1.2);
    }

    // ---- placement ----
    var n = 0, tries = 0;
    // baobabs in a loose scatter on the plain
    while (n < 14 && tries++ < 400) { var x = rr(-50, 110), z = rr(-70, 52); if (!free(x, z, 3.2, true) || slope(x, z) > 0.5 || K.dist(x, z, 52, 30) < 12) continue; baobab(x, z, rr(0.75, 1.25)); n++; }
    // umbrella thorns: more on the flanks and near the river
    n = 0; tries = 0;
    while (n < 34 && tries++ < 700) { var ax = rr(-75, 135), az = rr(-78, 56); if (!free(ax, az, 1.2) || slope(ax, az) > 0.7 || vnoise(ax, az) < 0.35) continue; acacia(ax, az, rr(0.8, 1.3)); n++; }
    // stony north slopes: aloe, euphorbia, quiver trees
    n = 0; tries = 0;
    while (n < 26 && tries++ < 600) { var bx = rr(-30, 70), bz = rr(-100, -36); if (!free(bx, bz, 0.8) || K.dist(bx, bz, 14, -80) < 7) continue; (n % 3 === 0 ? euphorbia : aloe)(bx, bz, rr(0.85, 1.4)); n++; }
    for (var q = 0; q < 7; q++) { var qx = rr(-10, 60), qz = rr(-110, -70); if (free(qx, qz, 1.0) && K.dist(qx, qz, 14, -80) > 6) quiverTree(qx, qz, rr(0.9, 1.5)); }
    // termite mounds on the plain
    n = 0; tries = 0;
    while (n < 14 && tries++ < 300) { var tx = rr(-60, 125), tz = rr(-60, 55); if (!free(tx, tz, 1.0) || slope(tx, tz) > 0.5) continue; termiteMound(tx, tz, rr(0.8, 1.5)); n++; }
    // granite koppies (rock outcrops), away from the playable core
    [[-76, 30, 7, 11], [92, -34, 8, 13], [118, 22, 6, 9], [-80, -44, 7, 10], [70, 46, 5, 7], [-22, -108, 9, 13], [54, -100, 8, 11], [-62, 52, 5, 7]].forEach(function (k) { koppie(k[0], k[1], k[2], k[3]); });
    // scattered boulders
    n = 0; tries = 0;
    while (n < 40 && tries++ < 500) { var rx = rr(-85, 140), rz = rr(-110, 58); if (!free(rx, rz, 0.8)) continue; boulder(rx, rz, rr(0.35, 0.9), true); n++; }

    // ---- driftwood and dead reeds in the dry river ----
    for (var d = 0; d < 9; d++) {
      var dx = rr(-48, 84), dz = K.cz(dx) + rr(-1.2, 1.2), dy = K.height(dx, dz);
      E.add(new THREE.CylinderGeometry(0.1, 0.14, rr(1.4, 2.8), 6), barkD, dx, dy + 0.15, dz, { rz: Math.PI / 2 + rr(-0.2, 0.2), ry: rr(0, 3) });
    }
    Env.flushed = E.finish();
    var lm = LB.mesh(NA.leafMaterial()), lmd = LBd.mesh(NA.leafDryMaterial()); if (lm) scene.add(lm); if (lmd) scene.add(lmd);

    // ---- instanced grass and shrubs and pebbles ----
    // grass tuft: four crossed tapered blades, dark at the root, pale at the tip (vertex colours)
    function tuftGeo() {
      var pos = [], col = [], idx = [], base = 0, blades = 6;
      for (var b = 0; b < blades; b++) {
        var a = b / blades * 3.14 + 0.3, w = 0.08, h = 0.45 + (b % 3) * 0.18, dx = Math.cos(a), dz = Math.sin(a), lean = 0.12 * (b % 2 ? 1 : -1);
        pos.push(-dx * w, 0, -dz * w, dx * w, 0, dz * w, lean, h, lean * 0.5); col.push(0.45, 0.4, 0.2, 0.45, 0.4, 0.2, 1, 1, 0.8); idx.push(base, base + 1, base + 2); base += 3;
      }
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
    }
    function scatterInstanced(geo, material, count, place, yOff) {
      var im = new THREE.InstancedMesh(geo, material, count), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), k = 0, tr = 0;
      while (k < count && tr++ < count * 14) {
        var p = place(); if (!p) continue;
        e.set(p.rx || 0, rnd() * 6.3, p.rz || 0); q.setFromEuler(e);
        m.compose(new THREE.Vector3(p.x, K.height(p.x, p.z) + (yOff || 0) + (p.y || 0), p.z), q, new THREE.Vector3(p.sx, p.sy, p.sz));
        im.setMatrixAt(k, m); if (p.c !== undefined) { c.setHex(p.c); c.offsetHSL(rr(-0.02, 0.02), rr(-0.08, 0.08), rr(-0.06, 0.06)); im.setColorAt(k, c); }
        k++;
      }
      im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; scene.add(im); return im;
    }
    var grassMat = NA.grassMaterial(false), weedMat = NA.grassMaterial(true);
    var GR = [0xd8c878, 0xc8b864, 0xe0d08a, 0xa8b45c, 0xbfa55a];
    scatterInstanced(NA.grassGeo(false), grassMat, K.light ? 1100 : 2800, function () {
      var x = rr(K.bounds.x0 + 2, K.bounds.x1 - 2), z = rr(K.bounds.z0 + 2, K.bounds.z1 - 2);
      if (K.dist(x, z, K.player.x, K.player.z) < 0.01) return null;
      if (vnoise(x, z) < 0.46 && rnd() < 0.7) return null;
      if (z < -75 || Math.abs(z - K.cz(x)) < 1.6 && x > -56 || K.dist(x, z, 0, -6) < 9.5 || K.blocked(x, z, 0.5) || (x < -52 && z > -6 && z < 14)) return null;
      var s = rr(0.5, 1.0); return { x: x, z: z, sx: s, sy: s * rr(0.6, 1.1), sz: s, c: GR[Math.floor(rnd() * GR.length)] };
    });
    // taller seeding weeds and reeds along the river banks and in the bed
    scatterInstanced(NA.grassGeo(true), weedMat, K.light ? 320 : 800, function () {
      var x = rr(-52, 86), z = K.cz(x) + (rnd() < 0.5 ? 1 : -1) * rr(1.2, 4.6);
      if (K.blocked(x, z, 0.4)) return null;
      var s = rr(0.8, 1.2); return { x: x, z: z, sx: s, sy: s * rr(1.4, 2.0), sz: s, c: rnd() < 0.5 ? 0xa8b860 : 0xd8c47a };
    });
    // wild weed patches scattered over the plain (taller, greener clumps)
    scatterInstanced(NA.grassGeo(true), weedMat, K.light ? 160 : 420, function () {
      var x = rr(K.bounds.x0 + 4, K.bounds.x1 - 4), z = rr(K.bounds.z0 + 4, K.bounds.z1 - 4);
      if (!free(x, z, 0.4) || vnoise(x, z) < 0.5 || z < -78) return null;
      var s = rr(0.7, 1.1); return { x: x, z: z, sx: s, sy: s * rr(0.9, 1.5), sz: s, c: rnd() < 0.5 ? 0x9cae58 : 0xc8b868 };
    });
    // mopane and thorn scrub
    var shrubB = new NA.LeafBatch(); shrubB.canopy(0, 0.45, 0, 0.8, 0.55, 0.8, K.light ? 16 : 34, 0.8, { fill: true, tilt: 1.2 });
    var shrubGeo = shrubB.mesh(NA.leafMaterial()).geometry, shrubMat = NA.leafMaterial();
    var SC = [0x55702f, 0x647d38, 0x4a6230, 0x7a7a3c];
    scatterInstanced(shrubGeo, shrubMat, K.light ? 70 : 170, function () {
      var x = rr(K.bounds.x0 + 3, K.bounds.x1 - 3), z = rr(K.bounds.z0 + 3, K.bounds.z1 - 3);
      if (!free(x, z, 0.5) || vnoise(x, z) < 0.42) return null;
      var s = rr(0.8, 1.6); return { x: x, z: z, y: 0.05, sx: s * 1.2, sy: s * 0.9, sz: s, c: SC[Math.floor(rnd() * 4)] };
    });
    // river pebbles and gravel bars
    var pebGeo = new THREE.DodecahedronGeometry(0.16, 0), pebMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    var PC = [0xd8d2c4, 0x9a8f80, 0xb0603a, 0x8a8a88, 0xe6dcc6];
    scatterInstanced(pebGeo, pebMat, K.light ? 400 : 1100, function () {
      var x = rr(-52, 88), z = K.cz(x) + rr(-2.4, 2.4);
      var s = rr(0.4, 1.2); return { x: x, z: z, y: 0.02, sx: s * 1.3, sy: s * 0.55, sz: s, c: PC[Math.floor(rnd() * PC.length)] };
    });

    // ---- wildlife ----
    if (!K.light) buildAnimals();
    buildVultures();
  };

  // ---------------- springbok: a cartoon antelope ----------------
  function antelope(sc) {
    var M = K.bmat(), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    var tan = K.flat(0xc79a5a), white = K.flat(0xf1e8d6), stripe = K.flat(0x5a3a22), dark = K.flat(0x2a1a10);
    function m(geo, mat, x, y, z, o, p) { var me = new THREE.Mesh(geo, mat); me.position.set(x, y, z); if (o) me.rotation.set(o[0], o[1], o[2]); if (o && o.sc) me.scale.set(o.sc[0], o.sc[1], o.sc[2]); me.castShadow = false; (p || body).add(me); return me; }
    m(new THREE.CapsuleGeometry(0.27, 0.62, 5, 10), tan, 0, 0.98, 0, [0, 0, Math.PI / 2]);
    m(new THREE.CapsuleGeometry(0.22, 0.6, 4, 8), white, 0, 0.83, 0.02, [0, 0, Math.PI / 2]).scale.set(0.8, 1, 0.75);
    m(new THREE.BoxGeometry(0.9, 0.05, 0.1), stripe, 0, 0.95, -0.24);
    var neck = new THREE.Group(); neck.position.set(-0.55, 1.08, 0); body.add(neck);
    m(new THREE.CylinderGeometry(0.1, 0.16, 0.62, 8), tan, -0.1, 0.22, 0, [0, 0, 0.75], neck);
    var head = new THREE.Group(); head.position.set(-0.38, 0.5, 0); neck.add(head);
    m(new THREE.SphereGeometry(0.16, 10, 8), tan, 0, 0, 0, null, head).scale.set(1.5, 0.9, 0.85);
    m(new THREE.SphereGeometry(0.07, 8, 6), dark, -0.24, -0.02, 0, null, head);
    m(new THREE.SphereGeometry(0.06, 8, 6), white, -0.08, 0.05, 0.11, null, head); m(new THREE.SphereGeometry(0.06, 8, 6), white, -0.08, 0.05, -0.11, null, head);
    [-1, 1].forEach(function (s) {
      m(new THREE.ConeGeometry(0.05, 0.3, 5), tan, 0.09, 0.2, s * 0.08, [s * 0.3, 0, 0.2], head);
      m(new THREE.TorusGeometry(0.11, 0.02, 5, 10, 3.0), dark, 0.05, 0.3, s * 0.1, [0, 0, 1.1], head);
    });
    var legs = [];
    [[-0.38, 0.13], [-0.38, -0.13], [0.38, 0.13], [0.38, -0.13]].forEach(function (p) {
      var leg = new THREE.Group(); leg.position.set(p[0], 0.78, p[1]); body.add(leg);
      m(new THREE.CylinderGeometry(0.05, 0.035, 0.78, 6), tan, 0, -0.39, 0, null, leg); m(new THREE.SphereGeometry(0.045, 6, 5), dark, 0, -0.79, 0, null, leg);
      legs.push(leg);
    });
    m(new THREE.ConeGeometry(0.1, 0.32, 6), white, 0.58, 1.05, 0, [0, 0, -1.2]);
    g.scale.setScalar(sc); g.userData = { legs: legs, neck: neck, head: head };
    return g;
  }

  function buildAnimals() {
    var homes = [[98, 36], [-72, 40], [104, -30]];
    homes.forEach(function (h, hi) {
      for (var i = 0; i < (hi === 0 ? 5 : 3); i++) {
        var g = antelope(rr(0.88, 1.08)), x = h[0] + rr(-6, 6), z = h[1] + rr(-6, 6);
        g.position.set(x, K.height(x, z), z); K.scene.add(g);
        Env.animals.push({ g: g, x: x, z: z, hx: h[0], hz: h[1], state: 'graze', t: rr(2, 8), tx: x, tz: z, yaw: rnd() * 6, run: 0 });
      }
    });
  }
  function buildVultures() {
    var mat = new THREE.MeshLambertMaterial({ color: 0x2a2420, side: THREE.DoubleSide });
    for (var i = 0; i < 4; i++) {
      var g = new THREE.Group();
      var body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.6, 4, 8), mat); body.rotation.x = Math.PI / 2; g.add(body);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), K.flat(0xc79a8a)); head.position.z = -0.6; g.add(head);
      var wings = [];
      [-1, 1].forEach(function (s) { var w = new THREE.Group(); var wm = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.7), mat); wm.position.x = s * 1.3; w.add(wm); g.add(w); wings.push(w); });
      g.userData.wings = wings; K.scene.add(g);
      Env.birds.push({ g: g, cx: 52 + (i % 2) * 8, cz: 30 + (i > 1 ? 8 : -4), r: 22 + i * 6, a: i * 1.6, alt: 42 + i * 5, sp: 0.16 + i * 0.015 });
    }
  }

  Env.update = function (dt, now) {
    var P = K.player;
    Env.animals.forEach(function (a) {
      var dp = K.dist(a.x, a.z, P.x, P.z), u = a.g.userData, spd = 0;
      if (dp > 85) { a.g.visible = false; return; } a.g.visible = true;
      if (dp < 13 && a.state !== 'flee') { a.state = 'flee'; a.t = rr(3, 5); var ang = Math.atan2(a.z - P.z, a.x - P.x) + rr(-0.5, 0.5); a.tx = a.x + Math.cos(ang) * 30; a.tz = a.z + Math.sin(ang) * 30; }
      if (a.state === 'flee') { spd = 7.5; a.t -= dt; if (a.t <= 0) { a.state = 'graze'; a.t = rr(4, 10); } }
      else if (a.state === 'walk') { spd = 1.3; a.t -= dt; if (a.t <= 0 || K.dist(a.x, a.z, a.tx, a.tz) < 1) { a.state = 'graze'; a.t = rr(5, 12); } }
      else { a.t -= dt; if (a.t <= 0) { a.state = 'walk'; a.t = rr(4, 8); a.tx = a.hx + rr(-12, 12); a.tz = a.hz + rr(-12, 12); } }
      if (spd > 0) {
        var want = Math.atan2(a.tz - a.z, a.tx - a.x), dy = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw)); a.yaw += dy * Math.min(1, dt * 6);
        var nx = a.x + Math.cos(a.yaw) * spd * dt, nz = a.z + Math.sin(a.yaw) * spd * dt;
        if (nx > K.bounds.x0 + 4 && nx < K.bounds.x1 - 4 && nz > K.bounds.z0 + 4 && nz < K.bounds.z1 - 4 && !K.blocked(nx, nz, 0.6)) { a.x = nx; a.z = nz; } else if (a.state === 'flee') { a.state = 'graze'; }
      }
      a.g.position.set(a.x, K.height(a.x, a.z), a.z); a.g.rotation.y = Math.atan2(Math.sin(a.yaw), -Math.cos(a.yaw));
      var ph = now * (spd > 5 ? 0.02 : 0.008);
      u.legs.forEach(function (l, i) { l.rotation.z = spd > 0 ? Math.sin(ph + (i % 2 ? 0 : Math.PI) + (i > 1 ? 1.2 : 0)) * (spd > 5 ? 0.9 : 0.4) : l.rotation.z * 0.85; });
      u.neck.rotation.z = a.state === 'graze' ? K.lerp(u.neck.rotation.z, 1.05, dt * 3) : K.lerp(u.neck.rotation.z, 0, dt * 4);
      a.g.position.y += spd > 5 ? Math.abs(Math.sin(ph)) * 0.35 : 0;
    });
    Env.birds.forEach(function (b) {
      b.a += b.sp * dt; var x = b.cx + Math.cos(b.a) * b.r, z = b.cz + Math.sin(b.a) * b.r;
      b.g.position.set(x, b.alt + Math.sin(b.a * 3) * 2, z); b.g.rotation.y = -b.a; b.g.rotation.z = -0.25;
      b.g.userData.wings[0].rotation.z = Math.sin(now * 0.003 + b.a) * 0.12; b.g.userData.wings[1].rotation.z = -Math.sin(now * 0.003 + b.a) * 0.12;
    });
  };
})(window.KESA);
