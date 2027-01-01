/* Short tips that appear when they are needed and then fade, and the creature cards.
   Replaces the long text block in the corner. Each tip shows once (saved in K.S.tips). Wording is in TIPS below: edit freely. */
(function (K) {
  var T = K.Tips = { q: [], showing: false, cardUp: false, gap: 0, clock: 0 }, el = {}, S;
  function tt(touch, key) { return K.isTouch ? touch : key; }
  var TIPS = [
    { id: 'move', at: function () { return T.clock > 2; }, text: function () { return tt('Move with the left thumb. Swipe the right side of the screen to look around.', 'Move with W A S D. Look with the mouse.'); } },
    { id: 'interact', at: function () { return el.prompt && el.prompt.classList.contains('show') && !el.prompt.classList.contains('inactive'); }, text: function () { return tt('Tap the E button to use what the prompt says.', 'Press E to use what the prompt says.'); } },
    { id: 'jump', at: function () { return T.clock > 40; }, text: function () { return tt('Tap the up-arrow button to jump over steps and rocks.', 'Press Space to jump over steps and rocks.'); } },
    { id: 'bag', at: function () { var n = 0; ['valve', 'seal', 'coupling'].forEach(function (k) { if (S.parts[k]) n++; }); for (var k in S.inv) if (S.inv[k] > 0) n++; return n > 0; }, text: function () { return tt('Open your bag with the bag button to see what you carry.', 'Press I to open your bag.'); } },
    { id: 'weapon', at: function () { return S.knowledge && !S.staff && T.clock > 20; }, text: function () { return 'Night brings danger. Bokang at the forge can give you a staff. Zuri can make a shield.'; } },
    { id: 'strike', at: function () { return !!S.staff; }, text: function () { return tt('Tap STRIKE to swing the staff at what is close to you.', 'Press F or click to swing the staff.'); } },
    { id: 'block', at: function () { return !!S.shield; }, text: function () { return tt('Hold BLOCK to raise the shield. Raise it just as a hit lands for a perfect block.', 'Hold Q or right mouse to block. Block just as a hit lands for a perfect block.'); } },
    { id: 'night', at: function () { return S.knowledge && K.Sky.night > 0.3; }, text: function () { return 'Night is falling. Dust wraiths hunt in the dark. They cannot enter the plaza.'; } },
    { id: 'lowhp', at: function () { return K.Stats.hp < 30; }, text: function () { return 'Low health. Healing tea from the market stalls restores HP.'; } },
    { id: 'tired', at: function () { return K.Stats.tired; }, text: function () { return 'Out of breath. Stand still for a moment and your energy returns.'; } },
    { id: 'marks', at: function () { return S.marks >= 8; }, text: function () { return 'You can spend Marks at the market stalls in the plaza.'; } },
    { id: 'defence', at: function () { return K.Wraiths.def.active; }, text: function () { return 'The filter is under attack! Crawlers foul it. Guards must be beaten. Block the mud.'; } }
  ];

  T.init = function () {
    ['tip', 'card', 'cardBody', 'defBar', 'defTxt', 'defFill', 'prompt'].forEach(function (id) { el[id] = K.qs(id); });
    el.card.onclick = function () { hideCard(); };
  };
  T.show = function (id, text) { S = K.S; if (id && S.tips[id]) return; if (id) S.tips[id] = true; T.q.push(text); };
  function pump(dt) {
    T.gap -= dt;
    if (T.showing || T.cardUp || T.gap > 0 || !T.q.length) return;
    el.tip.textContent = T.q.shift(); el.tip.classList.add('show'); T.showing = true;
    setTimeout(function () { el.tip.classList.remove('show'); setTimeout(function () { T.showing = false; T.gap = 1.0; }, 400); }, 5600);
  }
  var cardQ = [];
  T.card = function (type) { cardQ.push(type); };
  function hideCard() { el.card.classList.remove('show'); T.cardUp = false; clearTimeout(T.cardTimer); }
  function drawCard(type) {
    var b = K.DATA.bestiary[type], btn = K.isTouch ? 'the STRIKE button' : 'F or left click';
    el.cardBody.innerHTML = '<b class="cTitle">' + b.name + '</b><div><i>Use</i> ' + b.weapon + ' \u00B7 ' + btn + '</div><div><i>On a hit</i> ' + b.hit + '</div><div><i>Danger</i> ' + b.danger + '</div><div class="cTip">' + b.tip + '</div>';
    el.card.classList.add('show'); T.cardUp = true; K.Log.event('card_shown', type);
    T.cardTimer = setTimeout(hideCard, 11000);
  }
  T.update = function (dt) {
    S = K.S; if (!K.started || K.paused) return;
    T.clock += dt; T.acc = (T.acc || 0) + dt;
    if (T.acc > 0.5) {
      T.acc = 0;
      if (!S.busy && !K.Dialog.active && !K.QTE.active && !K.invOpen) {
        for (var i = 0; i < TIPS.length; i++) { var t = TIPS[i]; if (!S.tips[t.id] && t.at()) { T.show(t.id, t.text()); break; } }
      }
      if (!T.cardUp && cardQ.length && !S.busy && !K.Dialog.active) drawCard(cardQ.shift());
    }
    pump(dt);
    var D = K.Wraiths.def;
    el.defBar.classList.toggle('show', !!D.active);
    if (D.active) { el.defTxt.textContent = 'Filter ' + Math.round(S.filterHP) + '%  \u00B7  Fire ' + Math.round(K.Emergency.fire()) + '%  \u00B7  Enemies ' + K.Wraiths.defAlive(); el.defFill.style.width = K.clamp(S.filterHP, 0, 100) + '%'; }
  };
})(window.KESA);
