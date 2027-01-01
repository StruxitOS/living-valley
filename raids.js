/* RAIDS: after a milestone, the Ashen (raiders from the dry lands) come for what the valley has built.
   Kensa's milestone: the filter held. Zuri's milestone: six homes have light. Before the raid the friends hold a WAR COUNCIL (roles + approvals).
   Stages: 0 not yet, 1 council pending, 2 ready (rest by the fire until dusk), 3 raid on, 4 won. */
(function (K) {
  'use strict';
  var R = K.Raids = { active: false };
  var S, council = null, alive = 0, waveT = 0, prepared = false;
  function RS() { S = K.S; if (!S.raid) S.raid = {}; var r = S.raid; if (r.stage === undefined) { r.stage = 0; r.gen = 100; r.genBroken = false; r.roles = {}; r.wave = 0; } return r; }
  var COUNCIL_AT = [-6.5, -14.5];
  function isZuri() { return K.S.character === 'zuri'; }
  function milestone() { var s = K.S; return isZuri() ? !!(s.zuri && s.zuri.done) : !!s.flags.defended; }
  function targetPos() { if (isZuri()) return K.Zuri.GENPOS; var f = K.refs.filterPos; return { x: f.x, z: f.z }; }
  function targetName() { return isZuri() ? 'the generator' : 'the filter'; }
  function tHP() { return isZuri() ? RS().gen : K.S.filterHP; }
  function drain(a) { if (isZuri()) { var r = RS(); r.gen = Math.max(0, r.gen - a); } else K.S.filterHP = Math.max(0, K.S.filterHP - a); }
  R.restReady = function () { var r = RS(); return r.stage === 2 && K.Sky.night < 0.3 && !R.active && !K.Wraiths.def.active; };
  R.stage = function () { return RS().stage; };

  // ---------- council ----------
  var QUESTIONS = [
    { who: 'Bokang', ask: 'Bokang, the Ashen will come with blades and arc guns. Where do you stand?', opts: [
      { label: 'Hold the line at the front', say: 'Bokang: "The line is mine. Nothing crosses it while I breathe."', ap: 'Approved. Bokang holds the line.', key: 'bokang', val: 'line' },
      { label: 'Forge arc charges at the anvil', say: 'Bokang: "Then I will keep the anvil hot. Ten charges before dusk."', ap: 'Approved. Bokang forges charges.', key: 'bokang', val: 'forge' }] },
    { who: 'Katlego', ask: 'Katlego, what about the stores?', opts: [
      { label: 'Move the supplies to the cellar', say: 'Katlego: "Every sack and can goes underground. They will find an empty yard."', ap: 'Approved. Katlego moves the supplies.', key: 'katlego', val: 'cellar' },
      { label: 'Watch the road for their smoke', say: 'Katlego: "I will climb the ridge and see them coming. That buys us a breath."', ap: 'Approved. Katlego watches the road.', key: 'katlego', val: 'watch' }] },
    { who: 'Orion', ask: 'Orion, the wounded?', opts: [
      { label: 'Treat the wounded between waves', say: 'Orion: "Bring them to me when the horn sounds. I will mend what I can."', ap: 'Approved. Orion treats the wounded.', key: 'orion', val: 'heal' },
      { label: 'Gather the children and elders inside', say: 'Orion: "I will get the little ones and the elders behind closed doors first."', ap: 'Approved. Orion shelters the village.', key: 'orion', val: 'shelter' }] }
  ];
  function runCouncil() {
    var r = RS(), D = K.Dialog, nm = (K.S.name || (isZuri() ? 'Zuri' : 'Kensa'));
    var me = isZuri() ? 'Zuri' : 'Kensa', other = isZuri() ? 'Kensa' : 'Zuri';
    var step = 0;
    function next() {
      if (step >= QUESTIONS.length) return finish();
      var q = QUESTIONS[step++];
      D.ask(me, q.ask, q.opts.map(function (o) {
        return { label: o.label, onPick: function () { r.roles[o.key] = o.val; D.start(q.who, [o.say.replace(/^[A-Za-z]+: /, '').replace(/^"|"$/g, ''), o.ap], next); } };
      }));
    }
    function finish() {
      r.stage = 2; K.HUD.toast('The council is agreed. Rest by the fire until dusk.', 4200); K.Log.event('council_done');
      D.start(other, ['Then it is decided. We fight together, and nobody fights alone.', 'Get what you need from Bokang\u2019s forge. Then rest by the fire until dusk.'], function () { K.Stats.once('council', 40); });
    }
    D.start(me, ['Everyone, gather round. The Ashen know what this valley has built.', 'They are coming for ' + targetName() + ', and for our supplies. We decide now who does what.'], next);
  }

  // ---------- raid ----------
  function spawnAt(type, ang, dist) {
    var t = targetPos(), x = t.x + Math.cos(ang) * dist, z = t.z + Math.sin(ang) * dist, k;
    for (k = 0; k < 16 && K.blocked(x, z, 0.8); k++) { x += 1.5; z += 1.1; }
    var b = K.bounds; x = K.clamp(x, b.x0 + 5, b.x1 - 5); z = K.clamp(z, b.z0 + 5, b.z1 - 5);
    return K.Wraiths.spawn(type, x, z, { raid: true });
  }
  function wave(n) {
    var r = RS(), a0 = Math.random() * 6.28, list, i, fewer = r.roles.katlego === 'watch' && n === 1 ? 1 : 0;
    if (n === 1) list = ['raider', 'raider', 'raider'].slice(fewer);
    else if (n === 2) list = ['raider', 'raider', 'marksman'];
    else list = ['raider', 'soldier', 'marksman', 'soldier'];
    for (i = 0; i < list.length; i++) spawnAt(list[i], a0 + i * 0.5, 34 + i * 3);
    r.wave = n; K.HUD.toast(n === 1 ? 'A horn sounds from the dry road. The Ashen are coming for ' + targetName() + '!' : n === 2 ? 'Second wave. Arc bolts from the ridge!' : 'The last wave. Hold ' + targetName() + '!', 3600);
  }
  function begin() {
    var r = RS(); R.active = true; r.stage = 3; r.wave = 0; waveT = 3; prepared = false;
    var t = targetPos();
    K.Wraiths.raidTarget = { x: t.x, z: t.z, drain: drain };
    if (r.roles.bokang === 'line') { if (isZuri()) r.gen = 100; else K.S.filterHP = 100; }
    if (r.roles.bokang === 'forge' && !r.forged) { r.forged = true; K.S.charges = (K.S.charges || 0) + 10; K.HUD.toast('Bokang sends ten arc charges.', 2600); }
    if (r.roles.orion === 'shelter') K.S.filterHP = Math.max(K.S.filterHP, 60);
    K.Log.event('raid_start');
  }
  function end(ok) {
    var r = RS(); R.active = false; K.Wraiths.raidTarget = null;
    K.Wraiths.list.forEach(function (e) { if (e.raid && !e.dead) { e.dead = true; e.fade = 1; e.quiet = true; } });
    if (ok) {
      r.stage = 4; var bonus = r.roles.katlego === 'cellar' ? 60 : 0;
      K.Stats.once('raid1', 200); K.Economy.earn(120 + bonus, 'the Ashen turned back'); K.HUD.toast('The Ashen are driven off. The valley holds.' + (bonus ? ' The supplies in the cellar were untouched.' : ''), 5600); K.Log.event('raid_won');
    } else {
      r.stage = 2;
      if (isZuri()) { r.genBroken = true; K.HUD.toast('The generator is wrecked. Repair it at the frame.', 5200); K.lamps.forEach(function (l) { l.forceOn = false; }); }
      else { K.S.filterBroken = true; K.S.filterHP = 0; K.HUD.toast('The filter is wrecked. Repair it at the channel. The Ashen will return at dusk.', 5600); }
      K.Log.event('raid_lost');
    }
  }
  function aliveCount() { var n = 0; K.Wraiths.list.forEach(function (e) { if (e.raid && !e.dead) n++; }); return n; }

  R.update = function (dt) {
    var r = RS();
    if (r.stage === 0 && milestone() && !K.S.busy) { r.stage = 1; K.HUD.toast('Word comes from the dry road: the Ashen have seen what you built. Hold a council at the stone ring.', 6000); K.Log.event('raid_warned'); }
    if (r.stage === 2 && K.Sky.night > 0.5 && !K.S.busy && !r.genBroken && !K.S.filterBroken && !K.Wraiths.def.active) begin();
    if (!R.active) return;
    if (tHP() <= 0) { end(false); return; }
    if (K.Sky.night < 0.1 && r.wave >= 3 && aliveCount() === 0) { end(true); return; }
    var n = aliveCount();
    if (r.wave < 3) { waveT -= dt; if (waveT <= 0 && (r.wave === 0 || n <= 1 || waveT < -40)) { if (r.roles.orion === 'heal' && r.wave > 0) { K.Stats.hp = K.Stats.maxHP(); K.HUD.toast('Orion tends your wounds.', 1800); } wave(r.wave + 1); waveT = 12; } }
    else if (n === 0) end(true);
  };

  R.objective = function () {
    var r = RS(), t;
    if (r.stage === 1) return { t: 'The Ashen are coming. Hold a council at the stone ring by the fire.', s: 'Decide who does what.', target: new THREE.Vector3(COUNCIL_AT[0], 1, COUNCIL_AT[1]), name: 'Council ring' };
    if (r.stage === 2) {
      if (r.genBroken) return { t: 'The generator is wrecked. Repair it at the frame.', s: 'The Ashen will return at dusk.', target: new THREE.Vector3(K.Zuri.GENPOS.x, 1, K.Zuri.GENPOS.z), name: 'Generator' };
      if (K.S.filterBroken) return null;
      return { t: 'Prepare for the Ashen. Buy arms at Bokang\u2019s forge, then rest by the fire until dusk.', s: 'Marks: ' + K.S.marks + '  \u00B7  Arc charges: ' + (K.S.charges || 0), target: K.npcs.bokang.group.position, name: 'Bokang\u2019s forge' };
    }
    if (r.stage === 3) { var left = aliveCount(); t = targetPos(); return { t: 'Defend ' + targetName() + ' from the Ashen!', s: 'Wave ' + Math.max(1, r.wave) + ' of 3  \u00B7  Raiders: ' + left + '  \u00B7  ' + (isZuri() ? 'Generator' : 'Filter') + ': ' + Math.round(tHP() / 5) * 5 + '%', target: new THREE.Vector3(t.x, 1, t.z), name: isZuri() ? 'Generator' : 'Filter' }; }
    if (r.stage === 4) return { t: 'The Ashen are gone. But the dry lands are thirsty.', s: 'Next: scout the other villages for water. Coming soon.', target: null };
    return null;
  };

  // ---------- world props ----------
  R.build = function () {
    var cx = COUNCIL_AT[0], cz = COUNCIL_AT[1], k, y, stone = new THREE.MeshLambertMaterial({ color: 0x8a8070 }), wood = new THREE.MeshLambertMaterial({ color: 0x6a4a30 });
    for (k = 0; k < 14 && K.blocked(cx, cz, 2.2); k++) { cx += 1.7; cz += 1.2; }
    COUNCIL_AT = [cx, cz]; y = K.height(cx, cz);
    var g = new THREE.Group();
    for (k = 0; k < 7; k++) { var a = k / 7 * 6.283, s = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.7), stone); s.position.set(cx + Math.cos(a) * 2.0, K.height(cx + Math.cos(a) * 2, cz + Math.sin(a) * 2) + 0.27, cz + Math.sin(a) * 2); s.rotation.y = a; g.add(s); }
    var tb = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.95, 0.12, 10), wood); tb.position.set(cx, y + 0.72, cz); g.add(tb);
    var lg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.7, 6), wood); lg.position.set(cx, y + 0.35, cz); g.add(lg);
    var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc070 })); lamp.position.set(cx, y + 0.92, cz); g.add(lamp);
    K.scene.add(g);
    K.regInteract({ id: 'council', pos: new THREE.Vector3(cx, y + 1, cz), radius: 3.2,
      label: function () { var r = RS(); if (r.stage === 1) return { text: 'Hold the war council', action: true }; if (r.stage === 2) return { text: 'The council is agreed. Rest by the fire until dusk.', action: false }; return null; },
      onUse: function () { if (RS().stage === 1) runCouncil(); } });
    // Bokang's forge: arms shop
    var fx = 24.0, fz = -5.2; for (k = 0; k < 14 && K.blocked(fx, fz, 0.9); k++) { fx += 1.4; fz -= 0.8; }
    var anv = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.4), new THREE.MeshLambertMaterial({ color: 0x3a3a3e })); anv.position.set(fx, K.height(fx, fz) + 0.6, fz); K.scene.add(anv);
    var blk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.45, 8), wood); blk.position.set(fx, K.height(fx, fz) + 0.22, fz); K.scene.add(blk);
    R.forgePos = { x: fx, z: fz };
    K.regInteract({ id: 'forge', pos: new THREE.Vector3(fx, K.height(fx, fz) + 1, fz), radius: 3.0,
      label: function () { return { text: 'Browse Bokang\u2019s forge (arms)', action: true }; }, onUse: function () { K.Economy.openShop('Bokang\u2019s forge', K.Economy.ARMS); } });
    // generator repair
    var gp = K.Zuri.GENPOS;
    K.regInteract({ id: 'genrepair', pos: new THREE.Vector3(gp.x, K.height(gp.x, gp.z) + 1, gp.z), radius: 3.4,
      label: function () { return RS().genBroken ? { text: 'Repair the generator', action: true } : null; },
      onUse: function () {
        K.QTE.start({ title: 'Repair the generator', type: 'seq', steps: 5, stepTime: 1.6, cost: 8, failCost: 6, hint: K.isTouch ? 'Tap the arrows shown' : 'Press the arrow keys shown',
          onDone: function (ok) { if (!ok) { K.HUD.toast('The coil slips. Try once more.', 2200); return; } var r = RS(); r.genBroken = false; r.gen = 70; K.Zuri.relight && K.Zuri.relight(); K.HUD.toast('The generator hums again. The lamps come back.', 3600); } });
      } });
  };
})(window.KESA);
