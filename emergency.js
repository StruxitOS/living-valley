/* THE LONG NIGHT (emergency) and ORION'S POTIONS.
   The long night: once six homes have safe water, the first night brings creatures against the filter AND the fire.
   Two meters work together: the fire (it boils the water) and the filter (it makes it). Crawlers go for either.
   Zuri can tend the fire if you ask her and keep her supplied with firewood or ember salts. Everything is saved in K.S.em / K.S.potions. */
(function (K) {
  'use strict';
  var THREE = window.THREE, E = K.Emergency = {}, P = K.Potions = {}, S, was = false, woodT = 0, orig = null, startServed = 0;

  function ES() { S = K.S; if (!S.em) S.em = { fire: 100, fuel: 0, asked: false }; return S.em; }
  function Z() { return K.npcs && K.npcs.zuri; }
  function zuriIsNpc() { return K.S.character !== 'zuri' && !!Z(); }
  E.active = function () { return !!(K.Wraiths && K.Wraiths.def && K.Wraiths.def.active); };
  E.fire = function () { return ES().fire; };
  E.hit = function (a) { var e = ES(); e.fire = Math.max(0, e.fire - a); };
  E.canBoil = function () { return !E.active() || ES().fire >= 20; };
  E.holdTalk = function (id) { return id === 'zuri' && E.active() && zuriIsNpc(); };
  function salts() { return (K.S.potions && K.S.potions.ember) || 0; }

  // ---------- start / end ----------
  function start() {
    var e = ES(); e.fire = 100; e.fuel = 0; e.asked = !zuriIsNpc(); woodT = 0; startServed = K.Economy.servedCount();
    K.HUD.toast('Emergency! The creatures are after the fire as well as the filter. Keep both alive.', 6000); K.Log.event('emergency_start');
    K.Economy.hearthLevel(1);
  }
  function release() {
    var n = Z(); if (n && orig) { n.ax = orig.ax; n.az = orig.az; n.data.radius = orig.radius; n.focus = orig.focus; n.state = 'walk'; n.tx = orig.ax; n.tz = orig.az; } orig = null;
  }
  function finish() {
    var e = ES(); release(); K.Economy.hearthLevel(0);
    if (K.S.flags.defended) {
      var helped = Math.max(0, K.Economy.servedCount() - startServed);
      if (helped > 0) K.Economy.earn(helped * 10, 'night deliveries');
    }
    e.fire = 100; e.fuel = 0; e.asked = false;
  }

  // ---------- Zuri tends the fire ----------
  function sendZuri() {
    var n = Z(); if (!n) return; var hp = K.Economy.hearthPos();
    if (!orig) orig = { ax: n.ax, az: n.az, radius: n.data.radius, focus: n.focus };
    n.ax = hp.x - 2.4; n.az = hp.z + 0.4; n.data.radius = 0.8; n.focus = [hp.x, hp.z]; n.tx = n.ax; n.tz = n.az; n.state = 'walk';
  }
  function zuriLabel() {
    if (!E.active() || !zuriIsNpc()) return null; var e = ES();
    if (!e.asked) return { text: 'Ask Zuri to tend the fire', action: true };
    if (K.S.wood > 0) return { text: 'Give Zuri firewood (' + K.S.wood + ' carried)  \u00B7  fuel ' + Math.round(e.fuel) + ' s', action: true };
    if (salts() > 0) return { text: 'Give Zuri ember salts (' + salts() + ')  \u00B7  fuel ' + Math.round(e.fuel) + ' s', action: true };
    return { text: 'Zuri tends the fire. Fuel ' + Math.round(e.fuel) + ' s. Bring her firewood.', action: false };
  }
  function zuriUse() {
    var e = ES();
    if (!e.asked) {
      K.Dialog.start('Zuri', ['The fire and the filter live or die together. If the fire goes out, the water stops.', 'Bring me firewood, or ember salts from Orion, and I will keep it burning. Go!'], function () { e.asked = true; sendZuri(); K.HUD.toast('Zuri goes to the fire. Keep her supplied.', 3200); });
      return;
    }
    if (K.S.wood > 0) { K.S.wood--; e.fuel = Math.min(120, e.fuel + 40); }
    else if (salts() > 0) { K.S.potions.ember--; e.fuel = Math.min(120, e.fuel + 70); } else return;
    K.Audio.blip(); K.HUD.toast('Zuri feeds the fire. Fuel: ' + Math.round(e.fuel) + ' s', 2000);
  }

  // ---------- the hearth, while the emergency is on ----------
  E.hearthLabel = function () {
    if (!E.active()) return null; var e = ES();
    if (e.fire < 50 && K.S.wood > 0) return { text: 'Feed the fire (+18). Firewood: ' + K.S.wood, action: true };
    if (e.fire < 35 && salts() > 0) return { text: 'Pour ember salts on the fire (+40)', action: true };
    if (e.fire < 20 && K.S.cans > 0) return { text: 'The fire is too weak to boil. Feed it, or get Zuri.', action: false };
    return null;
  };
  E.hearthUse = function () {
    if (!E.active()) return false; var e = ES();
    if (e.fire < 50 && K.S.wood > 0) { K.S.wood--; e.fire = Math.min(100, e.fire + 18); K.Audio.blip(); K.HUD.toast('The fire catches. Fire ' + Math.round(e.fire) + '%', 1800); return true; }
    if (e.fire < 35 && salts() > 0) { K.S.potions.ember--; e.fire = Math.min(100, e.fire + 40); K.Audio.thud(); K.HUD.toast('The salts flare bright. Fire ' + Math.round(e.fire) + '%', 2200); return true; }
    return false;
  };

  // ---------- per frame ----------
  E.update = function (dt) {
    S = K.S; P.tick(dt); var act = E.active(), e = ES();
    if (act && !was) start(); if (!act && was) finish(); was = act;
    if (!act) return;
    e.fire = Math.max(0, e.fire - 0.9 * dt);
    if (e.asked && e.fuel > 0 && e.fire > 0) { e.fire = Math.min(100, e.fire + 3.0 * dt); e.fuel = Math.max(0, e.fuel - dt); }
    if (e.fire <= 0) S.filterHP = Math.max(0, S.filterHP - 2.5 * dt);
    K.Economy.hearthLevel(e.fire / 100);
    woodT += dt; if (woodT > 15) { woodT = 0; K.Economy.respawnWood(); }
  };
  E.objective = function () {
    var e = ES(), R = K.refs, E2 = K.Economy, n = E2.servedCount(), zn = Z(), s = 'Homes served: ' + n + ' of ' + E2.TOTAL;
    if (n >= E2.TOTAL) return { t: 'Every home has water. Hold the fire and the filter until dawn!', s: s, target: R.filterPos, name: 'Filter' };
    if (!e.asked && zuriIsNpc()) return { t: 'Emergency! Ask Zuri to keep the fire alive.', s: s, target: zn.group.position, name: 'Zuri' };
    if (e.fire < 40) {
      if (K.S.wood > 0 && zuriIsNpc()) return { t: 'The fire is dying. Give Zuri firewood.', s: s, target: zn.group.position, name: 'Zuri' };
      if (K.S.wood > 0) return { t: 'The fire is dying. Feed it.', s: s, target: E2.hearthPos(), name: 'Fire pit' };
      return { t: 'The fire is dying. Gather firewood.', s: s, target: E2.nearestWood() || E2.hearthPos(), name: 'Firewood' };
    }
    if (K.S.boiled > 0) { var hh = K.households.filter(function (h) { return !h.served; }).sort(function (a, b) { return K.dist(a.x, a.z, K.player.x, K.player.z) - K.dist(b.x, b.z, K.player.x, K.player.z); })[0]; return { t: 'Carry the boiled water to the homes.', s: s + '  \u00B7  cans: ' + K.S.boiled, target: hh.pos, name: hh.name }; }
    if (K.S.cans > 0) { if (K.S.wood < 2) return { t: 'Gather firewood to boil the water.', s: s, target: E2.nearestWood() || E2.hearthPos(), name: 'Firewood' }; return { t: 'Boil the water at the fire.', s: s, target: E2.hearthPos(), name: 'Fire pit' }; }
    return { t: 'Fill the water cans at the filter. Guard it!', s: s, target: R.filterPos, name: 'Filter' };
  };

  E.build = function () {
    var zp = Z() && Z().group.position;
    K.regInteract({ id: 'em_zuri', pos: zp || new THREE.Vector3(-20, 1, -5.6), radius: 3.4, label: zuriLabel, onUse: zuriUse });
    buildPotionTable();
  };

  // ---------- Orion's potions ----------
  P.LIST = [
    { id: 'heal', name: 'Healing potion', price: 35, desc: 'Fills your HP. Carry it and drink it from the bag.', can: function () { return cnt('heal') < 5; }, buy: function () { add('heal'); } },
    { id: 'swift', name: 'Swift tonic', price: 30, desc: 'You run faster for a minute. Drink it from the bag.', can: function () { return cnt('swift') < 5; }, buy: function () { add('swift'); } },
    { id: 'skin', name: 'Stone-skin draught', price: 45, desc: 'Hits hurt less (+3 DF) for a minute and a half. Drink it from the bag.', can: function () { return cnt('skin') < 5; }, buy: function () { add('skin'); } },
    { id: 'ember', name: 'Ember salts', price: 20, desc: 'Pour on the fire pit or give to Zuri. Feeds the fire in an emergency.', can: function () { return cnt('ember') < 8; }, buy: function () { add('ember'); } }
  ];
  function cnt(id) { return (K.S.potions && K.S.potions[id]) || 0; }
  function add(id) { K.S.potions = K.S.potions || {}; K.S.potions[id] = cnt(id) + 1; }
  P.count = cnt;
  P.buff = function (id) { return (K.S.buff && K.S.buff[id]) || 0; };
  P.speedMul = function () { return P.buff('swift') > 0 ? 1.25 : 1; };
  P.df = function () { return P.buff('skin') > 0 ? 3 : 0; };
  P.drink = function (id) {
    var S2 = K.S, St = K.Stats; if (cnt(id) <= 0) return false; S2.buff = S2.buff || {};
    if (id === 'heal') { if (St.hp >= St.maxHP()) { K.HUD.toast('You are already well.', 1800); return false; } St.hp = St.maxHP(); }
    else if (id === 'swift') S2.buff.swift = 60;
    else if (id === 'skin') S2.buff.skin = 90;
    else return false;
    S2.potions[id]--; K.Audio.blip(); K.HUD.toast(id === 'heal' ? 'You drink the healing potion. HP restored.' : id === 'swift' ? 'You feel light on your feet. (60 s)' : 'Your skin feels like stone. (90 s)', 2600); K.Stats.paint(); return true;
  };
  P.tick = function (dt) {
    var b = K.S.buff; if (!b) return;
    ['swift', 'skin'].forEach(function (k) { if (b[k] > 0) { b[k] -= dt; if (b[k] <= 0) { b[k] = 0; K.HUD.toast(k === 'swift' ? 'The tonic wears off.' : 'The draught wears off.', 1800); } } });
  };
  function buildPotionTable() {
    var x = 17.0, z = -9.0, k; for (k = 0; k < 14 && K.blocked(x, z, 1.0); k++) { x += 1.3; z += 0.9; }
    var y = K.height(x, z), g = new THREE.Group(); g.position.set(x, y, z);
    var wood = K.flat(0x6a4a30), top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.9), wood); top.position.y = 0.85; g.add(top);
    [[-0.8, -0.35], [0.8, -0.35], [-0.8, 0.35], [0.8, 0.35]].forEach(function (o) { var l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 5), wood); l.position.set(o[0], 0.42, o[1]); g.add(l); });
    [0xd05050, 0x50b0d0, 0x90d050, 0xe0b040].forEach(function (c, i) { var b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshLambertMaterial({ color: c })); b.position.set(-0.6 + i * 0.4, 1.05, 0); b.scale.y = 1.2; g.add(b); var n = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 6), wood); n.position.set(-0.6 + i * 0.4, 1.28, 0); g.add(n); });
    K.scene.add(g); K.addCollider(x - 1.0, x + 1.0, z - 0.6, z + 0.6);
    K.regInteract({ id: 'potions', pos: new THREE.Vector3(x, y + 1, z), radius: 2.8, label: function () { return { text: 'Browse Orion\u2019s potions', action: true }; }, onUse: function () { K.Economy.openShop('Orion\u2019s potions', P.LIST); } });
  }
})(window.KESA);
