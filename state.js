/* Game state and the session log used for playtests.
   The state is deliberately tiny: a handful of flags. No saving, no backend. */
(function (K) {
  K.newState = function () {
    return {
      knowledge: false,          // the Return has happened; the world offers new verbs
      returnDone: false,
      parts: { valve: false, seal: false, coupling: false },      // carried
      installed: { valve: false, seal: false, coupling: false },  // fitted to the mechanism
      valveSource: null,         // 'pump' | 'ruin'
      pumpStrippedAt: null,
      wellOutput: 1,             // 1 = normal, 0 = dry
      engaged: false,
      engagedAt: null,
      water: false,              // water is flowing
      waterAt: null,
      changeDone: false,         // the settlement has noticed
      ruinCollapsed: false,
      flags: {},                 // dialogue flags and milestones
      inv: { charcoal: 0, sand: 0, gravel: 0, cloth: 0 },   // filter materials
      filterBuilt: false,        // the filtration system exists
      waterClean: false,         // the water now runs clear
      gear: { df: 0 },
      marks: 0, cans: 0, wood: 0, boiled: 0, staff: false, staffBound: false, kills: 0,
      woodTaken: {}, served: {}, lore: {},
      shield: false, filterHP: 100, filterBroken: false, bestiary: {}, tips: {},
      xpGiven: {},               // XP already paid
      side: {},                  // optional goals completed
      journal: [],               // main goals seen: { text, done }
      character: 'kensa', raid: {}, vil: {}, clues: {}, weapons: {}, weapon: '', charges: 0, em: null, potions: {}, buff: {},         // who the player is: 'kensa' or 'zuri'
      zuri: {},                  // Zuri's power story
      busy: false                // controls locked (Return event, door, etc.)
    };
  };
  K.S = K.newState();

  // ---- Session log (the playtest record) ----
  K.Log = {
    t0: 0,
    rows: [],
    meta: {},
    reset: function () { this.t0 = performance.now(); this.rows = []; },
    now: function () { return (performance.now() - this.t0) / 1000; },
    event: function (name, data) {
      this.rows.push({ t: this.now(), name: name, data: data || '' });
    },
    has: function (name) { return this.rows.some(function (r) { return r.name === name; }); },
    when: function (name) {
      for (var i = 0; i < this.rows.length; i++) if (this.rows[i].name === name) return this.rows[i].t;
      return null;
    },
    once: function (name, data) { if (!this.has(name)) this.event(name, data); },
    dump: function () {
      var lines = [];
      lines.push('THE LIVING VALLEY - session notes');
      lines.push('Return version: ' + (this.meta.returnVariant || '?'));
      lines.push('Objective guide: ' + (this.meta.guide || '?'));
      lines.push('Device: ' + (K.isTouch ? 'touch' : 'keyboard/mouse'));
      lines.push('');
      this.rows.forEach(function (r) {
        var m = Math.floor(r.t / 60), s = (r.t % 60).toFixed(1);
        lines.push((m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s + '  ' + r.name + (r.data ? '  (' + r.data + ')' : ''));
      });
      lines.push('');
      lines.push('ASK THE PLAYER (do not explain first):');
      lines.push('1. What was that moment in the facility? Describe it in your own words.');
      lines.push('2. Did the water feel like something YOU did, or something that happened to you?');
      lines.push('3. Did you hesitate before taking the valve? What made you choose?');
      lines.push('4. When you saw the thing on the horizon, what did you want to do?');
      return lines.join('\n');
    }
  };
})(window.KESA);
