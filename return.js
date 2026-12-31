/* THE RETURN - the one unexplained event.
   Two single-channel versions are built so they can be tested separately:
     audio  : sound only. A hum, and a voice that is almost words. Nothing changes visually.
     visual : picture only. The room briefly functions and a hand moves across the console. Silent.
     both   : the two together (for comparison).
   It runs about 16 seconds, never explains itself, and leaves the player with changed
   possibilities (the world now offers verbs) but no answer. */
(function (K) {
  var THREE = window.THREE;
  var R = K.Return = { running: false, t: 0, variant: 'audio', hand: null, total: 16 };

  function buildHand() {
    var g = new THREE.Group();
    var m = new THREE.MeshBasicMaterial({ color: 0xf2e3c4, transparent: true, opacity: 0.0, depthWrite: false });
    var palm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.11), m); g.add(palm);
    for (var i = 0; i < 4; i++) {
      var f = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.085), m);
      f.position.set(-0.04 + i * 0.027, 0, -0.095); g.add(f);
    }
    var th = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.022, 0.07), m); th.position.set(0.07, 0, -0.03); th.rotation.y = 0.7; g.add(th);
    var arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.5), m); arm.position.set(0, 0.02, 0.3); arm.rotation.x = -0.25; g.add(arm);
    g.visible = false;
    K.scene.add(g);
    return { group: g, mat: m };
  }

  R.start = function (variantOverride) {
    if (R.running) return;
    R.variant = variantOverride || K.returnVariant || 'audio';
    R.running = true; R.t = 0;
    var P = K.player, S = K.S;
    S.busy = true; K.muteAmbient = true;
    // turn to face the console and look slightly down at it
    var c = K.refs.consolePos, dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz);
    P.lookTarget = { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(c.y - (P.y + P.eye), d) };
    if (!R.hand) R.hand = buildHand();
    K.Log.event('return_start', 'version: ' + R.variant);
    if (R.variant !== 'visual') {
      K.Audio.returnHum(R.total);
      K.Audio.voiceFragment(5.2, 1.7, 118);
      K.Audio.voiceFragment(9.6, 0.9, 104);        // cut off, as if the rest is missing
    }
    if (R.variant !== 'audio') {
      R.hand.group.visible = true; K.HUD.ghost(true);
      K.lights.ghost.intensity = 0.0;
    }
  };

  R.update = function (dt) {
    if (!R.running) return;
    R.t += dt;
    var t = R.t, visual = R.variant !== 'audio';
    if (visual) {
      var lightIn = K.smoothstep(0.5, 3, t) * (1 - K.smoothstep(13.5, 15.5, t));
      K.lights.ghost.intensity = 1.35 * lightIn * (0.88 + 0.12 * Math.sin(t * 23));
      K.refs.panelMat.color.setRGB(1.0 * lightIn, 0.78 * lightIn, 0.45 * lightIn);
      K.facilityGhost = lightIn;
      // the hand crosses the console, presses down, and is gone
      var alpha = K.smoothstep(3.2, 4.4, t) * (1 - K.smoothstep(12, 14, t)) * 0.55;
      R.hand.mat.opacity = alpha;
      var u = K.clamp((t - 3.5) / 5.5, 0, 1);                      // travel
      var press = K.smoothstep(8.2, 9.0, t) * (1 - K.smoothstep(9.4, 10.4, t));
      R.hand.group.position.set(-67.35, 1.5 - 0.3 * press, K.lerp(2.5, 5.2, u * u * (3 - 2 * u)));
      R.hand.group.rotation.set(0.2, 0, 0);
    }
    if (t >= R.total) finish();
  };

  function finish() {
    R.running = false;
    var S = K.S, P = K.player;
    S.knowledge = true; S.returnDone = true; S.busy = false;
    K.muteAmbient = false; P.lookTarget = null;
    if (R.hand) { R.hand.group.visible = false; }
    K.HUD.ghost(false);
    K.lights.ghost.intensity = 0; K.facilityGhost = 0;
    if (!K.S.water) K.refs.panelMat.color.setHex(0x1b2024);
    K.Log.event('return_end');
  }
})(window.KESA);
