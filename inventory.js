/* Inventory screen: Items, Status and Journal. Opens with I, or with E when nothing is nearby.
   The world is frozen while it is open. Also holds the list of optional goals. */
(function (K) {
  var Inv = K.Inventory = { open: false, tab: 'items' };
  var el = {};

  var ITEMS = {
    valve:    { name: 'Valve assembly', icon: '\u2699', desc: 'A heavy brass-red valve. It belongs in the pipe junction of the old water works.' },
    seal:     { name: 'Seal ring', icon: '\u25CE', desc: 'A gold-edged ring. A hatch in the facility needs it.' },
    coupling: { name: 'Power coupling', icon: '\u26A1', desc: 'Scrap from Zuri\u2019s bench. The facility panel can use it.' },
    charcoal: { name: 'Charcoal', icon: '\u25A0', desc: 'Black and light. It pulls the bad taste and the poison out of water.' },
    sand:     { name: 'Clean sand', icon: '\u2593', desc: 'Fine sand from the channel bank. A filter layer.' },
    gravel:   { name: 'Gravel', icon: '\u2234', desc: 'Coarse stones from the old road. The first layer a filter needs.' },
    cans:     { name: 'Water cans', icon: '\u2602', desc: 'Clear water from the filter. Not yet safe to drink. It must be boiled.' },
    wood:     { name: 'Firewood', icon: '\u2261', desc: 'Dry acacia. Two pieces boil one pot.' },
    boiled:   { name: 'Boiled water', icon: '\u2668', desc: 'Safe to drink. Carry it to the homes that are waiting.' },
    shield:   { name: 'Salvage shield', icon: '\u25D0', desc: 'Zuri\u2019s shield from an old pod door. Hold BLOCK (Q, right mouse or the BLOCK button). A block just as the hit lands is a perfect block.' },
    staff:    { name: 'Ironwood staff', icon: '\u2503', desc: 'Bokang\u2019s gift. It makes your strike much stronger. Press F to swing.' },
    p_heal:   { name: 'Healing potion', icon: '\u2665', drink: 'heal', desc: 'Orion\u2019s brew. Drink it to fill your HP.' },
    p_swift:  { name: 'Swift tonic', icon: '\u27A4', drink: 'swift', desc: 'Orion\u2019s tonic. Drink it to run faster for a minute.' },
    p_skin:   { name: 'Stone-skin draught', icon: '\u25C6', drink: 'skin', desc: 'Orion\u2019s draught. Drink it: hits hurt less (+3 DF) for a minute and a half.' },
    p_ember:  { name: 'Ember salts', icon: '\u2739', desc: 'Pour them on the fire pit, or give them to Zuri, to feed the fire in an emergency.' },
    cloth:    { name: 'Cotton cloth', icon: '\u25A4', desc: 'Clean cloth. It catches what the layers miss.' }
  };

  var USE = {"valve": "Use: fit it at the pipe junction in the old water works.", "seal": "Use: fit it in the pressure hatch inside the facility.", "coupling": "Use: fit it in the power panel in the facility.", "charcoal": "Use: it goes into the filter at the channel.", "sand": "Use: it goes into the filter at the channel.", "gravel": "Use: it goes into the filter at the channel.", "cloth": "Use: it goes into the filter at the channel.", "cans": "Use: boil them at the fire pit in the plaza.", "wood": "Use: burn 2 at the fire pit in the plaza.", "boiled": "Use: hand a can to each waiting home.", "shield": "Use: hold BLOCK in a fight.", "staff": "Use: STRIKE in a fight."};

  Inv.init = function () {
    ['inv', 'invItems', 'invStatus', 'invJournal', 'invDesc'].forEach(function (id) { el[id] = K.qs(id); });
    document.querySelectorAll('#inv .tab').forEach(function (b) { b.onclick = function () { Inv.show(b.dataset.tab); }; });
    K.qs('invClose').onclick = function () { Inv.toggle(false); };
  };

  Inv.toggle = function (force) {
    var want = (typeof force === 'boolean') ? force : !Inv.open;
    if (want === Inv.open) return;
    if (want && ((K.Economy && K.Economy.isOpen()) || K.S.busy || K.Dialog.active || K.QTE.active || K.paused || !K.started)) return;
    Inv.open = want; K.invOpen = want;
    el.inv.classList.toggle('show', want);
    if (want) { if (document.exitPointerLock) { try { document.exitPointerLock(); } catch (e) { } } Inv.show(Inv.tab); K.Log.once('opened_inventory'); }
    else K.lockPointer();
    K.Input.interactPressed = false; K.Input.interactHeld = false;
  };

  Inv.countItems = function () {
    var S = K.S, out = [];
    ['valve', 'seal', 'coupling'].forEach(function (k) {
      if (S.parts[k]) out.push({ id: k, n: 1, note: 'carried' });
      else if (S.installed[k]) out.push({ id: k, n: 1, note: 'fitted' });
    });
    [['cans', S.cans], ['wood', S.wood], ['boiled', S.boiled]].forEach(function (p) { if (p[1] > 0) out.push({ id: p[0], n: p[1], note: '' }); });
    if (S.shield) out.push({ id: 'shield', n: 1, note: '' });
    if (S.staff) out.push({ id: 'staff', n: 1, note: S.staffBound ? 'bound' : '' });
    ['heal', 'swift', 'skin', 'ember'].forEach(function (k) { var c = K.Potions ? K.Potions.count(k) : 0; if (c > 0) out.push({ id: 'p_' + k, n: c, note: 'x' + c }); });
    ['charcoal', 'sand', 'gravel', 'cloth'].forEach(function (k) { if (S.inv[k] > 0) out.push({ id: k, n: S.inv[k], note: S.filterBuilt ? 'used' : '' }); });
    return out;
  };

  Inv.show = function (tab) {
    Inv.tab = tab || 'items';
    document.querySelectorAll('#inv .tab').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === Inv.tab); });
    ['items', 'status', 'journal'].forEach(function (t) { el['inv' + t.charAt(0).toUpperCase() + t.slice(1)].style.display = (t === Inv.tab) ? 'block' : 'none'; });
    el.invDesc.textContent = '';
    if (Inv.tab === 'items') drawItems(); else if (Inv.tab === 'status') drawStatus(); else drawJournal();
  };

  function drawItems() {
    var box = el.invItems, list = Inv.countItems();
    box.innerHTML = '';
    var grid = document.createElement('div'); grid.className = 'slots';
    for (var i = 0; i < 16; i++) {
      var d = document.createElement('div'); d.className = 'slot';
      var it = list[i];
      if (it) {
        var def = ITEMS[it.id];
        d.classList.add('full');
        d.innerHTML = '<span class="ic">' + def.icon + '</span><span class="nm">' + def.name + '</span>' + (it.note ? '<span class="nt">' + it.note + '</span>' : '');
        d.onclick = function (def2, it2, slot) { return function () { document.querySelectorAll('#inv .slot.sel').forEach(function (x) { x.classList.remove('sel'); }); slot.classList.add('sel'); el.invDesc.textContent = def2.name + ': ' + def2.desc + (it2.note ? ' (' + it2.note + ')' : '') + (USE[it2.id] ? '  ' + USE[it2.id] : ''); var ob = document.getElementById('drinkBtn'); if (ob) ob.remove(); if (def2.drink) { var bt = document.createElement('button'); bt.id = 'drinkBtn'; bt.textContent = 'Drink'; bt.style.cssText = 'display:block;margin:8px auto 0;padding:8px 22px;font-size:15px;border-radius:8px;border:1px solid #c8b070;background:#3a2c1c;color:#f0e0b0'; bt.onclick = function () { if (K.Potions.drink(def2.drink)) drawItems(); }; el.invDesc.appendChild(bt); } }; }(def, it, d);
      }
      grid.appendChild(d);
    }
    box.appendChild(grid);
    if (!list.length) { var p = document.createElement('p'); p.className = 'small'; p.textContent = 'You are carrying nothing yet.'; box.appendChild(p); }
    el.invDesc.textContent = list.length ? 'Tap an item to read about it.' : '';
  }

  function bar(label, val, max, cls) {
    return '<div class="srow"><span>' + label + '</span><div class="sbar"><div class="' + cls + '" style="width:' + (100 * val / max) + '%"></div></div><b>' + Math.ceil(val) + ' / ' + max + '</b></div>';
  }
  function drawStatus() {
    var St = K.Stats;
    el.invStatus.innerHTML =
      '<div class="lvbig">Level ' + St.lv + '</div>' +
      bar('XP', St.xp, St.need(), 'xpf') + bar('Health (HP)', St.hp, St.maxHP(), 'hpf') + bar('Energy (EP)', St.ep, St.maxEP(), 'epf') +
      '<div class="srow"><span>Defence (DF)</span><b>' + St.df() + '</b></div><div class="srow"><span>Marks</span><b>' + K.S.marks + '</b></div>' +
      '<p class="small">HP is your life. EP is spent by running and jumping and comes back when you rest. DF reduces every hit you take. You earn XP by finding things out and fixing things, and each level restores you and makes you stronger.</p>';
  }

  function talked() { var n = 0; for (var k in K.S.flags) if (/^talked_/.test(k)) n++; return n; }
  // optional goals: they pay XP once, when first completed
  var SIDE = [
    { id: 'meet', text: function () { return 'Meet everyone in Kesa\u2019s Hollow (' + Math.min(12, talked()) + '/12)'; }, done: function () { return talked() >= 12; }, xp: 80 },
    { id: 'ask', text: function () { return 'Ask five questions (' + Math.min(5, (K.S.flags.topics || 0)) + '/5)'; }, done: function () { return (K.S.flags.topics || 0) >= 5; }, xp: 40 },
    { id: 'ruin', text: function () { return 'Visit the ruin to the east'; }, done: function () { return K.S.flags.ruin || K.Log.has('ruin_entered'); }, xp: 0 },
    { id: 'ridge', text: function () { return 'Climb to the ring of stones on the north ridge'; }, done: function () { return K.S.flags.ridge || K.Log.has('ridge_reached'); }, xp: 0 },
    { id: 'water6', text: function () { return 'Bring safe water to six homes (' + Math.min(6, K.Economy.servedCount()) + '/6)'; }, done: function () { return K.Economy.servedCount() >= 6; }, xp: 0 },
    { id: 'water13', text: function () { return 'Bring safe water to all thirteen homes (' + Math.min(13, K.Economy.servedCount()) + '/13)'; }, done: function () { return K.Economy.servedCount() >= 13; }, xp: 0 },
    { id: 'lore5', text: function () { return 'Read five old-world ruins (' + Math.min(5, K.Economy.loreCount()) + '/5)'; }, done: function () { return K.Economy.loreCount() >= 5; }, xp: 70 },
    { id: 'wraith3', text: function () { return 'Drive off three dust wraiths (' + Math.min(3, K.S.kills || 0) + '/3)'; }, done: function () { return (K.S.kills || 0) >= 3; }, xp: 60 },
    { id: 'lv3', text: function () { return 'Reach level 3'; }, done: function () { return K.Stats.lv >= 3; }, xp: 100 },
    { id: 'night', text: function () { return 'Survive a night in the valley'; }, done: function () { return K.Sky.day >= 2 && K.Sky.t > 0.3; }, xp: 60 }
  ];
  Inv.checkSide = function () {
    SIDE.forEach(function (g) {
      if (!K.S.side[g.id] && g.done()) { K.S.side[g.id] = true; if (g.xp) K.Stats.once('side_' + g.id, g.xp); K.HUD.toast('Goal complete: ' + g.text(), 3200); K.Log.event('goal_' + g.id); }
    });
  };

  function drawJournal() {
    var S = K.S, h = '<h4>Main goals</h4><ul class="jl">';
    S.journal.forEach(function (j) { h += '<li class="' + (j.done ? 'done' : 'now') + '">' + (j.done ? '\u2713 ' : '\u25B6 ') + j.text + '</li>'; });
    h += '</ul><h4>Optional goals</h4><ul class="jl">';
    SIDE.forEach(function (g) { var d = S.side[g.id]; h += '<li class="' + (d ? 'done' : 'now') + '">' + (d ? '\u2713 ' : '\u25CB ') + g.text() + (g.xp && !d ? ' (+' + g.xp + ' XP)' : '') + '</li>'; });
    h += '</ul><h4>Creatures</h4><ul class="jl">'; var seen = Object.keys(S.bestiary || {});
    if (!seen.length) h += '<li class="now">None met yet.</li>';
    seen.forEach(function (k) { var b = K.DATA.bestiary[k]; if (b) h += '<li class="now"><b>' + b.name + '</b>. ' + b.weapon + '. ' + b.hit + ' ' + b.danger + ' ' + b.tip + '</li>'; });
    el.invJournal.innerHTML = h + '</ul>';
  }
})(window.KESA);
