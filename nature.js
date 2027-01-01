/* Nature kit: painted textures and geometry for trees, grass, rocks and mountains.
   Everything is drawn in code (no image files). Light mode (K.light) uses fewer cards and cheaper materials.
   Used by region.js (trees, grass, rocks, shrubs) and terrain.js (ground detail, distant mountains). */
(function (K) {
  var THREE = window.THREE;
  var N = K.Nature = { time: { value: 0 }, hazeMats: [] };

  // ---------- small helpers ----------
  var s0 = 987654;
  function rnd() { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; }
  function rr(a, b) { return a + rnd() * (b - a); }
  function hash3(x, y, z) { var h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function noise3(x, y, z) {
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = smooth(x - xi), yf = smooth(y - yi), zf = smooth(z - zi);
    function L(a, b, t) { return a + (b - a) * t; }
    return L(L(L(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), xf), L(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), xf), yf),
      L(L(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), xf), L(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), xf), yf), zf);
  }
  N.noise3 = noise3;
  function fbm(x, y, z, o) { var a = 0.5, s = 0, f = 1; for (var i = 0; i < (o || 4); i++) { s += a * noise3(x * f, y * f, z * f); f *= 2.03; a *= 0.5; } return s; }
  N.fbm = fbm;

  function canvasTex(w, h, draw, rx, ry, aniso) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); t.anisotropy = aniso || 2; t.userData = { canvas: cv };
    return t;
  }

  // ---------- textures ----------
  // bark: deep vertical fissures and ridged plates
  N.barkTex = function () {
    return canvasTex(128, 256, function (c, w, h) {
      c.fillStyle = '#6f5f50'; c.fillRect(0, 0, w, h);
      for (var i = 0; i < 260; i++) {                                   // mottled plates
        var x = rnd() * w, y = rnd() * h, pw = 3 + rnd() * 9, ph = 10 + rnd() * 40, l = 70 + rnd() * 50;
        c.fillStyle = 'rgba(' + (l + 10) + ',' + (l - 4) + ',' + (l - 18) + ',0.45)'; c.fillRect(x, y, pw, ph);
      }
      for (var k = 0; k < 46; k++) {                                    // fissures
        var fx = rnd() * w, y0 = rnd() * h; c.strokeStyle = 'rgba(38,28,20,' + (0.22 + rnd() * 0.25) + ')'; c.lineWidth = 1 + rnd() * 1.6; c.beginPath(); c.moveTo(fx, y0);
        for (var s = 0; s < 6; s++) { fx += (rnd() - 0.5) * 5; y0 += 10 + rnd() * 22; c.lineTo(fx, y0); } c.stroke();
      }
      for (var j = 0; j < 120; j++) { c.fillStyle = 'rgba(210,190,160,0.10)'; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 6 + rnd() * 14); }
      // wrap the left and right edges so the texture tiles around a trunk
      var edge = c.getImageData(0, 0, 4, h); c.putImageData(edge, w - 4, 0);
    }, 1, 1);
  };

  // acacia-like compound leaf sprig on transparency. One card = a leafy twig cluster.
  N.leafTex = function (hue) {
    return canvasTex(128, 128, function (c, w, h) {
      c.clearRect(0, 0, w, h);
      var base = hue || [70, 110, 40];
      for (var tw = 0; tw < 9; tw++) {
        var ang = -Math.PI / 2 + (rnd() - 0.5) * 2.6, len = 34 + rnd() * 34, ox = 64 + (rnd() - 0.5) * 50, oy = 70 + rnd() * 40;
        var ex = ox + Math.cos(ang) * len, ey = oy + Math.sin(ang) * len;
        c.strokeStyle = 'rgba(60,44,26,0.85)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ex, ey); c.stroke();
        for (var i = 0; i < 16; i++) {                                    // paired leaflets along the twig
          var t = (i + 1) / 17, px = ox + (ex - ox) * t, py = oy + (ey - oy) * t;
          for (var sd = -1; sd <= 1; sd += 2) {
            var la = ang + sd * (1.15 + rnd() * 0.3), ll = 7 + rnd() * 6, g = (rnd() - 0.5) * 36;
            c.fillStyle = 'rgb(' + Math.max(0, base[0] + g) + ',' + Math.max(0, base[1] + g * 1.2) + ',' + Math.max(0, base[2] + g * 0.5) + ')';
            c.beginPath(); c.ellipse(px + Math.cos(la) * ll * 0.5, py + Math.sin(la) * ll * 0.5, ll * 0.5, 2.2, la, 0, 6.3); c.fill();
          }
        }
      }
    }, 1, 1);
  };

  // weedy grass: many curved blades, a few seed stalks, painted pale so an instance tint can colour it
  N.weedTex = function (seedy) {
    return canvasTex(128, 256, function (c, w, h) {
      c.clearRect(0, 0, w, h);
      var blades = seedy ? 9 : 16;
      for (var b = 0; b < blades; b++) {
        var x0 = 64 + (rnd() - 0.5) * 46, lean = (rnd() - 0.5) * 70, top = 30 + rnd() * 80, wd = 2.6 + rnd() * 3.2, tall = seedy && b % 3 === 0;
        var yT = tall ? 10 + rnd() * 20 : top + 50;
        var cx1 = x0 + lean * 0.2, xT = x0 + lean;
        var g = c.createLinearGradient(0, h, 0, yT); g.addColorStop(0, 'rgb(120,120,80)'); g.addColorStop(0.5, 'rgb(205,200,150)'); g.addColorStop(1, 'rgb(250,245,205)');
        c.fillStyle = g; c.beginPath(); c.moveTo(x0 - wd, h); c.quadraticCurveTo(cx1 - wd * 0.6, (h + yT) / 2, xT, yT); c.quadraticCurveTo(cx1 + wd * 0.6, (h + yT) / 2, x0 + wd, h); c.closePath(); c.fill();
        if (tall) {                                                      // seed head
          c.fillStyle = 'rgb(240,225,170)';
          for (var s = 0; s < 7; s++) { c.beginPath(); c.ellipse(xT + (rnd() - 0.5) * 4, yT + 6 + s * 5, 2.2, 5.5, (rnd() - 0.5) * 0.6, 0, 6.3); c.fill(); }
        }
      }
    }, 1, 1);
  };

  // rock: warm grey granite with speckle, strata and cracks
  N.rockTex = function () {
    return canvasTex(256, 256, function (c, w, h) {
      c.fillStyle = '#a49688'; c.fillRect(0, 0, w, h);
      for (var i = 0; i < 1800; i++) { var l = 70 + rnd() * 130; c.fillStyle = 'rgba(' + l + ',' + (l - 8) + ',' + (l - 18) + ',0.35)'; var s = 1 + rnd() * 5; c.fillRect(rnd() * w, rnd() * h, s, s * (0.5 + rnd())); }
      for (var k = 0; k < 24; k++) { c.strokeStyle = 'rgba(40,30,24,' + (0.2 + rnd() * 0.3) + ')'; c.lineWidth = 0.8 + rnd() * 1.6; c.beginPath(); var x = rnd() * w, y = rnd() * h; c.moveTo(x, y); for (var s = 0; s < 5; s++) { x += (rnd() - 0.5) * 40; y += (rnd() - 0.2) * 30; c.lineTo(x, y); } c.stroke(); }
      for (var b = 0; b < 8; b++) { c.fillStyle = 'rgba(' + (rnd() < 0.5 ? '120,70,40' : '60,56,52') + ',0.10)'; c.fillRect(0, rnd() * h, w, 3 + rnd() * 14); }
      for (var L = 0; L < 40; L++) { c.fillStyle = 'rgba(214,150,60,0.16)'; c.beginPath(); c.arc(rnd() * w, rnd() * h, 2 + rnd() * 7, 0, 6.3); c.fill(); }   // lichen
    }, 1, 1);
  };

  // fine ground detail (mean about white, so it only breaks up the flat vertex colours)
  N.groundTex = function () {
    return canvasTex(256, 256, function (c, w, h) {
      c.fillStyle = '#d6d6d6'; c.fillRect(0, 0, w, h);
      for (var i = 0; i < 5200; i++) { var l = 170 + rnd() * 80 | 0; c.fillStyle = 'rgba(' + l + ',' + l + ',' + (l - 6) + ',0.55)'; var s = 1 + rnd() * 3; c.fillRect(rnd() * w, rnd() * h, s, s); }
      for (var j = 0; j < 160; j++) { c.fillStyle = 'rgba(120,110,100,0.16)'; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 9, 1 + rnd() * 3, rnd() * 3, 0, 6.3); c.fill(); }
      // make it tile
      var d = c.getImageData(0, 0, w, h), a = d.data, ed = 6;
      for (var y = 0; y < h; y++) for (var x = 0; x < ed; x++) { var i1 = (y * w + x) * 4, i2 = (y * w + (w - 1 - x)) * 4, t = x / ed; for (var k = 0; k < 3; k++) { var m = a[i1 + k] * (0.5 + t * 0.5) + a[i2 + k] * (0.5 - t * 0.5); a[i1 + k] = m; a[i2 + k] = m; } }
      c.putImageData(d, 0, 0);
    }, 70, 64, 4);
  };

  // ---------- leaf cards ----------
  // A LeafBatch collects many small textured quads into one mesh (one draw call for all trees' foliage).
  function LeafBatch() { this.pos = []; this.nor = []; this.uv = []; this.col = []; }
  var tmpV = new THREE.Vector3(), tmpN = new THREE.Vector3(), eul = new THREE.Euler(), qq = new THREE.Quaternion();
  LeafBatch.prototype.quad = function (cx, cy, cz, size, yaw, pitch, roll, nx, ny, nz, shade, tint) {
    eul.set(pitch, yaw, roll, 'YXZ'); qq.setFromEuler(eul);
    var corners = [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, -1, 0, 0], [1, 1, 1, 1], [-1, 1, 0, 1]], hs = size / 2, i;
    // card lies in the x-z plane so it reads as a horizontal leaf mass; rotated by yaw/pitch/roll
    for (i = 0; i < 6; i++) {
      var c = corners[i]; tmpV.set(c[0] * hs, 0, c[1] * hs).applyQuaternion(qq);
      this.pos.push(cx + tmpV.x, cy + tmpV.y, cz + tmpV.z); this.nor.push(nx, ny, nz); this.uv.push(c[2], c[3]);
      var sh = shade * (0.9 + 0.2 * rnd()); this.col.push(sh * tint[0], sh * tint[1], sh * tint[2]);
    }
  };
  // scatter leaf cards on an ellipsoid shell (or inside it) for a canopy or bush
  LeafBatch.prototype.canopy = function (cx, cy, cz, rx, ry, rz, count, size, o) {
    o = o || {}; var tint = o.tint || [1, 1, 1];
    for (var i = 0; i < count; i++) {
      var th = rnd() * 6.283, u = o.upper ? rnd() : rr(-0.6, 1), ph = Math.acos(Math.max(-1, Math.min(1, u)));
      var sx = Math.sin(ph) * Math.cos(th), sy = Math.cos(ph), sz = Math.sin(ph) * Math.sin(th), k = o.fill ? Math.pow(rnd(), 0.5) : 1;
      var px = cx + sx * rx * k, py = cy + sy * ry * k, pz = cz + sz * rz * k;
      var nx = sx / rx, ny = sy / ry, nz = sz / rz, nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      var shade = 0.62 + 0.5 * Math.max(0, Math.min(1, (sy + 1) / 2)) * (o.lit === undefined ? 1 : o.lit);
      this.quad(px, py, pz, size * rr(0.75, 1.25), rnd() * 6.283, (rnd() - 0.5) * (o.tilt || 0.9), (rnd() - 0.5) * (o.tilt || 0.9), nx * 0.6, ny * 0.6 + 0.6, nz * 0.6, shade, tint);
    }
  };
  LeafBatch.prototype.mesh = function (material) {
    if (!this.pos.length) return null;
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    var m = new THREE.Mesh(g, material); m.castShadow = false; m.receiveShadow = false; m.frustumCulled = true; return m;
  };
  N.LeafBatch = LeafBatch;

  // cached materials
  var cache = {};
  N.leafMaterial = function () {
    if (!cache.leaf) cache.leaf = new THREE.MeshLambertMaterial({ map: N.leafTex([74, 112, 42]), alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true });
    return cache.leaf;
  };
  N.leafDryMaterial = function () {
    if (!cache.leafDry) cache.leafDry = new THREE.MeshLambertMaterial({ map: N.leafTex([132, 128, 62]), alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true });
    return cache.leafDry;
  };
  N.barkMaterial = function () {
    if (!cache.bark) { var t = N.barkTex(); cache.bark = K.light ? new THREE.MeshLambertMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.1, roughness: 0.97, metalness: 0 }); }
    return cache.bark;
  };
  N.rockMaterial = function () {
    if (!cache.rock) { var t = N.rockTex(); cache.rock = K.light ? new THREE.MeshLambertMaterial({ map: t, vertexColors: true }) : new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 0.9, roughness: 0.95, metalness: 0, vertexColors: true }); }
    return cache.rock;
  };

  // ---------- trunks: lathe with irregular, ridged radius ----------
  N.trunkGeo = function (prof, seg, ridges) {
    var g = new THREE.LatheGeometry(prof.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), seg);
    var p = g.attributes.position, v = new THREE.Vector3();
    for (var i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); var a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z);
      var k = 1 + (ridges || 0.07) * Math.sin(a * 7 + v.y * 1.3) + 0.05 * (noise3(v.x * 1.7, v.y * 1.2, v.z * 1.7) - 0.5) * 2;
      p.setXYZ(i, v.x * k, v.y, v.z * k);
    }
    // wrap the bark texture around and up the trunk
    var uv = g.attributes.uv; for (var j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 3, uv.getY(j) * 2.5);
    g.computeVertexNormals(); return g;
  };

  // ---------- rocks ----------
  var rockCache = [];
  N.rockGeo = function (variant) {
    var v = variant % 5; if (rockCache[v]) return rockCache[v];
    var g = new THREE.IcosahedronGeometry(1, K.light ? 1 : 2), p = g.attributes.position, col = [], vv = new THREE.Vector3();
    var sx = 0.9 + 0.3 * hash3(v, 1, 2), sy = 0.62 + 0.32 * hash3(v, 3, 4), sz = 0.9 + 0.3 * hash3(v, 5, 6), off = v * 17.3;
    for (var i = 0; i < p.count; i++) {
      vv.fromBufferAttribute(p, i).normalize();
      var d = 1 + 0.30 * (fbm(vv.x * 1.3 + off, vv.y * 1.3, vv.z * 1.3, 2) - 0.5) * 2 + 0.035 * (noise3(vv.x * 4 + off, vv.y * 4, vv.z * 4) - 0.5);
      // flatten into angular facets
      var fx = Math.round(vv.x * 2.2) / 2.2 * 0.16, fy = Math.round(vv.y * 2.2) / 2.2 * 0.16, fz = Math.round(vv.z * 2.2) / 2.2 * 0.16;
      vv.multiplyScalar(d).add(new THREE.Vector3(fx, fy, fz).multiplyScalar(0.6));
      p.setXYZ(i, vv.x * sx, vv.y * sy, vv.z * sz);
      var band = 0.86 + 0.14 * Math.sin(vv.y * 6 + noise3(vv.x * 2, vv.y, vv.z * 2) * 3), warm = 0.93 + 0.07 * noise3(vv.x * 3 + off, vv.z * 3, vv.y);
      col.push(band * warm * 0.78, band * warm * 0.74, band * warm * 0.70);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    var uv = g.attributes.uv; for (var u = 0; u < p.count; u++) uv.setXY(u, p.getX(u) * 0.9 + p.getZ(u) * 0.4, p.getY(u) * 0.9 + p.getZ(u) * 0.3);
    g.computeVertexNormals(); rockCache[v] = g; return g;
  };

  // ---------- grass cards ----------
  N.grassGeo = function (tall) {
    var pos = [], nor = [], uv = [], col = [], idx = [], base = 0, q = 3, w = tall ? 0.62 : 0.85, h = 1.0;
    for (var i = 0; i < q; i++) {
      var a = i / q * Math.PI + 0.35, dx = Math.cos(a) * w, dz = Math.sin(a) * w, bend = (i % 2 ? 1 : -1) * 0.12;
      pos.push(-dx, 0, -dz, dx, 0, dz, dx + bend, h, dz * 1 + bend * 0.5, -dx + bend, h, -dz + bend * 0.5);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1); for (var k = 0; k < 4; k++) nor.push(0, 1, 0);
      col.push(0.55, 0.55, 0.5, 0.55, 0.55, 0.5, 1, 1, 1, 1, 1, 1);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3); base += 4;
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
  };
  N.grassMaterial = function (seedy) {
    var m = new THREE.MeshLambertMaterial({ map: N.weedTex(seedy), alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true });
    if (!K.light) {                                                       // light breeze: sway the upper part of each card
      m.onBeforeCompile = function (sh) {
        sh.uniforms.uTime = N.time;
        sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.29;\n#else\nfloat ph = 0.0;\n#endif\nfloat sw = uv.y * uv.y;\ntransformed.x += sin(uTime * 1.7 + ph) * 0.09 * sw;\ntransformed.z += cos(uTime * 1.3 + ph * 1.3) * 0.06 * sw;');
      };
    }
    return m;
  };

  // ---------- distant mountain ring ----------
  // Fog would swallow anything this far away, so mountains ignore fog and get their own haze,
  // refreshed from the sky colour each frame (N.updateSky).
  N.buildMountains = function (scene) {
    var SEG = K.light ? 160 : 320, ROWS = K.light ? 8 : 14, r0 = 620, r1 = 2100, pos = [], col = [], idx = [];
    function ridge(x, z) { return 1 - Math.abs(2 * fbm(x * 0.0016, 1.7, z * 0.0016, 5) - 1); }
    for (var j = 0; j <= ROWS; j++) {
      var t = j / ROWS, r = r0 + (r1 - r0) * Math.pow(t, 1.35);
      for (var i = 0; i <= SEG; i++) {
        var a = i / SEG * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
        var rid = ridge(x, z), rid2 = ridge(x * 1.9 + 300, z * 1.9), mass = fbm(x * 0.0009 + 5, 0.3, z * 0.0009, 3);
        var prof = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.95);      // a ridge belt, high in the middle distance
        var hgt = (60 + 480 * Math.pow(rid, 1.5) * (0.4 + 0.9 * mass) + 70 * rid2) * prof - 14;
        if (z < 0) hgt += 24 * (1 - t);                                   // a little taller to the north behind the ridge plateau
        var y = Math.max(-12, hgt);
        pos.push(x, y, z);
        var hn = Math.min(1, Math.max(0, y / 260)), nn = noise3(x * 0.02, y * 0.03, z * 0.02), strata = 0.05 * Math.sin(y * 0.22 + nn * 4);
        var rch = 0.46 + 0.22 * hn, gch = 0.36 + 0.19 * hn, bch = 0.31 + 0.26 * hn; var ero = 0.12 * Math.sin(Math.atan2(z, x) * 90 + y * 0.05) * hn; rch += ero; gch += ero; bch += ero;      // ochre-brown foot, greyer violet crest
        var lo = 1 - hn; rch += 0.06 * lo * nn; gch += 0.02 * lo * nn;
        var shade = 0.84 + 0.3 * (noise3(x * 0.007 + 9, y * 0.01, z * 0.007) - 0.5);
        col.push((rch + strata) * shade, (gch + strata * 0.8) * shade, (bch + strata * 0.7) * shade);
      }
    }
    for (var jj = 0; jj < ROWS; jj++) for (var ii = 0; ii < SEG; ii++) {
      var A = jj * (SEG + 1) + ii, B = A + 1, C = A + SEG + 1, D = C + 1; idx.push(A, C, B, B, C, D);
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    var m = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: 0x000000 });
    var mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = -1; scene.add(mesh);
    N.mountainMat = m; return mesh;
  };
  N.updateSky = function (fog, dt) {
    N.time.value += dt || 0;
    var m = N.mountainMat; if (!m || !fog) return;
    m.emissive.copy(fog.color).multiplyScalar(0.22);                      // aerial haze
    m.color.setRGB(0.80, 0.78, 0.82);
  };
})(window.KESA);
