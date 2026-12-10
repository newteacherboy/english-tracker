/* Native phones use landscape only while a landscape game surface is active. */
(() => {
  'use strict';

  const capacitor = window.Capacitor;
  if (!capacitor?.isPluginAvailable?.('DmOrientation')) return;

  const plugin = capacitor.Plugins.DmOrientation;
  let managed;
  let surface = null;
  let landscape = false;
  let request = plugin.setLandscape({ enabled: false }).then(result => {
    managed = result.managed === true;
  }).catch(() => { managed = false; });

  function sync() {
    if (surface && !surface.isConnected) {
      surface = null;
      observer.disconnect();
    }
    const enabled = !!surface && !surface.closest('[hidden], [inert], [data-dm-nav-suspended]');
    if (enabled === landscape) return;
    landscape = enabled;
    request = request.then(() => {
      if (managed && enabled === landscape) return plugin.setLandscape({ enabled });
    }).catch(() => {});
  }

  const observer = new MutationObserver(sync);
  window.dmPhoneOrientation = {
    available: () => managed === true,
    setGame(owner, active) {
      if (!owner || (managed === false && active)) return false;
      if (active) {
        surface = owner;
        observer.observe(document.body, {
          childList: true, subtree: true, attributes: true,
          attributeFilter: ['hidden', 'inert', 'data-dm-nav-suspended']
        });
      } else if (surface === owner) {
        surface = null;
        observer.disconnect();
      }
      sync();
      return true;
    }
  };

  window.addEventListener('pagehide', () => {
    surface = null;
    observer.disconnect();
    sync();
  });
})();
