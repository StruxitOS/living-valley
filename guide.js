/* Objective line and compass. Tells the player what to do next without a quest marker in the world.
   It can be switched off (start screen checkbox, or ?guide=0) for blind playtests. */
(function (K) {
  var G = K.Guide = { on: true, last: '' };
  var el = {};

  G.init = function () {
    ['objective', 'objTitle', 'objSub', 'compass', 'compassArrow', 'compassDist'].forEach(function (id) { el[id] = K.qs(id); });
  };

  // what to do next, from the state of the world
  G.current = function () {
    var S = K.S, L = K.Log, R = K.refs;
    if (L.has('looked_at_structure')) return { t: 'You have seen it.', s: 'Wander as long as you like. Open the menu for session notes.', target: null };
    if (S.changeDone) return { t: 'Something has appeared in the north. Climb to the ring of stones on the ridge.', s: '', target: R.viewpoint };
    if (S.water) return { t: 'The water is coming. Watch it travel.', s: '', target: null };
    if (S.engaged) return { t: 'Wait.', s: '', target: null };
    var inst = S.installed, held = S.parts;
    var nInst = (inst.valve ? 1 : 0) + (inst.seal ? 1 : 0) + (inst.coupling ? 1 : 0);
    if (nInst === 3) return { t: 'Engage the mechanism.', s: '', target: R.consolePos };
    if (S.returnDone) {
      var sub = 'Parts fitted: ' + nInst + ' of 3';
      if (held.valve && !inst.valve) return { t: 'Fit the valve assembly into the pipe junction.', s: sub, target: R.valveSocketPos };
      if (held.seal && !inst.seal) return { t: 'Fit the seal into the pressure hatch.', s: sub, target: R.hatchPos };
      if (held.coupling && !inst.coupling) return { t: 'Fit the power coupling into the power panel.', s: sub, target: R.panelPos };
      if (!held.valve && !inst.valve) return { t: 'Find a valve assembly. The village pump has one. The ruin to the east may too.', s: sub, target: R.pumpPos };
      if (!held.seal && !inst.seal) return { t: 'Find the seal ring.', s: sub + '  (an old shelf, inside the facility)', target: R.sealPos };
      if (!held.coupling && !inst.coupling) return { t: 'Find a power coupling. Zuri keeps scrap on a bench.', s: sub, target: new THREE.Vector3(-23.3, 1, -4.7) };
    }
    if (!S.flags.doorOpen) return { t: 'Follow the dry channel west to the old water works.', s: 'Talk to people on the way if you like.', target: R.doorPos };
    return { t: 'Go to the mechanism inside the facility.', s: '', target: R.consolePos };
  };

  G.update = function () {
    if (!G.on) { el.objective.style.display = 'none'; el.compass.style.display = 'none'; return; }
    var c = G.current(), P = K.player;
    var key = c.t + '|' + c.s;
    if (key !== G.last) { G.last = key; el.objTitle.textContent = c.t; el.objSub.textContent = c.s; K.Log.event('objective', c.t); }
    el.objective.style.display = 'block';
    if (c.target) {
      var dx = c.target.x - P.x, dz = c.target.z - P.z, d = Math.hypot(dx, dz);
      var rel = Math.atan2(-dx, -dz) - P.yaw;
      rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      el.compass.style.display = 'flex';
      el.compassArrow.style.transform = 'rotate(' + (-rel * 180 / Math.PI) + 'deg)';
      el.compassDist.textContent = d < 4 ? 'here' : Math.round(d) + ' m';
    } else el.compass.style.display = 'none';
  };
})(window.KESA);
