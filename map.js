/* Valley map. Press M, or tap the MAP button. Shows the terrain, the channel, the homes, the people, places you have a reason to visit,
   and where you are. The objective marker only shows when the objective guide is on. The world is frozen while it is open. */
(function (K) {
  var M = K.Map = { open: false };
  var root, cv, ctx, base = null, W, H, pulse = 0, raf = 0;
  var B = function () { return K.bounds; };

  M.init = function () {
    root = document.createElement('div'); root.id = 'mapScreen'; root.className = 'screen';
    root.innerHTML = '<div class="card wide mapcard"><div class="invhead"><b id="mapTitle">Kesa\u2019s Hollow</b><button id="mapClose" class="secondary">Close (M)</button></div>' +
      '<canvas id="mapCv"></canvas><div id="mapKey"><i class="k me"></i>You <i class="k npc"></i>People <i class="k home"></i>Homes <i class="k ok"></i>Served <i class="k obj"></i>Objective <i class="k bld"></i>Buildings</div>' +
      '<div class="small">The ruined city and the five villages: Coming soon.</div></div>';
    document.body.appendChild(root);
    cv = document.getElementById('mapCv'); ctx = cv.getContext('2d');
    document.getElementById('mapClose').onclick = function () { M.toggle(false); };
    var bm = document.getElementById('btnMap');
    if (bm) bm.addEventListener('touchstart', function (e) { K.touchMode = true; M.toggle(); e.preventDefault(); e.stopPropagation(); }, { passive: false });
    window.addEventListener('keydown', function (e) {
      if (e.repeat) return; var k = e.key.toLowerCase();
      if (M.open && (k === 'm' || k === 'escape' || k === 'e')) { M.toggle(false); e.preventDefault(); e.stopPropagation(); return; }
      if (k === 'm' && !M.open) { M.toggle(true); e.preventDefault(); }
    });
  };

  M.toggle = function (force) {
    var want = (typeof force === 'boolean') ? force : !M.open;
    if (want === M.open) return;
    if (want && (K.invOpen || (K.Economy && K.Economy.isOpen()) || K.S.busy || K.Dialog.active || K.QTE.active || K.paused || !K.started)) return;
    M.open = want; K.invOpen = want;
    root.classList.toggle('show', want);
    if (want) { if (document.exitPointerLock) { try { document.exitPointerLock(); } catch (e) { } } size(); loop(); K.Log.once('opened_map'); }
    else { cancelAnimationFrame(raf); K.noBagUntil = performance.now() + 500; K.lockPointer(); }
    K.Input.interactPressed = false; K.Input.interactHeld = false;
  };

  function size() {
    var b = B(), wm = b.x1 - b.x0, hm = b.z1 - b.z0;
    var maxW = Math.min(window.innerWidth - 48, 700), maxH = window.innerHeight - 190;
    var s = Math.max(1, Math.min(maxW / wm, maxH / hm));
    W = Math.floor(wm * s); H = Math.floor(hm * s);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!base || base.w !== W) base = paintBase(W, H);
  }

  // terrain painted once: height colour plus simple hill shading
  function paintBase(w, h) {
    var b = B(), c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'), img = g.createImageData(w, h);
    var sx = (b.x1 - b.x0) / w, sz = (b.z1 - b.z0) / h, lo = 1e9, hi = -1e9, hs = [];
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) { var y = K.height(b.x0 + i * sx, b.z0 + j * sz); hs.push(y); if (y < lo) lo = y; if (y > hi) hi = y; }
    for (var j2 = 0; j2 < h; j2++) for (var i2 = 0; i2 < w; i2++) {
      var y2 = hs[j2 * w + i2], t = (y2 - lo) / Math.max(1, hi - lo), yl = hs[j2 * w + Math.max(0, i2 - 1)], yu = hs[Math.max(0, j2 - 1) * w + i2];
      var sh = Math.max(-0.25, Math.min(0.25, ((y2 - yl) + (y2 - yu)) * 0.18));
      var wx = b.x0 + i2 * sx, wz = b.z0 + j2 * sz, wet = Math.max(0, 1 - Math.abs(wz - K.cz(wx)) / 26);
      var r = 150 + 70 * t - 58 * wet, gg = 112 + 64 * t + 6 * wet, bb = 78 + 48 * t - 30 * wet; var k = 1 + sh;
      var c2 = Math.floor(y2 / 2.5); if (c2 !== Math.floor(yl / 2.5) || c2 !== Math.floor(yu / 2.5)) k *= 0.78;     // contour lines
      var p = (j2 * w + i2) * 4; img.data[p] = Math.min(255, r * k); img.data[p + 1] = Math.min(255, gg * k); img.data[p + 2] = Math.min(255, bb * k); img.data[p + 3] = 255;
    }
    g.putImageData(img, 0, 0); c.w = w; return c;
  }

  function px(x) { return (x - B().x0) / (B().x1 - B().x0) * W; }
  function pz(z) { return (z - B().z0) / (B().z1 - B().z0) * H; }
  function dot(x, z, r, col, ring) { ctx.beginPath(); ctx.arc(px(x), pz(z), r, 0, 6.2832); if (ring) { ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.stroke(); } else { ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(20,14,8,.8)'; ctx.stroke(); } }
  function label(t, x, z) { ctx.font = '11px system-ui,sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,14,8,.85)'; ctx.fillStyle = '#f4ead6'; ctx.strokeText(t, px(x) + 6, pz(z) - 5); ctx.fillText(t, px(x) + 6, pz(z) - 5); }

  function draw() {
    pulse += 0.06; var S = K.S, b = B(), R = K.refs;
    ctx.drawImage(base, 0, 0, W, H);
    // the channel
    ctx.beginPath(); for (var x = b.x0; x <= b.x1; x += 4) { var X = px(x), Z = pz(K.cz(x)); if (x === b.x0) ctx.moveTo(X, Z); else ctx.lineTo(X, Z); }
    ctx.lineWidth = 5; ctx.strokeStyle = S.waterClean ? 'rgba(90,170,220,.9)' : S.water ? 'rgba(40,40,44,.9)' : 'rgba(120,96,70,.9)'; ctx.stroke();
    // buildings and walls: every solid footprint that is bigger than a tree or a rock
    ctx.lineWidth = 1; K.colliders.forEach(function (c) {
      var w = c.x1 - c.x0, d = c.z1 - c.z0; if (!c.active || (w < 2.2 && d < 2.2) || w > 60 || d > 60) return;
      ctx.fillStyle = 'rgba(236,224,196,.95)'; ctx.strokeStyle = 'rgba(40,28,18,.9)';
      ctx.fillRect(px(c.x0), pz(c.z0), Math.max(2, px(c.x1) - px(c.x0)), Math.max(2, pz(c.z1) - pz(c.z0))); ctx.strokeRect(px(c.x0), pz(c.z0), Math.max(2, px(c.x1) - px(c.x0)), Math.max(2, pz(c.z1) - pz(c.z0)));
    });
    // places
    if (R.doorPos) { dot(R.doorPos.x, R.doorPos.z, 4, '#c9b27a'); label('Old water works', R.doorPos.x, R.doorPos.z); }
    if (R.pumpPos) { dot(R.pumpPos.x, R.pumpPos.z, 3, '#c9b27a'); label('Pump', R.pumpPos.x, R.pumpPos.z); }
    if (R.viewpoint) { dot(R.viewpoint.x, R.viewpoint.z, 3, '#c9b27a'); label('Ridge stones', R.viewpoint.x, R.viewpoint.z); }
    if (R.filterPos && S.filterMission !== undefined) { dot(R.filterPos.x, R.filterPos.z, 4, '#7fc4e8'); label('Filter', R.filterPos.x, R.filterPos.z); }
    if (K.Villages && K.S.vil && K.S.vil.started) K.Villages.sites.forEach(function (v) { var dn = K.S.vil.v && K.S.vil.v[v.id] && K.S.vil.v[v.id].done; dot(v.x, v.z, 5, dn ? '#7fc4e8' : '#d8b070'); label(v.name, v.x, v.z); });
    if (K.Economy && K.Economy.hearthPos) { var hp = K.Economy.hearthPos(); dot(hp.x, hp.z, 4, '#ff9a40'); label('Fire pit', hp.x, hp.z); }
    K.households.forEach(function (h) { dot(h.x, h.z, 3.5, h.served ? '#7fd08a' : '#e8d8b0'); });
    // people
    K.DATA.characters.forEach(function (d) { var n = K.npcs[d.id]; if (n) { dot(n.x, n.z, 4, d.color || '#ddd'); label(d.name, n.x, n.z); } });
    K.villagers.forEach(function (v) { dot(v.x, v.z, 2, '#d8d0c0'); });
    // objective
    var G = K.Guide; if (G && G.on) { var c = G.current(); if (c && c.target) { var r = 8 + 3 * Math.sin(pulse); dot(c.target.x, c.target.z, r, '#ffd24a', true); if (c.name) label(c.name, c.target.x, c.target.z); } }
    // you
    var P = K.player; ctx.save(); ctx.translate(px(P.x), pz(P.z)); ctx.rotate(-P.yaw);
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 6); ctx.lineTo(0, 3); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#c0392b'; ctx.stroke(); ctx.restore();
    // north
    ctx.font = 'bold 12px system-ui,sans-serif'; ctx.fillStyle = '#f4ead6'; ctx.fillText('N \u2191', W - 30, 16);
  }
  function loop() { if (!M.open) return; try { draw(); } catch (e) { } raf = requestAnimationFrame(loop); }
})(window.KESA);
