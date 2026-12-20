/**
 * Load p5 only on desktop layouts that use particle sketches.
 * Must run synchronously in <head> after mobile.js.
 */
(function () {
  if (window.matchMedia('(max-width: 768px)').matches) return;
  document.write('<script src="vendor/p5.min.js?v=20260620-clean"><\/script>');
})();
