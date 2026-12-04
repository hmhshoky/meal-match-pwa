/* Cache the website and offer safe updates. Personal data is stored separately. */
(() => {
  'use strict';
  const status = { registration: null, updating: false, starting: false, bound: false };

  function render() {
    document.querySelectorAll('[data-update-action="update"]').forEach(button => {
      button.hidden = !status.registration?.waiting;
      button.disabled = status.updating;
    });
  }

  function offerUpdate() {
    if (!status.registration?.waiting) return;
    if (!window.MealMatchUpdates?.canReload()) {
      toast('Warte, bis dein Stand lokal gesichert ist, und übernimm oder schließe offene Eingaben.');
      return;
    }
    showModal(modalHeader('Meal Match aktualisieren?') + '<div class="modal-body"><p>Die Seite wird neu geöffnet. Dein Konto und der lokal gespeicherte Stand bleiben erhalten.</p><div class="modal-footer"><button class="button" data-action="close-modal">Abbrechen</button><button class="button primary" data-update-action="apply-update">Update laden</button></div></div>', 'update');
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-update-action]');
    if (!button || button.disabled) return;
    if (button.dataset.updateAction === 'update') offerUpdate();
    else if (button.dataset.updateAction === 'apply-update' && status.registration?.waiting) {
      if (!window.MealMatchUpdates?.canReload()) {
        toast('Warte zuerst auf die lokale Sicherung und schließe offene Eingaben.');
        return;
      }
      status.updating = true;
      render();
      status.registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
  });

  function checkForUpdate() {
    if (navigator.onLine === false) return;
    if (status.registration) status.registration.update().catch(() => {});
    else start();
  }
  window.addEventListener('online', checkForUpdate);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForUpdate();
  });

  async function start() {
    if (status.starting || !('serviceWorker' in navigator) || !window.isSecureContext) return;
    status.starting = true;
    if (!status.bound) {
      status.bound = true;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!status.updating) return;
        if (window.MealMatchUpdates?.canReload()) { location.reload(); return; }
        status.updating = false;
        toast('Das Update ist bereit. Sichere deinen Stand vor dem Neustart.');
        render();
      });
    }
    try {
      status.registration = await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' });
      const registration = status.registration;
      const watch = worker => worker?.addEventListener('statechange', render);
      registration.addEventListener('updatefound', () => watch(registration.installing));
      watch(registration.installing);
      render();
    } catch (_) { /* A failed cache update must not interrupt the website. */ }
    finally { status.starting = false; }
  }

  window.MealMatchUpdates.status = () => ({ updateAvailable: Boolean(status.registration?.waiting) });
  render();
  start();
})();
