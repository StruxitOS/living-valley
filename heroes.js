/* Hero models: real rigged GLB characters that replace the procedural figure when they load.
   If a model cannot be loaded (file:// preview, missing file, old phone, GLTFLoader absent) the
   procedural figure simply stays. Two quality tiers: Full and Light (K.light). */
(function (K) {
  var THREE = window.THREE;
  var H = K.Heroes = {};
  // height in metres the model is scaled to; the file names are <id>_full.glb and _light.glb
  var HEROES = { tano: { height: 1.78 }, zuri: { height: 1.68 }, kensa: { height: 1.70 }, elder: { height: 1.64 }, vm1: { height: 1.72 }, vm2: { height: 1.78 }, vf1: { height: 1.60 }, vf2: { height: 1.66 }, lulu: { height: 1.62 }, naledi: { height: 1.68 }, aya: { height: 1.64 }, lerato: { height: 1.66 }, thandiwe: { height: 1.78 }, orion: { height: 1.86 }, bokang: { height: 1.76 }, katlego: { height: 1.75 }, azania: { height: 1.70 } };
  var cache = {};

  H.has = function (id) { return !!HEROES[id] && !!THREE.GLTFLoader && !K.noHeroes; };

  function load(id, cb, fail) {
    var tier = K.light ? 'light' : 'full';
    var key = id + tier;
    if (cache[key]) { if (cache[key].done) cb(cache[key].done); else cache[key].push(cb); return; }
    cache[key] = [cb];
    new THREE.GLTFLoader().load('' + id + '_' + tier + '.glb', function (gltf) {
      var l = cache[key]; cache[key] = { done: gltf }; l.forEach(function (f) { f(gltf); });
    }, undefined, function (err) { cache[key] = null; if (fail) fail(err); });
  }

  function prepare(gltf, id) {
    var model = gltf._use || gltf.scene, h = HEROES[id].height * (gltf._scale || 1);
    // measure the bind pose from the bones (a SkinnedMesh bounding box is unreliable)
    model.updateMatrixWorld(true);
    var minY = 1e9, maxY = -1e9, v = new THREE.Vector3();
    model.traverse(function (o) { if (o.isBone) { o.getWorldPosition(v); if (v.y < minY) minY = v.y; if (v.y > maxY) maxY = v.y; } });
    var span = maxY - minY; if (!(span > 0.2)) span = 1.6;
    // bone span (toe to head-joint) is about 93% of standing height for these rigs
    var s = h / (span / 0.93);
    var holder = new THREE.Group(); holder.add(model);
    model.scale.setScalar(s * model.scale.x);
    model.updateMatrixWorld(true);
    minY = 1e9; model.traverse(function (o) { if (o.isBone) { o.getWorldPosition(v); if (v.y < minY) minY = v.y; } });
    model.position.y -= minY - 0.02;                 // feet on the ground
    model.rotation.y = Math.PI;                       // glTF faces +z, the game faces -z
    var LIFT = K.skinLift || 1.38;
    model.traverse(function (o) {
      if (o.isMesh) {
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m, mi, arr) {
          if (m && /^Skin/.test(m.name || '') && !m.userData.lifted) {
            m = m.clone(); m.userData.lifted = true; m.color.multiplyScalar(LIFT);
            if (m.map) { m.emissive = new THREE.Color(0x553322); m.emissiveMap = m.map; m.emissiveIntensity = 0.5; }
            if (Array.isArray(o.material)) o.material[mi] = m; else o.material = m;
          }
        });
        o.castShadow = !K.light; o.frustumCulled = false;
        if (K.light) {
          var ms = Array.isArray(o.material) ? o.material : [o.material];
          o.material = ms.map(function (m) { var n = new THREE.MeshLambertMaterial({ map: m.map || null, color: m.color, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, skinning: false }); return n; });
          if (o.material.length === 1) o.material = o.material[0];
        } else {
          (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (m.metalness > 0.6) m.metalness = 0.6; m.envMapIntensity = 0.4; });
        }
      }
    });
    return holder;
  }

  // Attach to an NPC record (from npcs.js). Safe to call once; silently does nothing on failure.
  H.attach = function (n) {
    var id = n.id;
    if (!H.has(id)) return;
    load(id, function (gltf) {
      try {
        var g = n.group, u = g.userData;
        var clone = cache[id + (K.light ? 'light' : 'full')];
        var holder = prepare(gltf, id);
        g.add(holder);
        var mixer = new THREE.AnimationMixer(holder.children[0]), acts = {};
        gltf.animations.forEach(function (c) { var nm = c.name.toLowerCase(); var key = nm.indexOf('walk') >= 0 ? 'walk' : nm.indexOf('run') >= 0 ? 'run' : nm.indexOf('idle') >= 0 ? 'idle' : nm; acts[key] = mixer.clipAction(c); });
        if (!acts.idle) { K.Log && K.Log.event && K.Log.event('hero_no_idle_' + id); return; }
        acts.idle.play(); acts.idle.time = Math.random() * acts.idle.getClip().duration;
        u.glb = { mixer: mixer, acts: acts, cur: 'idle', last: performance.now(), holder: holder };
        if (u.body) u.body.visible = false;              // hide the procedural figure, keep the label
        if (n.label) n.label.position.y = HEROES[id].height + 0.55;
        n.hasModel = true;
      } catch (e) { console.warn('hero attach failed', id, e); }
    }, function (err) { console.warn('hero model not loaded (' + id + '): procedural figure kept'); });
  };

  // Rig-safe clone of a skinned model (three r149 has no SkeletonUtils in the classic build)
  function cloneSkinned(src) {
    var clone = src.clone(true), a = [], b = [];
    src.traverse(function (o) { if (o.isSkinnedMesh) a.push(o); });
    clone.traverse(function (o) { if (o.isSkinnedMesh) b.push(o); });
    clone.updateMatrixWorld(true);
    a.forEach(function (m, i) {
      var sk = m.skeleton, bones = sk.bones.map(function (bn) { return clone.getObjectByName(bn.name); });
      b[i].bind(new THREE.Skeleton(bones, sk.boneInverses), b[i].matrixWorld);
    });
    return clone;
  }

  // Villagers share a few models. Each one gets its own cloned rig and its own animation mixer.
  H.attachVillager = function (v, id, scale) {
    if (!H.has(id)) return;
    load(id, function (gltf) {
      try {
        var g = v.group, u = g.userData;
        var fake = { scene: null, animations: gltf.animations, _scale: scale || 1 };
        fake._use = cloneSkinned(gltf.scene);
        var holder = prepare(fake, id);
        g.add(holder);
        var mixer = new THREE.AnimationMixer(holder.children[0]), acts = {};
        gltf.animations.forEach(function (c) { var nm = c.name.toLowerCase(); var key = nm.indexOf('walk') >= 0 ? 'walk' : nm.indexOf('run') >= 0 ? 'run' : nm.indexOf('idle') >= 0 ? 'idle' : nm; acts[key] = mixer.clipAction(c); });
        if (!acts.idle) return;
        acts.idle.play(); acts.idle.time = Math.random() * acts.idle.getClip().duration;
        u.glb = { mixer: mixer, acts: acts, cur: 'idle', last: performance.now(), holder: holder };
        if (u.body) u.body.visible = false;
        v.hasModel = true; v.modelId = id;
      } catch (e) { console.warn('villager attach failed', id, e); }
    }, function () { });
  };

  // The player's own body, shown only in third person. Uses the chosen character's model (Kensa or Zuri).
  var PM = null;
  H.playerModel = function (id) {
    if (PM && PM.id === id) { PM.group.visible = true; return; }
    if (PM) { K.scene.remove(PM.group); PM = null; }
    if (!H.has(id)) return;
    var mine = { id: id, group: new THREE.Group(), ready: false, cur: 'idle', last: performance.now() }; PM = mine; K.scene.add(mine.group);
    load(id, function (gltf) {
      try {
        var fake = { scene: null, animations: gltf.animations, _scale: 1 }; fake._use = cloneSkinned(gltf.scene);
        var holder = prepare(fake, id); mine.group.add(holder);
        var mixer = new THREE.AnimationMixer(holder.children[0]), acts = {};
        gltf.animations.forEach(function (c) { var nm = c.name.toLowerCase(); var key = nm.indexOf('walk') >= 0 ? 'walk' : nm.indexOf('run') >= 0 ? 'run' : nm.indexOf('idle') >= 0 ? 'idle' : nm; acts[key] = mixer.clipAction(c); });
        if (acts.idle) acts.idle.play(); mine.mixer = mixer; mine.acts = acts; mine.ready = true;
      } catch (e) { console.warn('player model failed', e); }
    }, function () { });
  };
  H.hidePlayerModel = function () { if (PM) PM.group.visible = false; };
  H.updatePlayerModel = function (P) {
    if (!PM) return; PM.group.visible = true;
    PM.group.position.set(P.x, P.y, P.z); PM.group.rotation.y = P.yaw;
    if (!PM.ready) return;
    var now = performance.now(), dt = Math.min(0.1, (now - PM.last) / 1000); PM.last = now;
    var want = P.moving ? 'walk' : 'idle';
    if (want !== PM.cur && PM.acts[want]) { var a = PM.acts[want], b = PM.acts[PM.cur]; a.reset().play(); if (b) a.crossFadeFrom(b, 0.25, false); PM.cur = want; }
    PM.mixer.update(dt);
  };

  // Called from npcs.js every frame. Returns true when a model handled the animation.
  H.tick = function (o, now) {
    var u = o.group.userData, G = u.glb; if (!G) return false;
    var dt = Math.min(0.1, (now - G.last) / 1000); G.last = now;
    var want = o.moving ? 'walk' : 'idle';
    if (want !== G.cur && G.acts[want]) {
      var a = G.acts[want], b = G.acts[G.cur];
      a.reset().play(); if (b) a.crossFadeFrom(b, 0.25, false); G.cur = want;
    }
    G.mixer.update(dt);
    return true;
  };
})(window.KESA);
