/* Saving and loading. Progress is stored in the browser (localStorage) under the game's web address,
   so new versions uploaded to the same address keep the player's progress. It saves what the player
   HAS DONE (state, level, time of day), not the scene, so the world can change between versions.
   Export gives a text code that moves progress to another device. */
(function (K) {
  var KEY = 'kesa_living_valley_save_v1';
  var Sv = K.Save = { VERSION: 5, lastAt: 0 };
  var MILESTONES = { return_end: 1, valve_found_ruin: 1, valve_taken_pump: 1, seal_taken: 1, coupling_taken: 1, installed_valve: 1, installed_seal: 1, installed_coupling: 1, water_started: 1, settlement_noticed: 1, ridge_reached: 1, looked_at_structure: 1, filter_built: 1, water_clean: 1, level_up: 1, door_forced: 1, got_charcoal: 1, got_sand: 1, got_gravel: 1, got_cloth: 1, water_boiled: 1, delivered: 1, all_served: 1, got_staff: 1, wraith_down: 1, lore_read: 1, bought: 1 };

  function store() { try { return window.localStorage; } catch (e) { return null; } }

  Sv.peek = function () {
    var ls = store(); if (!ls) return null;
    try { var raw = ls.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  };

  Sv.snapshot = function () {
    var S = JSON.parse(JSON.stringify(K.S)); S.busy = false;
    var P = K.player;
    return {
      v: Sv.VERSION, savedAt: Date.now(), S: S, stats: K.Stats.snapshot(),
      sky: { t: K.Sky.t, day: K.Sky.day }, clarity: K.waterClarity || 0,
      player: { x: P.x, z: P.z, yaw: P.yaw }
    };
  };

  Sv.save = function (quiet) {
    if (!K.started || K.Stats.down) return false;
    var ls = store(); if (!ls) { if (!quiet) K.HUD.toast('This browser will not let the game save.', 3000); return false; }
    try { ls.setItem(KEY, JSON.stringify(Sv.snapshot())); Sv.lastAt = performance.now(); } catch (e) { if (!quiet) K.HUD.toast('Could not save. Storage is full or blocked.', 3000); return false; }
    var t = K.qs('saveTick'); if (t) { t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); }
    if (!quiet) K.HUD.toast('Progress saved.', 1800);
    return true;
  };

  Sv.onEvent = function (name) {
    if (MILESTONES[name] && K.started && performance.now() - Sv.lastAt > 2500) setTimeout(function () { Sv.save(true); }, 400);
  };

  Sv.clear = function () { var ls = store(); if (ls) try { ls.removeItem(KEY); } catch (e) { } };

  // merge a saved snapshot into the live state (the live objects stay the same objects)
  Sv.apply = function (d) {
    var fresh = K.newState(), S = K.S;
    Object.keys(fresh).forEach(function (k) {
      var v = d.S && d.S[k] !== undefined ? d.S[k] : fresh[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && fresh[k] && typeof fresh[k] === 'object') v = Object.assign({}, fresh[k], v);
      S[k] = v;
    });
    S.busy = false;
    K.Stats.restore(d.stats);
    if (d.sky) { K.Sky.t = d.sky.t; K.Sky.day = d.sky.day || 1; }
    K.waterClarity = d.clarity || 0;
    K.restoreWorld();
    var P = K.player, p = d.player;
    if (p && !K.blocked(p.x, p.z, 0.5)) { P.x = p.x; P.z = p.z; P.yaw = p.yaw || 0; } else { P.x = 0; P.z = 10; }
    P.x = K.clamp(P.x, K.bounds.x0, K.bounds.x1); P.z = K.clamp(P.z, K.bounds.z0, K.bounds.z1);
    P.y = K.height(P.x, P.z); P.jh = 0; P.vy = 0;
    K.Log.event('loaded_save');
  };

  Sv.exportCode = function () {
    return btoa(unescape(encodeURIComponent(JSON.stringify(Sv.snapshot()))));
  };
  Sv.importCode = function (code) {
    try {
      var d = JSON.parse(decodeURIComponent(escape(atob(String(code).replace(/\s+/g, '')))));
      if (!d || !d.v || !d.S) return false;
      var ls = store(); if (!ls) return false;
      ls.setItem(KEY, JSON.stringify(d)); return true;
    } catch (e) { return false; }
  };

  Sv.summary = function (d) {
    var mins = Math.max(1, Math.round((Date.now() - d.savedAt) / 60000));
    var ago = mins < 90 ? mins + ' min ago' : (mins < 2000 ? Math.round(mins / 60) + ' h ago' : Math.round(mins / 1440) + ' days ago');
    return 'Level ' + (d.stats ? d.stats.lv : 1) + '  \u00B7  Day ' + (d.sky ? d.sky.day : 1) + '  \u00B7  saved ' + ago;
  };
})(window.KESA);
