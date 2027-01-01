/* Sky: day and night cycle, stars and moon, clouds, and weather (clear, cloudy, overcast, rain, dust storm).
   One game day lasts K.Sky.dayLen seconds of play. t: 0 midnight, 0.25 sunrise, 0.5 noon, 0.75 sunset.
   It drives the sun, moon, ambient light, fog and the sky colour. Night is dark but readable. */
(function (K) {
  var THREE = window.THREE;
  var Sk = K.Sky = {
    t: 0.30, day: 1, dayLen: 840, weather: 'clear', wTimer: 100,
    cover: 0.12, rain: 0, dust: 0, night: 0, dusk: 0, dayW: 1, elev: 0.5,
    hemiI: 0.85, dirI: 1.15, tC: { cover: 0.12, rain: 0, dust: 0 }, hold: false
  };
  K.sunDir = new THREE.Vector3(0.2, 0.9, 0.35).normalize();
  var moonDir = new THREE.Vector3(-0.2, -0.9, -0.35);
  var skyMat, stars, moon, cloudGroup, clouds = [], rainLines, rainPos, windX = 1.0;
  var COLORS = {
    dayTop: [0.20, 0.34, 0.64], dayHor: [0.90, 0.68, 0.48],
    duskTop: [0.22, 0.24, 0.52], duskHor: [0.96, 0.44, 0.24],
    nightTop: [0.04, 0.06, 0.16], nightHor: [0.10, 0.13, 0.26]
  };
  function mix3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function sm(a, b, x) { var t = K.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  Sk.init = function (scene, useShadows) {
    skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { sun: { value: K.sunDir }, top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: 1.0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vP; uniform vec3 sun; uniform vec3 top; uniform vec3 hor; uniform float glow;' +
        'void main(){ float h = clamp(vP.y, 0.0, 1.0); vec3 c = mix(hor, top, pow(h, 0.55));' +
        'float s = max(dot(normalize(vP), normalize(sun)), 0.0);' +
        'c += glow * (vec3(1.0, 0.75, 0.45) * pow(s, 14.0) * 0.32 + vec3(1.0, 0.95, 0.8) * pow(s, 700.0) * 1.2);' +
        'gl_FragColor = vec4(c, 1.0); }'
    });
    var dome = K.sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 12), skyMat);
    dome.renderOrder = -3; scene.add(dome);

    // stars
    var n = 900, pos = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) {
      var u = Math.random(), v = Math.random() * 0.95 + 0.05, a = u * Math.PI * 2, r = Math.sqrt(1 - v * v);
      pos[i * 3] = Math.cos(a) * r * 1400; pos[i * 3 + 1] = v * 1400; pos[i * 3 + 2] = Math.sin(a) * r * 1400;
    }
    var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    stars.renderOrder = -2; scene.add(stars);

    // moon
    moon = new THREE.Mesh(new THREE.CircleGeometry(40, 24), new THREE.MeshBasicMaterial({ color: 0xe8efff, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    moon.renderOrder = -2; scene.add(moon);

    // lights owned by the sky
    K.lights.moon = new THREE.DirectionalLight(0x7f95d8, 0);
    scene.add(K.lights.moon); scene.add(K.lights.moon.target);

    // clouds: a ring of soft puffs that gather or disperse with the weather
    cloudGroup = new THREE.Group(); scene.add(cloudGroup);
    var cm = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, fog: false, depthWrite: false });
    var geo = new THREE.SphereGeometry(1, 8, 6);
    for (var c = 0; c < 22; c++) {
      var g = new THREE.Group(), puffs = 5 + Math.floor(Math.random() * 4);
      for (var p = 0; p < puffs; p++) {
        var m = new THREE.Mesh(geo, cm);
        m.position.set((p - puffs / 2) * 22 + (Math.random() - 0.5) * 12, (Math.random() - 0.3) * 8, (Math.random() - 0.5) * 22);
        var s = 18 + Math.random() * 20; m.scale.set(s * 1.3, s * 0.55, s);
        g.add(m);
      }
      var ang = Math.random() * 6.28, rad = 250 + Math.random() * 900;
      g.position.set(Math.cos(ang) * rad, 170 + Math.random() * 90, Math.sin(ang) * rad);
      g.userData = { s: 0, order: c / 22, mat: cm };
      cloudGroup.add(g); clouds.push(g);
    }
    Sk.cloudMat = cm;

    // rain streaks around the camera
    var rn = 900; rainPos = new Float32Array(rn * 6);
    for (var r = 0; r < rn; r++) {
      var x = (Math.random() - 0.5) * 36, y = Math.random() * 22, z = (Math.random() - 0.5) * 36;
      rainPos[r * 6] = x; rainPos[r * 6 + 1] = y; rainPos[r * 6 + 2] = z; rainPos[r * 6 + 3] = x; rainPos[r * 6 + 4] = y - 0.7; rainPos[r * 6 + 5] = z;
    }
    var rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    rainLines = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xbfd4e6, transparent: true, opacity: 0, fog: false }));
    rainLines.frustumCulled = false; scene.add(rainLines);
    Sk.update(0, null);
  };

  var WEATHER = {
    clear:    { cover: 0.10, rain: 0, dust: 0, len: [120, 220] },
    cloudy:   { cover: 0.50, rain: 0, dust: 0, len: [80, 150] },
    overcast: { cover: 0.88, rain: 0, dust: 0, len: [60, 110] },
    rain:     { cover: 0.97, rain: 1, dust: 0, len: [50, 90] },
    dust:     { cover: 0.35, rain: 0, dust: 1, len: [45, 80] }
  };
  var NEXT = { clear: ['cloudy', 'cloudy', 'dust', 'clear'], cloudy: ['clear', 'overcast', 'overcast', 'dust'], overcast: ['rain', 'rain', 'cloudy', 'clear'], rain: ['overcast', 'cloudy', 'clear'], dust: ['clear', 'cloudy'] };

  Sk.setWeather = function (name) {
    var w = WEATHER[name]; if (!w) return;
    Sk.weather = name; Sk.tC.cover = w.cover; Sk.tC.rain = w.rain; Sk.tC.dust = w.dust;
    Sk.wTimer = K.rand(w.len[0], w.len[1]);
    if (K.Log) K.Log.event('weather', name);
  };

  Sk.label = function () {
    var h = Math.floor(Sk.t * 24), m = Math.floor((Sk.t * 24 - h) * 60);
    var names = { clear: 'Clear', cloudy: 'Cloudy', overcast: 'Overcast', rain: 'Rain', dust: 'Dust storm' };
    return 'Day ' + Sk.day + '  ' + (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + '  ' + names[Sk.weather];
  };

  Sk.update = function (dt, camera) {
    // time
    if (!Sk.hold) { Sk.t += dt / Sk.dayLen; if (Sk.t >= 1) { Sk.t -= 1; Sk.day++; } }
    // weather machine
    if (dt > 0) {
      Sk.wTimer -= dt;
      if (Sk.wTimer <= 0) { var opts = NEXT[Sk.weather]; Sk.setWeather(opts[Math.floor(Math.random() * opts.length)]); }
      var k = 1 - Math.pow(0.02, dt / 6);
      Sk.cover += (Sk.tC.cover - Sk.cover) * k; Sk.rain += (Sk.tC.rain - Sk.rain) * k; Sk.dust += (Sk.tC.dust - Sk.dust) * k;
    }
    // sun and moon
    var a = (Sk.t - 0.25) * Math.PI * 2;
    K.sunDir.set(Math.cos(a), Math.sin(a) * 0.6, 0.5).normalize();
    moonDir.copy(K.sunDir).multiplyScalar(-1);
    var e = Sk.elev = K.sunDir.y;
    var night = Sk.night = sm(0.02, -0.2, e), day = Sk.dayW = sm(0.0, 0.3, e), dusk = Sk.dusk = Math.max(0, 1 - night - day);
    var grey = K.clamp(Sk.cover * 0.75 + Sk.dust * 0.1, 0, 0.85);

    // sky colours
    var top = [0, 0, 0], hor = [0, 0, 0];
    [[COLORS.dayTop, COLORS.dayHor, day], [COLORS.duskTop, COLORS.duskHor, dusk], [COLORS.nightTop, COLORS.nightHor, night]].forEach(function (c) {
      for (var i = 0; i < 3; i++) { top[i] += c[0][i] * c[2]; hor[i] += c[1][i] * c[2]; }
    });
    var lum = 0.25 + 0.75 * (day + dusk * 0.6);
    var gT = [0.52 * lum, 0.56 * lum, 0.62 * lum], gH = [0.66 * lum, 0.66 * lum, 0.66 * lum];
    top = mix3(top, gT, grey); hor = mix3(hor, gH, grey * 0.8);
    var dustC = [0.72 * lum, 0.55 * lum, 0.36 * lum];
    top = mix3(top, dustC, Sk.dust * 0.8); hor = mix3(hor, dustC, Sk.dust * 0.9);
    skyMat.uniforms.top.value.setRGB(top[0], top[1], top[2]);
    skyMat.uniforms.hor.value.setRGB(hor[0], hor[1], hor[2]);
    skyMat.uniforms.glow.value = (1 - grey) * (1 - Sk.dust) * (1 - night);

    // fog follows the horizon
    if (K.scene && K.scene.fog) {
      K.scene.fog.color.setRGB(hor[0], hor[1], hor[2]);
      if (K.Nature) K.Nature.updateSky(K.scene.fog, dt);
      var near = K.lerp(60, 14, Math.max(Sk.dust, Sk.rain * 0.5)) * (1 - grey * 0.25);
      var far = K.lerp(420, 150, Math.max(Sk.dust, Sk.rain * 0.6)) * (1 - grey * 0.3);
      K.scene.fog.near = near; K.scene.fog.far = far;
    }

    // lights
    var sunI = 1.45 * sm(-0.02, 0.2, e) * (1 - 0.6 * Sk.cover);
    if (K.lights.dir) {
      K.lights.dir.color.setRGB(1, K.lerp(0.48, 0.80, K.clamp(e * 3.0, 0, 1)), K.lerp(0.24, 0.55, K.clamp(e * 3.0, 0, 1)));
    }
    Sk.dirI = sunI;
    var moonI = 0.55 * night * (1 - 0.65 * Sk.cover);
    if (K.lights.moon) { K.lights.moon.intensity = moonI; K.lights.moon.visible = moonI > 0.01; }
    Sk.hemiI = K.lerp(0.5, 0.62, K.clamp(day + dusk * 0.55, 0, 1)) * (1 - 0.12 * Sk.cover);
    if (K.lights.hemi) {
      K.lights.hemi.color.setRGB(K.lerp(0.45, 0.66, 1 - night), K.lerp(0.55, 0.72, 1 - night), K.lerp(0.85, 0.98, 1 - night));
      K.lights.hemi.groundColor.setRGB(K.lerp(0.14, 0.50, 1 - night), K.lerp(0.14, 0.31, 1 - night), K.lerp(0.24, 0.20, 1 - night));
    }

    if (!camera) return;
    // follow the camera
    K.sky.position.copy(camera.position);
    stars.position.copy(camera.position); stars.material.opacity = night * (1 - Sk.cover * 0.9);
    moon.position.copy(camera.position).addScaledVector(K.sunDir, -1300);
    moon.lookAt(camera.position); moon.material.opacity = night * (1 - Sk.cover * 0.85);
    if (K.lights.moon) {
      K.lights.moon.position.set(camera.position.x - K.sunDir.x * 100, camera.position.y - K.sunDir.y * 100, camera.position.z - K.sunDir.z * 100);
      K.lights.moon.target.position.copy(camera.position);
    }

    // clouds
    var shown = Sk.cover * clouds.length;
    var cc = Sk.cloudMat.color, cl = K.lerp(1.0, 0.42, Math.max(Sk.rain, Sk.cover > 0.8 ? 0.5 : 0));
    var nightDim = K.lerp(1, 0.16, night), duskTint = dusk * 0.5;
    cc.setRGB(cl * nightDim * (1 + duskTint * 0.2), cl * nightDim * (1 - duskTint * 0.25), cl * nightDim * (1 - duskTint * 0.45));
    Sk.cloudMat.opacity = 0.9;
    for (var i = 0; i < clouds.length; i++) {
      var g = clouds[i], want = (i + 0.5) < shown ? 1 : 0;
      g.userData.s += (want - g.userData.s) * Math.min(1, dt * 0.35);
      g.visible = g.userData.s > 0.02; g.scale.setScalar(Math.max(0.01, g.userData.s));
      g.position.x += windX * (3 + Sk.dust * 14) * dt;
      var dx = g.position.x - camera.position.x, dz = g.position.z - camera.position.z;
      if (dx > 1150) g.position.x -= 2300; if (dx < -1150) g.position.x += 2300;
      if (dz > 1150) g.position.z -= 2300; if (dz < -1150) g.position.z += 2300;
    }

    // rain
    rainLines.material.opacity = Sk.rain * 0.55;
    rainLines.visible = Sk.rain > 0.03;
    if (rainLines.visible) {
      rainLines.position.set(camera.position.x, camera.position.y - 6, camera.position.z);
      for (var r = 0; r < rainPos.length / 6; r++) {
        var y = rainPos[r * 6 + 1] - 24 * dt;
        if (y < -2) y += 24;
        rainPos[r * 6 + 1] = y; rainPos[r * 6 + 4] = y - 0.7;
      }
      rainLines.geometry.attributes.position.needsUpdate = true;
    }
  };

  // for the audio mixer
  Sk.windBoost = function () { return 1 + 1.4 * Sk.dust + 0.7 * Sk.rain; };
  Sk.isNight = function () { return Sk.night > 0.55; };
})(window.KESA);
