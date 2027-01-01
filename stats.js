/* The player's body: level, XP, HP (health), EP (energy) and DF (defence).
   HP: reach 0 and you collapse and wake at the plaza.  EP: running and jumping spend it, resting restores it.
   DF: each point cuts incoming damage.  XP comes from doing things, never from grinding. */
(function (K) {
  var St = K.Stats = { lv: 1, xp: 0, hp: 100, ep: 60, tired: false, running: false, sinceHit: 99, sinceSpend: 99, down: false, xpBox: {} };
  var el = {};

  St.maxHP = function () { return 100 + 12 * (St.lv - 1); };
  St.maxEP = function () { return 60 + 6 * (St.lv - 1); };
  St.df = function () { return 2 + (St.lv - 1) + (K.S && K.S.gear ? K.S.gear.df || 0 : 0) + (K.Potions ? K.Potions.df() : 0); };
  St.need = function (lv) { return 90 + 60 * ((lv || St.lv) - 1); };

  // XP for story events. Each is paid once.
  var XP = {
    facility_entered: 15, door_forced: 20, return_end: 60, valve_found_ruin: 50, valve_taken_pump: 35,
    seal_taken: 20, coupling_taken: 20, installed_valve: 25, installed_seal: 25, installed_coupling: 25,
    engaged: 50, water_started: 80, settlement_noticed: 100, ridge_reached: 60, looked_at_structure: 40,
    got_charcoal: 20, got_sand: 20, got_gravel: 20, got_cloth: 20, filter_built: 150, ruin_entered: 10
  };

  St.init = function () {
    ['stats', 'stLv', 'hpFill', 'epFill', 'xpFill', 'stDf', 'stHpTxt', 'stEpTxt', 'stClock', 'dmgFlash', 'xpPop', 'levelup', 'luTitle', 'luGains'].forEach(function (id) { el[id] = K.qs(id); });
    var L = K.Log, orig = L.event;
    L.event = function (name, data) {
      orig.call(L, name, data);
      if (K.S && K.S.xpGiven) {
        if (XP[name]) St.once(name, XP[name]);
        else if (name === 'topic') St.once('topic:' + data, 5);
      }
      if (K.Save && K.Save.onEvent) K.Save.onEvent(name);
    };
  };

  St.once = function (key, amount) {
    var g = K.S.xpGiven; if (g[key]) return;
    g[key] = true; St.award(amount, key);
  };

  St.award = function (amount) {
    St.xp += amount; popXp('+' + amount + ' XP');
    var leveled = 0;
    while (St.xp >= St.need()) { St.xp -= St.need(); St.lv++; leveled++; }
    if (leveled) { St.hp = St.maxHP(); St.ep = St.maxEP(); levelUp(leveled); }
    St.paint();
  };

  function popXp(txt) {
    var d = document.createElement('div'); d.className = 'xppop'; d.textContent = txt;
    el.xpPop.appendChild(d); setTimeout(function () { d.remove(); }, 2200);
  }

  function levelUp() {
    if (K.Audio.levelUp) K.Audio.levelUp();
    K.Log.event('level_up', 'Lv ' + St.lv);
    el.luTitle.textContent = 'LEVEL ' + St.lv;
    el.luGains.textContent = '+12 Health   +6 Energy   +1 Defence';
    var box = el.levelup; box.classList.remove('show'); void box.offsetWidth; box.classList.add('show');
    box.querySelectorAll('.spark').forEach(function (s) { s.remove(); });
    for (var i = 0; i < 28; i++) {
      var s = document.createElement('i'); s.className = 'spark';
      var a = Math.random() * 6.28, r = 90 + Math.random() * 190;
      s.style.setProperty('--dx', Math.cos(a) * r + 'px'); s.style.setProperty('--dy', Math.sin(a) * r + 'px');
      s.style.animationDelay = (Math.random() * 0.25) + 's';
      box.appendChild(s);
    }
    clearTimeout(St._lu); St._lu = setTimeout(function () { box.classList.remove('show'); }, 3400);
  }

  St.spend = function (n) { St.ep = Math.max(0, St.ep - n); St.sinceSpend = 0; };
  St.canRun = function () { return !St.tired && St.ep > 0; };

  St.damage = function (n, src) {
    if (St.down) return 0;
    var d = Math.max(1, Math.round(n - St.df()));
    St.hp = Math.max(0, St.hp - d); St.sinceHit = 0;
    el.dmgFlash.classList.remove('hit'); void el.dmgFlash.offsetWidth; el.dmgFlash.classList.add('hit');
    K.Log.event('damage', d + ' from ' + (src || '?'));
    if (St.hp <= 0) St.faint();
    St.paint();
    return d;
  };

  St.faint = function () {
    St.down = true; K.S.busy = true; K.Log.event('fainted');
    K.HUD.fade(1); K.HUD.toast('Everything goes dark...', 2500);
    setTimeout(function () {
      var P = K.player; P.x = 0; P.z = 10; P.y = K.height(0, 10); P.jh = 0; P.vy = 0;
      St.hp = Math.ceil(St.maxHP() * 0.5); St.ep = St.maxEP() * 0.6; St.down = false; K.S.busy = false;
      K.HUD.fade(0); K.HUD.toast('You wake in the plaza. Someone carried you.', 3200);
    }, 2600);
  };

  St.update = function (dt) {
    St.sinceHit += dt; St.sinceSpend += dt;
    if (St.tired && St.ep >= 18) St.tired = false;
    if (St.ep <= 0.2) St.tired = true;
    if (!St.running && St.sinceSpend > 0.9) St.ep = Math.min(St.maxEP(), St.ep + (St.tired ? 4 : 9) * dt);
    if (St.sinceHit > 8 && St.hp < St.maxHP() && !St.down) St.hp = Math.min(St.maxHP(), St.hp + 1.2 * dt);
    St.running = false;
    St.paint();
  };

  St.paint = function () {
    if (!el.hpFill) return;
    el.hpFill.style.width = (100 * St.hp / St.maxHP()) + '%';
    el.epFill.style.width = (100 * St.ep / St.maxEP()) + '%';
    el.epFill.classList.toggle('tired', St.tired);
    el.xpFill.style.width = (100 * St.xp / St.need()) + '%';
    el.stLv.textContent = St.lv;
    el.stDf.textContent = St.df();
    el.stHpTxt.textContent = Math.ceil(St.hp) + '/' + St.maxHP();
    el.stEpTxt.textContent = Math.ceil(St.ep) + '/' + St.maxEP();
    if (K.Sky) el.stClock.textContent = K.Sky.label();
  };

  St.snapshot = function () { return { lv: St.lv, xp: St.xp, hp: St.hp, ep: St.ep }; };
  St.restore = function (o) {
    if (!o) return;
    St.lv = o.lv || 1; St.xp = o.xp || 0; St.hp = Math.min(o.hp || St.maxHP(), St.maxHP()); St.ep = Math.min(o.ep || St.maxEP(), St.maxEP());
    St.paint();
  };
})(window.KESA);
