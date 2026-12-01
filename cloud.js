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
  let authError = '', cacheError = '', timer = null, channel = null, serial = 0, releaseEditor = null, queued = Promise.resolve();
  let dbPromise, activatingUser = null, queuedChanges = 0;
  function database() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('Lokales Speichern wird von diesem Browser nicht unterstützt.')); return; }
      const request = indexedDB.open('meal-match-cloud-v1', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('documents');
      request.onerror = () => reject(new Error('Der lokale Speicher konnte nicht geöffnet werden.'));
      request.onblocked = () => reject(new Error('Bitte schließe andere Meal-Match-Tabs und versuche es erneut.'));
      request.onsuccess = () => { const db = request.result; db.onversionchange = () => db.close(); resolve(db); };
    });
    return dbPromise;
  }
  function storage(id) {
    const key = URL + ':' + id;
    return {
      async load() {
        const db = await database();
        return new Promise((resolve, reject) => {
          const transaction = db.transaction('documents', 'readonly');
          const request = transaction.objectStore('documents').get(key);
          request.onsuccess = () => resolve(request.result || null);
          request.onerror = () => reject(request.error);
        });
      },
      async save(value) {
        const db = await database();
        return new Promise((resolve, reject) => {
          const transaction = db.transaction('documents', 'readwrite');
          transaction.objectStore('documents').put(value, key);
          transaction.oncomplete = () => resolve();
          transaction.onabort = transaction.onerror = () => reject(transaction.error || new Error('Lokales Speichern fehlgeschlagen.'));
        });
      }
    };
  }
  function remember(user) { try { if (user) localStorage.setItem(hintKey, JSON.stringify({id:user.id,email:user.email})); else localStorage.removeItem(hintKey); } catch (_) {} }
  function remembered() { try { return JSON.parse(localStorage.getItem(hintKey) || 'null'); } catch (_) { return null; } }
  const online = () => navigator.onLine !== false;
  function message(error) {
    if (!online() || /fetch|network/i.test(error?.message || '')) return 'Die Verbindung ist gerade nicht verfügbar. Versuche es mit Internet erneut.';
    if (/invalid login|invalid credentials/i.test(error?.message || '')) return 'E-Mail oder Passwort stimmen nicht.';
    if (/email not confirmed/i.test(error?.message || '')) return 'Deine E-Mail-Adresse ist noch nicht bestätigt.';
    if (/42P01|PGRST205/.test(error?.code || '')) return 'Die Tabelle meal_match_state fehlt. Bitte den SQL-Block im Supabase-Projekt prüfen.';
    if (/42501/.test(error?.code || '')) return 'Der Datenzugriff wurde abgelehnt. Bitte die SQL-Zugriffsregeln prüfen.';
    return error?.message || 'Der Vorgang konnte nicht abgeschlossen werden.';
  }
  function transport(id) {
    async function request(method, data, revision) {
      const {data:auth,error:authError}=await client.auth.getSession();
      if(authError)throw new Error(message(authError));
      const session=auth?.session;
      if(!session||session.user.id!==id)throw new Error('Bitte mit dem zu diesem Datenstand gehörenden Konto anmelden.');
      const query=new URLSearchParams({select:'user_id,data,revision,updated_at'});
      if(method!=='POST')query.set('user_id','eq.'+id);
      if(method==='PATCH')query.set('revision','eq.'+revision);
      const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
      try{
        const response=await fetch(URL+'/rest/v1/meal_match_state?'+query,{method,signal:controller.signal,headers:{apikey:KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json',Prefer:'return=representation'},...(method==='GET'?{}:{body:JSON.stringify({data})})});
        const body=await response.json();
        if(!response.ok){if(body.code==='23505')return{conflict:true};throw new Error(message(body));}
        if(!Array.isArray(body)||body.length>1)throw new Error('Die Cloud liefert einen ungültigen Datenstand.');
        const row=body[0]||null;
        if(row&&row.user_id!==id)throw new Error('Der Cloudstand gehört zu einem anderen Konto.');
        return row;
      }finally{clearTimeout(timeout);}
    }
    return{read:()=>request('GET'),write:async(data,revision)=>await request(revision===null?'POST':'PATCH',data,revision)||{conflict:true}};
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
    clearTimeout(timer); timer = null; engine?.stop(); engine = null;
    if (channel) { client?.removeChannel(channel).catch(() => {}); channel = null; }
    releaseEditor?.(); releaseEditor = null;
  }
  function renderStatus() {
    const status = engine?.status();
    if(engine&&status?.ready&&status.loaded&&!status.pending&&!status.conflict&&bridge.fingerprint(bridge.state())===bridge.fingerprint(engine.data()))bridge.ackCloud();
    const available = Boolean(account && status?.ready && status.loaded && !secondary);
    app.hidden = !available || recovering;
    document.querySelectorAll('[data-action="load-file"],[data-action="download-data"]').forEach(button => { button.disabled = !available || bridge.fileBusy(); });
    document.querySelectorAll('[data-cloud-action="account"]').forEach(button => { button.hidden = !account; });
    document.querySelectorAll('[data-cloud-action="login"]').forEach(button => { button.hidden = Boolean(account); });
    const save = document.querySelector('[data-action="save-file"]');
    if (save) {
      save.textContent = status?.conflict ? 'Konflikt lösen' : 'Synchronisieren';
      save.disabled = !available || status.saving || (!status.pending && !status.error && !status.remotePending && !status.conflict);
      save.title = 'Änderungen werden automatisch gespeichert.';
    }
    const name = document.getElementById('file-name'), note = document.getElementById('file-status');
    if (name) name.textContent = account ? (account.email || 'Meal Match') : 'Meal Match Cloud';
    let text = !client ? 'Cloud-Verbindung konnte nicht gestartet werden' : !account ? 'Bitte anmelden' : secondary ? 'In einem anderen Tab geöffnet' : !status?.ready ? 'Dein Stand wird geladen …' : !status.loaded ? 'Cloudstand noch nicht verfügbar' : status.conflict ? 'Gleichzeitige Änderungen · Auswahl nötig' : status.storageError ? 'Lokale Sicherung fehlgeschlagen' : status.saving ? 'Wird abgeglichen …' : status.pending ? (!online() ? 'Offline gespeichert · Abgleich folgt' : 'Änderungen werden gespeichert …') : status.error ? 'Cloud gerade nicht erreichbar' : status.remotePending ? 'Neuer Stand · Fenster schließen zum Laden' : !online() ? 'Offline · Stand auf diesem Gerät' : status.revision === null ? 'Bereit · lade einmal deine aktuelle JSON' : 'Synchronisiert';
    if (note) { note.textContent = text; note.classList.toggle('file-dirty',Boolean(status?.pending || status?.conflict || status?.storageError)); }
    document.querySelectorAll('[data-cloud-action="use-local"],[data-cloud-action="use-remote"]').forEach(button=>{button.disabled=Boolean(status?.saving);});
    if (!panel) return;
    if (!account || recovering || secondary || !available) {
      panel.hidden = false;
      const view = !client ? 'unavailable' : recovering ? 'recovery' : secondary ? 'secondary' : account ? 'loading' : 'login';
      // Keep input values and focus while background Auth events refresh their status.
      if (panel.dataset.view !== view) {
        panel.dataset.view = view;
        panel.innerHTML = view === 'login' ? '<div class="cloud-card"><span class="eyebrow">Dein Stand auf allen Geräten</span><h2>Bei Meal Match anmelden</h2><p>Rezepte, Vorrat und Einkauf werden automatisch gespeichert.</p><form id="cloud-login-form"><label for="cloud-email">E-Mail</label><input class="input" id="cloud-email" type="email" autocomplete="username" required><label for="cloud-password">Passwort</label><input class="input" id="cloud-password" type="password" autocomplete="current-password" required><p class="error-message" id="cloud-auth-error" role="alert"></p><button class="button primary" type="submit">Anmelden</button><button class="text-button" type="button" data-cloud-action="reset-password">Passwort vergessen</button></form></div>'
          : view === 'recovery' ? '<div class="cloud-card"><h2>Neues Passwort festlegen</h2><form id="cloud-password-form"><label for="cloud-new-password">Neues Passwort</label><input class="input" id="cloud-new-password" type="password" autocomplete="new-password" minlength="12" required><p class="error-message" id="cloud-auth-error" role="alert"></p><button class="button primary" type="submit">Passwort speichern</button></form></div>'
          : '<div class="cloud-card"><h2>' + (view === 'secondary' ? 'Meal Match ist bereits geöffnet' : view === 'unavailable' ? 'Cloud nicht verfügbar' : 'Dein Datenstand wird geladen') + '</h2><p>' + (view === 'secondary' ? 'Schließe den anderen Meal-Match-Tab auf diesem Gerät. PC und Handy können gleichzeitig geöffnet bleiben.' : view === 'unavailable' ? 'Lade die Seite mit Internet erneut. Deine JSON-Sicherungen kannst du weiterhin aufbewahren.' : 'Beim ersten Anmelden brauchst du Internet. Danach steht der zuletzt geladene Stand auch offline bereit.') + '</p><p class="error-message" id="cloud-auth-error" role="alert"></p><button class="button" data-cloud-action="retry">Erneut versuchen</button></div>';
      }
      const error = document.getElementById('cloud-auth-error');
      if (error) error.textContent = authError || status?.error || cacheError;
      panel.querySelectorAll('button[type="submit"]').forEach(button => { button.disabled = busy; });
    } else {
      const warning = status.conflict || status.storageError || status.error || status.remotePending || status.revision === null;
      panel.hidden = !warning;
      const type = status.conflict ? 'conflict' : status.storageError ? 'storage' : status.remotePending ? 'remote' : status.error ? 'error' : 'first';
      panel.dataset.view = type;
      panel.innerHTML = '<div class="cloud-notice '+(status.conflict||status.storageError?'attention':'')+'"><p>'+esc(status.conflict ? 'Auf zwei Geräten wurde gleichzeitig etwas geändert. Beide Stände sind erhalten.' : status.storageError || status.error || (status.remotePending ? 'Ein anderes Gerät hat Änderungen gespeichert. Schließe das geöffnete Fenster, um sie zu laden.' : 'Lade einmal deine neueste Handy-JSON. Danach übernimmt Meal Match das Speichern und Laden.'))+'</p><button class="button compact" data-cloud-action="'+(status.conflict?'conflict':type==='first'?'initial-import':'retry')+'">'+(status.conflict?'Stände vergleichen':type==='first'?'JSON laden':'Erneut versuchen')+'</button></div>';
    }
  }
  function schedule(delay = 650) {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      if (!engine) return;
      await queued.catch(() => {}); await engine.sync();
      if (engine.status().pending && !engine.status().conflict && !engine.status().error && online()) schedule();
    }, delay);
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
      engine=window.MealMatchSyncCore.createEngine({transport:transport(user.id),store:storage(user.id),initial:bridge.empty(),validate:bridge.validate,fingerprint:bridge.fingerprint,apply:bridge.applyCloud,canApply:()=>!bridge.dialogOpen(),online,changed:renderStatus});
      await engine.start();
      if(turn!==serial)return;
      if(online())channel=client.channel('meal-match:'+user.id).on('postgres_changes',{event:'*',schema:'public',table:'meal_match_state',filter:'user_id=eq.'+user.id},()=>schedule(150)).subscribe();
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
    const {data,error} = await client.auth.getSession();
    if (error) authError = message(error);
    if (data?.session) await sessionChanged('SIGNED_IN',data.session);
    if (engine) { await queued.catch(() => {}); await engine.sync(); }
    renderStatus();
  }
  window.MealMatchSync = {
    renderStatus,
    connected:()=>Boolean(account && engine?.status().loaded),
    canReload:()=>!bridge.dialogDirty() && (!engine?!bridge.meaningful():Boolean((engine.status().loaded || !bridge.meaningful()) && engine.status().durable && queuedChanges===0 && bridge.fingerprint(bridge.state())===bridge.fingerprint(engine.data()))),
    canReplace:()=>Boolean(account && engine?.status().loaded),
    async syncNow() { if (engine?.status().conflict) { conflictDialog(); return; } await queued.catch(()=>{}); await engine?.sync(); renderStatus(); },
    status:()=>engine?.status() || {ready:false,loaded:false,durable:false},
  };
  window.addEventListener('meal-match:change', () => {
    if (!engine?.status().ready || !engine.status().loaded) return;
    const target=engine,value=bridge.state();queuedChanges++;
    queued=queued.catch(()=>{}).then(()=>engine===target?target.accept(value):undefined).then(()=>{if(engine===target){cacheError='';schedule();}}).catch(error=>{if(engine===target){cacheError=message(error);renderStatus();}}).finally(()=>{if(engine===target){queuedChanges--;renderStatus();}});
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
      else if (action === 'login') { panel.hidden = false; document.getElementById('cloud-email')?.focus(); }
      else if (action === 'initial-import') bridge.loadFile();
      else if (action === 'conflict') conflictDialog();
      else if (action === 'account') bridge.dialog('Dein Konto','<p>'+esc(account?.email||'')+'</p><p class="muted">'+esc(document.getElementById('file-status').textContent)+'</p><p>JSON-Exporte bleiben als unabhängige Sicherung verfügbar.</p><div class="modal-footer"><button class="button" data-action="close-modal">Schließen</button>'+(engine?.status().backup?'<button class="button" data-cloud-action="export-backup">Konfliktsicherung laden</button>':'')+'<button class="button" data-cloud-action="logout">Auf diesem Gerät abmelden</button></div>');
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
        button.disabled = true;
        const resolved = await engine.resolve(action==='use-local'?'local':'remote');
        if (resolved) { bridge.closeDialog(); bridge.toast('Datenstand übernommen.'); }
        else { conflictDialog(); bridge.toast(engine.status().error || 'Bitte die Stände noch einmal prüfen.'); }
      }
    } catch (error) { bridge.toast(message(error)); }
  });
  window.addEventListener('online',()=>retry().catch(()=>{}));
  window.addEventListener('offline',renderStatus);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')schedule(100);});
  document.getElementById('modal').addEventListener('close',()=>schedule(50));
  setInterval(()=>{if(document.visibilityState!=='hidden')schedule(0);},20000);
  async function start() {
    try {
      if (!window.supabase?.createClient || !window.MealMatchSyncCore || !bridge) throw new Error('Die Cloud-Bibliothek konnte nicht geladen werden.');
      client = window.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce',storageKey:'meal-match-auth:fhclqhuuvepgkpthgmva'}});
      client.auth.onAuthStateChange((event,session)=>{setTimeout(()=>sessionChanged(event,session).catch(error=>{authError=message(error);renderStatus();}),0);});
      const {data,error} = await client.auth.getSession();
      if (error) authError = message(error);
      await sessionChanged('INITIAL_SESSION',data?.session || null);
    } catch (error) { authError=message(error); }
    renderStatus();
  }
  renderStatus(); start();
})();
