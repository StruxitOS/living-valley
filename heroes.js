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
      b[i].bind(new THREE.Skeleton(bones, sk.boneInverses), m.bindMatrix);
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

  // Ashen raiders: villager bodies in charcoal wraps with an ash-clay mask, carrying a weapon. The same model is cloned for each raider.
  var RAIDER_LOOK = { raider: { id: 'vm2', sc: 0.98, wpn: 'knife' }, soldier: { id: 'vm1', sc: 1.08, wpn: 'sword' }, marksman: { id: 'vf2', sc: 1.0, wpn: 'gun' } };
  function weaponMesh(kind, inv) {
    var g = new THREE.Group(), steel = new THREE.MeshLambertMaterial({ color: 0x8c9296 }), dark = new THREE.MeshLambertMaterial({ color: 0x2c2624 }), glowM = new THREE.MeshBasicMaterial({ color: 0x6fe0ff });
    function part(geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; }
    if (kind === 'knife') { part(new THREE.BoxGeometry(0.035, 0.24, 0.012), steel, 0, 0.2, 0); part(new THREE.BoxGeometry(0.03, 0.1, 0.03), dark, 0, 0.03, 0); }
    else if (kind === 'sword') { part(new THREE.BoxGeometry(0.05, 0.85, 0.014), steel, 0, 0.5, 0); part(new THREE.BoxGeometry(0.22, 0.04, 0.04), dark, 0, 0.08, 0); part(new THREE.BoxGeometry(0.035, 0.16, 0.035), dark, 0, -0.02, 0); }
    else { part(new THREE.BoxGeometry(0.07, 0.1, 0.42), dark, 0, 0.12, 0.12); part(new THREE.BoxGeometry(0.04, 0.04, 0.3), steel, 0, 0.14, 0.4); part(new THREE.SphereGeometry(0.03, 6, 5), glowM, 0, 0.14, 0.56); part(new THREE.BoxGeometry(0.05, 0.14, 0.05), dark, 0, 0.02, 0.02); }
    return g;
  }
  H.weaponMesh = weaponMesh;
  H.buildRaider = function (type) {
    var look = RAIDER_LOOK[type], grp = new THREE.Group(), cloths = [];
    var proxy = { color: { setHex: function (hx) { cloths.forEach(function (m) { m.color.setHex(hx); }); } } };
    grp.userData = { lift: 0, mat: proxy, base: 0x3a3634, cloths: cloths, moving: false };
    if (!H.has(look.id)) return grp;
    load(look.id, function (gltf) {
      try {
        var fake = { scene: null, animations: gltf.animations, _scale: look.sc }; fake._use = cloneSkinned(gltf.scene);
        var holder = prepare(fake, look.id), root = holder.children[0]; grp.add(holder);
        var head = null, hand = null;
        root.traverse(function (o) {
          if (o.isBone && o.name === 'Head') head = o; if (o.isBone && o.name === 'RightHand') hand = o;
          if (o.isMesh) { var ms = Array.isArray(o.material) ? o.material : [o.material];
            ms.forEach(function (m, i) { if (m && /_(A|B|C|S|sash|trim|lea|boot)$/.test(m.name || '')) { var c = m.clone(); c.color = new THREE.Color(0x3a3634); c.map = null; c.emissiveMap = null; if (c.emissive) c.emissive.setHex(0x000000); if (/_(trim|sash)$/.test(m.name)) c.color.setHex(0x23201e); cloths.push(c); if (Array.isArray(o.material)) o.material[i] = c; else o.material = c; } }); }
        });
        holder.updateMatrixWorld(true);
        // Attach props to a bone using the bind pose: offsets are given in the group's own frame (x right, y up, z back), so the bone's own axes do not matter.
        var tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3();
        function onBone(bone, mesh, wx, wy, wz, ry) {
          var sc = new THREE.Vector3(); bone.getWorldScale(sc); var k = 1 / (sc.x || 1);
          bone.getWorldPosition(tmpV); var at = tmpV.clone().add(new THREE.Vector3(wx, wy, wz)); bone.worldToLocal(at);
          bone.getWorldQuaternion(tmpQ); mesh.quaternion.copy(tmpQ.invert()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)));
          mesh.scale.setScalar(k); mesh.position.copy(at); bone.add(mesh);
        }
        if (head) {
          var mask = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshLambertMaterial({ color: 0xcfc9bc }));
          mask.scale.set(1, 1.15, 0.9); onBone(head, mask, 0, 0.1, -0.02, Math.PI);
          var slit = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.018, 0.02), new THREE.MeshBasicMaterial({ color: 0x14100e })); onBone(head, slit, 0, 0.14, -0.14, Math.PI);
          var band = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.02, 6, 16), new THREE.MeshLambertMaterial({ color: 0x3a3430 })); onBone(head, band, 0, 0.2, 0, 0); band.rotateX(Math.PI / 2);
        }
        if (hand) { var wm = weaponMesh(look.wpn); var wrap = new THREE.Group(); wrap.add(wm); wm.rotation.set(-Math.PI / 2, 0, 0); onBone(hand, wrap, 0, 0, 0, 0); grp.userData.wpn = wrap; }
        var mixer = new THREE.AnimationMixer(root), acts = {};
        gltf.animations.forEach(function (c) { var nm = c.name.toLowerCase(); var key = nm.indexOf('walk') >= 0 ? 'walk' : nm.indexOf('run') >= 0 ? 'run' : nm.indexOf('idle') >= 0 ? 'idle' : nm; acts[key] = mixer.clipAction(c); });
        if (acts.idle) { acts.idle.play(); acts.idle.time = Math.random() * acts.idle.getClip().duration; }
        grp.userData.glb = { mixer: mixer, acts: acts, cur: 'idle', last: performance.now(), holder: holder };
      } catch (e) { console.warn('raider build failed', e); }
    }, function () { });
    return grp;
  };
  H.tickRaider = function (g, moving) {
    var G = g.userData.glb; if (!G) return; var now = performance.now(), dt = Math.min(0.1, (now - G.last) / 1000); G.last = now;
    var want = moving ? 'walk' : 'idle';
    if (want !== G.cur && G.acts[want]) { var a = G.acts[want], b = G.acts[G.cur]; a.reset().play(); if (b) a.crossFadeFrom(b, 0.25, false); G.cur = want; }
    G.mixer.update(dt);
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
