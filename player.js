/* Kensa: first-person movement, looking, collisions and input (keyboard + mouse, or touch). */
(function (K) {
  var THREE = window.THREE;
  var P = K.player = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, eye: 1.65, radius: 0.4, stepDist: 0, lookTarget: null, inChannel: false, jh: 0, vy: 0, jumpReq: false };
  var In = K.Input = { f: 0, s: 0, run: false, interactHeld: false, interactPressed: false, keys: {}, joy: { x: 0, y: 0 }, menu: false };

  P.reset = function () {
    P.x = 62; P.z = K.cz(62); P.yaw = Math.PI / 2; P.pitch = -0.05;      // arrive along the dry bed, facing west
    P.y = K.height(P.x, P.z);
    P.lookTarget = null; P.jh = 0; P.vy = 0;
  };

  // ---------- input ----------
  var locked = false, dragging = false, lastX = 0, lastY = 0;

  function look(dx, dy, sens) {
    if (K.S.busy && !K.allowLookWhileBusy) return;
    P.yaw -= dx * sens; P.pitch = K.clamp(P.pitch - dy * sens, -1.35, 1.35);
  }

  K.initInput = function (canvas) {
    window.addEventListener('keydown', function (e) {
      if (e.repeat) return;
      var k = e.key.toLowerCase();
      In.keys[k] = true;
      if (K.invOpen) {
        if (k === 'e' || k === 'i' || k === 'escape' || k === 'tab') { K.Inventory.toggle(false); e.preventDefault(); }
        else if (k === '1' || k === '2' || k === '3') K.Inventory.show(['items', 'status', 'journal'][parseInt(k, 10) - 1]);
        return;
      }
      if (K.QTE.active) return;
      if (k === 'i' || k === 'tab') { K.Inventory.toggle(true); e.preventDefault(); return; }
      if (k === ' ') {
        e.preventDefault();
        if (K.Dialog.active) { In.interactPressed = true; return; }
        P.jumpReq = true; return;
      }
      if (k === 'e' || k === 'enter') { In.interactHeld = true; In.interactPressed = true; e.preventDefault(); }
      if (k >= '1' && k <= '9' && K.Dialog.active && K.Dialog.choices) K.Dialog.choose(parseInt(k, 10) - 1);
      if (k === 'escape') K.togglePause();
    });
    window.addEventListener('keyup', function (e) {
      var k = e.key.toLowerCase(); In.keys[k] = false;
      if (k === 'e' || k === 'enter') In.interactHeld = false;
    });
    canvas.addEventListener('mousedown', function (e) {
      if (K.paused || !K.started) return;
      if (K.Dialog.active && !K.Dialog.choices) { K.Dialog.advance(); return; }
      if (!locked) K.lockPointer();
      dragging = true; lastX = e.clientX; lastY = e.clientY;
    });
    window.addEventListener('mouseup', function () { dragging = false; });
    window.addEventListener('mousemove', function (e) {
      if (locked) look(e.movementX, e.movementY, 0.0022);
      else if (dragging) { look(e.clientX - lastX, e.clientY - lastY, 0.004); lastX = e.clientX; lastY = e.clientY; }
    });
    document.addEventListener('pointerlockchange', function () {
      locked = document.pointerLockElement === canvas;
      if (!locked && K.started && !K.paused && !K.touchMode && !K.invOpen && !K.QTE.active) K.togglePause(true);
    });

    // touch: left side = joystick, right side = look; buttons for interact / menu
    var joyId = null, joyOx = 0, joyOy = 0, lookId = null, lx = 0, ly = 0;
    var base = K.qs('joyBase'), knob = K.qs('joyKnob');
    canvas.addEventListener('touchstart', function (e) {
      K.touchMode = true;
      if (K.Dialog.active && !K.Dialog.choices) { K.Dialog.advance(); e.preventDefault(); return; }
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        if (t.clientX < window.innerWidth * 0.45 && joyId === null) {
          joyId = t.identifier; joyOx = t.clientX; joyOy = t.clientY;
          base.style.left = (joyOx - 55) + 'px'; base.style.top = (joyOy - 55) + 'px'; base.classList.add('show');
          knob.style.left = '35px'; knob.style.top = '35px';
        } else if (lookId === null) { lookId = t.identifier; lx = t.clientX; ly = t.clientY; }
      }
      e.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchmove', function (e) {
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        if (t.identifier === joyId) {
          var dx = t.clientX - joyOx, dy = t.clientY - joyOy, m = Math.min(1, Math.hypot(dx, dy) / 50), a = Math.atan2(dy, dx);
          In.joy.x = Math.cos(a) * m; In.joy.y = Math.sin(a) * m;
          knob.style.left = (35 + Math.cos(a) * m * 40) + 'px'; knob.style.top = (35 + Math.sin(a) * m * 40) + 'px';
        } else if (t.identifier === lookId) {
          look(t.clientX - lx, t.clientY - ly, 0.005); lx = t.clientX; ly = t.clientY;
        }
      }
      e.preventDefault();
    }, { passive: false });
    function end(e) {
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        if (t.identifier === joyId) { joyId = null; In.joy.x = 0; In.joy.y = 0; base.classList.remove('show'); }
        if (t.identifier === lookId) lookId = null;
      }
    }
    canvas.addEventListener('touchend', end); canvas.addEventListener('touchcancel', end);

    var bi = K.qs('btnInteract');
    bi.addEventListener('touchstart', function (e) { K.touchMode = true; In.interactHeld = true; In.interactPressed = true; e.preventDefault(); e.stopPropagation(); }, { passive: false });
    bi.addEventListener('touchend', function (e) { In.interactHeld = false; e.preventDefault(); }, { passive: false });
    bi.addEventListener('mousedown', function (e) { In.interactHeld = true; In.interactPressed = true; e.stopPropagation(); });
    bi.addEventListener('mouseup', function () { In.interactHeld = false; });
    K.qs('btnMenu').addEventListener('click', function () { K.togglePause(); });
    K.qs('btnMenu').addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
  };

  // ---------- movement ----------
  var PEOPLE_R = 0.55;
  function peopleBlock(x, z) {
    var cur = null, id, n, g, d2n, d2c, lim = (PEOPLE_R + P.radius) * (PEOPLE_R + P.radius);
    for (id in K.npcs) {
      g = K.npcs[id].group.position;
      d2n = (g.x - x) * (g.x - x) + (g.z - z) * (g.z - z);
      if (d2n < lim) { d2c = (g.x - P.x) * (g.x - P.x) + (g.z - P.z) * (g.z - P.z); if (d2n < d2c) return true; }
    }
    for (var i = 0; i < K.villagers.length; i++) {
      var v = K.villagers[i];
      d2n = (v.x - x) * (v.x - x) + (v.z - z) * (v.z - z);
      if (d2n < lim) { d2c = (v.x - P.x) * (v.x - P.x) + (v.z - P.z) * (v.z - P.z); if (d2n < d2c) return true; }
    }
    return false;
  }
  function tooSteep(x, z) {
    if (P.jh > 0.25) return false;
    var d = Math.hypot(x - P.x, z - P.z); if (d < 0.001) return false;
    var steep = (K.height(x, z) - K.height(P.x, P.z)) / d > 1.5;
    if (steep && performance.now() - (P.steepToast || 0) > 6000) { P.steepToast = performance.now(); K.HUD.toast('Too steep to walk up. Press Space to jump, or go around.', 2600); }
    return steep;
  }
  function collides(x, z) { return K.blocked(x, z, P.radius) || peopleBlock(x, z) || tooSteep(x, z); }

  K.unstick = function () {
    for (var r = 1.5; r < 14; r += 1.5) for (var a = 0; a < 6.28; a += 0.5) {
      var nx = P.x + Math.cos(a) * r, nz = P.z + Math.sin(a) * r;
      if (!K.blocked(nx, nz, P.radius + 0.2) && Math.abs(K.height(nx, nz) - K.height(P.x, P.z)) < 0.6 && nx > K.bounds.x0 && nx < K.bounds.x1 && nz > K.bounds.z0 && nz < K.bounds.z1) {
        P.x = nx; P.z = nz; P.y = K.height(nx, nz); K.HUD.toast('You were stuck. Moved you to open ground.', 2600); K.Log.event('unstuck'); return true;
      }
    }
    return false;
  };
  K.bounds = { x0: -190, x1: 190, z0: -168, z1: 125 };

  P.update = function (dt) {
    // scripted camera turn (used by the Return so the player faces the console)
    if (P.lookTarget) {
      var lt = P.lookTarget, k = 1 - Math.pow(0.002, dt);
      P.yaw = K.angleLerp(P.yaw, lt.yaw, k); P.pitch = K.lerp(P.pitch, lt.pitch, k);
    }
    var moving = false, len0 = 0;
    if (!K.S.busy) {
      var f = 0, s = 0;
      if (In.keys['w'] || In.keys['arrowup']) f += 1;
      if (In.keys['s'] || In.keys['arrowdown']) f -= 1;
      if (In.keys['d'] || In.keys['arrowright']) s += 1;
      if (In.keys['a'] || In.keys['arrowleft']) s -= 1;
      f += -In.joy.y; s += In.joy.x;
      var len = Math.hypot(f, s);
      if (len > 1) { f /= len; s /= len; }
      len0 = len;
      var run = (In.keys['shift'] || len > 0.72 && K.touchMode) && len > 0.05 && K.Stats.canRun();
      var speed = (run ? 7.4 : 4.6);
      if (K.Stats.tired) speed *= 0.82;
      if (K.Combat) speed *= K.Combat.speedMul;
      if (run) { K.Stats.spend(0); K.Stats.ep = Math.max(0, K.Stats.ep - 3.5 * dt); K.Stats.running = true; K.Stats.sinceSpend = 0; }
      if (len > 0.05) {
        var fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
        var dx = (fx * f + rx * s) * speed * dt, dz = (fz * f + rz * s) * speed * dt;
        var nx = P.x + dx, nz = P.z + dz;
        if (!collides(nx, P.z)) P.x = nx;
        if (!collides(P.x, nz)) P.z = nz;
        var B = K.bounds, cx = K.clamp(P.x, B.x0, B.x1), cz2 = K.clamp(P.z, B.z0, B.z1);
        if (cx !== P.x || cz2 !== P.z) { P.x = cx; P.z = cz2; if (performance.now() - (P.edgeToast || 0) > 4000) { P.edgeToast = performance.now(); K.HUD.toast('The land beyond is unmapped. Kesa lies behind you.', 3200); } }
        moving = true;
        P.stepDist += Math.hypot(dx, dz);
        if (P.stepDist > (run ? 3.2 : 2.2)) { P.stepDist = 0; K.Audio.footstep(P.inChannel); }
      }
    }
    // jumping
    if (P.jumpReq) {
      P.jumpReq = false;
      if (P.jh <= 0.001 && !K.S.busy && !K.Dialog.active && K.Stats.ep >= 6 && !K.Stats.down) { P.vy = 6.2; P.jh = 0.001; K.Stats.spend(6); K.Audio.footstep(false); K.Log.once('jumped'); }
    }
    if (P.jh > 0) {
      P.vy -= 17 * dt; P.jh += P.vy * dt;
      if (P.jh <= 0) { P.jh = 0; P.vy = 0; K.Audio.footstep(P.inChannel); }
    }
    var gy = K.height(P.x, P.z);
    P.y = K.lerp(P.y, gy, 1 - Math.pow(0.0005, dt));
    var dch = Math.abs(P.z - K.cz(P.x));
    P.inChannel = P.x > -54 && dch < 2.4;
    P.moving = moving;
    // stuck guard: trying to move for 1.6 s without getting anywhere puts you on the nearest open ground
    if (len0 > 0.05 && !K.S.busy && P.jh <= 0) {
      if (Math.hypot(P.x - (P.lx || 0), P.z - (P.lz || 0)) < 0.03 * dt * 60) P.stuckT = (P.stuckT || 0) + dt; else P.stuckT = 0;
    } else P.stuckT = 0;
    P.lx = P.x; P.lz = P.z;
    if (P.stuckT > 1.6) { P.stuckT = 0; K.unstick(); }
  };

  // third person: the game is first person by default. V (or the VIEW button) swings the camera behind you and shows your character.
  K.toggleView = function () {
    K.thirdPerson = !K.thirdPerson;
    if (K.thirdPerson && K.Heroes && K.Heroes.playerModel) K.Heroes.playerModel(K.S.character || 'kensa');
    K.HUD.toast(K.thirdPerson ? 'Third person view' : 'First person view', 1200);
  };
  K.updateCamera = function (camera, time) {
    if (K.thirdPerson && K.Heroes && K.Heroes.updatePlayerModel) {
      var cp = Math.cos(P.pitch), dx = -Math.sin(P.yaw) * cp, dy = Math.sin(P.pitch), dz = -Math.cos(P.yaw) * cp, tx = P.x, ty = P.y + 1.55 + P.jh, tz = P.z, dist = 3.3;
      var cx = tx - dx * dist, cy = ty - dy * dist, cz = tz - dz * dist, gy = K.height(cx, cz) + 0.5;
      if (cy < gy) cy = gy;
      camera.position.set(cx, cy, cz); camera.rotation.order = 'YXZ'; camera.rotation.y = P.yaw; camera.rotation.x = P.pitch;
      K.Heroes.updatePlayerModel(P, time); return;
    }
    if (K.Heroes && K.Heroes.hidePlayerModel) K.Heroes.hidePlayerModel();
    var bob = P.moving ? Math.sin(time * 9) * 0.035 : 0;
    camera.position.set(P.x, P.y + P.eye + P.jh + bob, P.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = P.yaw; camera.rotation.x = P.pitch;
    if (K.shake > 0) {
      camera.position.x += (Math.random() - 0.5) * K.shake; camera.position.y += (Math.random() - 0.5) * K.shake;
    }
  };
})(window.KESA);
