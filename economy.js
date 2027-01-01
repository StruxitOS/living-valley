/* Marks (the wallet), the stalls, the boil-and-deliver water loop, and the readable ruins.
   Loop after the filter works:  fill cans at the filter -> gather firewood -> light the hearth and boil -> carry boiled water to homes.
   Each home served pays Marks and XP. Everything is saved in K.S (marks, cans, wood, boiled, served, lore). */
(function (K) {
  var THREE = window.THREE, Ec = K.Economy = {}, S, P, el = {};
  var HEARTH = { x: -1.5, z: -12.5 };
  var woodPiles = [];
  var SHOP = [
    { id: 'tea', name: 'Healing tea', price: 8, desc: 'Restores 40 HP.', can: function () { return K.Stats.hp < K.Stats.maxHP(); }, buy: function () { K.Stats.hp = Math.min(K.Stats.maxHP(), K.Stats.hp + 40); } },
    { id: 'cake', name: 'Energy cake', price: 6, desc: 'Fills your EP.', can: function () { return K.Stats.ep < K.Stats.maxEP(); }, buy: function () { K.Stats.ep = K.Stats.maxEP(); } },
    { id: 'wraps', name: 'Leather wraps', price: 40, desc: '+1 Defence (DF). One pair.', can: function () { return S.gear.df < 1; }, buy: function () { S.gear.df = 1; } },
    { id: 'vest', name: 'Padded vest', price: 90, desc: '+2 Defence (DF) in total. Needs the wraps.', can: function () { return S.gear.df === 1; }, buy: function () { S.gear.df = 2; } },
    { id: 'staffoil', name: 'Staff binding', price: 60, desc: 'Your staff strikes harder. Needs a staff.', can: function () { return S.staff && !S.staffBound; }, buy: function () { S.staffBound = true; } }
  ];
  var STALLS = [[-6, -8.5, 'Tea stall'], [5, -9.4, 'Cake stall'], [-4, -2, 'Tailor\u2019s stall'], [9, -3.2, 'Trader\u2019s stall']];

  Ec.earn = function (n, why) {
    S.marks += n; K.Log.event('marks', '+' + n + ' ' + (why || ''));
    K.HUD.toast('+' + n + ' Marks' + (why ? ' \u00B7 ' + why : ''), 2000); paint();
  };
  function paint() { if (el.marks) el.marks.textContent = S.marks; }
  Ec.paint = paint;

  // ------------ shop ------------
  var open = false;
  function shopUI() {
    var d = document.createElement('div'); d.id = 'shop'; d.innerHTML = '<div class="shBox"><div class="shHead"><b id="shTitle">Stall</b><span id="shMarks"></span><button id="shClose">Close</button></div><div id="shList"></div><div id="shMsg"></div></div>';
    document.body.appendChild(d); el.shop = d; el.shList = K.qs('shList'); el.shMsg = K.qs('shMsg'); el.shMarks = K.qs('shMarks'); el.shTitle = K.qs('shTitle');
    K.qs('shClose').onclick = function () { Ec.closeShop(); };
  }
  var curList = null;
  function armItem(id, name, desc, price) { return { id: id, name: name, desc: desc, price: price, can: function () { return !K.Wraiths.owned(id) && (!K.Wraiths.WEAPONS[id].minLv || K.Stats.lv >= K.Wraiths.WEAPONS[id].minLv); }, buy: function () { S.weapons = S.weapons || {}; S.weapons[id] = true; S.weapon = id; } }; }
  Ec.ARMS = [
    armItem('knife', 'Knife', 'Quick and short. Swings fast.', 25),
    armItem('sword', 'Sword', 'Steady strong cuts.', 60),
    armItem('spear', 'Spear', 'Long reach. Keeps raiders back.', 55),
    armItem('hammer', 'Forge hammer', 'Slow and heavy. Stuns what it hits.', 90),
    armItem('pistol', 'Arc pistol', 'A spark gun built from salvage. Uses arc charges.', 140),
    { id: 'rifle', name: 'Arc rifle', desc: 'Long range, rapid sparks. Needs level 5.', price: 260, can: function () { return !K.Wraiths.owned('rifle') && K.Stats.lv >= 5; }, buy: function () { S.weapons = S.weapons || {}; S.weapons.rifle = true; S.weapon = 'rifle'; }, lock: 'Level 5' },
    { id: 'charges', name: 'Arc charges x10', desc: 'Ammunition for the arc guns.', price: 15, can: function () { return (S.charges || 0) < 60; }, buy: function () { S.charges = (S.charges || 0) + 10; } }
  ];
  function drawShop() {
    el.shMarks.textContent = S.marks + ' Marks' + (curList === Ec.ARMS ? '  \u00B7  Charges: ' + (S.charges || 0) : ''); el.shList.innerHTML = '';
    (curList || SHOP).forEach(function (it) {
      var row = document.createElement('div'); row.className = 'shRow';
      var ok = it.can(), pr0 = Math.round(it.price * K.Villages.discount()), afford = S.marks >= pr0;
      row.innerHTML = '<div><b>' + it.name + '</b><small>' + it.desc + '</small></div>';
      var b = document.createElement('button'); var pr = Math.round(it.price * K.Villages.discount()); b.textContent = ok ? pr + ' Marks' : (it.lock && !K.Wraiths.owned(it.id) ? 'Needs ' + it.lock : (curList === Ec.ARMS ? 'Owned' : 'Not needed')); b.disabled = !ok || !afford;
      if (ok && !afford) b.textContent = pr + ' (short)';
      b.onclick = function () { var pp = Math.round(it.price * K.Villages.discount()); if (!it.can() || S.marks < pp) return; S.marks -= pp; it.buy(); K.Stats.paint(); paint(); K.Audio.blip(); el.shMsg.textContent = 'Bought: ' + it.name + '.'; K.Log.event('bought', it.id); drawShop(); };
      row.appendChild(b); el.shList.appendChild(row);
    });
  }
  Ec.openShop = function (title, list) {
    if (open || S.busy) return; open = true; curList = list || null; K.invOpen = true; el.shTitle.textContent = title; el.shMsg.textContent = S.marks ? 'Spend your Marks.' : 'You have no Marks yet. Carry water to homes or drive off wraiths to earn them.';
    el.shop.classList.add('show'); if (document.exitPointerLock) { try { document.exitPointerLock(); } catch (e) { } } drawShop(); K.Log.once('opened_shop');
  };
  Ec.closeShop = function () { if (!open) return; open = false; K.invOpen = false; el.shop.classList.remove('show'); K.noBagUntil = performance.now() + 500; K.Input.interactPressed = false; K.Input.interactHeld = false; K.lockPointer(); };
  Ec.isOpen = function () { return open; };

  // ------------ water loop ------------
  function burnable() { return S.cans > 0 && S.wood >= 2; }
  function servedCount() { var n = 0; K.households.forEach(function (h) { if (h.served) n++; }); return n; }
  Ec.servedCount = servedCount;
  Ec.GOAL = 6; Ec.TOTAL = 13;

  function canRest() { if (K.Raids && K.Raids.restReady()) return true; if (K.Raids && K.Raids.stage() > 0) return false; return S.flags.allServed && !S.flags.defended && !S.filterBroken && !K.Wraiths.def.active && K.Sky.night < 0.3 && S.cans <= 0 && S.boiled <= 0; }
  function hearthLabel() {
    if (!S.waterClean) return null;
    var eml = K.Emergency && K.Emergency.hearthLabel(); if (eml) return eml;
    if (canRest()) return { text: 'Rest by the fire until dusk', action: true, hold: 1.4 };
    if (!S.flags.boilTaught) return { text: 'A fire pit. (Ask Orion why clear water is not always safe.)', action: false };
    if (S.boiled > 0) return { text: 'The boiled water is ready. Carry it to the homes.', action: false };
    if (S.cans <= 0) return { text: 'Fire pit. Fill cans at the filter first.', action: false };
    if (S.wood < 2) return { text: 'Fire pit. You need 2 firewood (have ' + S.wood + ').', action: false };
    return { text: 'Light the fire and boil the water', action: true };
  }
  function boil() {
    if (K.Emergency && !K.Emergency.canBoil()) { K.HUD.toast('The fire is too weak to boil.', 2200); return; }
    K.QTE.start({ title: 'Light the fire', type: 'seq', steps: 4, stepTime: 1.7, cost: 6, failCost: 5, hint: K.isTouch ? 'Tap the arrows shown' : 'Press the arrow keys shown',
      onDone: function (ok) {
        if (!ok) { K.HUD.toast('The sparks die. Try again.', 2200); return; }
        S.wood -= 2; S.boiled = S.cans; S.cans = 0; hearthGlow(true); K.Audio.thud();
        K.HUD.toast('The water boils and cools. ' + S.boiled + ' cans of safe water.', 3600); K.Log.event('water_boiled'); K.Stats.once('boiled', 40);
        setTimeout(function () { hearthGlow(false); }, 6000);
      } });
  }
  var hearthLight, hearthFlame;
  Ec.hearthLevel = function (f) { if (!hearthLight) return; hearthLight.intensity = f > 0.02 ? 0.4 + 1.6 * f : 0; hearthFlame.visible = f > 0.02; hearthFlame.scale.setScalar(0.4 + 0.9 * f); };
  Ec.respawnWood = function () { for (var i = 0; i < woodPiles.length; i++) if (woodPiles[i].taken) { woodPiles[i].taken = false; woodPiles[i].g.visible = true; S.woodTaken[i] = false; return; } };
  function hearthGlow(on) { if (K.Emergency && K.Emergency.active()) return; if (hearthLight) { hearthLight.intensity = on ? 1.6 : 0; hearthFlame.visible = on; } }

  function buildHearth() {
    var B = new K.Builder(HEARTH.x, HEARTH.z, 0, K.height(HEARTH.x, HEARTH.z));
    for (var i = 0; i < 10; i++) { var a = i / 10 * 6.28; B.add(new THREE.DodecahedronGeometry(0.22, 0), K.flat(0x8a8078), Math.cos(a) * 0.62, 0.16, Math.sin(a) * 0.62, { ry: a }); }
    B.add(new THREE.CylinderGeometry(0.42, 0.5, 0.1, 10), K.flat(0x1e1a18), 0, 0.05, 0);
    for (var j = 0; j < 3; j++) B.add(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 5), K.flat(0x4a3220), 0, 0.2, 0, { rz: 1.2, ry: j * 2.1 });
    // tripod and a big pot
    for (var t = 0; t < 3; t++) { var ta = t * 2.09; B.add(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 5), K.flat(0x3a2a1c), Math.cos(ta) * 0.35, 0.75, Math.sin(ta) * 0.35, { rz: Math.cos(ta) * 0.3, rx: -Math.sin(ta) * 0.3 }); }
    B.add(new THREE.SphereGeometry(0.34, 12, 8), K.flat(0x2a2624), 0, 0.85, 0, { sy: 0.85 });
    B.finish();
    hearthFlame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 7), new THREE.MeshBasicMaterial({ color: 0xffa040 })); hearthFlame.position.set(HEARTH.x, K.height(HEARTH.x, HEARTH.z) + 0.4, HEARTH.z); hearthFlame.visible = false; K.scene.add(hearthFlame);
    hearthLight = new THREE.PointLight(0xff9040, 0, 14); hearthLight.position.set(HEARTH.x, K.height(HEARTH.x, HEARTH.z) + 1.2, HEARTH.z); K.scene.add(hearthLight);
    K.addCollider(HEARTH.x - 0.7, HEARTH.x + 0.7, HEARTH.z - 0.7, HEARTH.z + 0.7);
  }

  function buildWood() {
    var spots = [[-35, -2], [25, 31], [58, -28], [-12, -44], [75, 6]], B = new K.Builder(0, 0, 0, 0);
    spots.forEach(function (s, i) {
      var x = s[0], z = s[1]; for (var tries = 0; tries < 12 && K.blocked(x, z, 1.2); tries++) { x += 2; z += 1.5; }
      var y = K.height(x, z), g = new THREE.Group(); g.position.set(x, y, z);
      for (var k = 0; k < 6; k++) { var m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.2, 6), K.flat(0x5a4230)); m.rotation.z = Math.PI / 2; m.rotation.y = k * 0.5; m.position.set(0, 0.1 + (k % 3) * 0.11, (k % 2) * 0.1); g.add(m); }
      K.scene.add(g);
      var pile = { g: g, taken: false, pos: new THREE.Vector3(x, y + 0.5, z) }; woodPiles.push(pile);
      K.regInteract({ id: 'wood' + i, pos: pile.pos, radius: 2.2,
        label: function () { return (!S.waterClean || pile.taken) ? null : { text: 'Gather firewood (' + S.wood + ' carried)', action: true, hold: 0.8 }; },
        onUse: function () { pile.taken = true; g.visible = false; S.wood += 2; S.woodTaken[i] = true; K.HUD.toast('+2 firewood', 1800); K.Log.event('got_wood'); K.Audio.blip(); } });
    });
  }

  function buildHouseholdInteracts() {
    K.households.forEach(function (h) {
      K.regInteract({ id: 'hh_' + h.name, pos: h.pos, radius: 3.0,
        label: function () {
          if (!S.waterClean || h.served || S.boiled <= 0) return null;
          return { text: 'Bring boiled water to ' + h.name, action: true };
        },
        onUse: function () {
          S.boiled--; h.served = true; S.served[h.name] = true; K.Audio.blip(); K.Stats.award(18);
          Ec.earn(18 + (S.boiled === 0 ? 6 : 0) + (K.Emergency && K.Emergency.active() ? 10 : 0), h.name);
          K.Log.event('delivered', h.name);
          var n = servedCount(); K.HUD.toast(h.name + ' thanks you. Homes served: ' + n + '/' + (n < Ec.GOAL ? Ec.GOAL : Ec.TOTAL), 3000);
          if (n === Ec.TOTAL && !S.flags.allThirteen) { S.flags.allThirteen = true; K.Stats.once('allThirteen', 150); Ec.earn(100, 'every home has safe water'); K.HUD.toast('All thirteen homes drink safe water. The whole hollow is grateful.', 5200); K.Log.event('all_thirteen'); }
          if (n === Ec.GOAL && !S.flags.allServed) { S.flags.allServed = true; K.Stats.once('allServed', 80); Ec.earn(40, 'the valley has safe water'); K.HUD.toast('Six homes drink safe water tonight. The valley lights its lamps.', 4500); K.Log.event('all_served'); }
          Ec.lampsForServed();
        } });
    });
  }
  Ec.lampsForServed = function () {
    var n = servedCount(); if (!K.lamps) return;
    K.households.forEach(function (h) { if (!h.served) return; K.lamps.forEach(function (l) { if (Math.abs(l.x - h.x) < 5) l.forceOn = true; }); });
  };

  function buildFillPoint() {
    var fp = K.refs.filterPos;
    K.regInteract({ id: 'cans', pos: new THREE.Vector3(fp.x, fp.y || K.height(fp.x, fp.z) + 1, fp.z), radius: 3.6,
      label: function () {
        if (S.filterBroken) return null;
        if (!S.waterClean || !S.flags.boilTaught) return S.waterClean && S.cans === 0 ? { text: 'Clean water. (Ask Orion what else it needs.)', action: false } : null;
        if (S.cans > 0 || S.boiled > 0) return null;
        return { text: 'Fill the water cans (clear water, not yet safe)', action: true, hold: 1.2 };
      },
      onUse: function () { S.cans = 6; K.HUD.toast('Six cans filled. Now find firewood and light the fire in the plaza.', 3800); K.Log.event('cans_filled'); K.Audio.blip(); } });
  }

  // ------------ stalls ------------
  function buildStalls() {
    STALLS.forEach(function (s, i) {
      K.regInteract({ id: 'stall' + i, pos: new THREE.Vector3(s[0], K.height(s[0], s[1]) + 1, s[1]), radius: 2.6,
        label: function () { return { text: 'Browse the ' + s[2].toLowerCase(), action: true }; }, onUse: function () { Ec.openShop(s[2]); } });
    });
  }

  // ------------ ruins ------------
  function buildLore() {
    var flat = K.flat, read = 0;
    function prop(d) {
      var y = K.height(d.x, d.z), B = new K.Builder(d.x, d.z, 0, y), id = d.id;
      var rust = flat(0x7a4a30), steel = flat(0x6a6e70), stone = flat(0x8a8076), panel = flat(0x1e2a44), wall = flat(0xd8c6a0), paint = flat(0xd07030), teal = flat(0x3a9a90);
      if (id === 'tower') { for (var i = 0; i < 4; i++) { var a = i * 1.57 + 0.78; B.add(new THREE.CylinderGeometry(0.12, 0.16, 10, 6), rust, Math.cos(a) * 1.5, 5, Math.sin(a) * 1.5, { rz: Math.cos(a) * 0.05, rx: -Math.sin(a) * 0.05 }); } B.add(new THREE.CylinderGeometry(2.6, 2.6, 2.6, 12), rust, 0, 11.3, 0); B.add(new THREE.ConeGeometry(2.9, 1.2, 12), steel, 0, 13.2, 0); for (var p = 0; p < 4; p++) B.add(new THREE.SphereGeometry(0.34, 8, 6), flat(0x9a5030), -1.5 + p * 1.0, 0.3, 2.6, { sy: 1.1 }); K.addCollider(d.x - 2, d.x + 2, d.z - 2, d.z + 2); }
      if (id === 'solar') { for (var r = 0; r < 3; r++) for (var c = 0; c < 5; c++) { B.add(new THREE.BoxGeometry(1.7, 0.08, 1.1), panel, -4.5 + c * 2.2, 0.9, -2.5 + r * 2.4, { rx: -0.5 + (c === 3 && r === 1 ? 0.9 : 0) }); B.add(new THREE.CylinderGeometry(0.05, 0.05, 1, 5), steel, -4.5 + c * 2.2, 0.45, -2.5 + r * 2.4); } B.add(new THREE.BoxGeometry(1.1, 0.05, 1.7), wall, 6.5, 0.85, 0.5, { ry: 0.4 }); }
      if (id === 'pylon') { for (var q = 0; q < 4; q++) { var qa = q * 1.57 + 0.78; B.add(new THREE.CylinderGeometry(0.1, 0.2, 13, 5), steel, Math.cos(qa) * 1.1, 6.5, Math.sin(qa) * 1.1, { rz: -Math.cos(qa) * 0.09, rx: Math.sin(qa) * 0.09 }); } for (var cr = 0; cr < 3; cr++) { B.add(new THREE.BoxGeometry(7, 0.12, 0.12), steel, 0, 11 + cr * 0.9, 0); B.add(new THREE.BoxGeometry(0.04, 3.2, 0.04), flat(0x303030), -3.4 + cr * 0.6, 9.5, 0.2, { rz: 0.15 }); } B.add(new THREE.BoxGeometry(0.7, 0.5, 0.05), paint, 1.1, 1.6, 1.1); K.addCollider(d.x - 1.4, d.x + 1.4, d.z - 1.4, d.z + 1.4); }
      if (id === 'drone') { B.add(new THREE.BoxGeometry(1.1, 0.35, 1.1), steel, 0, 0.3, 0, { ry: 0.6, rz: 0.2 }); B.add(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 4), flat(0x303030), 0, 2.2, 0); for (var w = 0; w < 5; w++) B.add(new THREE.CylinderGeometry(0.03, 0.03, 0.8 + w * 0.1, 4), rust, -0.6 + w * 0.3, 1.5, 0); B.add(new THREE.BoxGeometry(2.2, 0.05, 0.14), steel, 0, 3.3, 0, { rz: 0.1 }); K.addCollider(d.x - 0.8, d.x + 0.8, d.z - 0.8, d.z + 0.8); }
      if (id === 'pod') { B.add(new THREE.SphereGeometry(1.8, 14, 10), flat(0xd9d4c8), 0, 0.2, 0, { sx: 1.3, sy: 0.7 }); B.add(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 12), flat(0x8a8f90), 3.0, 0.6, 0.6); B.add(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 5), steel, 3.0, 0.3, 0.6); K.addCollider(d.x - 2.3, d.x + 2.3, d.z - 1.8, d.z + 1.8); }
      if (id === 'memorial') { B.add(new THREE.BoxGeometry(9, 2.2, 0.7), stone, 0, 1.1, 0); B.add(new THREE.BoxGeometry(9.6, 0.25, 1.0), flat(0x6a6058), 0, 2.3, 0); for (var n = 0; n < 7; n++) B.add(new THREE.BoxGeometry(0.5, 0.05, 0.02), flat(0x4a443e), -3.6 + n * 1.2, 1.4 + (n % 3) * 0.2, 0.37); B.add(new THREE.BoxGeometry(0.5, 0.2, 0.2), flat(0xc8b060), -1, 0.1, 0.9); K.addCollider(d.x - 4.6, d.x + 4.6, d.z - 0.6, d.z + 0.6); }
      if (id === 'school') { B.add(new THREE.BoxGeometry(8, 3.4, 0.5), wall, 0, 1.7, -3); B.add(new THREE.BoxGeometry(0.5, 3.0, 6), wall, -4, 1.5, 0); B.add(new THREE.BoxGeometry(0.5, 2.2, 6), wall, 4, 1.1, 0); B.add(new THREE.BoxGeometry(6.4, 2.2, 0.06), teal, 0, 1.9, -2.7); for (var m = 0; m < 6; m++) B.add(new THREE.BoxGeometry(0.5, 0.05, 0.08), paint, -2.5 + m * 1.0, 1.3 + (m % 2) * 0.7, -2.66, { rz: 0.4 * (m % 3) }); K.addCollider(d.x - 4.3, d.x + 4.3, d.z - 3.3, d.z - 2.6); K.addCollider(d.x - 4.3, d.x - 3.7, d.z - 3, d.z + 3); }
      if (id === 'overpass') { B.add(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 5), steel, 0, 1.2, 0); B.add(new THREE.BoxGeometry(2.0, 0.9, 0.05), wall, 0, 2.1, 0, { rz: 0.08 }); B.add(new THREE.BoxGeometry(1.6, 0.18, 0.06), paint, 0, 1.5, 0.04); }
      B.finish();
      var pos = new THREE.Vector3(d.x, y + 1.2, d.z + (id === 'school' ? -1.6 : id === 'memorial' ? 1.2 : 0));
      K.regInteract({ id: 'lore_' + id, pos: pos, radius: id === 'tower' || id === 'pylon' ? 4.2 : 3.4,
        label: function () { return { text: 'Read ' + d.name + (S.lore[id] ? '' : ' (new)'), action: true }; },
        onUse: function () {
          K.Dialog.start('Inscription', d.lines, function () { if (!S.lore[id]) { S.lore[id] = true; K.Stats.once('lore_' + id, 15); K.Log.event('lore_read', id); } });
        } });
    }
    K.DATA.lore.forEach(function (d) {
      var tries = 0; while (K.blocked(d.x, d.z, 3) && tries++ < 10) { d.x += 3; d.z += 2; }
      prop(d);
    });
  }
  Ec.hearthPos = function () { return new THREE.Vector3(HEARTH.x, K.height(HEARTH.x, HEARTH.z) + 1, HEARTH.z); };
  Ec.nearestWood = function () { var best = null, bd = 1e9; woodPiles.forEach(function (p) { if (p.taken) return; var d = K.dist(p.pos.x, p.pos.z, K.player.x, K.player.z); if (d < bd) { bd = d; best = p.pos; } }); return best; };
  Ec.loreCount = function () { return Object.keys(S.lore || {}).length; };

  Ec.init = function () {
    S = K.S; P = K.player;
    var stats = K.qs('stats'); var span = document.createElement('div'); span.className = 'marks'; span.innerHTML = '\u25C8 <b id="stMarks">0</b> Marks'; stats.insertBefore(span, stats.children[1]); el.marks = K.qs('stMarks');
    shopUI(); paint();
    document.addEventListener('keydown', function (e) { if (open && (e.key === 'Escape' || e.key.toLowerCase() === 'e')) { Ec.closeShop(); e.stopPropagation(); } }, true);
  };
  K.buildEconomy = function () {
    S = K.S; P = K.player; woodPiles = [];
    K.regInteract({ id: 'repair', pos: new THREE.Vector3(K.refs.filterPos.x, K.height(K.refs.filterPos.x, K.refs.filterPos.z) + 1, K.refs.filterPos.z), radius: 3.6,
      label: function () { return S.filterBroken ? { text: 'Repair the filter', action: true } : null; }, onUse: function () { K.Wraiths.repairFilter(); } });
    buildStalls(); buildLore(); buildHearth(); buildWood(); buildHouseholdInteracts(); buildFillPoint();
    K.regInteract({ id: 'hearth', pos: new THREE.Vector3(HEARTH.x, K.height(HEARTH.x, HEARTH.z) + 1, HEARTH.z), radius: 2.8, label: hearthLabel, onUse: function () { if (K.Emergency && K.Emergency.hearthUse()) return; if (canRest()) { K.Sky.t = 0.78; K.HUD.toast('You rest until the light goes.', 2600); K.Log.event('rested_to_dusk'); } else if (burnable()) boil(); } });
    K.Economy.restore();
    if (K.Zuri) K.Zuri.build();
    if (K.Emergency) K.Emergency.build();
    if (K.Raids) K.Raids.build();
    if (K.Villages) { K.Villages.build(); K.Villages.buildClues(); K.Villages.init(); }
  };
  // after a load: re-hide taken woodpiles, relight served homes
  Ec.restore = function () {
    S = K.S; if (K.Zuri && K.Zuri.restore) K.Zuri.restore(); if (K.Villages) K.Villages.restore(); woodPiles.forEach(function (p, i) { p.taken = !!S.woodTaken[i]; p.g.visible = !p.taken; });
    K.households.forEach(function (h) { h.served = !!S.served[h.name]; }); Ec.lampsForServed(); paint();
  };
  Ec.update = function (dt) {
    S = K.S;
    if (S.flags.gotShield && !S.shield) { S.shield = true; K.HUD.toast('Zuri gives you a shield. ' + (K.isTouch ? 'Hold BLOCK to raise it.' : 'Hold Q or right mouse to raise it.'), 5000); K.Log.event('got_shield'); }
    if (S.flags.gotStaff && !S.staff) { S.staff = true; K.HUD.toast('Bokang gives you a walking staff. ' + (K.isTouch ? 'Tap STRIKE to swing it.' : 'Press F, or click, to swing it.'), 5000); K.Log.event('got_staff'); }
    if (S.waterClean && S.wood <= 0 && S.cans > 0 === false && S.boiled === 0 && !S.flags.allServed && woodPiles.every(function (p) { return p.taken; })) { woodPiles.forEach(function (p, i) { p.taken = false; p.g.visible = true; S.woodTaken[i] = false; }); }
  };
})(window.KESA);
