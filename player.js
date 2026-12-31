/* Kensa: first-person movement, looking, collisions and input (keyboard + mouse, or touch). */
(function (K) {
  var THREE = window.THREE;
  var P = K.player = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, eye: 1.65, radius: 0.4, stepDist: 0, lookTarget: null, inChannel: false };
  var In = K.Input = { f: 0, s: 0, run: false, interactHeld: false, interactPressed: false, keys: {}, joy: { x: 0, y: 0 }, menu: false };

  P.reset = function () {
    P.x = 62; P.z = K.cz(62); P.yaw = Math.PI / 2; P.pitch = -0.05;      // arrive along the dry bed, facing west
    P.y = K.height(P.x, P.z);
    P.lookTarget = null;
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
      if (k === 'e' || k === 'enter' || k === ' ') { In.interactHeld = true; In.interactPressed = true; e.preventDefault(); }
      if (k >= '1' && k <= '9' && K.Dialog.active && K.Dialog.choices) K.Dialog.choose(parseInt(k, 10) - 1);
      if (k === 'escape') K.togglePause();
    });
    window.addEventListener('keyup', function (e) {
      var k = e.key.toLowerCase(); In.keys[k] = false;
      if (k === 'e' || k === 'enter' || k === ' ') In.interactHeld = false;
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
      if (!locked && K.started && !K.paused && !K.touchMode) K.togglePause(true);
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
  function collides(x, z) { return K.blocked(x, z, P.radius); }

  K.bounds = { x0: -95, x1: 150, z0: -128, z1: 62 };

  P.update = function (dt) {
    // scripted camera turn (used by the Return so the player faces the console)
    if (P.lookTarget) {
      var lt = P.lookTarget, k = 1 - Math.pow(0.002, dt);
      P.yaw = K.angleLerp(P.yaw, lt.yaw, k); P.pitch = K.lerp(P.pitch, lt.pitch, k);
    }
    var moving = false;
    if (!K.S.busy) {
      var f = 0, s = 0;
      if (In.keys['w'] || In.keys['arrowup']) f += 1;
      if (In.keys['s'] || In.keys['arrowdown']) f -= 1;
      if (In.keys['d'] || In.keys['arrowright']) s += 1;
      if (In.keys['a'] || In.keys['arrowleft']) s -= 1;
      f += -In.joy.y; s += In.joy.x;
      var len = Math.hypot(f, s);
      if (len > 1) { f /= len; s /= len; }
      var run = In.keys['shift'] || len > 0.92 && K.touchMode;
      var speed = (run ? 5.4 : 3.3);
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
        if (P.stepDist > (run ? 2.4 : 1.7)) { P.stepDist = 0; K.Audio.footstep(P.inChannel); }
      }
    }
    var gy = K.height(P.x, P.z);
    P.y = K.lerp(P.y, gy, 1 - Math.pow(0.0005, dt));
    var dch = Math.abs(P.z - K.cz(P.x));
    P.inChannel = P.x > -54 && dch < 2.4;
    P.moving = moving;
  };

  K.updateCamera = function (camera, time) {
    var bob = P.moving ? Math.sin(time * 9) * 0.035 : 0;
    camera.position.set(P.x, P.y + P.eye + bob, P.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = P.yaw; camera.rotation.x = P.pitch;
    if (K.shake > 0) {
      camera.position.x += (Math.random() - 0.5) * K.shake; camera.position.y += (Math.random() - 0.5) * K.shake;
    }
  };
})(window.KESA);
