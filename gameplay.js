/* The water loop: interactions, knowledge gate, three parts, the valve choice,
   engaging the mechanism, the water, the settlement's reaction, and the ridge hook.
   Knowledge is not an item. Before the Return, the mechanism offers no verbs;
   after it, the same objects offer real actions. */
(function (K) {
  var THREE = window.THREE;
  var S, P, A, L;
  var interactables = [];
  var held = { target: null, progress: 0, started: false, needRelease: false };
  var talkedTo = {};
  var timers = { engage: 0, green: null, lampsAt: null, hookAt: null, lookHook: 0, firedBarks: {}, firedWell: {}, collapseUntil: 0, doorT: -1 };
  K.shake = 0;
  K.facilityPower = 0;

  function reg(o) { interactables.push(o); }
  function v3(x, y, z) { return new THREE.Vector3(x, y, z); }

  var seenStage = {};
  function stageName() { return S.water ? 'water' : (S.valveSource === 'pump' ? 'pump' : (S.knowledge ? 'return' : 'intro')); }
  function pickTopic(t) {
    var l = t.lines;
    if (Array.isArray(l)) return l;
    var st = stageName();
    if (st === 'water' && l.afterWater) return l.afterWater;
    if (st === 'pump' && (l.pumpTaken || l.afterReturn)) return l.pumpTaken || l.afterReturn;
    if ((st === 'return' || st === 'pump' || st === 'water') && l.afterReturn) return l.afterReturn;
    return l.base;
  }

  function talk(id) {
    var n = K.npcs[id];
    var speaker = n.data.isElder ? 'Elder' : n.data.name;
    var topics = (K.DATA.topics || {})[id] || [];
    var key = id + ':' + stageName();
    n.talkUntil = performance.now() + 1e9;
    var done = function () { n.talkUntil = 0; };
    function menu() {
      if (!topics.length) { done(); return; }
      var opts = topics.map(function (t) {
        return { label: t.label, onPick: function () { K.Log.event('topic', id + ': ' + t.label); K.Dialog.start(speaker, pickTopic(t), menu); } };
      });
      opts.push({ label: 'Leave', onPick: done });
      K.Dialog.ask(speaker, n.data.isElder ? 'Well?' : 'Ask me something.', opts);
    }
    var lines = K.Dialog.linesFor(id);
    K.Log.once('talk_' + id, S.water ? 'after water' : (S.knowledge ? 'after return' : 'before return'));
    if (lines && !seenStage[key]) { seenStage[key] = true; K.Dialog.start(speaker, lines, menu); }
    else menu();
  }

  function allInstalled() { return S.installed.valve && S.installed.seal && S.installed.coupling; }

  function install(part) {
    S.parts[part] = false; S.installed[part] = true;
    if (part === 'valve') K.refs.instValve.visible = true;
    if (part === 'seal') K.refs.instSeal.visible = true;
    if (part === 'coupling') K.refs.instCoup.visible = true;
    K.refs.statusMats[part].color.setHex(0x3fd37a);
    A.clunk();
    K.Log.event('installed_' + part);
    K.HUD.toast(part === 'valve' ? 'Valve assembly fitted' : part === 'seal' ? 'Seal fitted' : 'Power coupling fitted');
  }

  function socket(part, pos, needText, fitText) {
    reg({
      id: 'socket_' + part, pos: pos, radius: 2.9,
      label: function () {
        if (S.installed[part]) return null;
        if (!S.knowledge) return { text: "You don't understand this.", action: false };
        if (S.parts[part]) return { text: fitText, action: true, hold: 1.4 };
        return { text: needText, action: false };
      },
      onUse: function () { install(part); }
    });
  }

  function takeValveFromPump(ms) {
    S.parts.valve = true; S.valveSource = 'pump'; S.pumpStrippedAt = performance.now();
    K.refs.pumpValve.visible = false;
    A.clunk();
    K.Log.event('valve_taken_pump', 'hesitated ' + (ms / 1000).toFixed(1) + 's before choosing');
    K.HUD.toast('Valve assembly taken. The well begins to slow.', 3600);
  }

  K.buildInteractions = function () {
    S = K.S; P = K.player; A = K.Audio; L = K.Log;
    interactables.length = 0;

    // people
    K.DATA.characters.forEach(function (d) {
      var n = K.npcs[d.id];
      reg({
        id: 'npc_' + d.id, pos: n.group.position, radius: 2.7,
        label: function () { return { text: 'Talk to ' + (d.isElder ? 'the elder' : d.name), action: true }; },
        onUse: function () { talk(d.id); }
      });
    });

    // the facility door (has to be forced)
    reg({
      id: 'door', pos: K.refs.doorPos, radius: 2.8,
      label: function () { return timers.doorT >= 0 ? null : { text: 'Force the door', action: true, hold: 2.4 }; },
      onHoldStart: function () { A.grind(2.4); },
      onUse: function () { timers.doorT = 0; S.flags.doorOpen = true; K.refs.doorCol.active = false; A.thud(); L.event('door_forced'); }
    });

    // the central mechanism
    reg({
      id: 'console', pos: K.refs.consolePos, radius: 2.8,
      label: function () {
        if (S.engaged) return null;
        if (!S.returnDone) return { text: 'Touch the mechanism', action: true };
        if (allInstalled()) return { text: 'Engage the mechanism', action: true };
        return { text: 'The mechanism is incomplete.', action: false };
      },
      onUse: function () {
        if (!S.returnDone) K.Return.start();
        else if (allInstalled()) engage();
      }
    });

    // sockets
    socket('valve', K.refs.valveSocketPos, 'A pipe junction. It needs a valve assembly.', 'Fit the valve assembly');
    socket('seal', K.refs.hatchPos, 'A pressure hatch. It needs a seal.', 'Fit the seal');
    socket('coupling', K.refs.panelPos, 'A power panel. It needs a coupling.', 'Fit the power coupling');

    // the seal ring on the shelf
    reg({
      id: 'seal_pickup', pos: K.refs.sealPos, radius: 2.2,
      label: function () {
        if (S.parts.seal || S.installed.seal) return null;
        if (!S.knowledge) return { text: "Old equipment. You don't know what it is.", action: false };
        return { text: 'Take the seal ring', action: true };
      },
      onUse: function () { S.parts.seal = true; K.refs.sealMesh.visible = false; A.blip(); L.event('seal_taken'); K.HUD.toast('Seal ring'); }
    });

    // the coupling on Zuri's bench
    reg({
      id: 'coupling_pickup', pos: v3(-23.3, 1.0, -4.7), radius: 2.4,
      label: function () {
        if (S.parts.coupling || S.installed.coupling) return null;
        if (!S.knowledge) return { text: "Scrap parts on a bench.", action: false };
        return { text: 'Take the power coupling', action: true };
      },
      onUse: function () {
        K.Dialog.start('Zuri', ["That scrap? Take it. It never worked for me.", "If it does something for you, I want to see it."], function () {
          S.parts.coupling = true; K.refs.couplingMesh.visible = false; A.blip(); L.event('coupling_taken'); K.HUD.toast('Power coupling');
        });
      }
    });

    // the well pump: the costly shortcut
    reg({
      id: 'pump', pos: K.refs.pumpPos, radius: 2.8,
      label: function () {
        if (S.parts.valve || S.installed.valve) {
          return (S.valveSource === 'pump' && !S.water) ? { text: 'The pump is failing.', action: false } : null;
        }
        if (!S.knowledge) return { text: 'The village pump. It still works.', action: false };
        return { text: 'Strip the valve from the pump', action: true };
      },
      onUse: function () {
        L.event('pump_choice_opened');
        K.Dialog.ask('The pump', "This pump is the village's only water. Without its valve the well starts to fail, slowly at first. It will not recover until the real system runs.", [
          { label: 'Strip the valve', onPick: function (ms) { takeValveFromPump(ms); } },
          { label: 'Leave it', onPick: function (ms) { L.event('pump_choice_declined', 'after ' + (ms / 1000).toFixed(1) + 's'); } }
        ]);
      }
    });

    // the ruin: the slower, riskier alternative
    var cp = K.refs.cabPos;
    [['A', 'Corroded through. Useless.'], ['B', 'Collapsed. Nothing left.']].forEach(function (c) {
      reg({
        id: 'cab_' + c[0], pos: v3(cp[c[0]][0], 1.0, cp[c[0]][1]), radius: 2.3,
        label: function () {
          if (!S.knowledge) return { text: 'A rusted cabinet.', action: false };
          return { text: 'Search the cabinet', action: true, hold: 1.0 };
        },
        onUse: function () { K.HUD.toast(c[1]); L.event('searched_cabinet_' + c[0]); }
      });
    });
    reg({
      id: 'cab_C', pos: v3(cp.C[0], 1.0, cp.C[1]), radius: 2.3,
      label: function () {
        if (S.parts.valve || S.installed.valve) return null;
        if (!S.knowledge) return { text: 'A rusted cabinet.', action: false };
        return { text: 'Search the cabinet', action: true, hold: 1.2 };
      },
      onUse: function () {
        S.parts.valve = true; S.valveSource = 'ruin'; K.refs.ruinValveMesh.visible = false;
        A.clunk(); L.event('valve_found_ruin'); K.HUD.toast('Valve assembly found.');
      }
    });
  };

  function engage() {
    S.engaged = true; S.engagedAt = performance.now(); timers.engage = 0;
    L.event('engaged');
  }

  function findTarget() {
    var best = null, bestScore = 1e9, bestInfo = null;
    var fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    for (var i = 0; i < interactables.length; i++) {
      var it = interactables[i];
      var dx = it.pos.x - P.x, dz = it.pos.z - P.z, d = Math.hypot(dx, dz);
      if (d > it.radius) continue;
      var info = it.label();
      if (!info) continue;
      var dot = (dx * fx + dz * fz) / Math.max(d, 0.01);
      if (d > 1.3 && dot < 0.3) continue;
      var score = d - dot * 1.2;
      if (score < bestScore) { bestScore = score; best = it; bestInfo = info; }
    }
    return best ? { it: best, info: bestInfo } : null;
  }

  function updateInteraction(dt) {
    var In = K.Input;
    if (K.Dialog.active) {
      if (In.interactPressed && !K.Dialog.choices) K.Dialog.advance();
      K.HUD.setPrompt(null); return;
    }
    if (S.busy) { K.HUD.setPrompt(null); return; }
    var tgt = findTarget();
    if (!tgt) { held.target = null; held.progress = 0; held.started = false; K.HUD.setPrompt(null); return; }
    var it = tgt.it, info = tgt.info;
    if (held.target !== it) { held.target = it; held.progress = 0; held.started = false; held.needRelease = In.interactHeld; }
    if (!In.interactHeld) held.needRelease = false;
    K.HUD.setPrompt(info, held.progress);
    if (!info.action) return;
    if (info.hold) {
      if (In.interactHeld && !held.needRelease) {
        if (!held.started) { held.started = true; if (it.onHoldStart) it.onHoldStart(); }
        held.progress += dt / info.hold;
        if (held.progress >= 1) { held.progress = 0; held.started = false; held.needRelease = true; it.onUse(); }
      } else { held.progress = Math.max(0, held.progress - dt * 2); held.started = false; }
    } else if (In.interactPressed && !held.needRelease) {
      A.blip(); it.onUse();
    }
  }

  K.updateGameplay = function (dt, now, time) {
    updateInteraction(dt);
    K.Input.interactPressed = false;

    // door slides down once forced
    if (timers.doorT >= 0 && timers.doorT < 1.6) {
      timers.doorT += dt;
      K.refs.door.position.y = K.lerp(1.5, -1.6, K.clamp(timers.doorT / 1.6, 0, 1));
    }

    // the failing well
    if (S.valveSource === 'pump' && !S.water) {
      S.wellOutput = Math.max(0, S.wellOutput - dt / 200);
      K.DATA.wellBarks.forEach(function (b, i) {
        if (!timers.firedWell[i] && S.wellOutput <= b.at) { timers.firedWell[i] = true; K.HUD.bark(K.npcs[b.npc].group, b.text, 6500); L.event('well_at_' + Math.round(b.at * 100) + 'pct'); }
      });
    } else if (S.changeDone) {
      S.wellOutput = Math.min(1, S.wellOutput + dt / 20);
    }
    var ww = K.refs.wellWater;
    ww.visible = S.wellOutput > 0.04;
    ww.position.y = K.height(-8, 15) + 0.18 + 0.44 * S.wellOutput;

    // inside the facility?
    if (P.x > -69.4 && P.x < -54.8 && P.z > -3.4 && P.z < 11.4) L.once('facility_entered');

    // the loose floor in the ruin
    var pp = K.refs.patchPos;
    if (!S.ruinCollapsed && K.dist(P.x, P.z, pp.x, pp.z) < pp.r) collapse(now);
    if (K.dist(P.x, P.z, 52, 30) < 16) L.once('ruin_entered');
    if (timers.collapseUntil && now > timers.collapseUntil) { timers.collapseUntil = 0; S.busy = false; }
    K.shake = Math.max(0, K.shake - dt * 0.25);

    // engaging the mechanism: silence, groan, water
    if (S.engaged && !S.water) {
      timers.engage += dt;
      K.panelFlicker = timers.engage < 3;
      K.muteAmbient = timers.engage < 3;
      if (timers.engage > 3 && !timers.groaned) { timers.groaned = true; A.groan(); K.shake = 0.06; L.event('groan'); }
      if (timers.engage > 5) startWater(now);
    }

    if (S.water) {
      K.waterFront = Math.min(90, K.waterFront + 3.4 * dt);
      K.DATA.barks.forEach(function (b, i) {
        if (!timers.firedBarks[i] && K.waterFront >= b.x) { timers.firedBarks[i] = true; K.HUD.bark(K.npcs[b.npc].group, b.text, 6000); }
      });
      if (!S.changeDone && K.waterFront >= -6) {
        S.changeDone = true; K.settlementReacts(now); timers.green = now; timers.lampsAt = now + 5000; timers.hookAt = now + 6000;
        L.event('settlement_noticed');
      }
      K.facilityPower = Math.min(1, K.facilityPower + dt / 4);
      K.refs.insMat.emissive.setRGB(0.5 * K.facilityPower, 0.38 * K.facilityPower, 0.15 * K.facilityPower);
      K.refs.panelMat.color.setRGB(0.18 + 0.1 * K.facilityPower, 0.8 * K.facilityPower + 0.1, 0.7 * K.facilityPower + 0.1);
    }

    if (timers.green !== null) K.setFieldGreen(K.clamp((now - timers.green) / 45000, 0, 1));
    if (timers.lampsAt !== null) {
      K.lamps.forEach(function (l) {
        var due = timers.lampsAt + K.clamp((l.x + 40) / 90, 0, 1) * 9000;
        if (!l.on && now > due) { l.on = true; l.mat.color.setHex(0xffd27a); }
      });
    }
    if (timers.hookAt !== null && now > timers.hookAt && !K.refs.hook.revealing) { K.revealHook(); L.event('horizon_structure_visible'); }

    // ridge hook tracking (this is the thing the prototype is testing)
    if (K.refs.hook.revealing) {
      var vp = K.refs.viewpoint, hk = K.refs.hook;
      if (K.dist(P.x, P.z, vp.x, vp.z) < 7) {
        L.once('ridge_reached', 'after water by ' + ((now - S.waterAt) / 1000).toFixed(0) + 's');
      }
      var bx = hk.x - P.x, bz = hk.z - P.z, bl = Math.hypot(bx, bz);
      var dot = (bx * -Math.sin(P.yaw) + bz * -Math.cos(P.yaw)) / bl;
      if (dot > 0.985 && P.y > 20) { timers.lookHook += dt; if (timers.lookHook > 1.5) L.once('looked_at_structure'); } else timers.lookHook = Math.max(0, timers.lookHook - dt);
      if (L.has('ridge_reached') && P.z < vp.z - 22) L.once('walked_toward_structure');
    }
  };

  function startWater(now) {
    S.water = true; S.waterAt = now; K.waterFront = -53.5;
    K.muteAmbient = false; K.panelFlicker = false;
    L.event('water_started');
  }

  function collapse(now) {
    S.ruinCollapsed = true; S.busy = true; timers.collapseUntil = now + 3800;
    A.thud(); K.shake = 0.2;
    K.refs.patch.position.y -= 0.8; K.refs.patch.material = new THREE.MeshLambertMaterial({ color: 0x2a241e });
    K.colliders.push({ x0: 49.3, x1: 53.7, z0: 27.3, z1: 31.7, active: true, id: 'hole' });
    P.x = 44.5; P.z = 21.5;
    K.HUD.toast('The floor gives way.', 3200);
    L.event('ruin_floor_collapsed');
  }

  K.resetGameplay = function () {
    timers = { engage: 0, green: null, lampsAt: null, hookAt: null, lookHook: 0, firedBarks: {}, firedWell: {}, collapseUntil: 0, doorT: -1 };
    held = { target: null, progress: 0, started: false, needRelease: false };
  };
})(window.KESA);
