/* THE LIVING VALLEY - a Kesa prototype
   Shared helpers. All game code hangs off the global KESA object so the game
   runs by simply opening index.html (no build step, no server needed). */
window.KESA = window.KESA || {};
(function (K) {
  K.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  K.lerp = function (a, b, t) { return a + (b - a) * t; };
  K.smoothstep = function (a, b, x) {
    var t = K.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  K.rand = function (a, b) { return a + Math.random() * (b - a); };
  K.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  K.dist = function (ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); };
  // z coordinate of the centre line of the dry river channel at a given x
  K.cz = function (x) { return 4 + 5 * Math.sin(x * 0.045); };
  K.angleLerp = function (a, b, t) {
    var d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    return a + d * t;
  };
  K.params = new URLSearchParams(window.location.search);
  K.isTouch = ('ontouchstart' in window) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  K.qs = function (id) { return document.getElementById(id); };
})(window.KESA);
