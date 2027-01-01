/* Boot, lighting, sky, the main loop, pause menu, and a small debug API for testing. */
(function (K) {
  var THREE = window.THREE;
  K.DATA = window.KESA_DATA;
  K.started = false; K.paused = false;
  K.returnVariant = 'audio';
  K.muteAmbient = false; K.panelFlicker = false; K.facilityGhost = 0;

  var renderer, scene, camera, canvas, sunDir;
  var inside = 0, time = 0, last = performance.now(), cullT = 0;

  function init() {
    canvas = K.qs('game');
    // graphics quality: auto picks Light on weak phones (little memory or few cores)
    var qs = null; try { qs = localStorage.getItem('kesa_quality'); } catch (e) { }
    K.quality = K.params.get('q') || qs || 'auto';
    K.light = K.quality === 'light' || (K.quality === 'auto' && K.isTouch && ((navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)));
    if (K.isTouch) document.body.classList.add('touch');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !K.isTouch });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, K.light ? 1 : K.isTouch ? 1.5 : 2));
    var strong = !K.isTouch || (!K.light && (navigator.deviceMemory || 0) >= 6);
    var useShadows = K.params.get('shadows') ? K.params.get('shadows') !== '0' : strong;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = useShadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap; K.renderer = renderer;

    scene = K.scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xe3c9a0, K.light ? 50 : 60, K.light ? 300 : 420);
    camera = K.camera = new THREE.PerspectiveCamera(72, 1, 0.1, 3200);

    sunDir = K.sunDir;
    K.lights = {};
    K.lights.hemi = new THREE.HemisphereLight(0xffe9c8, 0x7a6448, 0.85);
    scene.add(K.lights.hemi);
    K.lights.dir = new THREE.DirectionalLight(0xffdfb0, 1.15);
    K.lights.dir.castShadow = useShadows;
    var sc = K.lights.dir.shadow.camera; sc.left = -55; sc.right = 55; sc.top = 55; sc.bottom = -55; sc.near = 1; sc.far = 320;
    K.lights.dir.shadow.mapSize.set(K.isTouch ? 1024 : 2048, K.isTouch ? 1024 : 2048); K.lights.dir.shadow.bias = -0.0008;
    scene.add(K.lights.dir); scene.add(K.lights.dir.target);
    K.lights.interior = new THREE.PointLight(0xffd9a8, 0, 24); K.lights.interior.position.set(-62, 4.2, 4); scene.add(K.lights.interior);
    K.lights.ghost = new THREE.PointLight(0xffe2b0, 0, 16); K.lights.ghost.position.set(-65.5, 2.4, 4); scene.add(K.lights.ghost);

    K.Sky.init(scene, useShadows);

    K.buildTerrain(scene);
    K.buildWorld();
    K.buildNpcs();
    K.buildEnvironment();
    K.buildWarden();
    K.Guide.init();
    K.HUD.init();
    K.Stats.init(); K.QTE.init(); K.Inventory.init(); K.Map.init(); K.Economy.init(); K.Wraiths.init(); K.Tips.init();
    K.buildInteractions();
    K.buildMissionWorld();
    K.buildEconomy();
    K.initInput(canvas);
    K.player.reset();
    onResize();
    window.addEventListener('resize', onResize);

    // UI wiring
    var rv = K.params.get('return');
    if (rv === 'audio' || rv === 'visual' || rv === 'both') {
      var inp = document.querySelector('input[name=rv][value=' + rv + ']'); if (inp) inp.checked = true;
    }
    // ---- title -> name -> start ----
    var stepEls = ['stepTitle', 'stepName', 'stepChar', 'stepGo'];
    function showStep(id) { stepEls.forEach(function (s) { K.qs(s).classList.toggle('show', s === id); }); }
    document.body.classList.add('preStart'); var skyT0 = K.Sky.t; K.titleMode = true; K.Sky.hold = true; K.Sky.t = 0.735;      // golden dusk behind the title
    var drumsTimer = null;
    K.qs('tapBtn').onclick = function () {
      K.Audio.init(); if (K.Audio.ctx && K.Audio.ctx.state === 'suspended') K.Audio.ctx.resume();
      K.Audio.drums(7.5); showStep('stepName'); renderChips();
      setTimeout(function () { try { K.qs('nameInput').focus(); } catch (e) { } }, 300);
    };
    K.qs('skipBtn').onclick = function () { showStep('stepName'); };
    function renderChips() {
      var box = K.qs('nameChips'); box.innerHTML = '';
      K.Save.profiles().slice(0, 6).forEach(function (p) {
        var b = document.createElement('button'); b.textContent = p.name;
        b.onclick = function () { K.qs('nameInput').value = p.name; goName(); }; box.appendChild(b);
      });
    }
    function goName() {
      var nm = K.Save.cleanName(K.qs('nameInput').value);
      if (nm.length < 2) { K.qs('nameMsg').textContent = 'Please enter a name of at least 2 letters or numbers.'; return; }
      K.qs('nameMsg').textContent = ''; K.Save.setProfile(nm);
      K.qs('welcomeName').textContent = 'Welcome, ' + K.Save.displayName;
      var sv = K.Save.peek();
      if (sv) { K.qs('contBtn').style.display = 'block'; K.qs('contInfo').textContent = 'Saved game found: ' + K.Save.summary(sv); K.qs('startBtn').className = 'bigBtn secondary'; K.qs('startBtn').textContent = 'New game'; }
      else { K.qs('contBtn').style.display = 'none'; K.qs('contInfo').textContent = 'New player. Your progress will save under this name on this phone.'; K.qs('startBtn').className = 'bigBtn'; K.qs('startBtn').textContent = 'Start'; }
      showStep('stepGo');
    }
    K.qs('nameGo').onclick = goName;
    K.qs('nameInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') goName(); e.stopPropagation(); });
    K.qs('nameInput').addEventListener('keyup', function (e) { e.stopPropagation(); });
    K.qs('backName').onclick = function () { showStep('stepName'); renderChips(); };
    var CHARS = [
      ['kensa', 'Kensa', 'Architect, 22', 'Returns to Kesa\u2019s Hollow to bring the old water system back to life.', 'Rebuilds old systems. Sees how they were meant to work.', 'Bring clean, safe water to every home.', true],
      ['zuri', 'Zuri', 'Energy Keeper, 23', 'Turns scrap into power.', 'Builds generators and wiring from salvage.', 'Light the valley.', true],
      ['tano', 'Tano', 'Hydrologist, 21', 'Reads rivers and rain.', 'Reads water, weather and the land.', 'Map the river and keep it flowing.', true],
      ['lulu', 'Lulu', 'Mathematician, 20', 'Measures, maps and plans.', 'Measures anything. Spots patterns and flaws.', 'Plan the roads and the village layouts.', true],
      ['naledi', 'Naledi', 'Life Keeper, 24', 'Grows food and keeps the seeds.', 'Grows food in poor soil.', 'Feed every village.', true],
      ['orion', 'Orion', 'Healer, 25', 'Treats the sick and teaches what keeps people well.', 'Heals wounds and illness.', 'Open the clinic and stop the sickness.', true],
      ['aya', 'Aya', 'Rememberer, 21', 'Keeps the valley\u2019s records.', 'Remembers and reads the old records.', 'Recover what the old world knew.', true],
      ['bokang', 'Bokang', 'Maker, 24', 'Forges tools and shields.', 'Forges tools, shields and weapons.', 'Arm the valley and rebuild its tools.', true],
      ['lerato', 'Lerato', 'Navigator, 19', 'Finds the roads between villages.', 'Finds routes and reads the weather.', 'Open the roads to the five villages.', true],
      ['katlego', 'Katlego', 'Connector, 22', 'Links the villages by signal and trade.', 'Links people and trade by signal.', 'Connect the villages and restart the stalls.', true],
      ['thandiwe', 'Thandiwe', 'Strategist, 24', 'Plans for the whole valley.', 'Plans supplies and defence.', 'Organise the valley against the raids.', true],
      ['azania', 'Azania', 'Unifier, 23', 'Brings villages together.', 'Brings people to agreement.', 'Unite the six villages.', true]
    ];
    function renderChars() {
      var box = K.qs('charGrid'); box.innerHTML = '';
      CHARS.forEach(function (c) {
        var d = document.createElement('button'); d.className = 'charCard' + (c[6] ? '' : ' locked'); d.type = 'button';
        d.innerHTML = '<img class="pic" alt="" src="portrait_' + c[0] + '.jpg"><div class="txt"><b>' + c[1] + '</b><span class="role">' + c[2] + '</span><span class="desc">' + c[3] + '</span>' +
          '<span class="pw"><em>Power</em> ' + c[4] + '</span><span class="pw"><em>Goal</em> ' + c[5] + '</span><span class="pw"><em>Perk</em> ' + (K.Villages.PERK_TEXT[c[0]] || '') + '</span>' + (c[6] ? '<span class="tag">Play</span>' : '<span class="tag soon">Coming soon</span>') + '</div>';
        if (c[6]) d.onclick = function () { K.chosenCharacter = c[0]; startGame(false); };
        box.appendChild(d);
      });
    }
    K.qs('startBtn').onclick = function () {
      if (K.Save.peek() && !confirm('Start a new game as ' + K.Save.displayName + '? Your saved progress under this name will be replaced the next time the game saves.')) return;
      renderChars(); showStep('stepChar');
    };
    K.qs('backGo').onclick = function () { showStep('stepGo'); };
    K.qs('contBtn').onclick = function () { startGame(true); };
    if (K.params.get('fresh')) K.Save.clear();
    K.initialSkyT = skyT0;
    K.qs('unstickBtn').onclick = function () { K.togglePause(false); if (!K.unstick()) { K.player.x = 0; K.player.z = 10; K.player.y = K.height(0, 10); } };
    var qb = K.qs('qualBtn'); if (qb) { qb.textContent = 'Graphics: ' + ({ auto: 'Auto (' + (K.light ? 'Light' : 'Full') + ')', full: 'Full', light: 'Light' }[K.quality] || 'Auto');
      qb.onclick = function () { var nx = { auto: 'light', light: 'full', full: 'auto' }[K.quality] || 'auto'; try { localStorage.setItem('kesa_quality', nx); } catch (e) { } K.Save.save(true); location.search = '?'; }; }
    var fb = K.qs('fovBtn');
    if (fb) { var FN = { normal: 'Normal', wide: 'Wide', ultra: 'Extra wide' }; fb.textContent = 'View width: ' + (FN[K.fovName] || 'Wide');
      fb.onclick = function () { var nx = { normal: 'wide', wide: 'ultra', ultra: 'normal' }[K.fovName] || 'wide'; try { localStorage.setItem('kesa_fov', nx); } catch (e) { } K.applyFov(); fb.textContent = 'View width: ' + FN[nx]; }; }
    var vb = K.qs('btnView'); if (vb) vb.addEventListener('touchstart', function (e) { K.touchMode = true; K.toggleView(); e.preventDefault(); e.stopPropagation(); }, { passive: false });
    window.addEventListener('keydown', function (e) { if (e.key.toLowerCase() === 'v' && !e.repeat && K.started && !K.paused && !K.invOpen && !K.Dialog.active) K.toggleView(); });
    K.qs('saveBtn').onclick = function () { K.Save.save(false); };
    K.qs('exportBtn').onclick = function () {
      K.qs('notesText').value = K.Save.exportCode(); K.qs('pause').classList.remove('show'); K.qs('notesPanel').classList.add('show');
      K.qs('notesText').select();
    };
    K.qs('importBtn').onclick = function () {
      var c = prompt('Paste a save code here:'); if (!c) return;
      if (K.Save.importCode(c)) { alert('Save code accepted. The game will reload and offer Continue.'); location.reload(); }
      else alert('That code could not be read. Make sure you copied all of it.');
    };
    K.qs('btnJump').addEventListener('touchstart', function (e) { K.touchMode = true; K.player.jumpReq = true; e.preventDefault(); e.stopPropagation(); }, { passive: false });
    K.qs('btnBag').addEventListener('touchstart', function (e) { K.touchMode = true; K.Inventory.toggle(); e.preventDefault(); e.stopPropagation(); }, { passive: false });
    document.addEventListener('visibilitychange', function () { if (document.hidden) K.Save.save(true); });
    window.addEventListener('pagehide', function () { K.Save.save(true); });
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
    if (K.params.get('autostart')) startGame(K.params.get('autostart') === 'continue');

    requestAnimationFrame(frame);
  }

  K.showError = function (msg) {
    var b = document.getElementById('errBox');
    if (!b) { b = document.createElement('div'); b.id = 'errBox'; b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99;background:#7a1f1f;color:#fff;padding:8px 12px;border-radius:8px;font:13px/1.4 monospace;max-height:30vh;overflow:auto'; document.body.appendChild(b); }
    b.textContent = 'Error (send a screenshot of this): ' + msg;
  };
  window.addEventListener('error', function (e) { K.showError((e.message || 'error') + ' @ ' + String(e.filename || '').split('/').pop() + ':' + e.lineno); });

  function startGame(cont) {
    var sel = document.querySelector('input[name=rv]:checked');
    K.returnVariant = sel ? sel.value : 'audio';
    K.Guide.on = K.params.get('guide') === '0' ? false : K.qs('guideChk').checked;
    K.Log.reset(); K.Log.meta.returnVariant = K.returnVariant; K.Log.meta.guide = K.Guide.on ? 'on' : 'off'; K.Log.meta.player = K.Save.displayName || 'unnamed';
    K.Audio.init();
    document.body.classList.remove('preStart'); K.titleMode = false; K.Sky.hold = false; if (K.initialSkyT !== undefined) K.Sky.t = K.initialSkyT;
    var snap = cont ? K.Save.peek() : null;
    if (!cont) { K.Save.clear(); K.S.character = K.chosenCharacter || K.params.get('char') || 'kensa'; if (!/^(kensa|zuri|tano|lulu|naledi|orion|aya|bokang|lerato|katlego|thandiwe|azania)$/.test(K.S.character)) K.S.character = 'kensa'; }
    if (snap) { try { K.Save.apply(snap); } catch (err) { K.Save.clear(); K.S = K.S; K.showError('Saved game could not be loaded (' + err.message + '). Starting fresh.'); location.search = '?fresh=1'; return; } }
    if (K.Audio.ctx && K.Audio.ctx.state === 'suspended') K.Audio.ctx.resume();
    K.started = true; K.paused = false;
    K.qs('start').classList.remove('show');
    if (K.Zuri) K.Zuri.applyCharacter();
    if (K.Villages) K.Villages.applyCharacter();
    if (K.S.character === 'zuri' && !snap) setTimeout(function () { K.HUD.toast('You are Zuri. The valley has water plans, but no power. Start with the batteries in the east ruin.', 6500); }, 900);
    K.lockPointer();
    K.Log.event('session_start', snap ? 'continued' : 'new');
    K.Stats.paint(); K.Inventory.checkSide(); K.Guide.update();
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
    var fv = { normal: 72, wide: 86, ultra: 100 }, cur = 'wide'; try { cur = localStorage.getItem('kesa_fov') || 'wide'; } catch (e) { }
    if (!fv[cur]) cur = 'wide'; K.fovName = cur;
    camera.fov = fv[cur] * (w < h ? 0.92 : 1);             // a little narrower in portrait so the edges do not stretch
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  K.applyFov = onResize;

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
    K.Stats.update(dt);
    K.Env.update(dt, now);
    K.Economy.update(dt);
    K.Wraiths.update(dt);
    K.Tips.update(dt);
    cullT -= dt; if (cullT <= 0) { cullT = 0.3; var cd = K.light ? 42 : 95, px = K.player.x, pz = K.player.z;
      Object.keys(K.npcs).forEach(function (id) { var g = K.npcs[id].group; g.visible = K.S.character !== id && K.dist(g.position.x, g.position.z, px, pz) < cd; });
      (K.villagers || []).forEach(function (v) { if (v.group) v.group.visible = K.dist(v.x, v.z, px, pz) < cd; }); }
    K.QTE.update(dt);
    K.Sky.update(dt, camera);
    K.updateTimeOfDay(dt, now);

    // interior lighting: dim inside the facility until it is powered
    var inFac = (P.x > -69.8 && P.x < -54.3 && P.z > -3.8 && P.z < 11.8) ? 1 : 0;
    inside += (inFac - inside) * (1 - Math.pow(0.02, dt));
    var power = K.facilityPower;
    K.lights.hemi.intensity = K.lerp(K.Sky.hemiI, 0.26 + 0.35 * power, inside);
    K.lights.dir.intensity = K.lerp(K.Sky.dirI, 0.05, inside);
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
    K.Audio.update(dt, { insideFactor: inside, night: K.Sky.night, rain: K.Sky.rain, wind: K.Sky.windBoost(), waterNear: wn, wellNear: wl, wellOutput: S.wellOutput, muted: K.muteAmbient });
  }

  var autoT = 0, sideT = 0;
  K.updateTimeOfDay = function (dt) {
    autoT += dt; sideT += dt;
    if (autoT > 30) { autoT = 0; if (!K.S.busy && !K.Stats.down) K.Save.save(true); }
    if (sideT > 2) { sideT = 0; K.Inventory.checkSide(); }
  };

  // slow cinematic drift around the settlement while the title is up
  function titleCam(now) {
    var t = now * 0.00007, cx = 6, cz = -4, r = 58 + 10 * Math.sin(t * 1.7), a = -1.9 + Math.sin(t) * 0.9 + t * 0.15;
    var x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.75, y = K.height(x, z) + 9 + 3 * Math.sin(t * 2.3);
    camera.position.set(x, y, z); camera.up.set(0, 1, 0); camera.lookAt(cx - 6, K.height(cx, cz) + 4.5, cz);
    K.lights.dir.position.set(x + K.sunDir.x * 140, y + K.sunDir.y * 140, z + K.sunDir.z * 140); K.lights.dir.target.position.set(cx, 0, cz);
  }
  function frame() {
    requestAnimationFrame(frame);
    var now = performance.now();
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (K.started && !K.paused && !K.invOpen) { time += dt; update(dt, now); }
    K.updateCamera(camera, time);
    if (K.titleMode && !K.started) titleCam(now);
    if (!K.started || K.paused || K.invOpen) K.Sky.update(0, camera);
    K.HUD.update(camera);
    renderer.render(scene, camera);
    if (fpsEl) { fpsN++; fpsT += dt; if (fpsT >= 1) { var ri = renderer.info.render; fpsEl.textContent = Math.round(fpsN / fpsT) + ' fps \u00B7 ' + ri.calls + ' draws \u00B7 ' + Math.round(ri.triangles / 1000) + 'k tris \u00B7 ' + (K.light ? 'Light' : 'Full') + (renderer.shadowMap.enabled ? ' \u00B7 shadows' : '') + ' \u00B7 ' + renderer.domElement.width + 'x' + renderer.domElement.height; fpsN = 0; fpsT = 0; } }
  }
  var fpsEl = null, fpsN = 0, fpsT = 0;
  if (new URLSearchParams(location.search).get('fps')) { fpsEl = document.createElement('div'); fpsEl.style.cssText = 'position:fixed;left:50%;bottom:4px;transform:translateX(-50%);z-index:20;font:11px monospace;background:rgba(0,0,0,.6);color:#9fe;padding:2px 8px;border-radius:6px;pointer-events:none'; document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(fpsEl); }); }

  // ---- debug helpers (open the browser console and type KESA.debug.help()) ----
  K.debug = {
    help: function () { console.log('KESA.debug: tp(x,z,yaw), giveKnowledge(), finishReturn(), giveParts(), fitAll(), engage(), skipWater(), state()'); },
    tp: function (x, z, yaw) { K.player.x = x; K.player.z = z; K.player.y = K.height(x, z); if (yaw !== undefined) K.player.yaw = yaw; },
    giveKnowledge: function () { K.S.knowledge = true; K.S.returnDone = true; },
    finishReturn: function () { K.Return.t = K.Return.total; },
    giveParts: function () { K.S.parts.valve = K.S.parts.seal = K.S.parts.coupling = true; K.S.valveSource = K.S.valveSource || 'ruin'; },
    stats: function () { return K.Stats; }, sky: function () { return K.Sky; },
    giveMats: function () { ['charcoal', 'sand', 'gravel', 'cloth'].forEach(function (k) { K.S.inv[k] = 1; }); },
    xp: function (n) { K.Stats.award(n); },
    time: function (t) { K.Sky.t = t; }, weather: function (w) { K.Sky.setWeather(w); },
    state: function () { return JSON.parse(JSON.stringify(K.S)); },
    log: function () { return K.Log.dump(); }
  };

  window.addEventListener('load', init);
})(window.KESA);
