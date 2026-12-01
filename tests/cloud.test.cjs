const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const inline=[...fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(s=>s.trim()).join('\n');
const core=fs.readFileSync(path.join(root,'sync-core.js'),'utf8'),cloud=fs.readFileSync(path.join(root,'cloud.js'),'utf8');
const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
const fixture={format:'meal-match',schemaVersion:2,ingredients:[{id:'rice',name:'Reis',category:'Sonstiges'}],recipes:[{id:'bowl',name:'Reisbowl',items:[{ingredientId:'rice',role:'required'}]}],pantry:[]};
const settle=async()=>{for(let n=0;n<12;n++)await new Promise(r=>setImmediate(r));};
function browser({user=null,cache=new Map(),rows=new Map(),online=true}={}){
 const nodes=new Map(),docEvents={},winEvents={},requests=[],local=new Map();let authCallback,session=user?{user,access_token:'token-'+user.id}:null;
 function on(events,type,fn){(events[type]??=[]).push(fn)}
 function node(id){if(!nodes.has(id))nodes.set(id,{id,innerHTML:'',textContent:'',value:'',hidden:false,disabled:false,dataset:{},open:false,scrollTop:0,classList:{add(){},remove(){},toggle(){}},focus(){},close(){this.open=false},showModal(){this.open=true},contains(){return false},addEventListener(){},querySelector(){return null},querySelectorAll(){return[]}});return nodes.get(id)}
 const indexedDB={open(){const req={};queueMicrotask(()=>{req.result={transaction(_name,mode){const tx={objectStore(){return{get(key){const get={};queueMicrotask(()=>{get.result=clone(cache.get(key));get.onsuccess?.()});return get},put(value,key){cache.set(key,clone(value));queueMicrotask(()=>tx.oncomplete?.())}}}};return tx}};req.onsuccess?.()});return req}};
 const sdk={auth:{getSession:async()=>({data:{session}}),onAuthStateChange(fn){authCallback=fn;queueMicrotask(()=>fn('INITIAL_SESSION',session));return{}},signOut:async()=>{session=null;authCallback('SIGNED_OUT',null);return{}},signInWithPassword:async()=>({error:{message:'Invalid login credentials'}})},channel(){return{on(){return this},subscribe(){return this}}},removeChannel:async()=>{}};
 const navigator={onLine:online},window={addEventListener:(type,fn)=>on(winEvents,type,fn),dispatchEvent:event=>{for(const fn of winEvents[event.type]??[])fn(event)},scrollTo(){},confirm(){return true},indexedDB,supabase:{createClient(){return sdk}}};
 const context=vm.createContext({window,navigator,indexedDB,localStorage:{getItem:key=>local.get(key)||null,setItem:(key,v)=>local.set(key,v),removeItem:key=>local.delete(key)},URL,URLSearchParams,AbortController,Blob,TextEncoder,CSS:{escape:s=>s},location:{hash:''},console,CustomEvent:class{constructor(type){this.type=type}},setTimeout(fn,ms){if(ms===0)queueMicrotask(fn);return 0},clearTimeout(){},setInterval(){},document:{activeElement:null,visibilityState:'visible',getElementById:node,querySelector:node,querySelectorAll(){return[]},addEventListener:(type,fn)=>on(docEvents,type,fn)},fetch:async(url,options)=>{
  requests.push({url,options});if(!navigator.onLine)throw Error('network offline');
  const parsed=new URL(url),id=options.headers.Authorization.replace('Bearer token-',''),row=rows.get(id);
  if(options.method==='GET')return{ok:true,json:async()=>row?[clone(row)]:[]};
  if(options.method==='POST'&&row)return{ok:false,json:async()=>({code:'23505'})};
  if(options.method==='PATCH'&&(!row||parsed.searchParams.get('revision')!=='eq.'+row.revision))return{ok:true,json:async()=>[]};
  const saved={user_id:id,data:JSON.parse(options.body).data,revision:(row?.revision??0)+1};rows.set(id,saved);return{ok:true,json:async()=>[clone(saved)]};
 }});
 vm.runInContext(inline,context);vm.runInContext(core,context);window.MealMatchSyncCore=context.MealMatchSyncCore;vm.runInContext(cloud,context);
 const run=code=>vm.runInContext(code,context);
 const click=async(action,id)=>{const event={target:{closest(selector){return selector==='[data-action]'?{dataset:{action,id},disabled:false}:null}}};for(const fn of docEvents.click??[])await fn(event)};
 const cloudClick=async action=>{const event={target:{closest(selector){return selector==='[data-cloud-action]'?{dataset:{cloudAction:action},disabled:false}:null}}};for(const fn of docEvents.click??[])await fn(event)};
 return{node,requests,cache,rows,navigator,run,click,cloudClick,import(data){context.fixture=JSON.stringify(data);run('window.MealMatchFiles.importText(fixture)')},sync:()=>run('window.MealMatchSync.syncNow()'),status:()=>clone(run('window.MealMatchSync.status()')),state:()=>clone(run('window.MealMatchBridge.state()')),switchUser(user){session={user,access_token:'token-'+user.id};authCallback('SIGNED_IN',session)}};
}
const user={id:'owner-a',email:'meal@example.test'};
test('Signed-out UI gates recipes behind login and sends no database requests',async()=>{
 const a=browser();await settle();assert(a.node('app').hidden);assert.equal(a.node('cloud-panel').dataset.view,'login');assert.equal(a.requests.length,0);
});
test('Actual app imports and stock clicks reach the outbox and authenticated REST writes',async()=>{
 const a=browser({user});await settle();assert(!a.node('app').hidden);assert.equal(a.requests.filter(r=>r.options.method!=='GET').length,0);
 a.import(fixture);await settle();assert(a.status().pending);assert(a.run('window.MealMatchSync.canReload()'));
 await a.sync();assert.equal(a.rows.get(user.id).revision,1);assert.equal(a.rows.get(user.id).data.recipes[0].name,'Reisbowl');
 await a.click('toggle-pantry','rice');await settle();await a.sync();assert.deepEqual(a.rows.get(user.id).data.pantry,['rice']);
 const patch=a.requests.find(r=>r.options.method==='PATCH');assert(new URL(patch.url).searchParams.has('revision'));assert.equal(patch.options.headers.Authorization,'Bearer token-owner-a');assert.deepEqual(Object.keys(JSON.parse(patch.options.body)),['data']);
});
test('Offline reload restores imported recipes and queued stock changes from IndexedDB',async()=>{
 const a=browser({user});await settle();a.import(fixture);await settle();await a.sync();a.navigator.onLine=false;await a.click('toggle-pantry','rice');await settle();
 const b=browser({user,cache:a.cache,rows:a.rows,online:false});await settle();assert(!b.node('app').hidden);assert.deepEqual(b.state().pantry,['rice']);assert(b.status().pending);
 b.navigator.onLine=true;await b.sync();assert.deepEqual(b.rows.get(user.id).data.pantry,['rice']);
});
test('JSON import confirms replacement of an existing synchronized cloud document',async()=>{
 const a=browser({user});await settle();a.import(fixture);await settle();await a.sync();
 a.import({...fixture,recipes:[]});assert.equal(a.node('modal').dataset.kind,'import-confirm');assert.equal(a.state().recipes.length,1);
 await a.click('confirm-import');await settle();await a.sync();assert.equal(a.rows.get(user.id).data.recipes.length,0);
});
test('Account switching clears the screen and keeps each account cache and rows separate',async()=>{
 const a=browser({user});await settle();a.import(fixture);await settle();await a.sync();
 const other={id:'owner-b',email:'other@example.test'};a.switchUser(other);await settle();assert.equal(a.state().recipes.length,0);
 a.import({...fixture,recipes:[{...fixture.recipes[0],name:'Anderes Konto'}]});await settle();await a.sync();
 assert.equal(a.rows.get(user.id).data.recipes[0].name,'Reisbowl');assert.equal(a.rows.get(other.id).data.recipes[0].name,'Anderes Konto');assert.equal(a.cache.size,2);
 await a.cloudClick('logout');await settle();assert(a.node('app').hidden);assert.equal(a.state().recipes.length,0);
});
