/* SR Kit's Navigator panels as TeXCast components. Part of demo_TeXCast_SRKit, MIT licence (see LICENSE).
   Load after vendor/SRKit/navigator/srkit-views.js. Each panel of SRKitViews becomes a component called
   srkit-<panel> (srkit-sky, srkit-map, srkit-spacetime, ...), whose parameters are those of SRKitViews.mount:
     \Component[script={<srkit-views.js>,<this file>}, width=90, height=60,
       params={preset=0, tau=0.1}, at={2}{tau=0.5, duration=4}]{srkit-map}
   TeXCast tweens tau (ship time as a fraction of the ride), so the ship flies between key steps. */
(function () {
  'use strict';
  for (const panel of window.SRKitViews.panels) {
    window.TeXCast.component('srkit-' + panel, {
      mount(el, params) {
        const view = window.SRKitViews.mount(el, Object.assign({}, params, { panel }));
        el.srkitView = view;   // for tests: the view, and its navigator
        return { update: (p) => view.update(p), destroy: () => view.destroy() };
      },
    });
  }
})();
