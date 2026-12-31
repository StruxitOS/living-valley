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
    return h;
  };

  // terrace greening: which vertices belong to the fields, and how near the channel they are
  var fieldVerts = [];
  var colorAttr, baseColors, geom;

  function baseColor(x, z, h, out) {
    var t = K.smoothstep(14, 84, -z);
    var r = 0.64, g = 0.55, b = 0.42;                       // dry earth
    // rock on the steep ridge
    var rock = K.smoothstep(0.3, 0.9, t);
    r = K.lerp(r, 0.55, rock); g = K.lerp(g, 0.5, rock); b = K.lerp(b, 0.46, rock);
    // darker bed in the channel
    var df = K.smoothstep(-57, -50, x);
    var d = Math.abs(z - K.cz(x));
    var bed = (1 - K.smoothstep(1.0, 3.2, d)) * df;
    r = K.lerp(r, 0.4, bed); g = K.lerp(g, 0.34, bed); b = K.lerp(b, 0.28, bed);
    // withered fields: dull olive-brown
    var field = fieldWeight(x, z);
    r = K.lerp(r, 0.52, field * 0.7); g = K.lerp(g, 0.47, field * 0.7); b = K.lerp(b, 0.30, field * 0.7);
    // a little variation so the greybox does not look flat
    var n = 0.04 * Math.sin(x * 0.7 + z * 0.3) * Math.cos(z * 0.6);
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
    var mat = new THREE.MeshLambertMaterial({ vertexColors: true });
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
