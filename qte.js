/* Timed key events: used for forcing things open and for fixing things.
   mash : press E (or tap the button) quickly enough to fill the bar.
   seq  : press the arrows shown, in order, each within a time limit (WASD, arrow keys or the on-screen pad).
   The world waits while one runs. Failing costs a little energy, never progress. */
(function (K) {
  var Q = K.QTE = { active: false };
  var el = {}, cfg = null, st = null;

  Q.init = function () {
    ['qte', 'qteTitle', 'qteHint', 'qteTiles', 'qteBar', 'qteBarFill', 'qtePad', 'qteTapBtn'].forEach(function (id) { el[id] = K.qs(id); });
    window.addEventListener('keydown', function (e) {
      if (!Q.active) return;
      var k = e.key.toLowerCase();
      var map = { w: 'U', arrowup: 'U', s: 'D', arrowdown: 'D', a: 'L', arrowleft: 'L', d: 'R', arrowright: 'R' };
      if (cfg.type === 'mash' && (k === 'e' || k === ' ' || k === 'enter')) press('E');
      else if (cfg.type === 'seq' && map[k]) press(map[k]);
      else if (k === 'escape') { return; }
      e.preventDefault(); e.stopPropagation();
    }, true);
    el.qtePad.querySelectorAll('button').forEach(function (b) {
      var h = function (e) { e.preventDefault(); e.stopPropagation(); if (Q.active) press(b.dataset.k); };
      b.addEventListener('touchstart', h, { passive: false }); b.addEventListener('mousedown', h);
    });
    var tap = function (e) { e.preventDefault(); e.stopPropagation(); if (Q.active && cfg.type === 'mash') press('E'); };
    el.qteTapBtn.addEventListener('touchstart', tap, { passive: false }); el.qteTapBtn.addEventListener('mousedown', tap);
  };

  var ARROW = { U: '\u2191', D: '\u2193', L: '\u2190', R: '\u2192', E: 'E' };

  // cfg: { title, hint, type:'mash'|'seq', steps:n, stepTime:s, time:s, cost:ep, onDone(success) }
  Q.start = function (c) {
    if (Q.active) return;
    var cost = c.cost || 0;
    if (K.Stats.ep < cost) { K.HUD.toast('Too tired. Rest for a moment.', 2200); return; }
    cfg = c; Q.active = true; K.S.busy = true;
    st = { t: 0, prog: 0, i: 0, seq: [], stepT: 0, over: false };
    if (c.type === 'seq') { var keys = ['U', 'D', 'L', 'R']; for (var i = 0; i < c.steps; i++) st.seq.push(keys[Math.floor(Math.random() * 4)]); }
    el.qteTitle.textContent = c.title; el.qteHint.textContent = c.hint || '';
    el.qte.classList.add('show'); el.qte.classList.toggle('seqmode', c.type === 'seq'); el.qte.classList.toggle('mashmode', c.type === 'mash');
    K.Log.event('qte_start', c.title);
    draw();
  };

  function draw() {
    el.qteTiles.innerHTML = '';
    if (cfg.type === 'mash') {
      var t = document.createElement('div'); t.className = 'qtile big on'; t.textContent = 'E'; el.qteTiles.appendChild(t);
    } else {
      st.seq.forEach(function (k, i) {
        var t = document.createElement('div'); t.className = 'qtile' + (i < st.i ? ' ok' : (i === st.i ? ' on' : ''));
        t.textContent = ARROW[k]; el.qteTiles.appendChild(t);
      });
    }
  }

  function press(k) {
    if (!st || st.over) return;
    if (cfg.type === 'mash') { st.prog = Math.min(1, st.prog + (cfg.gain || 0.085)); K.Audio.blip(); K.shake = 0.03; if (st.prog >= 0.999) { el.qteBarFill.style.width = '100%'; finish(true); } }
    else {
      if (k === st.seq[st.i]) { st.i++; st.stepT = 0; K.Audio.blip(); draw(); if (st.i >= st.seq.length) finish(true); }
      else { flashBad(); finish(false); }
    }
  }
  function flashBad() { el.qte.classList.remove('bad'); void el.qte.offsetWidth; el.qte.classList.add('bad'); }

  function finish(ok) {
    if (st.over) return; st.over = true;
    if (!ok) { K.Stats.spend(cfg.failCost !== undefined ? cfg.failCost : 6); K.Audio.thud(); K.Log.event('qte_fail', cfg.title); }
    else { K.Stats.spend(cfg.cost || 0); K.Log.event('qte_ok', cfg.title); }
    var cb = cfg.onDone;
    setTimeout(function () {
      el.qte.classList.remove('show'); Q.active = false; K.S.busy = false; K.noBagUntil = performance.now() + 900; K.Input.interactPressed = false; K.Input.interactHeld = false;
      if (cb) cb(ok);
    }, ok ? 350 : 500);
  }

  Q.peek = function () { return (Q.active && st) ? { type: cfg.type, next: st.seq.slice(st.i), prog: st.prog } : null; };

  Q.update = function (dt) {
    if (!Q.active || st.over) return;
    st.t += dt;
    if (cfg.type === 'mash') {
      st.prog = Math.max(0, st.prog - (cfg.decay || 0.2) * dt);
      el.qteBarFill.style.width = (st.prog * 100) + '%';
      el.qteBar.classList.add('show');
      if (st.prog >= 1) { el.qteBarFill.style.width = '100%'; finish(true); }
      else if (st.t > (cfg.time || 8)) finish(false);
    } else {
      st.stepT += dt; var lim = cfg.stepTime || 2.4;
      el.qteBar.classList.add('show'); el.qteBarFill.style.width = (100 * (1 - st.stepT / lim)) + '%';
      if (st.stepT > lim) { flashBad(); finish(false); }
    }
  };
})(window.KESA);
