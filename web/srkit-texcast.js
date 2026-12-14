/* SR Kit's Navigator panels as TeXCast components. Part of demo_TeXCast_SRKit, MIT licence (see LICENSE).
   Load after vendor/SRKit/navigator/srkit-views.js. Each panel of SRKitViews becomes a component called
   srkit-<panel> (srkit-sky, srkit-map, srkit-spacetime, ...), whose parameters are those of SRKitViews.mount:
     \Component[script={<srkit-views.js>,<this file>}, width=90, height=60,
       params={preset=0, tau=0.1}, at={2}{tau=0.5, duration=4}]{srkit-map}
   TeXCast tweens tau (ship time as a fraction of the ride), so the ship flies between key steps. With marks=off the
   spacetime chart leaves its Penrose corners unnamed and reports them as points (iplus, iminus, izero, scriplus, ...)
   for \Label. */
(function () {
  'use strict';
  for (const panel of window.SRKitViews.panels) {
    window.TeXCast.component('srkit-' + panel, {
      mount(el, params, box) {
        const view = window.SRKitViews.mount(el, Object.assign({}, params, { panel }));
        el.srkitView = view;   // for tests: the view, and its navigator
        return { update: (p) => view.update(p), destroy: () => view.destroy(),
          // the Penrose diagram's corners and edges (view.points(), fractions from the top left) in mm from the
          // lower left, for labels set by LaTeX (\Label)
          anchors() {
            const W = box && box.width, H = box && box.height, pts = view.points ? view.points() : {}, out = {};
            if (!W || !H) return out;
            for (const [n, p] of Object.entries(pts)) out[n] = [p[0] * W, (1 - p[1]) * H, p[0] >= -0.01 && p[0] <= 1.01 && p[1] >= -0.01 && p[1] <= 1.01 ? 1 : 0];
            return out;
          } };
      },
    });
  }
})();
