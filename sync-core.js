/* Meal Match: durable local outbox and revision-checked cloud synchronization. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MealMatchSyncCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const copy = value => value == null ? value : JSON.parse(JSON.stringify(value));

  function createEngine(options) {
    const { transport, store, validate, fingerprint, initial, apply, changed = () => {}, canApply = () => true, online = () => true } = options;
    let data = validate(copy(initial)), base = null, revision = null, pending = false;
    let ready = false, loaded = false, saving = false, conflict = null, error = '', storageError = '';
    let remotePending = false, persisted = '', backup = null, stopped = false;
    let writes = Promise.resolve(), running = null;
    const same = (a, b) => a != null && b != null && fingerprint(a) === fingerprint(b);
    const status = () => ({ ready, loaded, pending, saving, conflict: copy(conflict), error, storageError, remotePending, revision, durable: !pending || persisted === fingerprint(data), backup: Boolean(backup), offline: !online() });
    const emit = () => { if (!stopped) changed(status()); };
    const record = () => ({ version: 1, data: copy(data), base: copy(base), revision, pending, conflict: copy(conflict), backup: copy(backup) });
    function persist() {
      const value = record(), savedFingerprint = fingerprint(value.data);
      writes = writes.catch(() => {}).then(async () => {
        try { await store.save(value); persisted = savedFingerprint; storageError = ''; }
        catch (_) { storageError = 'Auf diesem Gerät konnte nicht gespeichert werden. Sichere deinen Stand als JSON.'; throw new Error(storageError); }
        finally { emit(); }
      });
      return writes;
    }
    function checkedRow(row) {
      if (row === null) return null;
      if (!row || !Number.isSafeInteger(row.revision) || row.revision < 1) throw new Error('Die Cloud liefert eine ungültige Versionsnummer. Bitte die SQL-Einrichtung prüfen.');
      return { data: validate(copy(row.data)), revision: row.revision };
    }
    async function setConflict(row) {
      if (stopped) return;
      conflict = { remote: copy(row), detectedAt: new Date().toISOString() };
      remotePending = false; error = ''; await persist(); emit();
    }
    async function adopt(row, force = false) {
      if (stopped) return false;
      if (!force && !canApply()) { remotePending = true; emit(); return false; }
      const next = row ? row.data : validate(copy(initial));
      data = copy(next); base = row ? copy(next) : null; revision = row?.revision ?? null;
      pending = false; conflict = null; remotePending = false; loaded = true;
      apply(copy(data), { source: 'cloud' });
      await persist(); emit(); return true;
    }
    async function readLatest() { return checkedRow(await transport.read()); }
    async function send() {
      if (!pending) return;
      const sent = copy(data), expected = revision;
      const result = await transport.write(sent, expected);
      if (stopped) return;
      if (!result || result.conflict) {
        const latest = await readLatest();
        if (stopped) return;
        // A successful write may have lost its response. A matching server state is its acknowledgement.
        if (latest && same(latest.data, sent)) {
          base = copy(latest.data); revision = latest.revision; pending = !same(data, base);
          error = ''; loaded = true; await persist(); emit(); return;
        }
        await setConflict(latest); return;
      }
      const row = checkedRow(result);
      if ((expected === null && row.revision !== 1) || (expected !== null && row.revision !== expected + 1)) {
        throw new Error('Der Versionsschutz der Cloud stimmt nicht mit der App überein. Bitte die SQL-Einrichtung prüfen.');
      }
      if (!same(row.data, sent)) throw new Error('Die Cloud hat einen anderen Inhalt bestätigt. Dein Gerätestand bleibt für einen erneuten Versuch erhalten.');
      base = copy(row.data); revision = row.revision; pending = !same(data, sent);
      error = ''; loaded = true; await persist(); emit();
    }
    async function synchronize() {
      if (stopped || !online()) { emit(); return; }
      if (running) return running;
      if (saving) return;
      running = (async () => {
        saving = true; error = ''; emit();
        try {
          await writes.catch(() => {});
          if (conflict) { await setConflict(await readLatest()); return; }
          if (pending) { await send(); return; }
          const latest = await readLatest();
          if (stopped) return;
          if (pending) { await send(); return; } // A local edit arrived while the read was in flight.
          loaded = true;
          if (latest && same(data, latest.data)) {
            base = copy(latest.data); revision = latest.revision; remotePending = false; await persist();
          } else if (latest) await adopt(latest);
          else if (base !== null) await setConflict(null); // A server-side deletion must not silently erase the device.
          else { loaded = true; await persist(); }
        } catch (failure) { if (!stopped) error = failure.message || 'Die Cloud ist gerade nicht erreichbar.'; }
        finally { saving = false; running = null; emit(); }
      })();
      return running;
    }
    async function start({ sync = true } = {}) {
      try {
        const cached = await store.load();
        if (stopped) return;
        if (cached) {
          data = validate(copy(cached.data));
          base = cached.base == null ? null : validate(copy(cached.base));
          revision = cached.revision == null ? null : cached.revision;
          if (revision !== null && (!Number.isSafeInteger(revision) || revision < 1)) throw new Error('Ungültiger lokaler Versionsstand.');
          pending = Boolean(cached.pending); conflict = copy(cached.conflict || null); backup = copy(cached.backup || null);
          persisted = fingerprint(data); loaded = true; apply(copy(data), { source: 'cache' });
        }
      } catch (_) { storageError = 'Der lokale Stand konnte nicht gelesen werden. Die Cloud wird erneut geprüft.'; }
      if (sync) await synchronize();
      ready = true; emit();
    }
    async function accept(value) {
      if (stopped || !ready || !loaded) throw new Error('Bitte warte, bis dein Datenstand geladen ist.');
      const next = validate(copy(value));
      if (same(data, next)) return;
      data = next; pending = !same(data, base === null ? validate(copy(initial)) : base); error = ''; emit();
      await persist(); emit();
    }
    async function resolve(choice) {
      if (!conflict || stopped || !online()) return false;
      if (running) await running;
      if(saving)return false;
      saving = true; emit();
      try {
        const latest = await readLatest(), shown = conflict.remote;
        if (stopped) return false;
        if (choice === 'local' && ((latest?.revision ?? null) !== (shown?.revision ?? null))) {
          await setConflict(latest); error = 'Der Cloudstand hat sich erneut geändert. Bitte prüfe ihn noch einmal.'; return false;
        }
        backup = { local: copy(data), remote: copy(latest?.data || null), createdAt: new Date().toISOString() };
        await persist(); // Preserve both alternatives before either is replaced.
        if (choice === 'remote') return await adopt(latest, true);
        if (choice !== 'local') throw new Error('Ungültige Konfliktauswahl.');
        base = copy(latest?.data || null); revision = latest?.revision ?? null; conflict = null; pending = true;
        await persist(); await send(); return !conflict;
      } catch (failure) { error = failure.message || 'Der Abgleich ist fehlgeschlagen.'; return false; }
      finally { saving = false; emit(); }
    }
    async function overwrite(direction) {
      if (stopped || saving || !ready || !online()) return false;
      if (!['local','remote'].includes(direction)) throw new Error('Ungültige Übertragungsrichtung.');
      if (direction === 'local' && !loaded) return false;
      saving = true; error = ''; emit();
      try {
        await writes.catch(() => {});
        const latest = await readLatest();
        if (stopped) return false;
        if (direction === 'remote' && !latest && loaded) throw new Error('In der Cloud ist kein Datenstand vorhanden. Dein Gerätestand bleibt erhalten.');
        backup = {local:copy(data),remote:copy(latest?.data || null),createdAt:new Date().toISOString()};
        await persist();
        if (stopped) return false;
        if (direction === 'remote') return await adopt(latest,true);
        base=copy(latest?.data || null); revision=latest?.revision ?? null; conflict=null; pending=true;
        await persist(); await send();
        if(conflict) error='Während der Übertragung wurde die Cloud erneut geändert. Bitte nochmals auf Cloudstand updaten tippen.';
        return !conflict && !pending;
      } catch(failure) { error=failure.message || 'Die Übertragung ist fehlgeschlagen.'; return false; }
      finally { saving=false; emit(); }
    }
    return { start, accept, overwrite, sync: synchronize, resolve, status, data: () => copy(data), backup: () => copy(backup), flushLocal: () => writes, stop: () => { stopped = true; } };
  }
  return { createEngine };
});
