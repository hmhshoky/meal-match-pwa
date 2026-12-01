const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createEngine}=require('../sync-core.js');
const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
const document=n=>({recipes:[{name:n}],ingredients:[],pantry:[]});
const empty={recipes:[],ingredients:[],pantry:[]};
const validate=v=>{if(!v||!Array.isArray(v.recipes))throw Error('invalid document');return v;};
function server(initial=null){
 let row=clone(initial),writes=0;
 return {read:async()=>clone(row),write:async(data,revision)=>{
  writes++;if((row?.revision??null)!==revision)return{conflict:true};
  row={data:clone(data),revision:(revision??0)+1};return clone(row);
 },get row(){return clone(row)},get writes(){return writes}};
}
function device(remote,options={}){
 let cache=clone(options.cache??null),connected=options.online??true,shown=null,allowApply=true,failStore=false;
 const engine=createEngine({transport:options.transport??remote,store:{load:async()=>clone(cache),save:async value=>{if(failStore)throw Error('quota');cache=clone(value)}},initial:empty,validate,fingerprint:JSON.stringify,apply:v=>{shown=v},online:()=>connected,canApply:()=>allowApply,...options.engine});
 return {engine,get cache(){return clone(cache)},get shown(){return shown},set online(v){connected=v},set editing(v){allowApply=!v},set failStore(v){failStore=v}};
}
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return{promise,resolve}};

test('First login reads without writing an empty document; first edit is durable and inserted',async()=>{
 const remote=server(),a=device(remote);await a.engine.start();
 assert.equal(remote.writes,0);assert.equal(a.engine.status().loaded,true);
 await a.engine.accept(document('Pasta'));assert(a.engine.status().durable);assert(a.cache.pending);
 await a.engine.sync();assert.equal(remote.row.revision,1);assert(!a.engine.status().pending);
});
test('A second device reads changes and can save the next revision',async()=>{
 const remote=server(),a=device(remote);await a.engine.start();await a.engine.accept(document('Pasta'));await a.engine.sync();
 const b=device(remote);await b.engine.start();assert.deepEqual(b.shown,document('Pasta'));
 await b.engine.accept(document('Suppe'));await b.engine.sync();await a.engine.sync();
 assert.deepEqual(a.shown,document('Suppe'));assert.equal(remote.row.revision,2);
});
test('Offline changes survive a reload and upload after reconnect',async()=>{
 const remote=server({data:document('Pasta'),revision:1}),a=device(remote);await a.engine.start();a.online=false;
 await a.engine.accept(document('Offline'));await a.engine.sync();assert.equal(remote.row.revision,1);
 const b=device(remote,{cache:a.cache,online:false});await b.engine.start();assert.deepEqual(b.shown,document('Offline'));assert(b.engine.status().durable);assert(b.engine.status().pending);
 b.online=true;await b.engine.sync();assert.deepEqual(remote.row.data,document('Offline'));assert.equal(remote.row.revision,2);
});
test('Simultaneous edits never overwrite silently; choosing remote retains a local backup',async()=>{
 const remote=server({data:document('Original'),revision:1}),a=device(remote),b=device(remote);
 await a.engine.start();await b.engine.start();await a.engine.accept(document('PC'));await b.engine.accept(document('Handy'));
 await a.engine.sync();await b.engine.sync();assert(b.engine.status().conflict);assert.deepEqual(remote.row.data,document('PC'));assert.deepEqual(b.engine.data(),document('Handy'));
 assert(await b.engine.resolve('remote'));assert.deepEqual(b.shown,document('PC'));assert.deepEqual(b.engine.backup().local,document('Handy'));assert.deepEqual(b.engine.backup().remote,document('PC'));
});
test('Choosing local uses a fresh compare-and-swap and keeps both alternatives',async()=>{
 const remote=server({data:document('A'),revision:1}),a=device(remote),b=device(remote);await a.engine.start();await b.engine.start();
 await a.engine.accept(document('PC'));await a.engine.sync();await b.engine.accept(document('Handy'));await b.engine.sync();
 assert(await b.engine.resolve('local'));assert.deepEqual(remote.row.data,document('Handy'));assert.equal(remote.row.revision,3);assert.deepEqual(b.engine.backup().remote,document('PC'));
});
test('A newer cloud revision requires another review before choosing local',async()=>{
 const remote=server({data:document('A'),revision:1}),a=device(remote),b=device(remote);await a.engine.start();await b.engine.start();
 await a.engine.accept(document('PC'));await a.engine.sync();await b.engine.accept(document('Handy'));await b.engine.sync();
 await a.engine.accept(document('PC newer'));await a.engine.sync();assert.equal(await b.engine.resolve('local'),false);assert.equal(remote.row.revision,3);assert.deepEqual(b.engine.status().conflict.remote.data,document('PC newer'));
});
test('Edits arriving during a write remain queued for the next revision',async()=>{
 const remote=server({data:document('A'),revision:1}),gate=deferred(),started=deferred();
 const a=device(remote,{transport:{read:remote.read,write:async(...args)=>{started.resolve();await gate.promise;return remote.write(...args)}}});await a.engine.start();
 await a.engine.accept(document('B'));const syncing=a.engine.sync();await started.promise;
 await a.engine.accept(document('C'));gate.resolve();await syncing;assert(a.engine.status().pending);assert.deepEqual(remote.row.data,document('B'));
 await a.engine.sync();assert.deepEqual(remote.row.data,document('C'));assert(!a.engine.status().pending);
});
test('Edits arriving during a read are saved against the original revision',async()=>{
 const remote=server({data:document('A'),revision:1}),a=device(remote);await a.engine.start();
 const gate=deferred(),started=deferred(),original=remote.read;remote.read=async()=>{started.resolve();await gate.promise;return original()};
 const syncing=a.engine.sync();await started.promise;await a.engine.accept(document('Local'));gate.resolve();await syncing;
 assert.deepEqual(remote.row.data,document('Local'));assert.equal(remote.row.revision,2);
});
test('A lost server response is acknowledged on retry, without an extra write',async()=>{
 const remote=server(),a=device(remote,{transport:{read:remote.read,write:async(...args)=>{const result=await remote.write(...args);if(!result.conflict)throw Error('lost response');return result}}});
 await a.engine.start();await a.engine.accept(document('A'));await a.engine.sync();assert(a.engine.status().pending);assert.equal(remote.row.revision,1);
 await a.engine.sync();assert(!a.engine.status().pending);assert.equal(remote.row.revision,1);assert(!a.engine.status().conflict);
});
test('An open editor defers cloud changes without advancing the local base',async()=>{
 const remote=server({data:document('A'),revision:1}),a=device(remote),b=device(remote);await a.engine.start();await b.engine.start();a.editing=true;
 await b.engine.accept(document('B'));await b.engine.sync();await a.engine.sync();assert(a.engine.status().remotePending);assert.equal(a.engine.status().revision,1);assert.deepEqual(a.shown,document('A'));
 await a.engine.accept(document('Unsaved editor'));await a.engine.sync();assert(a.engine.status().conflict);assert.deepEqual(remote.row.data,document('B'));
});
test('Closing an unchanged editor applies the deferred remote document',async()=>{
 const remote=server({data:document('A'),revision:1}),a=device(remote);await a.engine.start();a.editing=true;await remote.write(document('B'),1);await a.engine.sync();
 a.editing=false;await a.engine.sync();assert.deepEqual(a.shown,document('B'));assert(!a.engine.status().remotePending);
});
test('Storage failures keep pending data unsafe to reload until saved',async()=>{
 const remote=server(),a=device(remote);await a.engine.start();a.online=false;a.failStore=true;
 await assert.rejects(a.engine.accept(document('Local')));assert(a.engine.status().storageError);assert.equal(a.engine.status().durable,false);
 a.failStore=false;await a.engine.accept(document('Local 2'));assert(a.engine.status().durable);
});
test('First login with unavailable cloud stays gated; existing cached data remains usable',async()=>{
 const transport={read:async()=>{throw Error('offline')},write:async()=>{throw Error('offline')}};
 const a=device(null,{transport});await a.engine.start();assert.equal(a.engine.status().loaded,false);assert(a.engine.status().error);
 const b=device(null,{transport,cache:{data:document('Cached'),base:document('Cached'),revision:2,pending:false}});await b.engine.start();assert(b.engine.status().loaded);assert.deepEqual(b.shown,document('Cached'));
});
test('Server deletion creates a conflict and cannot silently erase recipes',async()=>{
 const a=device(server(),{cache:{data:document('A'),base:document('A'),revision:1,pending:false}});await a.engine.start();assert(a.engine.status().conflict);assert.deepEqual(a.engine.data(),document('A'));
});
test('Invalid revision responses cannot mark a write as synchronized',async()=>{
 const remote=server(),a=device(remote,{transport:{read:remote.read,write:async data=>({data,revision:99})}});await a.engine.start();await a.engine.accept(document('A'));await a.engine.sync();assert(a.engine.status().pending);assert(a.engine.status().error);
});
test('Stopping an engine discards late network results',async()=>{
 const gate=deferred(),a=device(null,{transport:{read:()=>gate.promise,write:async()=>null}});const start=a.engine.start();a.engine.stop();gate.resolve({data:document('Late'),revision:1});await start;assert.equal(a.shown,null);
});

test('Manual startup restores pending local data without any cloud read or write',async()=>{
 const remote=server({data:document('A'),revision:1});let reads=0;
 const a=device(remote,{cache:{data:document('Local'),base:document('A'),revision:1,pending:true},transport:{read:async()=>{reads++;return remote.read()},write:remote.write}});
 await a.engine.start({sync:false});assert.equal(reads,0);assert.equal(remote.writes,0);assert.deepEqual(a.shown,document('Local'));assert(a.engine.status().pending);assert(a.engine.status().ready);
 await a.engine.sync();assert.equal(remote.writes,1);assert.deepEqual(remote.row.data,document('Local'));
});
test('Manual startup on a new device stays gated until an explicit cloud read',async()=>{
 const remote=server({data:document('Cloud'),revision:1}),a=device(remote);await a.engine.start({sync:false});assert(a.engine.status().ready);assert(!a.engine.status().loaded);
 await assert.rejects(a.engine.accept(document('Too early')));await a.engine.sync();assert.deepEqual(a.shown,document('Cloud'));assert.equal(remote.writes,0);
});
test('Reverting to the base clears pending changes and avoids an unnecessary write',async()=>{
 const remote=server({data:document('A'),revision:1}),a=device(remote);await a.engine.start();await a.engine.accept(document('B'));assert(a.engine.status().pending);
 await a.engine.accept(document('A'));assert(!a.engine.status().pending);await a.engine.sync();assert.equal(remote.writes,0);
 const emptyRemote=server(),b=device(emptyRemote);await b.engine.start();await b.engine.accept(document('New'));await b.engine.accept(empty);assert(!b.engine.status().pending);await b.engine.sync();assert.equal(emptyRemote.writes,0);
});
