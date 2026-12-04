const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'..','updates.js'),'utf8');
const settle=async()=>{for(let n=0;n<3;n++)await new Promise(r=>setImmediate(r));};
function page({safe=true,waiting=true}={}){
 const events={},messages=[],toasts=[],dialogs=[],button={hidden:true,disabled:false};
 let reloads=0,checks=0,allowed=safe;
 const worker={postMessage:message=>messages.push(message)};
 const registration={waiting:waiting?worker:null,installing:null,update:async()=>{checks++},addEventListener:(type,fn)=>{events[type]=fn}};
 const navigator={onLine:true,serviceWorker:{register:async()=>registration,addEventListener:(type,fn)=>{events[type]=fn}}};
 const context=vm.createContext({window:{isSecureContext:true,MealMatchUpdates:{canReload:()=>allowed},addEventListener:(type,fn)=>{events[type]=fn}},navigator,location:{reload(){reloads++}},document:{visibilityState:'visible',querySelectorAll:()=>[button],addEventListener:(type,fn)=>{events[type]=fn}},toast:message=>toasts.push(message),modalHeader:title=>title,showModal:content=>dialogs.push(content)});
 vm.runInContext(source,context);
 return{button,navigator,events,messages,toasts,dialogs,registration,worker,set safe(v){allowed=v},get reloads(){return reloads},get checks(){return checks},click(action){events.click({target:{closest:()=>({dataset:{updateAction:action},disabled:false})}})}};
}
test('Available updates remain discoverable without an installation or cache-status flow',async()=>{
 const a=page();await settle();assert.equal(a.button.hidden,false);assert.equal(a.messages.length,0);
 a.click('update');assert.equal(a.dialogs.length,1);assert(a.dialogs[0].includes('apply-update'));
});
test('Unsafe local changes block both offering and activating a website update',async()=>{
 const a=page({safe:false});await settle();a.click('update');a.click('apply-update');assert.equal(a.dialogs.length,0);assert.equal(a.messages.length,0);assert.equal(a.toasts.length,2);
});
test('A safe explicit update activates the worker and reloads only when still safe',async()=>{
 const a=page();await settle();a.click('apply-update');assert.deepEqual(JSON.parse(JSON.stringify(a.messages)),[{type:'SKIP_WAITING'}]);
 a.events.controllerchange();assert.equal(a.reloads,1);
});
test('New unsaved input during activation prevents a forced reload',async()=>{
 const a=page();await settle();a.click('apply-update');a.safe=false;a.events.controllerchange();assert.equal(a.reloads,0);assert(a.toasts.at(-1).includes('Sichere deinen Stand'));
});
test('An ordinary service-worker activation never forces a reload',async()=>{
 const a=page();await settle();a.events.controllerchange();assert.equal(a.reloads,0);
});
test('Update checks resume with Internet and stay idle offline',async()=>{
 const a=page({waiting:false});await settle();assert(a.button.hidden);a.navigator.onLine=false;a.events.visibilitychange();await settle();assert.equal(a.checks,0);
 a.navigator.onLine=true;a.events.online();await settle();assert.equal(a.checks,1);
});
