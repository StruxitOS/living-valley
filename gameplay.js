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
  K.regInteract = reg; K.interactables = interactables;
  function v3(x, y, z) { return new THREE.Vector3(x, y, z); }

  var seenStage = {};
  function stageName() { return S.waterClean ? 'clean' : S.water ? 'water' : (S.valveSource === 'pump' ? 'pump' : (S.knowledge ? 'return' : 'intro')); }
  function pickTopic(t) {
    var l = t.lines;
    if (Array.isArray(l)) return l;
    var st = stageName();
    if (st === 'clean' && l.afterClean) return l.afterClean;
    if ((st === 'clean' || st === 'water') && l.afterWater) return l.afterWater;
    if (st === 'pump' && (l.pumpTaken || l.afterReturn)) return l.pumpTaken || l.afterReturn;
    if ((st === 'return' || st === 'pump' || st === 'water' || st === 'clean') && l.afterReturn) return l.afterReturn;
    return l.base;
  }

  function talk(id) {
    var n = K.npcs[id];
    var speaker = n.data.isElder ? 'Elder' : n.data.name;
    var topics = (K.DATA.topics || {})[id] || [];
    var key = id + ':' + stageName();
    S.flags['talked_' + id] = true;
    n.talkUntil = performance.now() + 1e9;
    var done = function () { n.talkUntil = 0; };
    function menu() {
      if (!topics.length) { done(); return; }
      var shown = topics.filter(function (t) {
        if (t.when === 'water') return S.water;
        if (t.when === 'mission') return S.flags.filterMission && !S.waterClean;
        if (t.when === 'clean') return S.waterClean;
        if (t.when === 'weapon') return S.knowledge;
        if (t.when === 'lv2') return S.waterClean && K.Stats.lv >= 2;
        if (t.when === 'boil') return S.waterClean && S.flags.boilTaught;
        return true;
      });
      var opts = shown.map(function (t) {
        return { label: t.label, onPick: function () {
          K.Log.event('topic', id + ': ' + t.label);
          if (t.flag) S.flags[t.flag] = true;
          S.flags.topics = (S.flags.topics || 0) + 1;
          K.Dialog.start(speaker, pickTopic(t), menu);
        } };
      });
      opts.push({ label: 'Leave', onPick: done });
      K.Dialog.ask(speaker, n.data.isElder ? 'Well?' : 'Ask me something.', opts);
    }
    var lines = K.Dialog.linesFor(id);
    K.Log.once('talk_' + id, S.waterClean ? 'after filter' : S.water ? 'after water' : (S.knowledge ? 'after return' : 'before return'));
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

  var FIT = { valve: ['Fit the valve assembly', 4], seal: ['Fit the seal', 3], coupling: ['Fit the power coupling', 3] };
  function fitQte(part) {
    K.QTE.start({
      title: FIT[part][0], type: 'seq', steps: FIT[part][1], stepTime: 2.6, cost: 5, failCost: 5,
      hint: K.isTouch ? 'Tap the arrows shown' : 'Press the arrows shown with W A S D or the arrow keys, in order',
      onDone: function (ok) { if (ok) install(part); else K.HUD.toast('It slipped. Take a breath and try again.', 2400); }
    });
  }
  function socket(part, pos, needText, fitText) {
    reg({
      id: 'socket_' + part, pos: pos, radius: 2.9,
      label: function () {
        if (S.installed[part]) return null;
        if (!S.knowledge) return { text: "You don't understand this.", action: false };
        if (S.parts[part]) return { text: fitText, action: true };
        return { text: needText, action: false };
      },
      onUse: function () { fitQte(part); }
    });
  }

  function takeValveFromPump(ms) {
    S.parts.valve = true; S.valveSource = 'pump'; S.pumpStrippedAt = performance.now(); S.wellOutput = Math.min(S.wellOutput, 0.5);
    K.refs.pumpValve.visible = false;
    A.clunk();
    K.Log.event('valve_taken_pump', 'hesitated ' + (ms / 1000).toFixed(1) + 's before choosing');
    K.HUD.toast('Valve assembly taken. The well begins to slow.', 3600);
  }

  K.buildInteractions = function () {
    S = K.S; P = K.player; A = K.Audio; L = K.Log;
    interactables.length = 0;
    S.journal = S.journal || [];

    // people
    K.DATA.characters.forEach(function (d) {
      var n = K.npcs[d.id];
      reg({
        id: 'npc_' + d.id, pos: n.group.position, radius: 2.7,
        label: function () { if (K.S.character === d.id) return null; if (K.Villages && K.Villages.holdTalk(d.id)) return null; return { text: 'Talk to ' + (d.isElder ? 'the elder' : d.name), action: true }; },
        onUse: function () { talk(d.id); }
      });
    });

    // the facility door (has to be forced)
    reg({
      id: 'door', pos: K.refs.doorPos, radius: 2.8,
      label: function () { return timers.doorT >= 0 ? null : { text: 'Force the door', action: true }; },
      onUse: function () {
        K.QTE.start({
          title: 'Force the door', type: 'mash', time: 9, gain: 0.07, decay: 0.2, cost: 8, failCost: 8,
          hint: K.isTouch ? 'Tap PRESS as fast as you can' : 'Press E as fast as you can',
          onDone: function (ok) {
            if (!ok) { K.HUD.toast('It holds. Rest a moment and try again.', 2400); return; }
            timers.doorT = 0; S.flags.doorOpen = true; K.refs.doorCol.active = false; A.thud(); K.shake = 0.1; L.event('door_forced');
          }
        });
        A.grind(3);
      }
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

  K.buildMissionWorld = buildMission;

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
    if (!tgt) {
      held.target = null; held.progress = 0; held.started = false; K.HUD.setPrompt(null);
      if (In.interactPressed && performance.now() > (K.noBagUntil || 0)) K.Inventory.toggle(true);
      return;
    }
    var it = tgt.it, info = tgt.info;
    if (held.target !== it) { held.target = it; held.progress = 0; held.started = false; held.needRelease = In.interactHeld; }
    if (!In.interactHeld) held.needRelease = false;
    K.HUD.setPrompt(info, held.progress);
    if (!info.action) { if (In.interactPressed && performance.now() > (K.noBagUntil || 0)) K.Inventory.toggle(true); return; }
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
      S.wellOutput = Math.max(0, S.wellOutput - dt / 260);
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
    if (K.dist(P.x, P.z, 52, 30) < 16) { L.once('ruin_entered'); S.flags.ruin = true; }
    if (timers.collapseUntil && now > timers.collapseUntil) { timers.collapseUntil = 0; S.busy = false; }
    K.shake = Math.max(0, K.shake - dt * 0.25);

    updateMission(dt, now);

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
        if (!l.on && (now > due || l.forceOn)) { l.on = true; l.mat.color.setHex(0xffd27a); }
      });
    } else if (K.lamps) {
      K.lamps.forEach(function (l) { if (!l.on && l.forceOn) { l.on = true; l.mat.color.setHex(0xffd27a); } });
    }
    if (timers.hookAt !== null && now > timers.hookAt && !K.refs.hook.revealing) { K.revealHook(); L.event('horizon_structure_visible'); }

    // ridge hook tracking (this is the thing the prototype is testing)
    if (K.refs.hook.revealing) {
      var vp = K.refs.viewpoint, hk = K.refs.hook;
      if (K.dist(P.x, P.z, vp.x, vp.z) < 7) {
        L.once('ridge_reached', 'after water by ' + ((now - S.waterAt) / 1000).toFixed(0) + 's'); S.flags.ridge = true;
      }
      var bx = hk.x - P.x, bz = hk.z - P.z, bl = Math.hypot(bx, bz);
      var dot = (bx * -Math.sin(P.yaw) + bz * -Math.cos(P.yaw)) / bl;
      if (dot > 0.985 && P.y > 20) { timers.lookHook += dt; if (timers.lookHook > 1.5) { L.once('looked_at_structure'); S.flags.lookedStructure = true; } } else timers.lookHook = Math.max(0, timers.lookHook - dt);
      if (L.has('ridge_reached') && P.z < vp.z - 22) L.once('walked_toward_structure');
    }
  };


  // ================= the filtration mission =================
  var pickups = [], filterSite = null, filterGroup = null;
  function findFree(x, z) {
    for (var r = 0; r < 12; r += 1.2) {
      for (var a = 0; a < 6.28; a += 0.8) {
        var nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r;
        if (!K.blocked(nx, nz, 1.1) && Math.abs(nz - K.cz(nx)) > 3.2 && K.height(nx, nz) > K.height(nx, K.cz(nx)) - 0.3) return { x: nx, z: nz };
      }
    }
    return { x: x, z: z };
  }
  var MATS = {
    charcoal: { name: 'charcoal', at: [34, -6.5], color: 0x1d1b1a, shape: 'mound', msg: 'Charcoal collected' },
    cloth:    { name: 'cloth', at: [6.5, -30.5], color: 0xe9e1cf, shape: 'cloth', msg: 'Clean cloth collected' },
    sand:     { name: 'sand', at: [22, K.cz(22) + 4.6], color: 0xdcc58e, shape: 'mound', msg: 'Clean sand collected' },
    gravel:   { name: 'gravel', at: [50, -15], color: 0x8f8a82, shape: 'mound', msg: 'Gravel collected' }
  };
  var ORDER = ['charcoal', 'cloth', 'sand', 'gravel'];
  K.mission = { mats: MATS, order: ORDER, count: function () { return ORDER.filter(function (k) { return S.inv[k] > 0; }).length; } };

  function buildMission() {
    pickups.forEach(function (p) { K.scene.remove(p.group); }); pickups = [];
    ORDER.forEach(function (key) {
      var m = MATS[key], g = new THREE.Group(), pt = findFree(m.at[0], m.at[1]);
      var tone = new THREE.MeshLambertMaterial({ color: m.color });
      if (m.shape === 'cloth') {
        [-0.7, 0.7].forEach(function (dx) { var post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 6), new THREE.MeshLambertMaterial({ color: 0x6b4a2c })); post.position.set(dx, 0.85, 0); g.add(post); });
        var cl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.9), new THREE.MeshLambertMaterial({ color: m.color, side: THREE.DoubleSide })); cl.position.set(0, 1.1, 0); g.add(cl);
      } else {
        for (var i = 0; i < 4; i++) {
          var rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + (i % 2) * 0.12, 0), tone);
          rock.position.set(Math.cos(i * 1.6) * 0.34, 0.16, Math.sin(i * 1.6) * 0.34); g.add(rock);
        }
        var top = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), tone); top.position.set(0, 0.28, 0); g.add(top);
      }
      var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 7, 8), new THREE.MeshBasicMaterial({ color: 0x4fe0d0, transparent: true, opacity: 0.5, fog: false, depthWrite: false }));
      beam.position.y = 3.5; g.add(beam);
      g.position.set(pt.x, K.height(pt.x, pt.z), pt.z); g.visible = false; K.scene.add(g);
      var rec = { key: key, group: g, beam: beam, pos: new THREE.Vector3(pt.x, 1, pt.z) };
      pickups.push(rec); m.pos = rec.pos;
      reg({
        id: 'pick_' + key, pos: rec.pos, radius: 2.4,
        label: function () {
          if (!S.flags.filterMission || S.filterBuilt || S.inv[key] > 0) return null;
          return { text: 'Collect ' + m.name, action: true, hold: 1.2 };
        },
        onUse: function () {
          S.inv[key] = 1; A.blip(); L.event('got_' + key); K.noBagUntil = performance.now() + 500;
          K.HUD.toast(m.msg + ' (' + K.mission.count() + ' of 4)', 2600);
        }
      });
    });
    // the filter site
    var sp = findFree(-46, K.cz(-46) + 3.8);
    filterSite = { x: sp.x, z: sp.z, pos: new THREE.Vector3(sp.x, 1, sp.z) };
    K.refs.filterPos = filterSite.pos;
    var marker = new THREE.Group();
    for (var i = 0; i < 4; i++) {
      var st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 6), new THREE.MeshLambertMaterial({ color: 0x6b4a2c }));
      st.position.set((i % 2 ? 1.6 : -1.6), 0.8, (i < 2 ? -1.6 : 1.6)); marker.add(st);
    }
    var ring = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.3, 28), new THREE.MeshBasicMaterial({ color: 0x4fe0d0, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; marker.add(ring);
    var fb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0x4fe0d0, transparent: true, opacity: 0.5, fog: false, depthWrite: false })); fb.position.y = 4; marker.add(fb);
    marker.position.set(sp.x, K.height(sp.x, sp.z), sp.z); marker.visible = false; K.scene.add(marker);
    filterSite.marker = marker;
    // the finished filter: three barrels in a stack of layers, pipes in and out
    var fg = new THREE.Group();
    var barrelMat = new THREE.MeshLambertMaterial({ color: 0x7a5b3a }), band = new THREE.MeshLambertMaterial({ color: 0x4a3a28 });
    [[-1.2, 0], [0, 0], [1.2, 0]].forEach(function (b, i) {
      var br = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 1.5, 12), barrelMat); br.position.set(b[0], 0.75, b[1]); br.castShadow = true; fg.add(br);
      [0.3, 1.1].forEach(function (y) { var bd = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 12), band); bd.position.set(b[0], y, b[1]); fg.add(bd); });
      var lid = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 12), new THREE.MeshLambertMaterial({ color: [0x1d1b1a, 0xdcc58e, 0x8f8a82][i] })); lid.position.set(b[0], 1.52, b[1]); fg.add(lid);
    });
    var pipeMat = new THREE.MeshLambertMaterial({ color: 0x8a8d90 });
    var p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.8, 8), pipeMat); p1.rotation.z = Math.PI / 2; p1.position.set(0, 1.9, 0); fg.add(p1);
    var pin = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.2, 8), pipeMat); pin.position.set(-2, 1.6, 0); fg.add(pin);
    var pout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.6, 8), pipeMat); pout.position.set(2, 0.8, 0); fg.add(pout);
    var stream = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 6), new THREE.MeshBasicMaterial({ color: 0x9fd8f0, transparent: true, opacity: 0.8 })); stream.position.set(2, 0.2, 0); fg.add(stream);
    fg.position.set(sp.x, K.height(sp.x, sp.z), sp.z); fg.rotation.y = -0.3; fg.visible = false; K.scene.add(fg);
    filterGroup = fg;
    K.colliders.push({ x0: sp.x - 1.9, x1: sp.x + 1.9, z0: sp.z - 0.9, z1: sp.z + 0.9, active: false, id: 'filter' });
    filterSite.collider = K.colliders[K.colliders.length - 1];
    reg({
      id: 'filter_site', pos: filterSite.pos, radius: 3.2,
      label: function () {
        if (!S.flags.filterMission || S.filterBuilt) return null;
        var n = K.mission.count();
        if (n < 4) return { text: 'The filter site. It needs charcoal, sand, gravel and cloth (' + n + ' of 4).', action: false };
        return { text: 'Build the filtration system', action: true };
      },
      onUse: function () {
        K.QTE.start({
          title: 'Layer the filter', type: 'seq', steps: 5, stepTime: 2.3, cost: 8, failCost: 6,
          hint: K.isTouch ? 'Tap the arrows shown' : 'Press the arrows shown, in order',
          onDone: function (ok) { if (ok) buildFilter(); else K.HUD.toast('The layers slipped. Try again.', 2400); }
        });
      }
    });
  }
  function showFilter() { filterGroup.visible = true; filterSite.marker.visible = false; filterSite.collider.active = true; }
  function buildFilter() {
    S.filterBuilt = true; showFilter(); A.clunk(); K.shake = 0.05; L.event('filter_built');
    K.HUD.toast('The filtration system is running.', 3600);
    setTimeout(function () { K.HUD.bark(K.npcs.orion.group, 'Look at it. Look at it run.', 6000); }, 1500);
  }
  function updateMission(dt, now) {
    if (!S.flags.filterMission && S.flags.lookedStructure) {
      S.flags.filterMission = true; L.event('mission_filter_started');
      K.HUD.toast('The new water runs black. Something has to be done about it.', 4600);
    }
    var on = S.flags.filterMission && !S.filterBuilt, pulse = 0.35 + 0.25 * Math.sin(now / 350);
    pickups.forEach(function (p) { var v = on && !S.inv[p.key]; p.group.visible = v; if (v) p.beam.material.opacity = pulse; });
    if (filterSite) filterSite.marker.visible = on;
    if (S.filterBuilt && !S.waterClean) {
      K.waterClarity = Math.min(1, (K.waterClarity || 0) + dt / 12);
      if (K.waterClarity >= 1) {
        S.waterClean = true; L.event('water_clean'); K.Stats.once('water_clean', 120);
        K.HUD.bark(K.npcs.orion.group, 'Clear. Tano, bring a cup.', 6500);
        K.HUD.toast('The water runs clear.', 3600);
      }
    }
  }

  // ================= loading a saved game =================
  K.restoreWorld = function () {
    var R = K.refs, now = performance.now();
    K.resetGameplay();
    if (S.flags.doorOpen) { timers.doorT = 2; R.door.position.y = -1.6; R.doorCol.active = false; }
    ['valve', 'seal', 'coupling'].forEach(function (p) {
      if (S.installed[p]) { R[p === 'valve' ? 'instValve' : p === 'seal' ? 'instSeal' : 'instCoup'].visible = true; R.statusMats[p].color.setHex(0x3fd37a); }
    });
    if (S.parts.seal || S.installed.seal) R.sealMesh.visible = false;
    if (S.parts.coupling || S.installed.coupling) R.couplingMesh.visible = false;
    if (S.valveSource === 'pump') R.pumpValve.visible = false;
    if (S.valveSource === 'ruin') R.ruinValveMesh.visible = false;
    if (S.ruinCollapsed) {
      R.patch.position.y -= 0.8; R.patch.material = new THREE.MeshLambertMaterial({ color: 0x2a241e });
      K.colliders.push({ x0: 49.3, x1: 53.7, z0: 27.3, z1: 31.7, active: true, id: 'hole' });
    }
    K.DATA.wellBarks.forEach(function (b, i) { if (S.wellOutput <= b.at) timers.firedWell[i] = true; });
    if (S.engaged && !S.water) { S.engaged = false; S.engagedAt = null; }
    if (S.water) {
      S.waterAt = now; K.facilityPower = 1;
      K.refs.insMat.emissive.setRGB(0.5, 0.38, 0.15); K.refs.panelMat.color.setRGB(0.28, 0.9, 0.8);
      K.waterFront = S.changeDone ? 90 : -53.5;
    }
    if (S.changeDone) {
      timers.green = now - 45000; timers.lampsAt = now - 20000; timers.hookAt = now - 1;
      K.DATA.barks.forEach(function (b, i) { timers.firedBarks[i] = true; });
    }
    if (S.filterBuilt && filterGroup) showFilter();
    if (K.Economy) K.Economy.restore();
    K.updateWater(0);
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
