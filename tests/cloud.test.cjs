const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const inline=fs.readFileSync(path.join(root,'app.js'),'utf8');
const core=fs.readFileSync(path.join(root,'sync-core.js'),'utf8'),cloud=fs.readFileSync(path.join(root,'cloud.js'),'utf8');
const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
const reverseKeys=v=>Array.isArray(v)?v.map(reverseKeys):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).reverse().map(k=>[k,reverseKeys(v[k])])):v;
const fixture={format:'meal-match',schemaVersion:2,ingredients:[{id:'rice',name:'Reis',category:'Sonstiges'}],recipes:[{id:'bowl',name:'Reisbowl',items:[{ingredientId:'rice',role:'required'}]}],pantry:[]};
const settle=async()=>{for(let n=0;n<12;n++)await new Promise(r=>setImmediate(r));};
function browser({user=null,cache=new Map(),rows=new Map(),online=true,reorder=false}={}){
 const nodes=new Map(),docEvents={},winEvents={},requests=[],local=new Map(),timers=new Map(),intervals=new Map(),realtime=[];let quotaExceeded=false,hangAuth=false,nextTimer=0,authCallback,session=user?{user,access_token:'token-'+user.id}:null;
 function on(events,type,fn){(events[type]??=[]).push(fn)}
 function node(id){if(!nodes.has(id))nodes.set(id,{id,innerHTML:'',textContent:'',value:'',hidden:false,disabled:false,dataset:{},open:false,scrollTop:0,classList:{add(){},remove(){},toggle(){}},focus(){},close(){this.open=false},showModal(){this.open=true},contains(){return false},addEventListener(type,fn){on(docEvents,'node:'+id+':'+type,fn)},querySelector(){return null},querySelectorAll(){return[]}});return nodes.get(id)}
 const indexedDB={open(){const req={};queueMicrotask(()=>{req.result={transaction(_name,mode){const tx={objectStore(){return{get(key){const get={};queueMicrotask(()=>{get.result=clone(cache.get(key));get.onsuccess?.()});return get},put(value,key){cache.set(key,clone(value));queueMicrotask(()=>tx.oncomplete?.())}}}};return tx}};req.onsuccess?.()});return req}};
 const sdk={auth:{getSession:async()=>hangAuth?await new Promise(()=>{}):({data:{session}}),onAuthStateChange(fn){authCallback=fn;queueMicrotask(()=>fn('INITIAL_SESSION',session));return{}},signOut:async()=>{session=null;authCallback('SIGNED_OUT',null);return{}},signInWithPassword:async()=>({error:{message:'Invalid login credentials'}})},channel(){return{on(_event,_options,fn){realtime.push(fn);return this},subscribe(fn){if(fn)queueMicrotask(()=>fn('SUBSCRIBED'));return this}}},removeChannel:async()=>{}};
 const navigator={onLine:online},window={addEventListener:(type,fn)=>on(winEvents,type,fn),dispatchEvent:event=>{for(const fn of winEvents[event.type]??[])fn(event)},scrollTo(){},confirm(){return true},indexedDB,supabase:{createClient(){return sdk}}};
 const context=vm.createContext({window,navigator,indexedDB,localStorage:{getItem:key=>local.get(key)||null,setItem:(key,v)=>local.set(key,v),removeItem:key=>local.delete(key)},URL,URLSearchParams,AbortController,Blob,TextEncoder,CSS:{escape:s=>s},location:{hash:''},console,CustomEvent:class{constructor(type){this.type=type}},setTimeout(fn,ms){const id=++nextTimer;if(ms===0)queueMicrotask(fn);else timers.set(id,{fn,ms});return id},clearTimeout(id){timers.delete(id)},setInterval(fn,ms){const id=++nextTimer;intervals.set(id,{fn,ms});return id},clearInterval(id){intervals.delete(id)},document:{activeElement:null,visibilityState:'visible',getElementById:node,querySelector:node,querySelectorAll(){return[]},addEventListener:(type,fn)=>on(docEvents,type,fn)},fetch:async(url,options)=>{
  requests.push({url,options});if(quotaExceeded)return{ok:false,status:402,json:async()=>({message:'Quota exceeded'})};if(!navigator.onLine)throw Error('network offline');
  const parsed=new URL(url),id=options.headers.Authorization.replace('Bearer token-',''),row=rows.get(id);
  if(options.method==='GET')return{ok:true,json:async()=>row?[Object.fromEntries(parsed.searchParams.get('select').split(',').map(key=>[key,clone(row[key])]))]:[]};
  if(options.method==='POST'&&row)return{ok:false,json:async()=>({code:'23505'})};
  if(options.method==='PATCH'&&(!row||parsed.searchParams.get('revision')!=='eq.'+row.revision))return{ok:true,json:async()=>[]};
  const saved={user_id:id,data:JSON.parse(options.body).data,revision:(row?.revision??0)+1};rows.set(id,saved);return{ok:true,json:async()=>[reorder?reverseKeys(clone(saved)):clone(saved)]};
 }});
 vm.runInContext(inline,context);vm.runInContext(core,context);window.MealMatchSyncCore=context.MealMatchSyncCore;vm.runInContext(cloud,context);
 const run=code=>vm.runInContext(code,context);
 const click=async(action,id)=>{const event={target:{closest(selector){return selector==='[data-action]'?{dataset:{action,id},disabled:false}:null}}};for(const fn of docEvents.click??[])await fn(event)};
 const cloudClick=async action=>{const event={target:{closest(selector){return selector==='[data-cloud-action]'?{dataset:{cloudAction:action},disabled:false}:null}}};for(const fn of docEvents.click??[])await fn(event)};
 return{node,requests,cache,rows,navigator,run,click,cloudClick,set hangAuth(value){hangAuth=value},set quotaExceeded(value){quotaExceeded=value},
  async emit(type,windowEvent=true){for(const fn of (windowEvent?winEvents:docEvents)[type]??[])await fn({});await settle()},
  async tick(ms=60000){for(const [id,timer]of [...timers])if(timer.ms<=ms){timers.delete(id);await timer.fn()}for(const timer of intervals.values())for(let n=0;n<Math.floor(ms/timer.ms);n++)await timer.fn();await settle()},
  notify(row){for(const fn of realtime)fn({eventType:row?'UPDATE':'DELETE',new:row??{}})},
  get syncButton(){return node('[data-cloud-action="upload"]')},get downloadButton(){return node('[data-cloud-action="download"]')},
  import(data){context.fixture=JSON.stringify(data);run('window.MealMatchFiles.importText(fixture)')},sync:()=>run('window.MealMatchSync.syncNow()'),status:()=>clone(run('window.MealMatchSync.status()')),state:()=>clone(run('window.MealMatchBridge.state()')),switchUser(user){session={user,access_token:'token-'+user.id};authCallback('SIGNED_IN',session)}};
}
const user={id:'owner-a',email:'meal@example.test'};
test('Signed-out UI gates recipes behind login and sends no database requests',async()=>{
 const a=browser();await settle();assert(a.node('app').hidden);assert.equal(a.node('cloud-panel').dataset.view,'login');assert.equal(a.requests.length,0);
});
test('Actual app imports and stock clicks reach the outbox and authenticated REST writes',async()=>{
 const a=browser({user});await settle();await a.sync();assert(!a.node('app').hidden);assert.equal(a.requests.filter(r=>r.options.method!=='GET').length,0);
 a.import(fixture);await settle();assert(a.status().pending);assert(a.run('window.MealMatchSync.canReload()'));
 await a.sync();assert.equal(a.rows.get(user.id).revision,1);assert.equal(a.rows.get(user.id).data.recipes[0].name,'Reisbowl');
 await a.click('toggle-pantry','rice');await settle();await a.sync();assert.deepEqual(a.rows.get(user.id).data.pantry,['rice']);
 const patch=a.requests.find(r=>r.options.method==='PATCH');assert(new URL(patch.url).searchParams.has('revision'));assert.equal(patch.options.headers.Authorization,'Bearer token-owner-a');assert.deepEqual(Object.keys(JSON.parse(patch.options.body)),['data']);
});
test('Offline reload restores imported recipes and queued stock changes from IndexedDB',async()=>{
 const a=browser({user});await settle();await a.sync();a.import(fixture);await settle();await a.sync();a.navigator.onLine=false;await a.click('toggle-pantry','rice');await settle();
 const b=browser({user,cache:a.cache,rows:a.rows,online:false});await settle();assert(!b.node('app').hidden);assert.deepEqual(b.state().pantry,['rice']);assert(b.status().pending);
 b.navigator.onLine=true;await b.sync();assert.deepEqual(b.rows.get(user.id).data.pantry,['rice']);
});
test('JSON import confirms replacement of an existing synchronized cloud document',async()=>{
 const a=browser({user});await settle();await a.sync();a.import(fixture);await settle();await a.sync();
 a.import({...fixture,recipes:[]});assert.equal(a.node('modal').dataset.kind,'import-confirm');assert.equal(a.state().recipes.length,1);
 await a.click('confirm-import');await settle();await a.sync();assert.equal(a.rows.get(user.id).data.recipes.length,0);
});
test('Account switching clears the screen and keeps each account cache and rows separate',async()=>{
 const a=browser({user});await settle();await a.sync();a.import(fixture);await settle();await a.sync();
 const other={id:'owner-b',email:'other@example.test'};a.switchUser(other);await settle();await a.sync();assert.equal(a.state().recipes.length,0);
 a.import({...fixture,recipes:[{...fixture.recipes[0],name:'Anderes Konto'}]});await settle();await a.sync();
 assert.equal(a.rows.get(user.id).data.recipes[0].name,'Reisbowl');assert.equal(a.rows.get(other.id).data.recipes[0].name,'Anderes Konto');assert.equal(a.cache.size,2);
 await a.cloudClick('logout');await settle();assert(a.node('app').hidden);assert.equal(a.state().recipes.length,0);
});

const fullReads=a=>a.requests.filter(r=>r.options.method==='GET'&&new URL(r.url).searchParams.get('select').split(',').includes('data'));
const writes=a=>a.requests.filter(r=>r.options.method!=='GET');
const row=(name='Reisbowl',revision=1)=>({user_id:user.id,revision,data:{...clone(fixture),recipes:[{...clone(fixture.recipes[0]),name}]}});
test('Opening a new device checks only metadata; data loads exclusively after pressing Sync',async()=>{
 const rows=new Map([[user.id,row()]]),a=browser({user,rows});await settle();
 assert.equal(fullReads(a).length,0);assert.equal(writes(a).length,0);assert(a.node('app').hidden);assert.equal(a.downloadButton.disabled,false);assert.equal(a.syncButton.disabled,true);
 await a.cloudClick('sync-now');assert.equal(fullReads(a).length,1);assert.equal(a.state().recipes[0].name,'Reisbowl');assert(a.downloadButton.disabled);
});
test('Local edits enable the button and idle time never uploads them',async()=>{
 const a=browser({user,rows:new Map([[user.id,row()]])});await settle();await a.sync();a.requests.length=0;assert(a.syncButton.disabled);
 await a.click('toggle-pantry','rice');await settle();assert.equal(a.syncButton.disabled,false);assert(a.node('file-status').textContent.includes('Sync ausstehend'));assert(a.run('window.MealMatchSync.canReload()'));
 await a.tick();assert.equal(writes(a).length,0);assert.equal(fullReads(a).length,0);assert.deepEqual(a.rows.get(user.id).data.pantry,[]);
 await a.sync();assert.equal(writes(a).length,1);assert.deepEqual(a.rows.get(user.id).data.pantry,['rice']);assert(a.syncButton.disabled);
});
test('Online cached edits survive restart, focus, reconnection and auth refresh without upload',async()=>{
 const a=browser({user,rows:new Map([[user.id,row()]])});await settle();await a.sync();await a.click('toggle-pantry','rice');await settle();
 const b=browser({user,cache:a.cache,rows:a.rows});await settle();assert.deepEqual(b.state().pantry,['rice']);assert.equal(fullReads(b).length,0);assert.equal(writes(b).length,0);
 await b.emit('online');await b.emit('focus');await b.emit('visibilitychange',false);await b.emit('node:modal:close',false);b.switchUser(user);await settle();await b.tick();
 assert.equal(fullReads(b).length,0);assert.equal(writes(b).length,0);assert.equal(b.syncButton.disabled,false);
 await b.sync();assert.equal(writes(b).length,1);assert.deepEqual(b.rows.get(user.id).data.pantry,['rice']);
});
test('Realtime activates the button but cannot load cloud data before the next click',async()=>{
 const a=browser({user,rows:new Map([[user.id,row()]])});await settle();await a.sync();a.requests.length=0;
 const newer=row('Neuer Cloudstand',2);a.rows.set(user.id,newer);a.notify(newer);await settle();await a.tick();
 assert.equal(a.downloadButton.disabled,false);assert(a.syncButton.disabled);assert.equal(a.state().recipes[0].name,'Reisbowl');assert.equal(a.requests.length,0);
 await a.sync();assert.equal(a.state().recipes[0].name,'Neuer Cloudstand');assert.equal(fullReads(a).length,1);assert(a.syncButton.disabled);
});
test('A missed remote notification is detected by a metadata check when returning to the app',async()=>{
 const a=browser({user,rows:new Map([[user.id,row()]])});await settle();await a.sync();a.rows.set(user.id,row('Auf anderem Gerät',2));a.requests.length=0;
 await a.emit('visibilitychange',false);assert.equal(fullReads(a).length,0);assert.equal(writes(a).length,0);assert.equal(a.downloadButton.disabled,false);assert.equal(a.state().recipes[0].name,'Reisbowl');
 await a.sync();assert.equal(a.state().recipes[0].name,'Auf anderem Gerät');
});
test('Undoing the last local change disables Sync again without writing to the cloud',async()=>{
 const a=browser({user,rows:new Map([[user.id,row()]])});await settle();await a.sync();a.requests.length=0;
 await a.click('toggle-pantry','rice');await settle();assert.equal(a.syncButton.disabled,false);await a.click('undo');await settle();assert(a.syncButton.disabled);assert(!a.status().pending);assert.equal(writes(a).length,0);
});
test('Concurrent manual edits keep conflict protection; closing the dialog cannot upload',async()=>{
 const rows=new Map([[user.id,row()]]),a=browser({user,rows}),b=browser({user,rows});await settle();await a.sync();await b.sync();
 await a.click('toggle-pantry','rice');await b.click('plan','bowl');await settle();await a.sync();await b.sync();
 assert(b.status().conflict);assert.equal(b.node('modal').dataset.kind,'cloud');assert.deepEqual(rows.get(user.id).data.plan,[]);const count=writes(b).length;
 await b.emit('node:modal:close',false);await b.tick();assert.equal(writes(b).length,count);
 await b.cloudClick('use-local');assert(!b.status().conflict);assert.deepEqual(rows.get(user.id).data.plan,['bowl']);
});
test('Manual Sync waits for an open editor to close instead of discarding it',async()=>{
 const a=browser({user,rows:new Map([[user.id,row()]])});await settle();await a.sync();a.rows.set(user.id,row('Remote',2));a.notify(row('Remote',2));await a.click('detail','bowl');a.requests.length=0;
 await a.sync();assert.equal(fullReads(a).length,0);assert(a.node('modal').open);assert.equal(a.state().recipes[0].name,'Reisbowl');
 await a.click('close-modal');await a.emit('node:modal:close',false);assert.equal(fullReads(a).length,0);await a.sync();assert.equal(a.state().recipes[0].name,'Remote');
});

test('Explicit upload replaces a divergent cloud document; explicit check selects download',async()=>{
 const a=browser({user,rows:new Map([[user.id,row()]])});await settle();await a.sync();
 await a.click('toggle-pantry','rice');await settle();a.rows.set(user.id,row('Other device',2));
 assert.equal(a.syncButton.disabled,false);await a.cloudClick('upload');
 assert.deepEqual(a.rows.get(user.id).data.pantry,['rice']);assert.equal(a.rows.get(user.id).revision,3);assert(!a.status().pending);
 a.rows.set(user.id,row('Download this',4));await a.cloudClick('check-cloud');assert.equal(a.downloadButton.disabled,false);
 await a.cloudClick('download');assert.equal(a.state().recipes[0].name,'Download this');assert.equal(a.rows.get(user.id).revision,4);
 assert.equal(a.node('transfer-loading').hidden,true);
});

test('Stalled authentication ends the upload with an error and re-enables controls',async()=>{
 const a=browser({user,rows:new Map([[user.id,row()]])});await settle();await a.sync();await a.click('toggle-pantry','rice');await settle();
 a.hangAuth=true;const operation=a.run('window.MealMatchSync.updateNow()');await settle();assert.equal(a.node('transfer-loading').hidden,false);
 await a.tick(16000);await operation;assert.equal(a.node('transfer-loading').hidden,true);assert.equal(a.status().saving,false);assert(a.status().pending);assert.equal(a.syncButton.disabled,false);assert(a.status().error.includes('dauert zu lange'));
 a.hangAuth=false;await a.run('window.MealMatchSync.updateNow()');assert(!a.status().pending);
});

test('A metadata check cannot enable Download merely because there are local edits',async()=>{
 const a=browser({user,rows:new Map([[user.id,row()]])});await settle();await a.sync();await a.click('toggle-pantry','rice');await settle();
 await a.cloudClick('check-cloud');assert(a.downloadButton.disabled);assert.equal(a.syncButton.disabled,false);
 const count=a.requests.length;await a.cloudClick('download');assert.equal(a.requests.length,count);assert.deepEqual(a.state().pantry,['rice']);
});
test('JSONB key reordering cannot reject a successful cloud write or leave it pending',async()=>{
 const a=browser({user,rows:new Map([[user.id,row()]]),reorder:true});await settle();await a.sync();
 await a.click('toggle-pantry','rice');await settle();await a.run('window.MealMatchSync.updateNow()');
 assert.equal(a.status().error,'');assert.equal(a.status().pending,false);assert.equal(a.status().revision,2);
 assert.deepEqual(a.rows.get(user.id).data.pantry,['rice']);
});

test('Upload and Download remain independent when both devices have changes',async()=>{
 const a=browser({user,rows:new Map([[user.id,row()]])});await settle();await a.sync();assert(a.syncButton.disabled);assert(a.downloadButton.disabled);
 await a.click('toggle-pantry','rice');await settle();assert.equal(a.syncButton.disabled,false);assert(a.downloadButton.disabled);
 a.rows.set(user.id,row('Changed cloud',2));a.notify(row('Changed cloud',2));await settle();assert.equal(a.syncButton.disabled,false);assert.equal(a.downloadButton.disabled,false);
 await a.cloudClick('check-cloud');assert.equal(a.syncButton.disabled,false);assert.equal(a.downloadButton.disabled,false);
 await a.cloudClick('download');assert.deepEqual(a.state().pantry,[]);assert.equal(a.state().recipes[0].name,'Changed cloud');assert(a.syncButton.disabled);assert(a.downloadButton.disabled);
 a.requests.length=0;await a.cloudClick('upload');await a.cloudClick('download');assert.equal(a.requests.length,0);
});

test('Late notifications about an older own upload cannot unlock Download',async()=>{
 const a=browser({user,rows:new Map([[user.id,row()]])});await settle();await a.sync();
 await a.click('toggle-pantry','rice');await settle();await a.cloudClick('upload');
 await a.click('toggle-pantry','rice');await settle();await a.cloudClick('upload');assert.equal(a.status().revision,3);assert(a.downloadButton.disabled);
 a.notify(row('Delayed own notification',2));await settle();assert(a.downloadButton.disabled);
 a.notify(row('Actually newer cloud',4));await settle();assert.equal(a.downloadButton.disabled,false);
 a.notify(row('Delayed own notification',3));await settle();assert.equal(a.downloadButton.disabled,false);
});

test('A Supabase 402 restriction gives a clear error while preserving local changes',async()=>{
 const a=browser({user,rows:new Map([[user.id,row()]])});await settle();await a.sync();await a.click('toggle-pantry','rice');await settle();
 a.quotaExceeded=true;await a.cloudClick('upload');assert(a.status().pending);assert(a.status().durable);assert.deepEqual(a.state().pantry,['rice']);
 assert(a.status().error.includes('Nutzungslimits'));assert(a.status().error.includes('lokaler Stand bleibt erhalten'));assert.equal(a.node('transfer-loading').hidden,true);
 a.quotaExceeded=false;await a.cloudClick('upload');assert(!a.status().pending);assert(a.downloadButton.disabled);
});
