/* Building kit. Every building is assembled from many small parts and then MERGED into one mesh per
   material, so the valley can have detailed architecture at a few dozen draw calls (browser and phone friendly).
   Six distinct types, each with its own silhouette and method of construction:
     rondavel  - round earth house, conical thatch roof (low, round, pointed)
     flatHouse - painted flat-roof house with stepped parapet, reused solar roof and water tank (blocky, bright)
     podHome   - old-world capsule homes, half buried, wrapped in new earth and cloth (egg-shaped, stacked)
     dome      - the clinic: a plastered beehive dome with a rain funnel (round, smooth)
     forge     - open-sided salvage-roof shed with a tall chimney (tall thin stack, slanted roof)
     workshop  - lean-to of salvaged panels and an antenna mast (slanted, asymmetrical)
     granary   - raised clay bin with a thatch hat (small accent)
   Building coordinates: local x is across the front, local z +ve is the front (door side, south by default). */
(function (K) {
  var THREE = window.THREE;
  K.households = [];

  function gmin(x, z, r) {
    var m = K.height(x, z);
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { m = Math.min(m, K.height(x + d[0] * r, z + d[1] * r)); });
    return m;
  }

  // ---- textures (drawn once) ----
  function tex(w, h, draw, rx, ry) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1);
    t.anisotropy = 2; return t;
  }
  var T = {};
  function lit(map, extra) {
    if (!K.light) return new THREE.MeshStandardMaterial(Object.assign({ map: map, bumpMap: map, bumpScale: 2.2, roughness: 0.96, metalness: 0 }, extra || {}));   // relief on the plaster, thatch and stone
    return new THREE.MeshLambertMaterial(Object.assign({ map: map }, extra || {}));
  }
  var flatCache = {};
  function flat(hex, extra) { var k = hex + (extra ? JSON.stringify(extra) : ''); if (!flatCache[k]) flatCache[k] = new THREE.MeshLambertMaterial(Object.assign({ color: hex }, extra || {})); return flatCache[k]; }
  K.flat = flat;

  function materials() {
    if (T.done) return T; T.done = true;
    // litema wall: earth plaster with a painted band of triangles and lines (Sotho/Tswana tradition)
    T.litema = lit(tex(256, 128, function (c, w, h) {
      c.fillStyle = '#c98a55'; c.fillRect(0, 0, w, h);
      for (var i = 0; i < 260; i++) { c.fillStyle = 'rgba(' + (120 + Math.random() * 40 | 0) + ',70,40,0.07)'; c.fillRect(Math.random() * w, Math.random() * h, 14, 3); }
      c.fillStyle = '#efe0bd'; c.fillRect(0, 22, w, 5); c.fillRect(0, 70, w, 5);
      for (var k = 0; k < 16; k++) {
        c.fillStyle = '#efe0bd'; c.beginPath(); c.moveTo(k * 16, 70); c.lineTo(k * 16 + 8, 30); c.lineTo(k * 16 + 16, 70); c.fill();
        c.fillStyle = '#5a3a26'; c.beginPath(); c.moveTo(k * 16 + 4, 70); c.lineTo(k * 16 + 8, 44); c.lineTo(k * 16 + 12, 70); c.fill();
      }
      c.fillStyle = '#3f8f85'; for (var m = 0; m < 16; m++) c.fillRect(m * 16 + 6, 84, 4, 4);
      c.fillStyle = '#7a4a2c'; c.fillRect(0, 100, w, 28);                        // stained plinth
    }, 3, 1));
    T.litemaDark = lit(tex(256, 128, function (c, w, h) {
      c.fillStyle = '#a56a42'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#e7d4a8'; for (var k = 0; k < 8; k++) { c.beginPath(); c.moveTo(k * 32, 90); c.lineTo(k * 32 + 16, 26); c.lineTo(k * 32 + 32, 90); c.lineTo(k * 32 + 16, 64); c.fill(); }
      c.fillStyle = '#2f7a72'; c.fillRect(0, 96, w, 6); c.fillStyle = '#6a4024'; c.fillRect(0, 106, w, 22);
    }, 3, 1));
    // thatch: long golden strokes
    T.thatch = lit(tex(128, 128, function (c, w, h) {
      c.fillStyle = '#b8964e'; c.fillRect(0, 0, w, h);
      for (var i = 0; i < 420; i++) { var x = Math.random() * w; c.strokeStyle = 'rgba(' + (90 + Math.random() * 80 | 0) + ',' + (70 + Math.random() * 50 | 0) + ',30,0.55)'; c.lineWidth = 1 + Math.random() * 1.5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + (Math.random() - 0.5) * 6, h); c.stroke(); }
      c.fillStyle = 'rgba(60,40,10,0.35)'; for (var r = 1; r < 5; r++) c.fillRect(0, r * 26, w, 3);
    }, 4, 2));
    // bold flat-house mural (Ndebele-inspired geometry): black-outlined colour blocks
    function mural(pal) {
      return lit(tex(256, 256, function (c, w, h) {
        c.fillStyle = pal[0]; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#1a1410'; c.lineWidth = 6;
        function step(x, y, s, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + 4 * s); c.lineTo(x, y + 3 * s); c.lineTo(x + s, y + 3 * s); c.lineTo(x + s, y + 2 * s); c.lineTo(x + 2 * s, y + 2 * s); c.lineTo(x + 2 * s, y + s); c.lineTo(x + 3 * s, y + s); c.lineTo(x + 3 * s, y); c.lineTo(x + 4 * s, y); c.lineTo(x + 4 * s, y + 4 * s); c.closePath(); c.fill(); c.stroke(); }
        step(20, 40, 24, pal[1]); step(140, 40, 24, pal[2]);
        c.fillStyle = pal[3]; c.beginPath(); c.moveTo(128, 150); c.lineTo(170, 190); c.lineTo(128, 230); c.lineTo(86, 190); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = pal[1]; c.beginPath(); c.moveTo(128, 168); c.lineTo(152, 190); c.lineTo(128, 212); c.lineTo(104, 190); c.closePath(); c.fill();
        c.fillStyle = pal[2]; c.fillRect(0, 128, 256, 10); c.strokeRect(0, 128, 256, 10);
        c.fillStyle = '#5fe0c8'; c.fillRect(0, 140, 256, 3);
      }, 1, 1));
    }
    T.muralA = mural(['#efe3c6', '#c9432f', '#2f6fa8', '#e8b53a']);
    T.muralB = mural(['#e9d3a0', '#2f8f6a', '#c9432f', '#f0e7d2']);
    T.muralC = mural(['#d9e4e0', '#e8a23a', '#3f5fb0', '#c9432f']);
    // plaster dome with ribs
    T.plaster = lit(tex(256, 128, function (c, w, h) {
      c.fillStyle = '#e6dcc3'; c.fillRect(0, 0, w, h);
      for (var i = 0; i < 200; i++) { c.fillStyle = 'rgba(150,120,80,0.06)'; c.fillRect(Math.random() * w, Math.random() * h, 20, 6); }
      c.strokeStyle = 'rgba(70,150,140,0.85)'; c.lineWidth = 3; for (var r = 0; r < 8; r++) { c.beginPath(); c.moveTo(r * 32, 0); c.lineTo(r * 32, h); c.stroke(); }
      c.fillStyle = '#5fe0c8'; c.fillRect(0, 60, w, 2);
    }, 2, 1));
    // dry-stone
    T.stone = lit(tex(128, 64, function (c, w, h) {
      c.fillStyle = '#8a7a64'; c.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 13) for (var x = (y / 13 % 2) * 12; x < w; x += 25) { c.fillStyle = 'hsl(30,' + (10 + Math.random() * 12) + '%,' + (38 + Math.random() * 20) + '%)'; c.fillRect(x + 1, y + 1, 23, 11); }
    }, 2, 1));
    // old-world capsule shell: pale composite with panel lines and dead solar tint
    T.pod = lit(tex(128, 128, function (c, w, h) {
      c.fillStyle = '#c9cdc6'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(80,85,85,0.5)'; c.lineWidth = 2; for (var i = 1; i < 4; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, h); c.stroke(); }
      c.beginPath(); c.moveTo(0, 64); c.lineTo(w, 64); c.stroke();
      for (var k = 0; k < 90; k++) { c.fillStyle = 'rgba(140,90,50,0.08)'; c.fillRect(Math.random() * w, Math.random() * h, 16, 8); }
      c.fillStyle = 'rgba(40,70,80,0.35)'; c.fillRect(34, 66, 60, 26);
    }, 2, 1));
    T.rustSheet = lit(tex(64, 64, function (c, w, h) {
      c.fillStyle = '#8a5a3a'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 2;
      for (var i = 0; i < 8; i++) { c.beginPath(); c.moveTo(i * 8 + 4, 0); c.lineTo(i * 8 + 4, h); c.stroke(); }
      for (var j = 0; j < 40; j++) { c.fillStyle = 'rgba(160,80,30,0.25)'; c.fillRect(Math.random() * w, Math.random() * h, 10, 6); }
    }, 2, 2));
    T.earth = flat(0xb5703c); T.earthD = flat(0x8f5530); T.timber = flat(0x6b4a2c); T.timberD = flat(0x4a3220);
    T.dark = new THREE.MeshBasicMaterial({ color: 0x1d140e }); T.cloth = flat(0xd6b15c, { side: THREE.DoubleSide });
    T.clothR = flat(0xb84a3a, { side: THREE.DoubleSide }); T.clothT = flat(0x2f8f8a, { side: THREE.DoubleSide });
    T.metal = flat(0x5a5f66); T.metalL = flat(0x9aa0a4); T.solar = new THREE.MeshLambertMaterial({ color: 0x24324a, emissive: 0x050a14 });
    T.brick = flat(0x9a5a3e); T.white = flat(0xe9e4d4); T.rope = flat(0x8a6a3a); T.glow = new THREE.MeshBasicMaterial({ color: 0x5fe0c8 });
    T.gold = new THREE.MeshBasicMaterial({ color: 0xf0c060 }); T.green = flat(0x5f8a45);
    return T;
  }
  K.bmat = materials;

  // ---- the merging builder ----
  function Builder(cx, cz, yaw, baseY) {
    this.cx = cx; this.cz = cz; this.yaw = yaw || 0; this.by = (baseY === undefined) ? K.height(cx, cz) : baseY;
    this.list = []; this.tmpM = new THREE.Matrix4(); this.base = new THREE.Matrix4().compose(new THREE.Vector3(cx, this.by, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, this.yaw, 0)), new THREE.Vector3(1, 1, 1));
  }
  // o: {rx,ry,rz,sx,sy,sz}; position is local (x right, y up, z front)
  Builder.prototype.add = function (geo, material, x, y, z, o) {
    o = o || {};
    var q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'));
    var m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(o.sx || 1, o.sy || 1, o.sz || 1));
    m.premultiply(this.base);
    this.list.push({ g: geo, m: material, mx: m });
    return this;
  };
  Builder.prototype.world = function (lx, ly, lz) { return new THREE.Vector3(lx, ly, lz).applyMatrix4(this.base); };
  Builder.prototype.finish = function () {
    var groups = new Map();
    this.list.forEach(function (it) { var a = groups.get(it.m); if (!a) { a = []; groups.set(it.m, a); } a.push(it); });
    var out = [];
    groups.forEach(function (items, material) {
      var pos = [], nor = [], uv = [], col = [], hasCol = false, nm = new THREE.Matrix3();
      items.forEach(function (it) {
        var g = it.g.index ? it.g.toNonIndexed() : it.g;
        var p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, cl = g.attributes.color, v = new THREE.Vector3(); if (cl) hasCol = true;
        nm.getNormalMatrix(it.mx);
        for (var i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(it.mx); pos.push(v.x, v.y, v.z);
          if (n) { v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); } else nor.push(0, 1, 0);
          if (u) uv.push(u.getX(i), u.getY(i)); else uv.push(0, 0);
          if (cl) col.push(cl.getX(i), cl.getY(i), cl.getZ(i)); else col.push(1, 1, 1);
        }
      });
      var bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (hasCol) bg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      var me = new THREE.Mesh(bg, material); me.castShadow = true; me.receiveShadow = true; K.scene.add(me); out.push(me);
    });
    this.list = [];
    return out;
  };
  K.Builder = Builder;

  // lamp window: a single separate mesh so the settlement lamps can switch on at dusk and after the water
  function lampWindow(B, lx, ly, lz, w, h, ry) {
    var lm = new THREE.MeshBasicMaterial({ color: 0x2a1f18 });
    var win = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lm);
    var p = B.world(lx, ly, lz); win.position.copy(p); win.rotation.y = B.yaw + (ry || 0); K.scene.add(win);
    K.lamps.push({ mat: lm, x: p.x, on: false });
  }
  function collideBox(B, lx, lz, w, d) {
    var p = B.world(lx, 0, lz), hw = Math.abs(Math.cos(B.yaw)) * w / 2 + Math.abs(Math.sin(B.yaw)) * d / 2, hd = Math.abs(Math.sin(B.yaw)) * w / 2 + Math.abs(Math.cos(B.yaw)) * d / 2;
    return K.addCollider(p.x - hw, p.x + hw, p.z - hd, p.z + hd);
  }
  function household(B, name, lx, lz) {
    var p = B.world(lx, 0, lz); K.households.push({ name: name, x: p.x, z: p.z, served: false, pos: new THREE.Vector3(p.x, K.height(p.x, p.z) + 1.2, p.z) });
  }
  function pot(B, lx, lz) {
    B.add(new THREE.SphereGeometry(0.28, 10, 8), flat(0x9a5030), lx, 0.28, lz, { sy: 1.1 });
    B.add(new THREE.CylinderGeometry(0.16, 0.22, 0.14, 10), flat(0x9a5030), lx, 0.6, lz);
  }

  // ---------------- rondavel ----------------
  K.rondavel = function (x, z, r, o) {
    o = o || {}; var M = materials(), by = gmin(x, z, r), B = new Builder(x, z, o.yaw || 0, by - 0.1);
    var h = o.h || 2.3, wall = o.dark ? M.litemaDark : M.litema;
    B.add(new THREE.CylinderGeometry(r + 0.15, r + 0.25, 0.55, 18), M.stone, 0, 0.2, 0);
    B.add(new THREE.CylinderGeometry(r, r, h, 20, 1), wall, 0, 0.5 + h / 2 - 0.3, 0);
    // thatch: two overlapping cones give the shaggy layered eave
    B.add(new THREE.ConeGeometry(r + 0.95, 2.1, 20), M.thatch, 0, h + 0.2 + 1.05, 0);
    B.add(new THREE.ConeGeometry(r + 0.75, 1.3, 20), M.thatch, 0, h + 0.05 + 0.65, 0, { ry: 0.4 });
    B.add(new THREE.TorusGeometry(r + 0.55, 0.05, 6, 24), M.rope, 0, h + 0.35, 0, { rx: Math.PI / 2 });
    B.add(new THREE.CylinderGeometry(0.04, 0.06, 0.7, 6), M.timber, 0, h + 2.45, 0);
    B.add(new THREE.SphereGeometry(0.17, 8, 6), flat(0x9a5030), 0, h + 2.9, 0, { sy: 1.2 });                   // clay pot finial
    // doorway with a timber frame, and a wide step
    B.add(new THREE.BoxGeometry(0.95, 1.75, 0.3), M.dark, 0, 0.95, r - 0.05);
    B.add(new THREE.BoxGeometry(0.12, 1.85, 0.16), M.timber, -0.55, 0.95, r + 0.04); B.add(new THREE.BoxGeometry(0.12, 1.85, 0.16), M.timber, 0.55, 0.95, r + 0.04);
    B.add(new THREE.BoxGeometry(1.4, 0.16, 0.2), M.timber, 0, 1.92, r + 0.04);
    B.add(new THREE.BoxGeometry(1.5, 0.15, 0.7), M.stone, 0, 0.0, r + 0.4);
    // porch poles holding a cloth, a pot and a drying rack
    B.add(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), M.timber, -1.0, 1.0, r + 0.9); B.add(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), M.timber, 1.0, 1.0, r + 0.9);
    B.add(new THREE.BoxGeometry(2.3, 0.04, 1.1), o.cloth === 'r' ? M.clothR : o.cloth === 't' ? M.clothT : M.cloth, 0, 2.05, r + 0.5, { rx: 0.22 });
    pot(B, r * 0.85, r + 0.5);
    lampWindow(B, -r * 0.7, 1.5, r * 0.72, 0.6, 0.5, 0.0);
    B.finish(); collideBox(B, 0, 0, r * 1.8, r * 1.8);
    if (o.household) household(B, o.household, 0, r + 1.6);
    return B;
  };

  // ---------------- painted flat house ----------------
  K.flatHouse = function (x, z, w, d, o) {
    o = o || {}; var M = materials(), by = gmin(x, z, Math.max(w, d) / 2), B = new Builder(x, z, o.yaw || 0, by - 0.1);
    var h = o.h || 3.4, mural = o.mural === 'b' ? M.muralB : o.mural === 'c' ? M.muralC : M.muralA;
    B.add(new THREE.BoxGeometry(w + 0.3, 0.5, d + 0.3), M.stone, 0, 0.15, 0);
    B.add(new THREE.BoxGeometry(w, h, d), M.earth, 0, 0.4 + h / 2 - 0.25, 0);
    // front mural panels either side of the door, set a little proud of the wall
    B.add(new THREE.BoxGeometry(w * 0.34, h * 0.82, 0.08), mural, -w * 0.3, 0.4 + h * 0.4, d / 2 + 0.05);
    B.add(new THREE.BoxGeometry(w * 0.24, h * 0.82, 0.08), mural, w * 0.36, 0.4 + h * 0.4, d / 2 + 0.05);
    B.add(new THREE.BoxGeometry(0.9, 1.9, 0.25), M.dark, w * 0.04, 1.3, d / 2 - 0.02);
    B.add(new THREE.BoxGeometry(1.35, 0.16, 0.22), M.timber, w * 0.04, 2.3, d / 2 + 0.06);
    // stepped parapet: each corner stands taller, and the roof dips between
    var top = 0.4 + h - 0.25;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) {
      B.add(new THREE.BoxGeometry(0.7, 0.9, 0.7), M.earthD, c[0] * (w / 2 - 0.2), top + 0.35, c[1] * (d / 2 - 0.2));
      B.add(new THREE.BoxGeometry(0.45, 0.4, 0.45), mural, c[0] * (w / 2 - 0.2), top + 1.0, c[1] * (d / 2 - 0.2));
    });
    B.add(new THREE.BoxGeometry(w, 0.35, 0.3), M.earthD, 0, top + 0.1, d / 2 - 0.15); B.add(new THREE.BoxGeometry(w, 0.35, 0.3), M.earthD, 0, top + 0.1, -d / 2 + 0.15);
    B.add(new THREE.BoxGeometry(0.3, 0.35, d), M.earthD, -w / 2 + 0.15, top + 0.1, 0); B.add(new THREE.BoxGeometry(0.3, 0.35, d), M.earthD, w / 2 - 0.15, top + 0.1, 0);
    // reused technology on the roof: old solar panels on a tilted frame, and a water tank on stilts
    B.add(new THREE.BoxGeometry(w * 0.5, 0.06, 1.3), M.solar, -w * 0.15, top + 0.95, -d * 0.1, { rx: -0.45 });
    B.add(new THREE.BoxGeometry(w * 0.5 + 0.1, 0.04, 1.4), M.metalL, -w * 0.15, top + 0.9, -d * 0.1, { rx: -0.45 });
    B.add(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 12), M.metal, w * 0.3, top + 1.45, -d * 0.15);
    [[-0.35, -0.35], [0.35, 0.35], [-0.35, 0.35], [0.35, -0.35]].forEach(function (p) { B.add(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 5), M.timber, w * 0.3 + p[0], top + 0.55, -d * 0.15 + p[1]); });
    // awning made from a tubular old-world frame and a coloured cloth, plus a ladder to the roof
    B.add(new THREE.BoxGeometry(w * 0.6, 0.04, 1.6), o.cloth === 'r' ? M.clothR : M.clothT, w * 0.04, 2.7, d / 2 + 0.85, { rx: 0.2 });
    B.add(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 6), M.metalL, -w * 0.22, 1.35, d / 2 + 1.5); B.add(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 6), M.metalL, w * 0.3, 1.35, d / 2 + 1.5);
    B.add(new THREE.BoxGeometry(0.08, h + 1, 0.04), M.timber, w / 2 + 0.05, (h + 1) / 2, d * 0.2, { rz: 0.0 }); B.add(new THREE.BoxGeometry(0.08, h + 1, 0.04), M.timber, w / 2 + 0.55, (h + 1) / 2, d * 0.2);
    for (var i = 0; i < 7; i++) B.add(new THREE.BoxGeometry(0.6, 0.04, 0.05), M.timber, w / 2 + 0.3, 0.4 + i * 0.55, d * 0.2);
    lampWindow(B, -w * 0.32, 1.8, d / 2 + 0.12, 0.8, 0.6, 0);
    B.finish(); collideBox(B, 0, 0, w, d);
    if (o.household) household(B, o.household, w * 0.04, d / 2 + 1.6);
    return B;
  };

  // ---------------- pod home (the old world's capsule housing, now lived in) ----------------
  K.podHome = function (x, z, o) {
    o = o || {}; var M = materials(), by = gmin(x, z, 2.4), B = new Builder(x, z, o.yaw || 0, by - 0.2);
    function pod(px, py, pz, len, r, ry) {
      B.add(new THREE.CapsuleGeometry(r, len, 6, 16), M.pod, px, py, pz, { rz: Math.PI / 2, ry: ry || 0, sy: 1, sz: 0.92 });
      // windows as dark ovals along the side, door hatch, and the patched seam
      B.add(new THREE.SphereGeometry(0.42, 12, 8), M.dark, px - len * 0.15, py + 0.2, pz + r * 0.9, { sz: 0.25, sy: 0.85 });
      B.add(new THREE.SphereGeometry(0.34, 12, 8), M.dark, px + len * 0.22, py + 0.2, pz + r * 0.92, { sz: 0.25, sy: 0.85 });
      B.add(new THREE.TorusGeometry(r * 0.98, 0.05, 6, 20), M.metal, px + len * 0.42, py, pz, { ry: Math.PI / 2 });
    }
    pod(0, 1.45, 0, 4.2, 1.5);
    pod(0.9, 3.55, -0.3, 2.6, 1.0, 0.15);                                           // the second pod rides on top, twisted
    B.add(new THREE.BoxGeometry(3.4, 0.35, 2.0), M.timber, -0.2, 0.15, 2.0);           // deck
    B.add(new THREE.BoxGeometry(1.0, 1.9, 0.2), M.dark, -1.1, 1.0, 1.52);
    // new skin: rammed earth berm and clay skirt up the low side, cloth canopy, solar fabric
    B.add(new THREE.SphereGeometry(2.4, 12, 8), M.earth, 0, 0.0, -0.4, { sy: 0.55, sx: 1.5 });
    B.add(new THREE.BoxGeometry(3.6, 0.05, 2.0), M.clothT, 0.1, 3.0, 1.9, { rx: 0.3 });
    B.add(new THREE.CylinderGeometry(0.05, 0.05, 3.0, 6), M.metalL, -1.6, 1.5, 2.8); B.add(new THREE.CylinderGeometry(0.05, 0.05, 3.0, 6), M.metalL, 1.7, 1.5, 2.8);
    B.add(new THREE.BoxGeometry(2.2, 0.05, 1.1), M.solar, 0.9, 4.78, -0.3, { rx: -0.25 });
    B.add(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 6), M.metal, -0.6, 4.6, -0.3);
    // cables and pipes from the old world used as washing line and gutter
    B.add(new THREE.CylinderGeometry(0.05, 0.05, 4.4, 6), M.dark, 0, 2.0, 2.9, { rz: Math.PI / 2 });
    pot(B, 1.7, 2.5); pot(B, 2.1, 2.2);
    lampWindow(B, 1.3, 1.7, 1.66, 0.7, 0.45, 0);
    B.finish(); collideBox(B, 0, 0.3, 4.6, 3.4);
    if (o.household) household(B, o.household, -1.0, 3.3);
    return B;
  };

  // ---------------- clinic dome ----------------
  K.clinicDome = function (x, z, o) {
    o = o || {}; var M = materials(), by = gmin(x, z, 3.0), B = new Builder(x, z, 0, by - 0.1);
    B.add(new THREE.CylinderGeometry(3.3, 3.5, 0.5, 24), M.stone, 0, 0.15, 0);
    B.add(new THREE.SphereGeometry(3.1, 28, 14, 0, 6.3, 0, 1.55), M.plaster, 0, 0.3, 0, { sy: 0.95 });
    // ribs and a teal glow ring (the ancient intelligence in the architecture)
    B.add(new THREE.TorusGeometry(3.05, 0.07, 6, 32), M.glow, 0, 1.35, 0, { rx: Math.PI / 2, sx: 0.98, sy: 0.98 });
    B.add(new THREE.CylinderGeometry(0.5, 0.9, 0.7, 12), M.white, 0, 3.4, 0);                       // rain funnel
    B.add(new THREE.ConeGeometry(0.85, 0.5, 12, 1, true), M.metalL, 0, 3.85, 0, { sx: 1.0 });
    B.add(new THREE.CylinderGeometry(0.1, 0.1, 1.5, 6), M.metal, 1.2, 2.6, 0.4, { rz: -0.9 });      // gutter pipe to a barrel
    B.add(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 12), M.rustSheet, 2.7, 0.5, 2.6);
    // entrance porch and a shade cloth, herb beds
    B.add(new THREE.BoxGeometry(1.4, 2.0, 1.6), M.white, 0, 1.2, 3.1);
    B.add(new THREE.BoxGeometry(0.9, 1.6, 0.4), M.dark, 0, 1.0, 3.92);
    B.add(new THREE.BoxGeometry(3.6, 0.05, 2.0), M.clothT, 0, 2.55, 4.3, { rx: 0.18 });
    B.add(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), M.timber, -1.7, 1.25, 5.2); B.add(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), M.timber, 1.7, 1.25, 5.2);
    for (var i = 0; i < 6; i++) B.add(new THREE.SphereGeometry(0.34, 8, 6), i % 2 ? M.green : flat(0x7a9a50), -3.6 + (i % 3) * 0.7, 0.2, 3.0 + Math.floor(i / 3) * 0.8, { sy: 0.6 });
    lampWindow(B, -2.0, 1.5, 2.3, 0.6, 0.5, -0.75);
    B.finish(); collideBox(B, 0, 0.5, 6.0, 6.0);
    household(B, 'the clinic', 0, 5.6);
    return B;
  };

  // ---------------- forge (Bokang) ----------------
  K.forge = function (x, z) {
    var M = materials(), by = gmin(x, z, 3.2), B = new Builder(x, z, 0, by - 0.1);
    B.add(new THREE.BoxGeometry(6.4, 0.3, 5.0), M.stone, 0, 0.0, 0);
    [[-3, -2.2], [3, -2.2], [-3, 2.2], [3, 2.2]].forEach(function (p, i) { B.add(new THREE.CylinderGeometry(0.14, 0.17, i < 2 ? 3.6 : 2.8, 7), M.timberD, p[0], (i < 2 ? 3.6 : 2.8) / 2, p[1]); });
    // slanted salvage roof: three old sheets in different colours
    [0x9a4f35, 0x5a6f7a, 0x7a6a3a].forEach(function (c, i) { B.add(new THREE.BoxGeometry(2.3, 0.08, 5.6), flat(c), -2.3 + i * 2.3, 3.4, 0, { rx: 0.0, rz: 0.13 * 0 + 0, ry: 0 }); });
    B.add(new THREE.BoxGeometry(7.2, 0.08, 5.8), M.rustSheet, 0, 3.55, 0, { rx: 0.17 });
    // the chimney: tall, tapering, with ember glow at the mouth
    B.add(new THREE.CylinderGeometry(0.42, 0.75, 5.8, 8), M.brick, -1.9, 2.9, -1.7);
    B.add(new THREE.CylinderGeometry(0.55, 0.45, 0.3, 8), M.brick, -1.9, 5.9, -1.7);
    B.add(new THREE.SphereGeometry(0.34, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff7a2a }), -1.9, 5.7, -1.7, { sy: 0.4 });
    B.add(new THREE.BoxGeometry(2.0, 1.1, 1.3), M.brick, -1.9, 0.6, -1.7);                           // hearth
    B.add(new THREE.BoxGeometry(1.4, 0.15, 0.7), new THREE.MeshBasicMaterial({ color: 0xff6a1e }), -1.9, 1.2, -1.45);   // coals
    // charcoal heap, quench trough, stacked bars, a tyre-rim wheel
    for (var i = 0; i < 8; i++) B.add(new THREE.DodecahedronGeometry(0.3 + (i % 3) * 0.08, 0), flat(0x1d1b1a), 2.0 + Math.cos(i * 1.7) * 0.5, 0.3, -1.4 + Math.sin(i * 1.7) * 0.5);
    B.add(new THREE.BoxGeometry(1.5, 0.6, 0.7), M.rustSheet, 2.4, 0.4, 1.6);
    B.add(new THREE.BoxGeometry(1.4, 0.04, 0.6), new THREE.MeshLambertMaterial({ color: 0x1c2630 }), 2.4, 0.7, 1.6);
    for (var k = 0; k < 5; k++) B.add(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 5), M.metal, -0.5 + k * 0.1, 0.2 + k * 0.1, 2.0, { rz: Math.PI / 2 });
    B.finish(); collideBox(B, -1.9, -1.7, 2.0, 1.3);
    return B;
  };

  // ---------------- workshop (Zuri) ----------------
  K.workshop = function (x, z) {
    var M = materials(), by = gmin(x, z, 3), B = new Builder(x, z, 0.12, by - 0.1);
    B.add(new THREE.BoxGeometry(5.6, 0.25, 4.4), M.stone, 0, 0.0, 0);
    // walls of old capsule doors and pressed panels
    B.add(new THREE.BoxGeometry(5.2, 2.4, 0.2), M.pod, 0, 1.3, -2.0);
    B.add(new THREE.BoxGeometry(0.2, 2.4, 3.6), M.rustSheet, -2.5, 1.3, 0);
    B.add(new THREE.BoxGeometry(0.2, 1.4, 3.6), M.pod, 2.5, 0.8, 0);
    // the roof IS the reused solar array: two tilted panels, a gap for light
    B.add(new THREE.BoxGeometry(2.8, 0.07, 4.8), M.solar, -1.3, 2.9, 0.1, { rz: 0.16, rx: -0.07 });
    B.add(new THREE.BoxGeometry(2.6, 0.07, 4.8), M.solar, 1.3, 2.7, 0.1, { rz: 0.16, rx: -0.07 });
    B.add(new THREE.BoxGeometry(5.8, 0.05, 0.12), M.metalL, 0, 2.85, 2.35); B.add(new THREE.BoxGeometry(5.8, 0.05, 0.12), M.metalL, 0, 2.85, -2.3);
    [[-2.5, 2.2], [2.5, 2.2]].forEach(function (p) { B.add(new THREE.CylinderGeometry(0.09, 0.11, 2.7, 6), M.metal, p[0], 1.35, p[1]); });
    // antenna mast with ribbons, cable coils on pegs, a big reel
    B.add(new THREE.CylinderGeometry(0.05, 0.09, 6.2, 6), M.metal, 3.0, 3.1, -1.6);
    for (var i = 0; i < 4; i++) B.add(new THREE.BoxGeometry(0.03, 0.7, 0.35), i % 2 ? M.clothR : M.clothT, 3.0, 5.5 - i * 0.5, -1.4 - i * 0.05, { ry: 0.3 * i });
    for (var c = 0; c < 4; c++) B.add(new THREE.TorusGeometry(0.34, 0.07, 6, 16), flat(0xc47a3a), -2.3, 1.2 + c * 0.16, -1.2, { ry: Math.PI / 2 });
    B.add(new THREE.CylinderGeometry(0.7, 0.7, 0.5, 14), M.timber, 2.0, 0.35, 2.7, { rz: Math.PI / 2 });
    B.add(new THREE.BoxGeometry(0.06, 0.5, 0.06), M.glow, 0.5, 3.15, -1.9);
    lampWindow(B, -0.8, 1.7, 1.0, 0.6, 0.5, 0.12);
    B.finish(); collideBox(B, 0, 0, 5.6, 4.4);
    return B;
  };

  // ---------------- granary ----------------
  K.granary = function (x, z, o) {
    o = o || {}; var M = materials(), by = gmin(x, z, 1.3), B = new Builder(x, z, 0, by - 0.1);
    for (var i = 0; i < 5; i++) { var a = i / 5 * 6.28; B.add(new THREE.CylinderGeometry(0.13, 0.16, 0.85, 6), M.stone, Math.cos(a) * 0.85, 0.4, Math.sin(a) * 0.85); }
    B.add(new THREE.SphereGeometry(1.25, 16, 12), M.earth, 0, 1.75, 0, { sy: 0.95 });
    B.add(new THREE.TorusGeometry(1.2, 0.05, 5, 18), M.earthD, 0, 1.55, 0, { rx: Math.PI / 2, sx: 1.0 });
    B.add(new THREE.ConeGeometry(1.55, 1.3, 16), M.thatch, 0, 3.15, 0);
    B.add(new THREE.BoxGeometry(0.5, 0.6, 0.2), M.dark, 0, 1.7, 1.15);
    B.finish(); collideBox(B, 0, 0, 1.9, 1.9);
    return B;
  };

  // ---------------- dry-stone enclosure wall with a chevron band (Great Zimbabwe tradition) ----------------
  K.stoneArc = function (cx, cz, r, a0, a1, h) {
    var M = materials(), step = 0.5 / r * 2, n = Math.ceil((a1 - a0) / step);
    var B = new Builder(0, 0, 0, 0);
    var chev = lit(tex(64, 32, function (c, w, hh) { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, w, hh); c.fillStyle = '#5a4a38'; c.fillRect(0, 0, w, hh); c.fillStyle = '#c9b48a'; for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(i * 16, 6); c.lineTo(i * 16 + 8, 26); c.lineTo(i * 16 + 16, 6); c.lineTo(i * 16 + 12, 6); c.lineTo(i * 16 + 8, 18); c.lineTo(i * 16 + 4, 6); c.fill(); } }, 1, 1));
    for (var i = 0; i < n; i++) {
      var a = a0 + (i + 0.5) * (a1 - a0) / n, px = cx + Math.cos(a) * r, pz = cz + Math.sin(a) * r;
      if (K.Env && K.Env.nearPath && K.Env.nearPath(px, pz)) continue;
      var y = K.height(px, pz) - 0.2;
      B.add(new THREE.BoxGeometry(1.1 * (r > 5 ? 1 : 1), h * 0.74, 0.9), M.stone, px, y + h * 0.37, pz, { ry: -a + Math.PI / 2 });
      B.add(new THREE.BoxGeometry(1.1, h * 0.2, 0.92), chev, px, y + h * 0.84, pz, { ry: -a + Math.PI / 2 });
      B.add(new THREE.BoxGeometry(1.2, h * 0.08, 1.0), M.stone, px, y + h * 0.96, pz, { ry: -a + Math.PI / 2 });
      K.addCollider(px - 0.6, px + 0.6, pz - 0.6, pz + 0.6);
    }
    B.finish();
  };
})(window.KESA);
