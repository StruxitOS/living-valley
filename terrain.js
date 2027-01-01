/* Terrain: a heightfield valley with a dry channel, a ridge to the north
   and terraced slopes. Vertex colours carry the greybox look and let the
   terraces turn green when the water returns. */
(function (K) {
  var THREE = window.THREE;

  K.height = function (x, z) {
    var t = K.smoothstep(14, 84, -z);               // 0 in the valley, 1 on the ridge plateau
    var h = 34 * t;
    h += 22 * K.smoothstep(88, 125, Math.abs(x)) * (1 - t);   // east/west valley walls
    h += 22 * K.smoothstep(62, 105, z);                        // south wall

    // terraces: quantise the northern slope into steps
    var m = K.smoothstep(16, 20, -z) * (1 - K.smoothstep(54, 60, -z)) * (1 - K.smoothstep(52, 62, Math.abs(x)));
    var stepped = Math.floor(h / 1.8) * 1.8;
    h = K.lerp(h, stepped, m * 0.9);

    // gentle natural noise, none on the plateau
    h += 0.16 * Math.sin(x * 0.13) * Math.cos(z * 0.11) * (1 - t);

    // flat platform for the water facility at the western end
    var fz = 1 - K.smoothstep(18, 30, Math.abs(z - 4));
    var fx = 1 - K.smoothstep(-52, -44, x);
    h = K.lerp(h, 0, fz * fx);

    // the dry channel
    var df = K.smoothstep(-57, -50, x);
    var d = Math.abs(z - K.cz(x));
    var trough = 1 - K.smoothstep(1.1, 3.6, d);
    h -= 1.5 * trough * df;
    if (K.pads && K.pads.length && !K._np) for (var pi = 0; pi < K.pads.length; pi++) { var pd = K.pads[pi], dd = Math.hypot(x - pd.x, z - pd.z); if (dd < pd.r + 14) h = K.lerp(h, pd.h, 1 - K.smoothstep(pd.r, pd.r + 14, dd)); }
    return h;
  };

  // terrace greening: which vertices belong to the fields, and how near the channel they are
  var fieldVerts = [];
  var colorAttr, baseColors, geom;

  function baseColor(x, z, h, out) {
    var t = K.smoothstep(14, 84, -z);
    var nz = K.vnoise ? K.vnoise(x, z) : 0.5;
    // bushveld floor: red-ochre sand blended with golden grassveld and iron-rich patches
    var r = 0.50, g = 0.33, b = 0.20;
    var grass = K.smoothstep(0.46, 0.66, nz);
    r = K.lerp(r, 0.58, grass); g = K.lerp(g, 0.5, grass); b = K.lerp(b, 0.27, grass);
    var iron = K.smoothstep(0.55, 0.3, nz) * 0.6;
    r = K.lerp(r, 0.46, iron); g = K.lerp(g, 0.27, iron); b = K.lerp(b, 0.19, iron);
    // stony north slope: dark ironstone with orange lichen blotches
    var rock = K.smoothstep(0.25, 0.85, t);
    var lich = Math.max(0, Math.sin(x * 0.9) * Math.cos(z * 0.8)) * rock;
    r = K.lerp(r, 0.47, rock); g = K.lerp(g, 0.4, rock); b = K.lerp(b, 0.36, rock);
    r += lich * 0.22; g += lich * 0.09;
    // the dry river: pale sand and gravel
    var df = K.smoothstep(-57, -50, x);
    var d = Math.abs(z - K.cz(x));
    var wet = (1 - K.smoothstep(2.4, 6.5, d)) * K.smoothstep(1.4, 3.0, d) * df;     // moist banks
    r = K.lerp(r, 0.30, wet * 0.6); g = K.lerp(g, 0.27, wet * 0.6); b = K.lerp(b, 0.16, wet * 0.6);
    var bed = (1 - K.smoothstep(1.0, 3.8, d)) * df;
    r = K.lerp(r, 0.72, bed); g = K.lerp(g, 0.64, bed); b = K.lerp(b, 0.48, bed);
    // worn footpaths near the village (trampled pale earth)
    var path = (1 - K.smoothstep(0.8, 2.6, Math.abs(z + 6 + Math.sin(x * 0.1) * 2))) * K.smoothstep(-40, -20, x) * (1 - K.smoothstep(40, 60, x));
    r = K.lerp(r, 0.66, path * 0.6); g = K.lerp(g, 0.54, path * 0.6); b = K.lerp(b, 0.4, path * 0.6);
    // withered fields: dull olive-brown
    var field = fieldWeight(x, z);
    r = K.lerp(r, 0.52, field * 0.7); g = K.lerp(g, 0.47, field * 0.7); b = K.lerp(b, 0.30, field * 0.7);
    var sl = Math.max(Math.abs(K.height(x + 1.5, z) - h), Math.abs(K.height(x, z + 1.5) - h)) / 1.5;
    var steep = K.smoothstep(0.32, 0.95, sl) * (1 - field * 0.9) * (1 - bed);
    var band = 0.5 + 0.5 * Math.sin(h * 2.1 + (K.Nature ? K.Nature.noise3(x * 0.08, h * 0.2, z * 0.08) * 5 : 0));
    r = K.lerp(r, 0.40 + 0.12 * band, steep); g = K.lerp(g, 0.32 + 0.09 * band, steep); b = K.lerp(b, 0.27 + 0.07 * band, steep);
    var n = 0.035 * Math.sin(x * 0.7 + z * 0.3) * Math.cos(z * 0.6) + 0.025 * Math.sin(x * 2.3) * Math.sin(z * 2.1);
    out[0] = r + n; out[1] = g + n; out[2] = b + n;
  }

  function fieldWeight(x, z) {
    var zz = K.smoothstep(14, 18, -z) * (1 - K.smoothstep(54, 58, -z));
    var xx = (1 - K.smoothstep(26, 34, Math.abs(x + 2)));
    return zz * xx;
  }

  K.buildTerrain = function (scene) {
    var W = 400, D = 360, sx = 200, sz = 180;
    geom = new THREE.PlaneGeometry(W, D, sx, sz);
    geom.rotateX(-Math.PI / 2);
    var pos = geom.attributes.position;
    var n = pos.count;
    baseColors = new Float32Array(n * 3);
    var col = new Float32Array(n * 3);
    var tmp = [0, 0, 0];
    for (var i = 0; i < n; i++) {
      var x = pos.getX(i), z = pos.getZ(i);
      var h = K.height(x, z);
      pos.setY(i, h);
      baseColor(x, z, h, tmp);
      baseColors[i * 3] = tmp[0]; baseColors[i * 3 + 1] = tmp[1]; baseColors[i * 3 + 2] = tmp[2];
      col[i * 3] = tmp[0]; col[i * 3 + 1] = tmp[1]; col[i * 3 + 2] = tmp[2];
      var w = fieldWeight(x, z);
      if (w > 0.05) {
        var dch = Math.abs(z - K.cz(x));
        fieldVerts.push({ i: i, w: w, near: K.clamp(dch / 55, 0, 1) });
      }
    }
    geom.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geom.computeVertexNormals();
    colorAttr = geom.attributes.color;
    var gt = K.Nature.groundTex(); var mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: gt });
    var mesh = new THREE.Mesh(geom, mat);
    mesh.receiveShadow = true;
    scene.add(mesh);

    // far plateau to the north so the horizon continues beyond the valley
    var far = new THREE.Mesh(new THREE.PlaneGeometry(6000, 1500), new THREE.MeshLambertMaterial({ color: 0xa08c6c }));
    far.rotation.x = -Math.PI / 2;
    far.position.set(0, 33.9, -180 - 750);
    scene.add(far);
    // and a low plain on the other sides, well below the walls
    var low = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshLambertMaterial({ color: 0x9a8864 }));
    low.rotation.x = -Math.PI / 2;
    low.position.set(0, -6, 0);
    scene.add(low);
    K.Nature.buildMountains(scene);
    return mesh;
  };

  // progress 0..1 : fields near the channel green first
  K.setFieldGreen = function (p) {
    if (!colorAttr) return;
    var arr = colorAttr.array;
    for (var k = 0; k < fieldVerts.length; k++) {
      var f = fieldVerts[k];
      var e = K.clamp(p * 1.5 - f.near * 0.55, 0, 1) * f.w;
      var i3 = f.i * 3;
      arr[i3] = K.lerp(baseColors[i3], 0.30, e);
      arr[i3 + 1] = K.lerp(baseColors[i3 + 1], 0.58, e);
      arr[i3 + 2] = K.lerp(baseColors[i3 + 2], 0.22, e);
    }
    colorAttr.needsUpdate = true;
  };
})(window.KESA);
