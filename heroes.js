/* Hero models: real rigged GLB characters that replace the procedural figure when they load.
   If a model cannot be loaded (file:// preview, missing file, old phone, GLTFLoader absent) the
   procedural figure simply stays. Two quality tiers: Full and Light (K.light). */
(function (K) {
  var THREE = window.THREE;
  var H = K.Heroes = {};
  // height in metres the model is scaled to; the file names are <id>_full.glb and _light.glb
  var HEROES = { tano: { height: 1.78 }, zuri: { height: 1.68 }, kensa: { height: 1.70 }, lulu: { height: 1.62 }, naledi: { height: 1.68 }, aya: { height: 1.64 }, lerato: { height: 1.66 }, thandiwe: { height: 1.78 }, orion: { height: 1.86 }, bokang: { height: 1.76 }, katlego: { height: 1.75 }, azania: { height: 1.70 } };
  var cache = {};

  H.has = function (id) { return !!HEROES[id] && !!THREE.GLTFLoader && !K.noHeroes; };

  function load(id, cb, fail) {
    var tier = K.light ? 'light' : 'full';
    var key = id + tier;
    if (cache[key]) { cache[key].push(cb); return; }
    cache[key] = [cb];
    new THREE.GLTFLoader().load('' + id + '_' + tier + '.glb', function (gltf) {
      var l = cache[key]; cache[key] = { done: gltf }; l.forEach(function (f) { f(gltf); });
    }, undefined, function (err) { cache[key] = null; if (fail) fail(err); });
  }

  function prepare(gltf, id) {
    var model = gltf.scene, h = HEROES[id].height;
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
    model.traverse(function (o) {
      if (o.isMesh) {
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
