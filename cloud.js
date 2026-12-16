/* Supabase connection for the personal Meal Match application. Only a public browser key is included. */
(() => {
  'use strict';
  const URL = 'https://fhclqhuuvepgkpthgmva.supabase.co';
  const KEY = 'sb_publishable_WQCWdFvElgRvPzvwvVQAGA_lojeZ0AZ';
  const SITE = 'https://hmhshoky.github.io/meal-match-pwa/';
  const bridge = window.MealMatchBridge;
  const panel = document.getElementById('cloud-panel');
  const app = document.getElementById('app');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const hintKey = 'meal-match-account:fhclqhuuvepgkpthgmva';
  let client, engine = null, account = null, busy = false, recovering = false, secondary = false;
  let authError = '', cacheError = '', channel = null, serial = 0, releaseEditor = null, queued = Promise.resolve();
  let cloudTransport = null, observedRevision, hintError = '', versionCheck = null, checkEpoch = 0;
  let dbPromise, activatingUser = null, queuedChanges = 0;
  let transferring=false;
  function deadline(promise,label,ms=15000) {
    let timer;
    return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(label+' dauert zu lange. Bitte erneut versuchen.')),ms);})]).finally(()=>clearTimeout(timer));
  }
  function database() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('Lokales Speichern wird von diesem Browser nicht unterstützt.')); return; }
      const request = indexedDB.open('meal-match-cloud-v1', 1);
      const timeout=setTimeout(()=>reject(new Error('Der lokale Speicher antwortet nicht. Bitte andere Meal-Match-Tabs schließen und erneut versuchen.')),12000);
      request.onupgradeneeded = () => request.result.createObjectStore('documents');
      request.onerror = () => {clearTimeout(timeout);reject(new Error('Der lokale Speicher konnte nicht geöffnet werden.'));};
      request.onblocked = () => reject(new Error('Bitte schließe andere Meal-Match-Tabs und versuche es erneut.'));
      request.onsuccess = () => { clearTimeout(timeout); const db = request.result; db.onversionchange = () => db.close(); resolve(db); };
    });
    dbPromise=dbPromise.catch(error=>{dbPromise=null;throw error;});
    return dbPromise;
  }
  function storage(id) {
    const key = URL + ':' + id;
    return {
      async load() {
        const db = await database();
        return new Promise((resolve, reject) => {
          const transaction = db.transaction('documents', 'readonly');
          const timeout=setTimeout(()=>{transaction.abort();reject(new Error('Lokaler Speicher antwortet nicht.'));},12000);
          const request = transaction.objectStore('documents').get(key);
          request.onsuccess = () => {clearTimeout(timeout);resolve(request.result || null);};
          request.onerror = () => {clearTimeout(timeout);reject(request.error);};
        });
      },
      async save(value) {
        const db = await database();
        return new Promise((resolve, reject) => {
          const transaction = db.transaction('documents', 'readwrite');
          const timeout=setTimeout(()=>{transaction.abort();reject(new Error('Lokales Speichern dauert zu lange. Bitte erneut versuchen.'));},12000);
          transaction.objectStore('documents').put(value, key);
          transaction.oncomplete = () => {clearTimeout(timeout);resolve();};
          transaction.onabort = transaction.onerror = () => {clearTimeout(timeout);reject(transaction.error || new Error('Lokales Speichern fehlgeschlagen.'));};
        });
      }
    };
  }
  function remember(user) { try { if (user) localStorage.setItem(hintKey, JSON.stringify({id:user.id,email:user.email})); else localStorage.removeItem(hintKey); } catch (_) {} }
  function remembered() { try { return JSON.parse(localStorage.getItem(hintKey) || 'null'); } catch (_) { return null; } }
  const online = () => navigator.onLine !== false;
  function message(error) {
    if(error?.name==='AbortError')return 'Die Cloud antwortet nicht rechtzeitig. Bitte erneut versuchen.';
    if (!online() || /fetch|network/i.test(error?.message || '')) return 'Die Verbindung ist gerade nicht verfügbar. Versuche es mit Internet erneut.';
    if (/invalid login|invalid credentials/i.test(error?.message || '')) return 'E-Mail oder Passwort stimmen nicht.';
    if (/email not confirmed/i.test(error?.message || '')) return 'Deine E-Mail-Adresse ist noch nicht bestätigt.';
    if (/42P01|PGRST205/.test(error?.code || '')) return 'Die Tabelle meal_match_state fehlt. Bitte den SQL-Block im Supabase-Projekt prüfen.';
    if (/42501/.test(error?.code || '')) return 'Der Datenzugriff wurde abgelehnt. Bitte die SQL-Zugriffsregeln prüfen.';
    return error?.message || 'Der Vorgang konnte nicht abgeschlossen werden.';
  }
  function transport(id) {
    async function request(method, data, revision, columns = 'user_id,data,revision,updated_at') {
      const {data:auth,error:authError}=await deadline(client.auth.getSession(),'Die Anmeldung');
      if(authError)throw new Error(message(authError));
      const session=auth?.session;
      if(!session||session.user.id!==id)throw new Error('Bitte mit dem zu diesem Datenstand gehörenden Konto anmelden.');
      const query=new URLSearchParams({select:columns});
      if(method!=='POST')query.set('user_id','eq.'+id);
      if(method==='PATCH')query.set('revision','eq.'+revision);
      const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
      try{
        const response=await fetch(URL+'/rest/v1/meal_match_state?'+query,{method,signal:controller.signal,headers:{apikey:KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json',Prefer:'return=representation'},...(method==='GET'?{}:{body:JSON.stringify({data})})});
        if(response.status===402)throw new Error('Supabase hat den Cloudzugriff wegen eines Tarif- oder Nutzungslimits eingeschränkt. Dein lokaler Stand bleibt erhalten. Prüfe die Usage-Anzeige in Supabase.');
        const body=await response.json();
        if(!response.ok){if(body.code==='23505')return{conflict:true};throw new Error(message(body));}
        if(!Array.isArray(body)||body.length>1)throw new Error('Die Cloud liefert einen ungültigen Datenstand.');
        const row=body[0]||null;
        if(row&&row.user_id!==id)throw new Error('Der Cloudstand gehört zu einem anderen Konto.');
        return row;
      }finally{clearTimeout(timeout);}
    }
    return{read:()=>request('GET'),readRevision:async()=>{const row=await request('GET',undefined,undefined,'user_id,revision');if(row&&(!Number.isSafeInteger(row.revision)||row.revision<1))throw new Error('Die Cloud liefert eine ungültige Versionsnummer.');return row?.revision??null;},write:async(data,revision)=>await request(revision===null?'POST':'PATCH',data,revision)||{conflict:true}};
  }
  async function editorLock(id) {
    if (!navigator.locks?.request) return {ok:true};
    return new Promise(resolve => {
      navigator.locks.request('meal-match-editor:' + id, {ifAvailable:true}, lock => {
        if (!lock) { resolve({ok:false}); return; }
        return new Promise(release => resolve({ok:true,release}));
      }).catch(() => resolve({ok:false}));
    });
  }
  function stop() {
    engine?.stop(); engine = null; cloudTransport = null; observedRevision = undefined; hintError = ''; versionCheck = null; checkEpoch++;
    if (channel) { client?.removeChannel(channel).catch(() => {}); channel = null; }
    releaseEditor?.(); releaseEditor = null;
  }
  function observeRevision(revision) {
    if(revision===null){observedRevision=null;return;}
    if(!Number.isSafeInteger(revision)||revision<1)return;
    const floor=Math.max(engine?.status().revision??0,observedRevision??0);
    if(revision>=floor)observedRevision=revision;
  }
  function hasNewCloud(status=engine?.status()) {
    return Boolean(status&&Number.isSafeInteger(observedRevision)&&(status.revision===null||observedRevision>status.revision));
  }
  function renderStatus() {
    const status = engine?.status();
    if(engine&&status?.ready&&status.loaded&&!status.pending&&!status.conflict&&bridge.fingerprint(bridge.state())===bridge.fingerprint(engine.data()))bridge.ackCloud();
    const available = Boolean(account && status?.ready && status.loaded && !secondary);
    const remoteChanged = hasNewCloud(status);
    const needsSync = Boolean(status && (!status.loaded || status.pending || queuedChanges || status.error || hintError || status.storageError || status.remotePending || status.conflict || remoteChanged));
    app.hidden = !available || recovering;
    document.querySelectorAll('[data-action="load-file"],[data-action="download-data"]').forEach(button => { button.disabled = !available || bridge.fileBusy(); });
    document.querySelectorAll('[data-cloud-action="account"]').forEach(button => { button.hidden = !account; });
    document.querySelectorAll('[data-cloud-action="login"]').forEach(button => { button.hidden = Boolean(account); });
    const locked=!account||!status?.ready||secondary||recovering||transferring||status.saving||!online()||bridge.fileBusy();
    const upload=document.querySelector('[data-cloud-action="upload"]');
    const download=document.querySelector('[data-cloud-action="download"]');
    if(upload){upload.disabled=locked||!status.loaded||!(status.pending||queuedChanges);upload.title=upload.disabled?'Keine ausstehenden lokalen Änderungen':'Gerätestand hochladen und Cloudstand ersetzen';}
    if(download){download.disabled=locked||!(observedRevision!==undefined&&(!status.loaded||observedRevision!==null&&remoteChanged));download.title=download.disabled?'Keine neuen Cloud-Änderungen bekannt':'Cloudstand herunterladen und Gerätestand ersetzen';}
    const loading=document.getElementById('transfer-loading');
    if(loading){loading.hidden=!(busy||transferring||versionCheck||status?.saving||account&&!status?.ready);loading.setAttribute?.('aria-label',transferring?'Datenstand wird aktualisiert':'Vorgang läuft');}
    const name = document.getElementById('file-name'), note = document.getElementById('file-status');
    if (name) name.textContent = account ? (account.email || 'Meal Match') : 'Meal Match Cloud';
    let text = !client ? 'Cloud-Verbindung konnte nicht gestartet werden' : !account ? 'Bitte anmelden' : secondary ? 'In einem anderen Tab geöffnet' : !status?.ready ? 'Dein Stand wird geladen …' : !status.loaded ? 'Cloudstand per Klick laden' : status.conflict ? 'Stände unterscheiden sich · Upload'  : status.storageError || cacheError ? 'Lokale Sicherung fehlgeschlagen' : status.saving ? 'Wird abgeglichen …' : queuedChanges ? 'Wird auf diesem Gerät gespeichert …' : status.pending ? (!online() ? 'Offline gespeichert · Sync ausstehend' : 'Lokal gespeichert · Sync ausstehend') : status.error || hintError ? 'Cloud gerade nicht erreichbar' : status.remotePending ? 'Fenster schließen, dann synchronisieren' : remoteChanged ? 'Cloud geändert · zum Laden synchronisieren' : !online() ? 'Offline · Stand auf diesem Gerät' : status.revision === null ? 'Bereit · JSON laden oder neu beginnen' : 'Keine ausstehenden Änderungen';
    if (note) { note.textContent = text; note.classList.toggle('file-dirty',Boolean(status?.pending || status?.conflict || status?.storageError)); }
    document.querySelectorAll('[data-cloud-action="use-local"],[data-cloud-action="use-remote"]').forEach(button=>{button.disabled=Boolean(status?.saving);});
    document.querySelectorAll('[data-cloud-action="check-cloud"]').forEach(button=>{button.disabled=!account||!status?.ready||secondary||!online();});
    if (!panel) return;
    if (!account || recovering || secondary || !available) {
      panel.hidden = false;
      const view = !client ? 'unavailable' : recovering ? 'recovery' : secondary ? 'secondary' : account ? status?.ready && !status.loaded ? 'load-cloud' : 'loading' : 'login';
      // Keep input values and focus while background Auth events refresh their status.
      if (panel.dataset.view !== view) {
        panel.dataset.view = view;
        panel.innerHTML = view === 'login' ? '<div class="cloud-card"><span class="eyebrow">Dein Stand auf allen Geräten</span><h2>Bei Meal Match anmelden</h2><p>Änderungen bleiben auf deinem Gerät. Mit „Synchronisieren“ gleichst du sie mit deinen anderen Geräten ab.</p><form id="cloud-login-form"><label for="cloud-email">E-Mail</label><input class="input" id="cloud-email" type="email" autocomplete="username" required><label for="cloud-password">Passwort</label><input class="input" id="cloud-password" type="password" autocomplete="current-password" required><p class="error-message" id="cloud-auth-error" role="alert"></p><button class="button primary" type="submit">Anmelden</button><button class="text-button" type="button" data-cloud-action="reset-password">Passwort vergessen</button></form></div>'
          : view === 'recovery' ? '<div class="cloud-card"><h2>Neues Passwort festlegen</h2><form id="cloud-password-form"><label for="cloud-new-password">Neues Passwort</label><input class="input" id="cloud-new-password" type="password" autocomplete="new-password" minlength="12" required><p class="error-message" id="cloud-auth-error" role="alert"></p><button class="button primary" type="submit">Passwort speichern</button></form></div>'
          : '<div class="cloud-card"><h2>' + (view === 'secondary' ? 'Meal Match ist bereits geöffnet' : view === 'unavailable' ? 'Cloud nicht verfügbar' : view === 'load-cloud' ? 'Cloudstand laden' : 'Dein Datenstand wird geladen') + '</h2><p>' + (view === 'secondary' ? 'Schließe den anderen Meal-Match-Tab auf diesem Gerät. PC und Handy können gleichzeitig geöffnet bleiben.' : view === 'unavailable' ? 'Lade die Seite mit Internet erneut. Deine JSON-Sicherungen kannst du weiterhin aufbewahren.' : 'Tippe auf „Cloud laden“, um deinen gespeicherten Stand abzurufen. Danach bleiben Änderungen lokal, bis du wieder auf Synchronisieren tippst.') + '</p><p class="error-message" id="cloud-auth-error" role="alert"></p><button class="button" data-cloud-action="'+(view==='load-cloud'?'sync-now':'retry')+'">'+(view==='load-cloud'?'Cloud laden':'Erneut versuchen')+'</button></div>';
      }
      const error = document.getElementById('cloud-auth-error');
      if (error) error.textContent = authError || status?.error || cacheError || hintError;
      panel.querySelectorAll('button[type="submit"]').forEach(button => { button.disabled = busy; });
    } else {
      const warning = status.conflict || status.storageError || status.error || hintError || status.remotePending || (status.revision === null && !status.pending);
      panel.hidden = !warning;
      const type = status.conflict ? 'conflict' : status.storageError ? 'storage' : status.remotePending ? 'remote' : status.error || hintError ? 'error' : 'first';
      panel.dataset.view = type;
      panel.innerHTML = '<div class="cloud-notice '+(status.conflict||status.storageError?'attention':'')+'"><p>'+esc(status.conflict ? 'Die Stände unterscheiden sich. Upload überschreibt die Cloud mit diesem Gerät. Der Download-Pfeil übernimmt stattdessen den geänderten Cloudstand.' : status.storageError || status.error || hintError || (status.remotePending ? 'Schließe das geöffnete Fenster und tippe dann auf Synchronisieren, um den Cloudstand zu laden.' : 'Lade einmal deine neueste Handy-JSON und tippe danach auf Synchronisieren.'))+'</p><button class="button compact" data-cloud-action="'+(status.conflict?'check-cloud':type==='first'?'initial-import':'retry')+'">'+(status.conflict?'Cloud auf Änderungen prüfen':type==='first'?'JSON laden':'Erneut versuchen')+'</button></div>';
    }
  }
  // Check only the revision when the app is opened or focused. Never load recipes here.
  async function checkCloud(explicit=false) {
    if (!engine || !cloudTransport || !online()) { renderStatus(); return; }
    if (versionCheck) return versionCheck;
    const target = engine, wire = cloudTransport, epoch = checkEpoch;
    const request = (async () => {
      try {
        const revision = await wire.readRevision();
        if (engine === target && epoch === checkEpoch) { observeRevision(revision); hintError = '';  }
      } catch (error) { if (engine === target && epoch === checkEpoch) hintError = message(error); }
      finally { if (versionCheck === request) versionCheck = null; renderStatus(); }
    })();
    versionCheck = request; renderStatus();
    return request;
  }
  function acknowledged() {
    const status = engine?.status();
    if (!status || status.error || status.conflict || status.pending || status.remotePending) return;
    if (observedRevision === undefined || observedRevision === null || status.revision === null || observedRevision <= status.revision) observedRevision = status.revision;
    hintError = '';
  }
  async function syncNow() {
    const target = engine;
    if (!target || !target.status().ready || target.status().saving) return;
    if (target.status().conflict) { conflictDialog(); return; }
    if (!online()) { bridge.toast('Dein Stand bleibt lokal gespeichert. Zum Synchronisieren brauchst du Internet.'); return; }
    if (bridge.dialogOpen()) { bridge.toast('Schließe zuerst das geöffnete Fenster und tippe dann auf Synchronisieren.'); return; }
    checkEpoch++; hintError = '';
    await queued.catch(() => {});
    if (engine !== target) return;
    await target.sync();
    if (engine !== target) return;
    acknowledged(); renderStatus();
    const status = target.status();
    if (status.conflict) conflictDialog();
    else if (!status.error && !status.pending && !status.remotePending) bridge.toast('Mit der Cloud synchronisiert.');
  }
  async function updateNow(forcedDirection) {
    const target=engine;
    if(!target||!target.status().ready||target.status().saving||transferring)return;
    if(!online()){bridge.toast('Zum Aktualisieren brauchst du Internet.');return;}
    if(bridge.dialogOpen()&& !['cloud'].includes(document.getElementById('modal').dataset.kind)){bridge.toast('Schließe zuerst das geöffnete Fenster.');return;}
    const selected=forcedDirection || (!target.status().loaded?'remote':'local');
    transferring=true;checkEpoch++;hintError='';renderStatus();
    try {
      await queued.catch(()=>{});
      if(engine!==target)return;
      const done=await target.overwrite(selected);
      if(engine!==target)return;
      if(done){observeRevision(target.status().revision);acknowledged();if(document.getElementById('modal').dataset.kind==='cloud')bridge.closeDialog();bridge.toast(selected==='local'?'Cloudstand aktualisiert.':'Gerätestand aktualisiert.');}
      else hintError=target.status().error || 'Die Übertragung wurde nicht abgeschlossen. Bitte erneut versuchen.';
    } catch(error){if(engine===target)hintError=message(error);}
    finally {transferring=false;renderStatus();}
  }
  async function activate(user) {
    if(activatingUser===user.id)return;
    if(account?.id===user.id&&engine){renderStatus();return;}
    activatingUser=user.id;
    const turn=++serial;
    try{
      await queued.catch(()=>{});
      if(turn!==serial)return;
      stop();account=user;secondary=false;authError='';cacheError='';queued=Promise.resolve();queuedChanges=0;
      bridge.clear();remember(user);renderStatus();
      const lock=await editorLock(user.id);
      if(turn!==serial){lock.release?.();return;}
      if(!lock.ok){secondary=true;renderStatus();return;}
      releaseEditor=lock.release||null;
      cloudTransport=transport(user.id);
      engine=window.MealMatchSyncCore.createEngine({transport:cloudTransport,store:storage(user.id),initial:bridge.empty(),validate:bridge.validate,fingerprint:bridge.fingerprint,apply:bridge.applyCloud,canApply:()=>!bridge.dialogOpen(),online,changed:renderStatus});
      await engine.start({sync:false});
      if(turn!==serial)return;
      channel=client.channel('meal-match:'+user.id).on('postgres_changes',{event:'*',schema:'public',table:'meal_match_state',filter:'user_id=eq.'+user.id},payload=>{
        if(turn!==serial)return;
        const revision=payload.eventType==='DELETE'?null:payload.new?.revision;
        if(revision===null||Number.isSafeInteger(revision)){observeRevision(revision);renderStatus();}
        else checkCloud();
      }).subscribe(status=>{if(status==='SUBSCRIBED'&&turn===serial)checkCloud();});
      checkCloud();
      renderStatus();
    }finally{if(activatingUser===user.id)activatingUser=null;}
  }
  async function sessionChanged(event, session) {
    if (event === 'PASSWORD_RECOVERY') recovering = true;
    if (session?.user) { await activate(session.user); renderStatus(); return; }
    if (!online() && event==='INITIAL_SESSION') { const previous = remembered(); if (previous?.id) { await activate(previous); return; } }
    ++serial; await queued.catch(() => {}); stop(); queuedChanges=0; account = null; remember(null); bridge.clear(); renderStatus();
  }
  function counts(data) { return data ? data.recipes.length+' Rezepte · '+data.ingredients.length+' Zutaten · '+data.pantry.length+' im Vorrat' : 'Noch kein gespeicherter Cloudstand'; }
  function conflictDialog() {
    if (!engine?.status().conflict) return;
    const local = engine.data(), remote = engine.status().conflict.remote?.data;
    bridge.dialog('Gleichzeitige Änderungen','<p>Wähle, mit welchem Stand du weiterarbeiten möchtest. Beim Auflösen werden beide Stände zusätzlich auf diesem Gerät gesichert.</p><div class="conflict-stands"><section><h3>Dieses Gerät</h3><p>'+esc(counts(local))+'</p><button class="button" data-cloud-action="export-local">JSON sichern</button></section><section><h3>Cloud</h3><p>'+esc(counts(remote))+'</p><button class="button" data-cloud-action="export-remote" '+(!remote?'disabled':'')+'>JSON sichern</button></section></div><div class="modal-footer"><button class="button" data-action="close-modal">Später entscheiden</button><button class="button" data-cloud-action="use-remote">Cloudstand übernehmen</button><button class="button primary" data-cloud-action="use-local">Gerätestand übernehmen</button></div>');
  }
  async function retry() {
    authError = '';
    if (secondary && account) { const user = account; account = null; await activate(user); return; }
    if (!client) { location.reload(); return; }
    const {data,error} = await deadline(client.auth.getSession(),'Die Anmeldung');
    if (error) authError = message(error);
    if (data?.session) await sessionChanged('SIGNED_IN',data.session);
    if (engine) await updateNow();
    renderStatus();
  }
  window.MealMatchSync = {
    renderStatus,
    connected:()=>Boolean(account && engine?.status().loaded),
    canReload:()=>!bridge.dialogDirty() && (!engine?!bridge.meaningful():Boolean((engine.status().loaded || !bridge.meaningful()) && engine.status().durable && queuedChanges===0 && bridge.fingerprint(bridge.state())===bridge.fingerprint(engine.data()))),
    canReplace:()=>Boolean(account && engine?.status().loaded),
    syncNow, updateNow,
    status:()=>engine?.status() || {ready:false,loaded:false,durable:false},
  };
  window.addEventListener('meal-match:change', () => {
    if (!engine?.status().ready || !engine.status().loaded) return;

    const target=engine,value=bridge.state();queuedChanges++;
    queued=queued.catch(()=>{}).then(()=>engine===target?target.accept(value):undefined).then(()=>{if(engine===target){cacheError='';}}).catch(error=>{if(engine===target){cacheError=message(error);renderStatus();}}).finally(()=>{if(engine===target){queuedChanges--;renderStatus();}});
  });
  document.addEventListener('submit',async event=>{
    const form = event.target;
    if (!['cloud-login-form','cloud-password-form'].includes(form.id)) return;
    event.preventDefault(); if (busy || !client) return;
    busy = true; authError = ''; renderStatus();
    try {
      if (form.id === 'cloud-login-form') {
        const email = document.getElementById('cloud-email').value.trim(), password = document.getElementById('cloud-password').value;
        const {data,error} = await client.auth.signInWithPassword({email,password});
        if(document.getElementById('cloud-password'))document.getElementById('cloud-password').value = '';
        if (error) throw error;
        await sessionChanged('SIGNED_IN',data.session);
      } else {
        const password = document.getElementById('cloud-new-password').value;
        const {error} = await client.auth.updateUser({password});
        if (error) throw error;
        recovering = false; bridge.toast('Passwort gespeichert.'); renderStatus();
      }
    } catch (error) { authError = message(error); }
    finally { busy = false; renderStatus(); }
  });
  document.addEventListener('click',async event=>{
    const button = event.target.closest('[data-cloud-action]'); if (!button || button.disabled) return;
    const action = button.dataset.cloudAction;
    document.getElementById('file-menu').open = false;
    try {
      if (action === 'retry') await retry();
      else if (action === 'upload') { if(engine?.status().loaded&&(engine.status().pending||queuedChanges))await updateNow('local'); }
      else if (action === 'download') { if(observedRevision!==undefined&&(!engine?.status().loaded||hasNewCloud()))await updateNow('remote'); }
      else if (action === 'sync-now') await updateNow('remote');
      else if (action === 'check-cloud') { if(versionCheck)await versionCheck; await checkCloud(true); if(engine&&!engine.status().pending&&!engine.status().conflict&&observedRevision===engine.status().revision&&!hintError)bridge.toast('Keine neuen Cloud-Änderungen.'); }
      else if (action === 'login') { panel.hidden = false; document.getElementById('cloud-email')?.focus(); }
      else if (action === 'initial-import') bridge.loadFile();
      else if (action === 'conflict') await updateNow();
      else if (action === 'account') bridge.dialog('Dein Konto','<p>'+esc(account?.email||'')+'</p><p class="muted">'+esc(document.getElementById('file-status').textContent)+'</p><div class="modal-footer"><button class="button" data-action="close-modal">Schließen</button>'+(engine?.status().backup?'<button class="button" data-cloud-action="export-backup">Konfliktsicherung laden</button>':'')+'<button class="button" data-cloud-action="logout">Auf diesem Gerät abmelden</button></div>');
      else if (action === 'logout') {
        await queued.catch(()=>{}); await engine?.flushLocal();
        if (engine && !engine.status().durable) { bridge.toast('Sichere deinen Stand erst als JSON oder synchronisiere ihn.'); return; }
        remember(null);
        const {error} = await client.auth.signOut({scope:'local'}); if (error) throw error;
        bridge.closeDialog(); await sessionChanged('SIGNED_OUT',null);
      } else if (action === 'reset-password') {
        const email = document.getElementById('cloud-email')?.value.trim();
        if (!email || !document.getElementById('cloud-email').checkValidity()) { authError='Gib zuerst deine E-Mail-Adresse ein.'; renderStatus(); return; }
        const {error} = await client.auth.resetPasswordForEmail(email,{redirectTo:SITE}); if (error) throw error;
        authError = 'Falls das Konto existiert, erhältst du eine E-Mail zum Zurücksetzen.'; renderStatus();
      } else if (action === 'export-local') bridge.exportJSON(engine.data(),'meal-match-geraet.json');
      else if (action === 'export-remote') { const remote=engine.status().conflict?.remote?.data; if(remote)bridge.exportJSON(remote,'meal-match-cloud.json'); }
      else if (action === 'export-backup') { const backup=engine.backup(); if(backup?.local)bridge.exportJSON(backup.local,'meal-match-konfliktsicherung-geraet.json'); }
      else if (action === 'use-local' || action === 'use-remote') {
        await updateNow(action==='use-local'?'local':'remote');
      }
    } catch (error) { bridge.toast(message(error)); }
  });
  window.addEventListener('online',()=>{renderStatus();checkCloud();});
  window.addEventListener('focus',()=>checkCloud());
  window.addEventListener('offline',renderStatus);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkCloud();});
  document.getElementById('modal').addEventListener('close',renderStatus);
  async function start() {
    try {
      if (!window.supabase?.createClient || !window.MealMatchSyncCore || !bridge) throw new Error('Die Cloud-Bibliothek konnte nicht geladen werden.');
      client = window.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce',storageKey:'meal-match-auth:fhclqhuuvepgkpthgmva'}});
      client.auth.onAuthStateChange((event,session)=>{setTimeout(()=>sessionChanged(event,session).catch(error=>{authError=message(error);renderStatus();}),0);});
      const {data,error} = await deadline(client.auth.getSession(),'Die Anmeldung');
      if (error) authError = message(error);
      await sessionChanged('INITIAL_SESSION',data?.session || null);
    } catch (error) { authError=message(error); }
    renderStatus();
  }
  renderStatus(); start();
})();
