/* Choose-your-character support and Zuri's story: "Light the Valley" (power).
   K.S.character is 'kensa' (the water story, the original game) or 'zuri'.
   Zuri's loop: take 3 battery cells from the east ruin -> take the copper coil at your bench -> build the generator -> connect 6 homes.
   Everything is saved in K.S.zuri. Uses the same interaction, QTE, Marks and XP systems as the rest of the game. */
(function (K) {
  var Z = K.Zuri = {};
  var CELLS = [[47.5, 30], [53.5, 34.5], [58.5, 30.5]], COIL = [-24.8, -3.0], GEN = [-14, -15], GOAL = 6;
  var cellMeshes = [], coilMesh, genFrame, genBuilt, genLight;

  Z.active = function () { return K.S && K.S.character === 'zuri'; };
  function ZS() { var S = K.S; S.zuri = S.zuri || {}; S.zuri.cells = S.zuri.cells || {}; S.zuri.powered = S.zuri.powered || {}; return S.zuri; }
  function nCells() { var n = 0, c = ZS().cells; for (var k in c) if (c[k]) n++; return n; }
  function poweredCount() { var n = 0, p = ZS().powered; for (var k in p) if (p[k]) n++; return n; }
  Z.GENPOS = { x: GEN[0], z: GEN[1] };
  Z.relight = function () { K.households.forEach(function (h) { if (ZS().powered[h.name]) K.lamps.forEach(function (l) { if (Math.abs(l.x - h.x) < 5) l.forceOn = true; }); }); };
  function free(x, z) { for (var t = 0; t < 14 && K.blocked(x, z, 0.8); t++) { x += 1.6; z += 1.1; } return [x, z]; }
  function glow(c) { return new THREE.MeshBasicMaterial({ color: c }); }

  Z.build = function () {
    var i, p, y;
    for (i = 0; i < CELLS.length; i++) {
      p = free(CELLS[i][0], CELLS[i][1]); y = K.height(p[0], p[1]);
      var g = new THREE.Group(); g.position.set(p[0], y, p[1]);
      var body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 10), K.flat(0x39444a)); body.position.y = 0.3; g.add(body);
      var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10), glow(0x6fe0ff)); cap.position.y = 0.58; g.add(cap);
      K.scene.add(g); cellMeshes.push({ g: g, x: p[0], z: p[1], y: y });
    }
    p = free(COIL[0], COIL[1]); y = K.height(p[0], p[1]);
    coilMesh = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.07, 8, 16), K.flat(0xb8693a)); coilMesh.position.set(p[0], y + 0.4, p[1]); coilMesh.rotation.x = Math.PI / 2.4; K.scene.add(coilMesh); coilMesh.userData.at = { x: p[0], z: p[1], y: y };
    var gp = free(GEN[0], GEN[1]); GEN[0] = gp[0]; GEN[1] = gp[1]; Z.GENPOS.x = gp[0]; Z.GENPOS.z = gp[1]; var gy = K.height(GEN[0], GEN[1]);
    genFrame = new THREE.Group(); genFrame.position.set(GEN[0], gy, GEN[1]);
    [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4], [0.6, 0.4]].forEach(function (o) { var post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 0.1), K.flat(0x6a5a48)); post.position.set(o[0], 0.6, o[1]); genFrame.add(post); });
    var beam = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.0), K.flat(0x6a5a48)); beam.position.y = 1.2; genFrame.add(beam);
    K.scene.add(genFrame);
    genBuilt = new THREE.Group(); genBuilt.position.set(GEN[0], gy, GEN[1]);
    var box = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.8), K.flat(0x4c565c)); box.position.y = 0.55; genBuilt.add(box);
    var coil2 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.08, 8, 16), K.flat(0xb8693a)); coil2.position.set(0, 1.25, 0); coil2.rotation.x = Math.PI / 2; genBuilt.add(coil2);
    var top = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 10), glow(0x6fe0ff)); top.position.set(0.35, 1.1, 0.0); genBuilt.add(top);
    genBuilt.visible = false; K.scene.add(genBuilt);
    genLight = new THREE.PointLight(0x7fe6ff, 0, 12); genLight.position.set(GEN[0], gy + 1.6, GEN[1]); K.scene.add(genLight);
    K.addCollider(GEN[0] - 0.8, GEN[0] + 0.8, GEN[1] - 0.6, GEN[1] + 0.6);

    cellMeshes.forEach(function (c, idx) {
      K.regInteract({ id: 'zcell' + idx, pos: new THREE.Vector3(c.x, c.y + 0.6, c.z), radius: 2.2,
        label: function () { return (!Z.active() || ZS().cells[idx]) ? null : { text: 'Take the battery cell (' + nCells() + ' of 3)', action: true, hold: 0.8 }; },
        onUse: function () { ZS().cells[idx] = true; c.g.visible = false; K.Audio.blip(); K.HUD.toast('Battery cell ' + nCells() + ' of 3. Still holds a charge.', 2600); K.Log.event('z_cell'); K.Stats.award(15); } });
    });
    K.regInteract({ id: 'zcoil', pos: new THREE.Vector3(coilMesh.position.x, coilMesh.position.y + 0.3, coilMesh.position.z), radius: 2.2,
      label: function () { return (!Z.active() || ZS().coil) ? null : { text: 'Take the copper coil from your bench', action: true, hold: 0.8 }; },
      onUse: function () { ZS().coil = true; coilMesh.visible = false; K.Audio.blip(); K.HUD.toast('The copper coil. Hand-wound, and it still works.', 2600); K.Log.event('z_coil'); K.Stats.award(15); } });
    K.regInteract({ id: 'zgen', pos: new THREE.Vector3(GEN[0], gy + 1, GEN[1]), radius: 3.2,
      label: function () {
        if (!Z.active()) return null; var s = ZS();
        if (s.built) return { text: 'The generator hums. Connect the homes.', action: false };
        if (nCells() >= 3 && s.coil) return { text: 'Build the generator', action: true };
        return { text: 'Generator frame. Needs 3 battery cells (have ' + nCells() + ') and the copper coil (' + (s.coil ? 'have' : 'not yet') + ').', action: false };
      },
      onUse: function () {
        K.QTE.start({ title: 'Wire the generator', type: 'seq', steps: 5, stepTime: 2.2, cost: 6, failCost: 4, hint: K.isTouch ? 'Tap the arrows shown' : 'Press the arrow keys shown',
          onDone: function (ok) {
            if (!ok) { K.HUD.toast('A spark jumps. Reset and try again.', 2200); return; }
            ZS().built = true; paintBuilt(); K.Audio.thud(); K.Stats.award(80); K.Economy.earn(25, 'the generator');
            K.HUD.toast('The generator hums. Now run power to the six homes.', 3600); K.Log.event('z_generator');
          } });
      } });
    K.households.forEach(function (h) {
      K.regInteract({ id: 'zp_' + h.name, pos: h.pos, radius: 3.0,
        label: function () { return (!Z.active() || !ZS().built || ZS().powered[h.name]) ? null : { text: 'Connect ' + h.name + ' to the power', action: true, hold: 0.9 }; },
        onUse: function () {
          ZS().powered[h.name] = true; lampsFor(h); K.Audio.blip(); K.Stats.award(18); K.Economy.earn(12, h.name); K.Log.event('z_powered', h.name);
          var n = poweredCount(); K.HUD.toast(h.name + ' has light. Homes connected: ' + Math.min(n, GOAL) + ' of ' + GOAL, 3000);
          if (n >= GOAL && !ZS().done) { ZS().done = true; K.Stats.once('z_allPowered', 100); K.Economy.earn(40, 'the valley has power'); K.HUD.toast('Six homes have light tonight. The valley can work after dark.', 4800); K.Log.event('z_all_powered'); }
        } });
    });
    Z.restore();
  };

  function lampsFor(h) { K.lamps.forEach(function (l) { if (Math.abs(l.x - h.x) < 5) l.forceOn = true; }); }
  function paintBuilt() { var b = ZS().built; genBuilt.visible = !!b; genFrame.visible = !b; genLight.intensity = b ? 1.1 : 0; }

  Z.restore = function () {
    if (!cellMeshes.length) return;
    var s = ZS(); cellMeshes.forEach(function (c, i) { c.g.visible = !s.cells[i]; });
    coilMesh.visible = !s.coil; paintBuilt();
    K.households.forEach(function (h) { if (s.powered[h.name]) lampsFor(h); });
    Z.applyCharacter();
  };

  // when you play Zuri, the Zuri character is you: hide her figure from the valley
  Z.applyCharacter = function () {
    var n = K.npcs && K.npcs.zuri; if (!n) return;
    n.group.visible = !Z.active();
    if (n.label) n.label.visible = n.label.visible && !Z.active();
  };

  Z.objective = function () {
    var s = ZS(), R = K.refs, E = K.Economy;
    if (nCells() < 3) { var best = null, bd = 1e9; cellMeshes.forEach(function (c, i) { if (s.cells[i]) return; var d = K.dist(c.x, c.z, K.player.x, K.player.z); if (d < bd) { bd = d; best = new THREE.Vector3(c.x, c.y + 1, c.z); } }); return { t: 'The valley has no power. Find 3 battery cells in the ruin to the east.', s: 'Battery cells: ' + nCells() + ' of 3', target: best, name: 'Battery cell' }; }
    if (!s.coil) return { t: 'Take the copper coil from your bench.', s: 'Battery cells: 3 of 3', target: new THREE.Vector3(coilMesh.userData.at.x, 1, coilMesh.userData.at.z), name: 'Your bench' };
    if (!s.built) return { t: 'Build the generator at the frame near the plaza.', s: 'You have the cells and the coil.', target: new THREE.Vector3(GEN[0], 1, GEN[1]), name: 'Generator frame' };
    if (poweredCount() < GOAL) {
      var hh = K.households.filter(function (h) { return !s.powered[h.name]; }).sort(function (a, b) { return K.dist(a.x, a.z, K.player.x, K.player.z) - K.dist(b.x, b.z, K.player.x, K.player.z); })[0];
      return { t: 'Run power to the homes.', s: 'Homes connected: ' + Math.min(poweredCount(), GOAL) + ' of ' + GOAL + '  \u00B7  Marks: ' + K.S.marks, target: hh.pos, name: hh.name };
    }
    return { t: 'The valley has light. Zuri\u2019s first work is done.', s: 'Coming soon: the charging station and the night workshop.', target: null };
  };
})(window.KESA);
