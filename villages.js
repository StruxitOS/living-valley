/* THE FIVE VILLAGES: after the valley is safe, the Twelve go home to their own villages. The water must be brought to all five.
   Each village: ask its people (clues) -> find the right cairn and dig up the pipe coupling -> connect it at the cistern (pipe QTE) -> the pipe runs from the valley channel.
   Also: clue-gating of the three old parts, and a small perk for each of the 12 playable characters. */
(function (K) {
  'use strict';
  var V = K.Villages = {};
  var TH = window.THREE;
  var DIRS = { north: [0, -1], 'north-east': [0.7071, -0.7071], east: [1, 0], south: [0, 1], west: [-1, 0] };
  var COLS = { red: 0xc0392b, blue: 0x2f7fd0, green: 0x3f9a4a, yellow: 0xe0b020, white: 0xf0ece0 };
  var SITES = [
    { id: 'mphakati', name: 'Mphakati', x: 165, z: 40, res: ['zuri', 'bokang'], dir: 'north-east', col: 'blue',
      say: { zuri: ['Power first, water second. But a dry cistern is a dry cistern.', 'When the old works closed, the pipe to our cistern was buried in a hurry.', 'Look toward the north-east of the cistern. The stones lie that way.'],
             bokang: ['I forged that coupling myself, before the works closed.', 'We marked the place with cloth. Blue, so the sky would remember it.', 'Do not dig at every stone pile. The ground here is hard.'] } },
    { id: 'vulani', name: 'Vulani', x: -35, z: -118, res: ['naledi', 'thandiwe'], dir: 'west', col: 'green',
      say: { naledi: ['The terraces drain to the west. The old pipe follows the drain.', 'Roots have found it by now. They are pulling it toward the water.', 'Go west of the cistern. You will see the cairns.'],
             thandiwe: ['We buried it when the raiders were a rumour. Better hidden than stolen.', 'The cloth was green, the colour of the fields we hoped for.', 'Tell no one outside the village which stones.'] } },
    { id: 'thabalaka', name: 'Thabalaka', x: -165, z: 40, res: ['lulu', 'lerato'], dir: 'south', col: 'yellow',
      say: { lulu: ['I measured it once. Thirty paces from the cistern, I think.', 'The line runs straight, south, as the old plans drew it.', 'Look south. There are three cairns in that direction.'],
             lerato: ['Roads come and go, but a marked stone stays.', 'The cairn you want wears a yellow cloth.', 'The others are decoys, from when we were afraid.'] } },
    { id: 'rivvuo', name: 'Rivvuo', x: 118, z: -105, res: ['tano'], dir: 'east', col: 'white',
      say: { tano: ['Rivvuo was built where the river used to bend. That is the one thing I am sure of.', 'The pipe lies east of the cistern, under the cairn with a white cloth.', 'Dig the wrong one and you waste a morning. Trust the cloth.'] } },
    { id: 'ndiyala', name: 'Ndiyala', x: 40, z: 112, res: ['orion', 'aya'], dir: 'north', col: 'red',
      say: { orion: ['People here walk far for water and arrive sick. I treat what I can.', 'The pipe is north of the cistern. I saw the diggers bury it.', 'I cannot remember the cloth. Ask Aya, she remembers everything.'],
             aya: ['I remember the day it was buried. Red cloth, so it would be seen in the dust.', 'The others are wrapped in cloth of other colours, to confuse thieves.', 'Go north. You will find three cairns.'] } }
  ];
  var ALL_COLS = ['red', 'blue', 'green', 'yellow', 'white'];
  var PERK = {
    kensa: ['Steadier hands for builds and repairs.', { qte: 1.2 }],
    zuri: ['Her energy comes back faster.', { epRegen: 1.5 }],
    tano: ['Reads pipes: the timed button games give much more time.', { qte: 1.4 }],
    lulu: ['Learns quickly: 25% more XP.', { xp: 1.25 }],
    naledi: ['Tireless in the field: energy comes back faster.', { epRegen: 2.5 }],
    orion: ['Heals himself over time.', { hpRegen: 1.6 }],
    aya: ['Remembers: buried pipes glint from further away.', { glint: 2 }],
    bokang: ['Hits harder with any weapon (25%).', { dmg: 1.25 }],
    lerato: ['Navigator: the objective arrow points straight at the buried pipe.', { nav: 1 }],
    katlego: ['Trader: 15% off at every stall and the forge.', { disc: 0.85 }],
    thandiwe: ['Planner: 20% more Marks from every reward.', { marks: 1.2 }],
    azania: ['Unifier: 10% more XP and 10% more Marks.', { xp: 1.1, marks: 1.1 }]
  };
  V.PERK_TEXT = {}; Object.keys(PERK).forEach(function (k) { V.PERK_TEXT[k] = PERK[k][0]; });
  function perk(k) { var c = K.S && K.S.character, p = PERK[c]; return p && p[1][k] !== undefined ? p[1][k] : 0; }
  V.dmgMul = function () { return perk('dmg') || 1; };
  V.discount = function () { return perk('disc') || 1; };

  // ---------- terrain pads (used by K.height) ----------
  K.pads = [];
  K._np = true; SITES.forEach(function (s) { K.pads.push({ x: s.x, z: s.z, r: 17, h: K.height(s.x, s.z) }); s.pad = K.pads[K.pads.length - 1]; }); K._np = false;
  V.inside = function (x, z) { for (var i = 0; i < SITES.length; i++) if (K.dist(x, z, SITES[i].x, SITES[i].z) < 26) return true; return false; };
  V.sites = SITES;

  function VS() { var S = K.S; if (!S.vil) S.vil = {}; if (!S.vil.v) S.vil.v = {}; SITES.forEach(function (s) { if (!S.vil.v[s.id]) S.vil.v[s.id] = { given: {}, dug: false, done: false, tried: 0 }; }); if (!S.clues) S.clues = {}; return S.vil; }
  function st(id) { return VS().v[id]; }
  function doneCount() { var n = 0; SITES.forEach(function (s) { if (st(s.id).done) n++; }); return n; }
  function clueOK(s) { var g = st(s.id).given; return s.res.every(function (r) { return g[r] || K.S.character === r; }); }
  V.doneCount = doneCount;

  // ---------- building ----------
  var cairns = {}, ribbons = {}, flow = {}, waters = {}, glints = [];
  function flatY(x, z) { return K.height(x, z); }
  function sign(s, y) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 64; var g = c.getContext('2d');
    g.fillStyle = 'rgba(40,28,18,.85)'; g.fillRect(0, 0, 256, 64); g.strokeStyle = '#e8c070'; g.lineWidth = 3; g.strokeRect(3, 3, 250, 58);
    g.fillStyle = '#f4e6c8'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.name, 128, 34);
    var sp = new TH.Sprite(new TH.SpriteMaterial({ map: new TH.CanvasTexture(c), depthWrite: false })); sp.scale.set(6, 1.5, 1); sp.position.set(s.x, y + 5.2, s.z + 9); K.scene.add(sp);
    var post = new TH.Mesh(new TH.CylinderGeometry(0.1, 0.12, 4.4, 6), new TH.MeshLambertMaterial({ color: 0x6a4a30 })); post.position.set(s.x, y + 2.2, s.z + 9); K.scene.add(post);
  }
  function cairn(x, z, colHex) {
    var g = new TH.Group(), y = flatY(x, z), m = new TH.MeshLambertMaterial({ color: 0x8a8070 }), k, i;
    for (i = 0; i < 4; i++) { var r = 0.95 - i * 0.18; var st1 = new TH.Mesh(new TH.DodecahedronGeometry(r, 0), m); st1.position.set((i % 2) * 0.12, 0.4 + i * 0.62, 0); st1.scale.y = 0.62; g.add(st1); }
    var cl = new TH.Mesh(new TH.PlaneGeometry(0.5, 0.9), new TH.MeshLambertMaterial({ color: colHex, side: TH.DoubleSide })); cl.position.set(0.55, 1.9, 0); cl.rotation.y = 0.5; g.add(cl);
    g.position.set(x, y, z); K.scene.add(g); return g;
  }
  function ribbon(s) {
    var f = K.refs.filterPos, x0 = f.x, z0 = f.z, n = Math.max(12, Math.floor(K.dist(x0, z0, s.x, s.z) / 3)), pos = [], idx = [], i;
    for (i = 0; i <= n; i++) {
      var t = i / n, x = K.lerp(x0, s.x, t), z = K.lerp(z0, s.z, t), dx = s.x - x0, dz = s.z - z0, L = Math.hypot(dx, dz) || 1, nx = -dz / L * 0.4, nz = dx / L * 0.4;
      var y = K.height(x, z) + 0.12; pos.push(x + nx, y, z + nz, x - nx, y, z - nz);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    var g = new TH.BufferGeometry(); g.setAttribute('position', new TH.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    var m = new TH.Mesh(g, new TH.MeshBasicMaterial({ color: 0x4aa8e8, side: TH.DoubleSide, transparent: true, opacity: 0.85 })); m.frustumCulled = false; m.visible = false; g.setDrawRange(0, 0); K.scene.add(m);
    ribbons[s.id] = { m: m, total: idx.length };
  }
  V.build = function () {
    SITES.forEach(function (s) {
      var y = s.pad.h, k;
      var offs = [[-9, -5, 2.2], [8, -8, 2.0], [-7, 8, 2.3], [10, 6, 1.9]];
      offs.forEach(function (o, i) { K.rondavel(s.x + o[0], s.z + o[1], o[2], { cloth: i % 2 ? 'r' : 't', dark: i === 2, yaw: Math.atan2(-o[0], -o[1]) }); });
      K.granary(s.x + 2, s.z - 12, {});
      // the cistern
      var cis = new TH.Mesh(new TH.CylinderGeometry(1.7, 1.9, 1.5, 16), new TH.MeshLambertMaterial({ color: 0x8a8070 })); cis.position.set(s.x, y + 0.75, s.z); K.scene.add(cis);
      var inner = new TH.Mesh(new TH.CylinderGeometry(1.45, 1.45, 0.05, 16), new TH.MeshLambertMaterial({ color: 0x3a2e24 })); inner.position.set(s.x, y + 1.42, s.z); K.scene.add(inner);
      var wat = new TH.Mesh(new TH.CylinderGeometry(1.42, 1.42, 0.05, 16), new TH.MeshBasicMaterial({ color: 0x4aa8e8 })); wat.position.set(s.x, y + 0.7, s.z); wat.visible = false; K.scene.add(wat); waters[s.id] = wat;
      K.colliders.push({ x0: s.x - 2, x1: s.x + 2, z0: s.z - 2, z1: s.z + 2, active: true });
      sign(s, y);
      // three cairns around, the right one is where the dir points
      var cs = [], dv = DIRS[s.dir], i;
      var decoyDirs = Object.keys(DIRS).filter(function (d) { return d !== s.dir; });
      var cols = ALL_COLS.filter(function (c) { return c !== s.col; });
      for (i = 0; i < 3; i++) {
        var d = i === 0 ? s.dir : decoyDirs[(i * 2 + s.id.length) % decoyDirs.length], c = i === 0 ? s.col : cols[(i * 2 + s.id.length) % cols.length];
        var v = DIRS[d], dist = 30 + i * 4, cx = s.x + v[0] * dist, cz = s.z + v[1] * dist, tries = 0;
        while (K.blocked(cx, cz, 1.5) && tries++ < 10) { cx += v[0] * 2 + 1; cz += v[1] * 2; }
        var mesh = cairn(cx, cz, COLS[c]); cs.push({ x: cx, z: cz, real: i === 0, col: c, mesh: mesh, tried: false });
        (function (cc, idx) {
          K.regInteract({ id: 'cairn_' + s.id + idx, pos: new TH.Vector3(cx, flatY(cx, cz) + 1, cz), radius: 2.6,
            label: function () { var S = st(s.id); if (!VS().started || S.done || S.dug) return null; if (!clueOK(s)) return { text: 'A stack of stones tied with ' + cc.col + ' cloth.', action: false }; return cc.tried ? { text: 'You dug here already.', action: false } : { text: 'Dig under the ' + cc.col + ' cloth', action: true, hold: 1.6 }; },
            onUse: function () { var S = st(s.id); if (cc.tried || !clueOK(s)) return; cc.tried = true;
              if (cc.real) { S.dug = true; K.Audio.blip(); K.HUD.toast('You unearth a pipe coupling! Connect it at the cistern of ' + s.name + '.', 4200); K.Stats.once('dug_' + s.id, 30); }
              else { S.tried++; K.HUD.toast('Nothing here but dry earth.', 2400); K.Economy && K.Stats.ep !== undefined && (K.Stats.ep = Math.max(0, K.Stats.ep - 3)); } } });
        })(cs[i], i);
      }
      cairns[s.id] = cs;
      var gl = new TH.Sprite(new TH.SpriteMaterial({ color: 0xffe080, depthWrite: false, transparent: true, opacity: 0.9 })); gl.scale.set(0.7, 0.7, 1); gl.position.set(cs[0].x, flatY(cs[0].x, cs[0].z) + 3.0, cs[0].z); gl.visible = false; K.scene.add(gl); glints.push({ s: s, sp: gl });
      ribbon(s);
      K.regInteract({ id: 'cistern_' + s.id, pos: new TH.Vector3(s.x, y + 1, s.z), radius: 3.6,
        label: function () { var S = st(s.id); if (!VS().started || S.done) return S && S.done ? { text: s.name + ' has water.', action: false } : null; if (!S.dug) return { text: 'A dry cistern. Its pipe is missing.', action: false }; return { text: 'Connect the pipe', action: true }; },
        onUse: function () { var S = st(s.id); if (!S.dug || S.done) return;
          K.QTE.start({ title: 'Connect the pipe to ' + s.name, type: 'seq', steps: 5, stepTime: 1.6, cost: 8, failCost: 6, hint: K.isTouch ? 'Tap the arrows shown' : 'Press the arrow keys shown',
            onDone: function (ok) { if (!ok) { K.HUD.toast('The joint leaks. Try once more.', 2200); return; } finish(s); } }); } });
    });
  };
  function finish(s) {
    var S = st(s.id); S.done = true; flow[s.id] = 0; waters[s.id].visible = true; ribbons[s.id].m.visible = true;
    K.Economy.earn(60, s.name + ' has water'); K.Stats.award(80); K.HUD.toast('The pipe runs. Water reaches ' + s.name + '. (' + doneCount() + ' of 5)', 5000); K.Log.event('village_water', s.id);
    if (doneCount() >= 5) { VS().finale = true; setTimeout(function () { K.Economy.earn(200, 'water in all five villages'); K.Stats.award(300); K.HUD.toast('Water runs in all five villages. The valley is not alone any more.', 7000); }, 2500); }
  }

  // ---------- relocation and clues ----------
  var applied = false;
  function relocate() {
    SITES.forEach(function (s) {
      s.res.forEach(function (id, i) {
        var n = K.npcs[id]; if (!n) return; var x = s.x + (i ? 3.4 : -3.4), z = s.z + 5.5, k;
        for (k = 0; k < 10 && K.blocked(x, z, 0.6); k++) { x += 1.3; z += 0.8; }
        n.ax = n.x = n.tx = x; n.az = n.z = n.tz = z; n.data.radius = 1.3; n.focus = [s.x, s.z]; n.state = 'work';
      });
    });
    applied = true;
  }
  V.restore = function () { applied = false; var s = VS(); SITES.forEach(function (si) { if (s.v[si.id].done) { waters[si.id] && (waters[si.id].visible = true); if (ribbons[si.id]) { ribbons[si.id].m.visible = true; ribbons[si.id].m.geometry.setDrawRange(0, ribbons[si.id].total); } flow[si.id] = 1; } }); };
  V.applyCharacter = function () { var c = K.S.character; if (c === 'zuri') return; var n = K.npcs && K.npcs[c]; if (!n) return; n.group.visible = false; if (n.label) n.label.visible = false; };
  // the old three parts need a clue first (guide only)
  var OLD = { valve: ['bokang', 'Bokang', ['The valve assembly? It is in the village pump, inside the sealed cabinet.', 'There may be a spare in the ruin to the east. Look carefully.']],
              coupling: ['zuri', 'Zuri', ['The power coupling went to my bench, years ago. I laid it on the shelf and it got buried in scrap.', 'It is a rust-coloured cylinder. Look on the bench near my workshop.']],
              seal: ['aya', 'Aya', ['The seal ring? I remember it going into the facility and never coming out.', 'It sits in the back of the facility, near the pressure hatch.']] };
  V.hasClue = function (part) { var o = OLD[part]; return !!(K.S.clues && K.S.clues[part]) || K.S.character === o[0]; };
  V.oldNpc = function (part) { return OLD[part]; };
  function oldNeeds(part) { var S = K.S; return S.returnDone && !V.hasClue(part) && !S.parts[part] && !(S.installed && S.installed[part]); }
  V.holdTalk = function (id) {
    if (K.Emergency && K.Emergency.holdTalk(id)) return true;
    var i; for (var p in OLD) if (OLD[p][0] === id && oldNeeds(p)) return true;
    if (!VS().started) return false;
    for (i = 0; i < SITES.length; i++) if (SITES[i].res.indexOf(id) >= 0 && !st(SITES[i].id).given[id] && !st(SITES[i].id).done) return true;
    return false;
  };
  V.buildClues = function () {
    Object.keys(OLD).forEach(function (part) {
      var o = OLD[part], n = K.npcs[o[0]]; if (!n) return;
      K.regInteract({ id: 'clue_' + part, pos: n.group.position, radius: 2.7,
        label: function () { if (K.S.character === o[0] || !oldNeeds(part)) return null; return { text: 'Ask ' + o[1] + ' about the ' + part, action: true }; },
        onUse: function () { K.Dialog.start(o[1], o[2], function () { K.S.clues[part] = true; K.HUD.toast('Clue: ' + o[1] + ' told you where to look for the ' + part + '.', 3600); }); } });
    });
    SITES.forEach(function (s) {
      s.res.forEach(function (id) {
        var n = K.npcs[id]; if (!n) return;
        K.regInteract({ id: 'vclue_' + id, pos: n.group.position, radius: 2.7,
          label: function () { if (!VS().started || K.S.character === id || st(s.id).given[id] || st(s.id).done) return null; return { text: 'Ask ' + n.data.name + ' about the water', action: true }; },
          onUse: function () { K.Dialog.start(n.data.name, s.say[id], function () { st(s.id).given[id] = true; K.HUD.toast(clueOK(s) ? 'You know enough to search ' + s.name + '.' : 'Clue noted. Ask the other villager too.', 3200); }); } });
      });
    });
  };

  // ---------- objective ----------
  function nearest(list) { var b = null, bd = 1e9; list.forEach(function (s) { var d = K.dist(s.x, s.z, K.player.x, K.player.z); if (d < bd) { bd = d; b = s; } }); return b; }
  V.objective = function () {
    var s0 = VS(); if (!s0.started) return null;
    var left = SITES.filter(function (s) { return !st(s.id).done; });
    if (!left.length) return { t: 'Water runs in all five villages.', s: 'Coming soon: the ruined city and the dry lands beyond.', target: null };
    var s = nearest(left), S = st(s.id), sub = 'Villages with water: ' + doneCount() + ' of 5', c = new TH.Vector3(s.x, s.pad.h + 1, s.z);
    if (S.dug) return { t: 'Connect the pipe at the cistern of ' + s.name + '.', s: sub, target: c, name: s.name };
    if (!clueOK(s)) {
      var got = s.res.filter(function (r) { return S.given[r] || K.S.character === r; }).length;
      return { t: 'Go to ' + s.name + ' and ask its people where the pipe is buried.', s: sub + '  \u00B7  asked ' + got + ' of ' + s.res.length, target: c, name: s.name };
    }
    var real = cairns[s.id][0];
    return { t: 'Find the buried pipe near ' + s.name + '.', s: 'It lies toward the ' + s.dir + ', under the cairn tied with ' + s.col + ' cloth.  \u00B7  ' + sub, target: perk('nav') ? new TH.Vector3(real.x, 1, real.z) : null, name: 'Buried pipe' };
  };

  // ---------- update ----------
  var glt = 0;
  V.update = function (dt) {
    var S = K.S, s0 = VS();
    if (!s0.started && S.raid && S.raid.stage === 4) { s0.started = true; K.HUD.toast('With the valley safe, the Twelve go home to their own villages. Follow them: the water must reach all five.', 7500); K.Log.event('villages_start'); }
    if (s0.started && !applied && K.npcs && K.npcs.tano) relocate();
    // ribbons grow
    Object.keys(flow).forEach(function (id) { var f = flow[id]; if (f < 1) { f = Math.min(1, f + dt / 7); flow[id] = f; ribbons[id].m.geometry.setDrawRange(0, Math.floor(ribbons[id].total * f / 6) * 6); if (f >= 1) ribbons[id].m.geometry.setDrawRange(0, ribbons[id].total); } });
    SITES.forEach(function (si) { var w = waters[si.id]; if (w && st(si.id).done) w.position.y = K.lerp(w.position.y, si.pad.h + 1.35, Math.min(1, dt * 0.4)); });
    // glints
    glt += dt; var P = K.player;
    glints.forEach(function (g) { var S2 = st(g.s.id), d = K.dist(P.x, P.z, g.sp.position.x, g.sp.position.z), rng = 18 * (perk('glint') || 1); g.sp.visible = s0.started && !S2.dug && !S2.done && clueOK(g.s) && d < rng; g.sp.material.opacity = 0.5 + 0.4 * Math.sin(glt * 4); });
    // perks
    var St = K.Stats;
    if (!St.down) { if (perk('hpRegen') && St.hp < St.maxHP()) St.hp = Math.min(St.maxHP(), St.hp + perk('hpRegen') * dt); if (perk('epRegen') && !St.running && St.ep < St.maxEP()) St.ep = Math.min(St.maxEP(), St.ep + perk('epRegen') * dt); }
  };
  V.init = function () {
    var a = K.Stats.award; K.Stats.award = function (n) { return a.call(K.Stats, Math.round(n * (perk('xp') || 1))); };
    var e = K.Economy.earn; K.Economy.earn = function (n, why) { return e.call(K.Economy, n >= 5 ? Math.round(n * (perk('marks') || 1)) : n, why); };
    var q = K.QTE.start; K.QTE.start = function (c) { if (perk('qte') && c && c.stepTime) { c = Object.assign({}, c); c.stepTime = c.stepTime * perk('qte'); } return q.call(K.QTE, c); };
  };
})(window.KESA);
