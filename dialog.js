/* Conversation flow. Lines advance with E / click / tap. A choice shows buttons (keys 1, 2). */
(function (K) {
  var D = K.Dialog = { active: false, lines: [], idx: 0, speaker: '', onEnd: null, choices: null, askText: '' };

  function lineText(l) { return typeof l === 'string' ? l : l.text; }

  D.start = function (speaker, lines, onEnd) {
    if (!lines || !lines.length) return;
    D.active = true; D.lines = lines.slice(); D.idx = 0; D.speaker = speaker; D.onEnd = onEnd || null; D.choices = null;
    K.S.busy = true;
    D.show();
  };

  D.show = function () {
    var l = D.lines[D.idx];
    if (typeof l !== 'string' && l.flag) K.S.flags[l.flag] = true;
    K.HUD.showDialog(D.speaker, lineText(l), null, K.isTouch ? 'tap to continue' : 'E to continue');
  };

  // ask a question with options: [{label, onPick}]
  D.ask = function (speaker, text, options) {
    D.active = true; D.choices = options; D.speaker = speaker; D.lines = []; D.onEnd = null;
    D.askOpenedAt = performance.now();
    K.S.busy = true;
    K.HUD.showDialog(speaker, text, options, '');
  };

  D.choose = function (i) {
    if (!D.choices || !D.choices[i]) return;
    var c = D.choices[i];
    var ms = performance.now() - D.askOpenedAt;
    D.choices = null;
    D.end(true);
    if (c.onPick) c.onPick(ms);
  };

  D.advance = function () {
    if (!D.active || D.choices) return;
    D.idx++;
    if (D.idx >= D.lines.length) D.end();
    else D.show();
  };

  D.end = function (silent) {
    var cb = D.onEnd;
    D.active = false; D.lines = []; D.onEnd = null; D.choices = null;
    K.HUD.hideDialog();
    K.S.busy = false;
    if (cb && !silent) cb();
  };

  // pick the most specific set of lines for a character given the world state
  D.linesFor = function (id) {
    var set = (K.DATA.dialogue || {})[id];
    if (!set) return null;
    var S = K.S;
    if (S.waterClean && set.afterClean) return set.afterClean;
    if (S.water && set.afterWater) return set.afterWater;
    if (S.valveSource === 'pump' && !S.water && set.pumpTaken) return set.pumpTaken;
    if (S.knowledge && set.afterReturn) return set.afterReturn;
    return set.intro;
  };
})(window.KESA);
