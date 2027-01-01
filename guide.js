/* Objective line with a plain direction hint ("<arrow> place - distance"). No quest marker in the world.
   It can be switched off (start screen checkbox, or ?guide=0) for blind playtests.
   It also feeds the Journal: every main goal the player has been given is recorded there. */
(function (K) {
  var G = K.Guide = { on: true, last: '' };
  var el = {};

  G.init = function () {
    ['objective', 'objTitle', 'objSub', 'objWhere'].forEach(function (id) { el[id] = K.qs(id); });
  };

  function V(x, y, z) { return new THREE.Vector3(x, y, z); }

  // what to do next, from the state of the world. 'name' is what the hint line calls the place.
  G.current = function () {
    var S = K.S, R = K.refs, F = S.flags;
    if (S.character === 'zuri' && K.Zuri) { var vzo = K.Villages && K.Villages.objective(); if (vzo) return vzo; var zro = K.Raids && S.raid && K.Raids.objective(); return zro || K.Zuri.objective(); }
    if (F.filterMission && !S.waterClean) {
      if (S.filterBuilt) return { t: 'The filter is working. Wait while the water clears.', s: '', target: null };
      var M = K.mission, n = M.count();
      if (n >= 4) return { t: 'Build the filtration system at the marked site on the channel bank.', s: 'Materials: 4 of 4', target: R.filterPos, name: 'Filter site' };
      var next = M.order.filter(function (k) { return !S.inv[k]; })[0];
      var hints = {
        charcoal: ['Collect charcoal. Bokang\u2019s forge leaves plenty.', 'Charcoal'],
        cloth: ['Collect clean cloth from the drying rack near Naledi\u2019s terraces.', 'Cloth rack'],
        sand: ['Collect clean sand from the channel bank.', 'Sand bank'],
        gravel: ['Collect gravel near the old road piers.', 'Gravel pile']
      };
      return { t: 'The water is black. Build a filter: ' + hints[next][0], s: 'Materials: ' + n + ' of 4  (talk to Orion if you want to know why)', target: M.mats[next].pos, name: hints[next][1] };
    }
    if (K.Emergency && K.Emergency.active() && S.waterClean) return K.Emergency.objective();
    var vo = K.Villages && K.Villages.objective(); if (vo) return vo;
    var ro = K.Raids && S.raid && K.Raids.objective(); if (ro && S.waterClean && !(S.filterBroken && S.character !== 'zuri')) return ro;
    if (S.waterClean) {
      var E = K.Economy, n = E.servedCount(), goal = E.GOAL;
      if (!F.boilTaught) return { t: 'The water runs clear, but is it safe? Ask Orion.', s: 'Clear is not the same as clean.', target: K.npcs.orion.group.position, name: 'Orion' };
      if (n < goal) {
        var sub = 'Homes served: ' + n + ' of ' + goal + '  \u00B7  Marks: ' + S.marks;
        if (S.boiled > 0) { var hh = K.households.filter(function (h) { return !h.served; }).sort(function (a, b) { return K.dist(a.x, a.z, K.player.x, K.player.z) - K.dist(b.x, b.z, K.player.x, K.player.z); })[0]; return { t: 'Carry the boiled water to the homes.', s: sub + '  \u00B7  cans left: ' + S.boiled, target: hh.pos, name: hh.name }; }
        if (S.cans > 0) { if (S.wood < 2) { var wp = K.Economy.nearestWood(); return { t: 'Gather firewood for the fire (2 pieces).', s: sub, target: wp, name: 'Firewood' }; } return { t: 'Light the fire in the plaza and boil the water.', s: sub, target: K.Economy.hearthPos(), name: 'Plaza fire' }; }
        return { t: 'Fill the water cans at the filter.', s: sub, target: R.filterPos, name: 'Filter' };
      }
      if (S.filterBroken) return { t: 'The filter has failed. Repair it at the channel.', s: 'The water runs black again.', target: R.filterPos, name: 'Filter' };
      if (K.Wraiths.def.active) return { t: 'Defend the filter!', s: 'Enemies left: ' + K.Wraiths.defAlive() + '  \u00B7  Filter: ' + (Math.round(S.filterHP / 5) * 5) + '%', target: R.filterPos, name: 'Filter' };
      if (!F.defended) {
        var gear = (S.staff ? '' : 'Get a staff from Bokang. ') + (S.shield ? '' : 'Ask Zuri for a shield. ');
        return { t: 'Saboteurs will attack the filter at night. Get ready, then rest at the fire until dusk.', s: gear, target: !S.staff ? K.npcs.bokang.group.position : !S.shield ? K.npcs.zuri.group.position : K.Economy.hearthPos(), name: !S.staff ? 'Bokang' : !S.shield ? 'Zuri' : 'Plaza fire' };
      }
      return { t: 'The filter held. The valley is safe for now.', s: 'Coming soon: the ruined city and the five villages.', target: null };
    }
    if (F.lookedStructure) return { t: 'You have seen it. Talk to Orion about the black water.', s: 'Wander as long as you like.', target: K.npcs.orion.group.position, name: 'Orion' };
    if (S.changeDone) return { t: 'Something has appeared in the north. Climb to the ring of stones on the ridge.', s: '', target: R.viewpoint, name: 'Ridge stones' };
    if (S.water) return { t: 'The water is coming. Watch it travel.', s: '', target: null };
    if (S.engaged) return { t: 'Wait.', s: '', target: null };
    var inst = S.installed, held = S.parts;
    var nInst = (inst.valve ? 1 : 0) + (inst.seal ? 1 : 0) + (inst.coupling ? 1 : 0);
    if (nInst === 3) return { t: 'Engage the mechanism.', s: '', target: R.consolePos, name: 'Mechanism' };
    if (S.returnDone) {
      var sub = 'Parts fitted: ' + nInst + ' of 3';
      if (held.valve && !inst.valve) return { t: 'Fit the valve assembly into the pipe junction.', s: sub, target: R.valveSocketPos, name: 'Pipe junction' };
      if (held.seal && !inst.seal) return { t: 'Fit the seal into the pressure hatch.', s: sub, target: R.hatchPos, name: 'Pressure hatch' };
      if (held.coupling && !inst.coupling) return { t: 'Fit the power coupling into the power panel.', s: sub, target: R.panelPos, name: 'Power panel' };
      var VL = K.Villages, need = function (p) { return !VL.hasClue(p) ? VL.oldNpc(p) : null; }, q;
      if (!held.valve && !inst.valve && (q = need('valve'))) return { t: 'Ask ' + q[1] + ' where the valve assembly went.', s: sub, target: K.npcs[q[0]].group.position, name: q[1] };
      if (!held.seal && !inst.seal && (q = need('seal'))) return { t: 'Ask ' + q[1] + ' where the seal ring went.', s: sub, target: K.npcs[q[0]].group.position, name: q[1] };
      if (!held.coupling && !inst.coupling && (q = need('coupling'))) return { t: 'Ask ' + q[1] + ' where the power coupling went.', s: sub, target: K.npcs[q[0]].group.position, name: q[1] };
      if (!held.valve && !inst.valve) return { t: 'Find a valve assembly. The village pump has one. The ruin to the east may too.', s: sub, target: R.pumpPos, name: 'Village pump' };
      if (!held.seal && !inst.seal) return { t: 'Find the seal ring.', s: sub + '  (an old shelf, inside the facility)', target: R.sealPos, name: 'Seal shelf' };
      if (!held.coupling && !inst.coupling) return { t: 'Find a power coupling. Zuri keeps scrap on a bench.', s: sub, target: V(-23.3, 1, -4.7), name: 'Zuri\u2019s bench' };
    }
    if (!F.doorOpen) return { t: 'Follow the dry channel west to the old water works.', s: 'Talk to people on the way if you like.', target: R.doorPos, name: 'Old water works' };
    return { t: 'Go to the mechanism inside the facility.', s: '', target: R.consolePos, name: 'Mechanism' };
  };

  var ARROWS = [['\u2191', 'ahead'], ['\u2196', 'ahead left'], ['\u2190', 'to your left'], ['\u2199', 'behind left'], ['\u2193', 'behind'], ['\u2198', 'behind right'], ['\u2192', 'to your right'], ['\u2197', 'ahead right']];
  function where(c) {
    var P = K.player, dx = c.target.x - P.x, dz = c.target.z - P.z, d = Math.hypot(dx, dz);
    var rel = Math.atan2(-dx, -dz) - P.yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel));   // positive = to the left
    var idx = Math.round(rel / (Math.PI / 4)); if (idx < 0) idx += 8; if (idx > 7) idx -= 8;
    var a = ARROWS[idx];
    if (d < 4) return '\u25CF ' + (c.name || 'Here') + ' \u00B7 you are here';
    return a[0] + '  ' + (c.name || 'Target') + ' \u00B7 ' + Math.round(d) + ' m ' + a[1];
  }

  G.update = function () {
    var S = K.S, c = G.current();
    var key = c.t + '|' + c.s;
    if (key !== G.last) {
      G.last = key; el.objTitle.textContent = c.t.split(/(?<=[.!?])\s/)[0]; el.objSub.textContent = K.isTouch && c.s.length > 40 ? '' : c.s; K.Log.event('objective', c.t);
      var J = S.journal;
      if (!J.length || J[J.length - 1].text !== c.t) { if (J.length) J[J.length - 1].done = true; J.push({ text: c.t, done: false }); if (J.length > 40) J.shift(); }
    }
    if (!G.on) { el.objective.style.display = 'none'; return; }
    el.objective.style.display = 'block';
    el.objWhere.textContent = c.target ? where(c) : '';
  };
})(window.KESA);
