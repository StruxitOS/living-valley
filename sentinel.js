/* The Warden: an old maintenance machine that still patrols the ruin.
   It is the prototype's one threat. It cannot be fought. It can be avoided, outpaced, or timed.
   Getting too close knocks the player back and stuns them briefly. */
(function (K) {
  var THREE = window.THREE;
  var W = K.Warden = { x: 47, z: 28, wp: 0, yaw: 0, alert: 0, cooldown: 0, seen: false, spin: 0 };
  var path = [[47, 28], [51, 26.5], [56, 27], [56.5, 31.5], [52, 33.5], [47, 32]];
  var grp, ring, eye, eyeM;

  K.buildWarden = function () {
    grp = new THREE.Group();
    var body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshLambertMaterial({ color: 0x4d555d }));
    body.scale.set(1, 0.8, 1.15); body.castShadow = true; grp.add(body);
    ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.05, 6, 28), new THREE.MeshBasicMaterial({ color: 0x5fe0c8 }));
    ring.rotation.x = Math.PI / 2; grp.add(ring);
    eyeM = new THREE.MeshBasicMaterial({ color: 0x5fe0c8 });
    eye = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), eyeM); eye.position.set(0, 0.05, -0.5); grp.add(eye);
    for (var i = 0; i < 3; i++) {
      var a = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 5), new THREE.MeshLambertMaterial({ color: 0x2a2f34 }));
      a.position.set(Math.cos(i * 2.1) * 0.3, 0.55, Math.sin(i * 2.1) * 0.3); grp.add(a);
    }
    K.scene.add(grp);
    W.x = path[0][0]; W.z = path[0][1];
  };

  K.updateWarden = function (dt, now) {
    var P = K.player, S = K.S;
    // patrol
    var tgt = path[W.wp], dx = tgt[0] - W.x, dz = tgt[1] - W.z, d = Math.hypot(dx, dz);
    var speed = W.alert > 0.5 ? 2.6 : 1.6;
    if (d < 0.4) W.wp = (W.wp + 1) % path.length;
    else { W.x += dx / d * speed * dt; W.z += dz / d * speed * dt; W.yaw = K.angleLerp(W.yaw, Math.atan2(-dx, -dz), 0.06); }
    W.spin += dt * 2;
    var pd = K.dist(P.x, P.z, W.x, W.z);
    // awareness
    var want = pd < 9 ? 1 : 0;
    W.alert = K.lerp(W.alert, want, 1 - Math.pow(0.05, dt));
    eyeM.color.setRGB(K.lerp(0.37, 1.0, W.alert), K.lerp(0.88, 0.25, W.alert), K.lerp(0.78, 0.15, W.alert));
    if (pd < 14 && !W.seen) { W.seen = true; K.Log.event('warden_seen'); K.HUD.toast('Something is moving in the ruin. Keep your distance.', 3600); }
    // a hit
    W.cooldown -= dt;
    if (pd < 2.7 && W.cooldown <= 0 && !S.busy) {
      W.cooldown = 7;
      S.busy = true; setTimeout(function () { S.busy = false; }, 2400);
      var kx = (P.x - W.x) / (pd || 1), kz = (P.z - W.z) / (pd || 1);
      for (var s = 0; s < 12; s++) { var nx = P.x + kx * 0.25, nz = P.z + kz * 0.25; if (K.blocked(nx, nz, 0.4)) break; P.x = nx; P.z = nz; }
      K.Audio.thud(); K.shake = 0.15; K.HUD.toast('The Warden pulses. You are thrown back.', 2600);
      K.Log.event('warden_hit'); K.Stats.damage(16, 'the Warden');
    }
    var y = K.height(W.x, W.z) + 1.6 + Math.sin(now * 0.003) * 0.12;
    grp.position.set(W.x, y, W.z); grp.rotation.y = W.yaw; ring.rotation.z = W.spin;
  };
})(window.KESA);
