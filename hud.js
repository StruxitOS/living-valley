/* HUD: interaction prompt, dialogue box, barks (speech above heads), toasts, overlays. */
(function (K) {
  var THREE = window.THREE;
  var H = K.HUD = { barks: [] };
  var el = {};

  H.init = function () {
    ['prompt', 'promptText', 'holdBar', 'holdFill', 'dialog', 'dlgSpeaker', 'dlgText', 'dlgChoices', 'dlgHint',
     'toast', 'barkLayer', 'ghostOverlay', 'fadeOverlay', 'crosshair'].forEach(function (id) { el[id] = K.qs(id); });
  };

  H.setPrompt = function (info, progress) {
    if (!info) { el.prompt.classList.remove('show'); el.holdBar.classList.remove('show'); return; }
    el.prompt.classList.add('show');
    el.prompt.classList.toggle('inactive', !info.action);
    var key = K.isTouch ? '' : (info.action ? '[E] ' : '');
    el.promptText.textContent = key + info.text;
    el.holdBar.classList.toggle('show', !!(info.hold && info.action));
    el.holdFill.style.width = Math.round(K.clamp(progress || 0, 0, 1) * 100) + '%';
  };

  H.toast = function (text, ms) {
    el.toast.textContent = text; el.toast.classList.add('show');
    clearTimeout(H._toastT);
    H._toastT = setTimeout(function () { el.toast.classList.remove('show'); }, ms || 2600);
  };

  H.showDialog = function (speaker, text, choices, hint) {
    el.dialog.classList.add('show');
    el.dlgSpeaker.textContent = speaker || '';
    el.dlgText.textContent = text;
    el.dlgChoices.innerHTML = '';
    el.dlgHint.textContent = hint || '';
    if (choices && choices.length) {
      choices.forEach(function (c, i) {
        var b = document.createElement('button');
        b.className = 'choice'; b.textContent = (K.isTouch ? '' : (i + 1) + '  ') + c.label;
        b.onclick = function (e) { e.stopPropagation(); K.Dialog.choose(i); };
        el.dlgChoices.appendChild(b);
      });
    }
  };
  H.hideDialog = function () { el.dialog.classList.remove('show'); };

  // a line of speech floating above a character
  H.bark = function (obj, text, ms) {
    var d = document.createElement('div');
    d.className = 'bark'; d.textContent = text;
    el.barkLayer.appendChild(d);
    var b = { obj: obj, el: d, until: performance.now() + (ms || 5200) };
    H.barks.push(b);
    K.Log.event('bark', text);
  };

  var v = new THREE.Vector3();
  H.update = function (camera) {
    var now = performance.now();
    for (var i = H.barks.length - 1; i >= 0; i--) {
      var b = H.barks[i];
      if (now > b.until) { b.el.remove(); H.barks.splice(i, 1); continue; }
      b.obj.getWorldPosition(v); v.y += 2.55;
      var dx = v.x - camera.position.x, dz = v.z - camera.position.z;
      var dist = Math.hypot(dx, dz);
      v.project(camera);
      var visible = v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2 && dist < 60;
      b.el.style.display = visible ? 'block' : 'none';
      if (visible) {
        b.el.style.left = ((v.x * 0.5 + 0.5) * window.innerWidth) + 'px';
        b.el.style.top = ((-v.y * 0.5 + 0.5) * window.innerHeight) + 'px';
        b.el.style.opacity = String(K.clamp(1.2 - dist / 50, 0.35, 1));
      }
    }
  };
  H.clearBarks = function () { H.barks.forEach(function (b) { b.el.remove(); }); H.barks.length = 0; };

  H.ghost = function (on) { el.ghostOverlay.classList.toggle('on', !!on); };
  H.fade = function (a) { el.fadeOverlay.style.opacity = String(a); };
})(window.KESA);
