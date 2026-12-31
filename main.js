/* Boot, lighting, sky, the main loop, pause menu, and a small debug API for testing. */
(function (K) {
  var THREE = window.THREE;
  K.DATA = window.KESA_DATA;
  K.started = false; K.paused = false;
  K.returnVariant = 'audio';
  K.muteAmbient = false; K.panelFlicker = false; K.facilityGhost = 0;

  var renderer, scene, camera, canvas, sunDir;
  var inside = 0, time = 0, last = performance.now();

  function init() {
    canvas = K.qs('game');
    if (K.isTouch) document.body.classList.add('touch');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !K.isTouch });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, K.isTouch ? 1.5 : 2));
    var useShadows = K.params.get('shadows') ? K.params.get('shadows') !== '0' : !K.isTouch;
    renderer.shadowMap.enabled = useShadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = K.scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xe3c9a0, 90, 540);
    camera = K.camera = new THREE.PerspectiveCamera(72, 1, 0.1, 3200);

    // late afternoon sun low in the west-south-west: long shadows toward the east
    sunDir = new THREE.Vector3(-0.85, 0.36, 0.38).normalize();
    K.lights = {};
    K.lights.hemi = new THREE.HemisphereLight(0xffe9c8, 0x7a6448, 0.85);
    scene.add(K.lights.hemi);
    K.lights.dir = new THREE.DirectionalLight(0xffdfb0, 1.15);
    K.lights.dir.castShadow = useShadows;
    var sc = K.lights.dir.shadow.camera; sc.left = -55; sc.right = 55; sc.top = 55; sc.bottom = -55; sc.near = 1; sc.far = 320;
    K.lights.dir.shadow.mapSize.set(2048, 2048); K.lights.dir.shadow.bias = -0.0008;
    scene.add(K.lights.dir); scene.add(K.lights.dir.target);
    K.lights.interior = new THREE.PointLight(0xffd9a8, 0, 24); K.lights.interior.position.set(-62, 4.2, 4); scene.add(K.lights.interior);
    K.lights.ghost = new THREE.PointLight(0xffe2b0, 0, 16); K.lights.ghost.position.set(-65.5, 2.4, 4); scene.add(K.lights.ghost);

    // sky
    var sky = K.sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 12), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: sunDir } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vP; uniform vec3 sun; void main(){ float h = clamp(vP.y, 0.0, 1.0); vec3 top = vec3(0.42, 0.60, 0.82); vec3 hor = vec3(0.93, 0.80, 0.60); vec3 c = mix(hor, top, pow(h, 0.55)); float s = max(dot(normalize(vP), normalize(sun)), 0.0); c += vec3(1.0, 0.75, 0.45) * pow(s, 14.0) * 0.32 + vec3(1.0, 0.95, 0.8) * pow(s, 700.0) * 1.2; gl_FragColor = vec4(c, 1.0); }'
    }));
    sky.renderOrder = -1; scene.add(sky);

    K.buildTerrain(scene);
    K.buildWorld();
    K.buildNpcs();
    K.buildWarden();
    K.Guide.init();
    K.HUD.init();
    K.buildInteractions();
    K.initInput(canvas);
    K.player.reset();
    onResize();
    window.addEventListener('resize', onResize);

    // UI wiring
    var rv = K.params.get('return');
    if (rv === 'audio' || rv === 'visual' || rv === 'both') {
      var inp = document.querySelector('input[name=rv][value=' + rv + ']'); if (inp) inp.checked = true;
    }
    K.qs('startBtn').onclick = startGame;
    K.qs('resumeBtn').onclick = function () { K.togglePause(false); };
    K.qs('notesBtn').onclick = function () { K.qs('notesText').value = K.Log.dump(); K.qs('pause').classList.remove('show'); K.qs('notesPanel').classList.add('show'); };
    K.qs('closeNotes').onclick = function () { K.qs('notesPanel').classList.remove('show'); K.qs('pause').classList.add('show'); };
    K.qs('copyBtn').onclick = function () {
      var ta = K.qs('notesText'); ta.select();
      try { navigator.clipboard.writeText(ta.value); } catch (e) { document.execCommand('copy'); }
      K.qs('copyBtn').textContent = 'Copied';
    };
    K.qs('restartBtn').onclick = function () { location.reload(); };
    if (K.params.get('guide') === '0') K.qs('guideChk').checked = false;
    if (K.params.get('autostart')) startGame();

    requestAnimationFrame(frame);
  }

  function startGame() {
    var sel = document.querySelector('input[name=rv]:checked');
    K.returnVariant = sel ? sel.value : 'audio';
    K.Guide.on = K.params.get('guide') === '0' ? false : K.qs('guideChk').checked;
    K.Log.reset(); K.Log.meta.returnVariant = K.returnVariant; K.Log.meta.guide = K.Guide.on ? 'on' : 'off';
    K.Audio.init();
    if (K.Audio.ctx && K.Audio.ctx.state === 'suspended') K.Audio.ctx.resume();
    K.started = true; K.paused = false;
    K.qs('start').classList.remove('show');
    K.lockPointer();
    K.Log.event('session_start');
  }

  K.lockPointer = function () {
    if (K.isTouch || !canvas.requestPointerLock) return;
    try { var r = canvas.requestPointerLock(); if (r && r.catch) r.catch(function () { }); } catch (e) { }
  };

  K.togglePause = function (force) {
    if (!K.started) return;
    var want = (typeof force === 'boolean') ? force : !K.paused;
    if (want === K.paused) return;
    K.paused = want;
    K.qs('pause').classList.toggle('show', want);
    K.qs('notesPanel').classList.remove('show');
    if (want && document.exitPointerLock) { try { document.exitPointerLock(); } catch (e) { } }
    if (!want) K.lockPointer();
    if (K.Audio.ctx) { want ? K.Audio.ctx.suspend() : K.Audio.ctx.resume(); }
  };

  function onResize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  function update(dt, now) {
    var P = K.player, S = K.S;
    K.Return.update(dt);
    P.update(dt);
    K.updateNpcs(dt, now);
    K.updateGameplay(dt, now, time);
    K.updateWarden(dt, now);
    K.Guide.update();
    K.updateWater(dt);
    K.updateHook(dt, time);

    // interior lighting: dim inside the facility until it is powered
    var inFac = (P.x > -69.8 && P.x < -54.3 && P.z > -3.8 && P.z < 11.8) ? 1 : 0;
    inside += (inFac - inside) * (1 - Math.pow(0.02, dt));
    var power = K.facilityPower;
    K.lights.hemi.intensity = K.lerp(0.85, 0.26 + 0.35 * power, inside);
    K.lights.dir.intensity = K.lerp(1.15, 0.05, inside);
    K.lights.interior.intensity = inside * (0.3 + 1.0 * power);
    if (K.panelFlicker) K.refs.panelMat.color.setRGB(Math.random() < 0.12 ? 0.3 : 0.1, Math.random() < 0.12 ? 0.9 : 0.14, Math.random() < 0.12 ? 0.8 : 0.15);

    // sun and shadow camera follow the player
    K.lights.dir.position.set(P.x + sunDir.x * 140, P.y + sunDir.y * 140, P.z + sunDir.z * 140);
    K.lights.dir.target.position.set(P.x, P.y, P.z);

    // audio levels
    var wn = 0;
    if (S.water && K.waterFront > -53) {
      var nx = K.clamp(P.x, -53.5, K.waterFront), nz = K.cz(nx);
      wn = K.clamp(1 - Math.hypot(P.x - nx, P.z - nz) / 30, 0, 1);
    }
    var wl = K.clamp(1 - K.dist(P.x, P.z, -8, 15) / 20, 0, 1);
    K.Audio.update(dt, { insideFactor: inside, waterNear: wn, wellNear: wl, wellOutput: S.wellOutput, muted: K.muteAmbient });
  }

  function frame() {
    requestAnimationFrame(frame);
    var now = performance.now();
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (K.started && !K.paused) { time += dt; update(dt, now); }
    K.updateCamera(camera, time);
    K.sky.position.copy(camera.position);
    K.HUD.update(camera);
    renderer.render(scene, camera);
  }

  // ---- debug helpers (open the browser console and type KESA.debug.help()) ----
  K.debug = {
    help: function () { console.log('KESA.debug: tp(x,z,yaw), giveKnowledge(), finishReturn(), giveParts(), fitAll(), engage(), skipWater(), state()'); },
    tp: function (x, z, yaw) { K.player.x = x; K.player.z = z; K.player.y = K.height(x, z); if (yaw !== undefined) K.player.yaw = yaw; },
    giveKnowledge: function () { K.S.knowledge = true; K.S.returnDone = true; },
    finishReturn: function () { K.Return.t = K.Return.total; },
    giveParts: function () { K.S.parts.valve = K.S.parts.seal = K.S.parts.coupling = true; K.S.valveSource = K.S.valveSource || 'ruin'; },
    state: function () { return JSON.parse(JSON.stringify(K.S)); },
    log: function () { return K.Log.dump(); }
  };

  window.addEventListener('load', init);
})(window.KESA);
