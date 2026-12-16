'use strict';
// Jede Sitzung startet leer. Persönliche Daten stammen ausschließlich aus der manuell geladenen JSON.
const CATEGORY_NAMES = ['Fleisch & Fisch','Gemüse & Obst','Brot, Nudeln & Beilagen','Milchprodukte & Eier','Gewürze & Kräuter','Soßen & Vorrat','Sonstiges'];
const ALIASES = {
  'knobi':'Knoblauch','knoblauchzehe':'Knoblauch','knoblauchzehen':'Knoblauch','garlic':'Knoblauch',
  'knobi pulver':'Knoblauchpulver','knobipulver':'Knoblauchpulver','knoblauch pulver':'Knoblauchpulver','garlic powder':'Knoblauchpulver',
  'paprika pulver':'Paprikapulver','zwiebel pulver':'Zwiebelpulver','oregano pulver':'Oregano','oreganopulver':'Oregano','oregano gewurz':'Oregano',
  'ei':'Eier','egg':'Eier','eggs':'Eier','tomate':'Tomaten','tomatoes':'Tomaten','zwiebel':'Zwiebeln','rote zwiebel':'Rote Zwiebeln','fruhlingszwiebel':'Frühlingszwiebeln',
  'hahnchen brust':'Hähnchenbrust','chicken brust':'Hähnchenbrust','chicken breast':'Hähnchenbrust','hahnchenbrustfilet':'Hähnchenbrust',
  'chicken thigh':'Hähnchenschenkel','chicken thighs':'Hähnchenschenkel','hahnchenschenkel':'Hähnchenschenkel','chicken wings':'Hähnchenflügel','wings':'Hähnchenflügel',
  'hahnchen hack':'Hähnchenhackfleisch','hahnchenhack':'Hähnchenhackfleisch','rindhack':'Rinderhackfleisch','rinderhack':'Rinderhackfleisch','rindfleischhack':'Rinderhackfleisch',
  'arugula':'Rucola','rocket':'Rucola','fussili':'Fusilli','fusili':'Fusilli','udon':'Udon-Nudeln','udon nudeln':'Udon-Nudeln','schupfnudel':'Schupfnudeln',
  'kartoffel':'Kartoffeln','susskartoffeln':'Süßkartoffel','bagel high protein':'High-Protein-Bagel','protein bagel':'High-Protein-Bagel',
  'high protein wrap':'Protein-Wraps','high protein wraps':'Protein-Wraps','protein wrap':'Protein-Wraps','protein wraps':'Protein-Wraps',
  'pita brot':'Pitabrot','pita':'Pitabrot','taco gehause':'Taco-Schalen','taco schale':'Taco-Schalen','taco shells':'Taco-Schalen',
  'soja sosse':'Sojasoße','sojasauce':'Sojasoße','soy sauce':'Sojasoße','fish sauce':'Fischsoße','fischsauce':'Fischsoße',
  'reisweinessig':'Reisessig','reiswein essig':'Reisessig','reis essig':'Reisessig','rice vinegar':'Reisessig',
  'huhnerbruhe':'Hähnchenbrühe','huhnchenbruhe':'Hähnchenbrühe','chicken broth':'Hähnchenbrühe','tumeric':'Kurkuma','turmeric':'Kurkuma','coriander':'Koriander',
  'majo':'Mayonnaise','mayo':'Mayonnaise','light mayo':'Light-Mayonnaise','mayo light':'Light-Mayonnaise','light majo':'Light-Mayonnaise','majo light':'Light-Mayonnaise','light mayonnaise':'Light-Mayonnaise',
  'greek joghurt':'Griechischer Joghurt','greek yoghurt':'Griechischer Joghurt','greek yogurt':'Griechischer Joghurt','griechischer joghurt light':'Griechischer Light-Joghurt','greek joghurt light':'Griechischer Light-Joghurt','greek yoghurt light':'Griechischer Light-Joghurt','greek yogurt light':'Griechischer Light-Joghurt',
  'joghurt light':'Light-Joghurt','light joghurt':'Light-Joghurt','mozzarella light':'Light-Mozzarella','light mozzarella':'Light-Mozzarella','reduced fat mozzarella':'Light-Mozzarella','fettreduzierter mozzarella':'Light-Mozzarella',
  'mozzarella scheiben':'Mozzarellascheiben','mozzarella kase scheiben':'Mozzarellascheiben','scheibenkase':'Käsescheiben','kase scheiben':'Käsescheiben','low fat kase':'Light-Käse','light kase':'Light-Käse',
  'sauergurken':'Gewürzgurken','jalapeno':'Jalapeños','jalapenos':'Jalapeños','siracha':'Sriracha','sriracha sosse':'Sriracha','chillisosse':'Chilisoße','chilli sosse':'Chilisoße','chilliflocken':'Chiliflocken',
  'ketchup zero':'Zero-Ketchup','zero ketchup':'Zero-Ketchup','light curry ketchup':'Light-Curry-Ketchup','balsamico drizzle':'Balsamico-Creme','balsamico drizzle?':'Balsamico-Creme','frischer basilikum':'Basilikum'
};
const INGREDIENT_MERGES = {
  'hackfleisch':'Rinderhackfleisch','hack':'Rinderhackfleisch','hahnchen':'Hähnchenbrust','chicken':'Hähnchenbrust',
  'rote zwiebel':'Zwiebeln','rote zwiebeln':'Zwiebeln','schalotte':'Zwiebeln','schalotten':'Zwiebeln',
  'zero ketchup':'Ketchup','light ketchup':'Ketchup','light curry ketchup':'Curry-Ketchup',
  'light mayonnaise':'Mayonnaise','light joghurt':'Joghurt','griechischer light joghurt':'Griechischer Joghurt',
  'low fat greek joghurt':'Griechischer Joghurt','low fat greek yogurt':'Griechischer Joghurt',
  'light mozzarella':'Mozzarella','mozzarellascheiben':'Mozzarella','light kase':'Käse','kasescheiben':'Käse',
  'light frischkase':'Frischkäse','light gouda':'Gouda','light feta':'Feta'
};
const ICON_PATHS = {
  back:'<path d="M19 12H5m5-5-5 5 5 5"/>',
  undo:'<path d="M3 10h11a7 7 0 0 1 0 14M3 10l5-5m-5 5 5 5" transform="translate(0 -3)"/>',
  chevron:'<path d="m7 10 5 5 5-5"/>',
  swap:'<path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4"/>',
  more:'<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  pantry:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M4 10h16M8 6v1m0 7v3"/>',
  bag:'<path d="M5 7h14l2 14H3L5 7Z"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/>',
  check:'<path d="m5 12 4 4L19 6"/>', clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>', edit:'<path d="m16 3 5 5-12 12H4v-5L16 3ZM13 6l5 5"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>', upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 17v4h16v-4"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
  spark:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/>',
  sync:'<path d="M20 7h-5m5 0V2M4 17h5m-5 0v5M20 7a8 8 0 0 0-14-2M4 17a8 8 0 0 0 14 2"/>',
  settings:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>'
};
function icon(name){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(ICON_PATHS[name]||ICON_PATHS.grid)+'</svg>';}
function esc(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function fold(value){return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').toLowerCase().replace(/[-_]/g,' ').replace(/\s+/g,' ').trim();}
function canonicalName(value){
  let clean=String(value).trim().replace(/\s+/g,' ');
  const direct=INGREDIENT_MERGES[fold(clean)];if(direct)return direct;
  clean=ALIASES[fold(clean)]||clean;
  if(INGREDIENT_MERGES[fold(clean)])return INGREDIENT_MERGES[fold(clean)];
  const lean=clean.replace(/^(?:light|low[- ]fat|reduced[- ]fat|fettreduzierter?|fettarmer?)\s*[- ]\s*/i,'').replace(/\s*[- ]\s*(?:light|zero)$/i,'').trim();
  if(lean!==clean){clean=ALIASES[fold(lean)]||lean;}
  return INGREDIENT_MERGES[fold(clean)]||clean;
}
function uid(prefix){return prefix+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);}

function createInitialState(){
  return{format:'meal-match',schemaVersion:2,ingredients:[],recipes:[],pantry:[],plan:[],extras:[],checked:[],shoppingExcluded:[],extraRecipes:[],categories:[],ingredientGroups:[]};
}
function validateState(data){
  if(!data||typeof data!=='object'||Array.isArray(data)||![1,2].includes(data.schemaVersion)||(data.format!==undefined&&data.format!=='meal-match')||!Array.isArray(data.ingredients)||!Array.isArray(data.recipes))throw new Error('Diese Datei enthält keine gültigen Meal-Match-Daten.');
  if(data.ingredients.length>1500||data.recipes.length>300)throw new Error('Maximal 300 Rezepte und 1.500 Zutaten sind möglich.');
  const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(id);
  const validCategory=category=>typeof category==='string'&&category.trim().length>0&&category.trim()!=='__new__'&&category.length<=80;
  if(data.categories!==undefined&&(!Array.isArray(data.categories)||data.categories.length>100||data.categories.some(category=>!validCategory(category))))throw new Error('Die Zutatenkategorien in dieser Datei sind ungültig.');
  const categories=[...new Set((data.categories||[]).map(category=>category.trim()))];
  const ingredientIds=new Set(),recipeIds=new Set(),byName=new Map(),idMap=new Map(),ingredients=[];
  data.ingredients.forEach(i=>{
    if(!i||!validId(i.id)||ingredientIds.has(i.id)||typeof i.name!=='string'||!i.name.trim()||i.name.length>120)throw new Error('Ungültige oder doppelte Zutat in der Datei.');
    if(i.category!==undefined&&!validCategory(i.category))throw new Error('Ungültige Zutatenkategorie in der Datei.');
    ingredientIds.add(i.id);const name=canonicalName(i.name),key=fold(name),existing=byName.get(key);
    if(name.length>120)throw new Error('Ein Zutatenname darf höchstens 120 Zeichen lang sein.');
    if(existing){idMap.set(i.id,existing.id);return;}
    const item={...i,id:i.id,name,category:i.category===undefined?'Sonstiges':i.category.trim()};
    ingredients.push(item);byName.set(key,item);idMap.set(i.id,i.id);
  });
  if(new Set([...CATEGORY_NAMES,...categories,...ingredients.map(i=>i.category)]).size>100)throw new Error('Maximal 100 Zutatenkategorien sind möglich.');
  const recipes=data.recipes.map(r=>{
    if(!r||!validId(r.id)||recipeIds.has(r.id)||typeof r.name!=='string'||!r.name.trim()||r.name.length>140||!Array.isArray(r.items)||r.items.length>100)throw new Error('Ungültiges Rezept in der Datei.');
    if(r.subtitle!==undefined&&(typeof r.subtitle!=='string'||r.subtitle.length>200)||r.notes!==undefined&&(typeof r.notes!=='string'||r.notes.length>10000))throw new Error('Ungültiger Zusatztext in einem Rezept.');
    recipeIds.add(r.id);const seen=new Set(),merged=new Map();
    r.items.forEach(it=>{
      if(!it||!ingredientIds.has(it.ingredientId)||seen.has(it.ingredientId)||!['core','required','optional','necessary','additional'].includes(it.role))throw new Error('Ungültige Zutatenzuordnung in der Datei.');
      seen.add(it.ingredientId);const ingredientId=idMap.get(it.ingredientId),role=['optional','additional'].includes(it.role)?'optional':'required',existing=merged.get(ingredientId);
      if(!existing||role==='required')merged.set(ingredientId,{...it,ingredientId,role});
    });
    return{...r,id:r.id,name:r.name.trim(),subtitle:r.subtitle||'',notes:r.notes||'',items:[...merged.values()]};
  });
  const mappedList=(key,ids,mapping)=>{
    if(data[key]===undefined)return[];
    if(!Array.isArray(data[key])||data[key].some(id=>!ids.has(id)))throw new Error('Ungültige Verweise in „'+key+'“.');
    return[...new Set(data[key].map(id=>mapping?mapping.get(id):id))];
  };
  const pantry=mappedList('pantry',ingredientIds,idMap),plan=mappedList('plan',recipeIds),extras=mappedList('extras',ingredientIds,idMap),checked=mappedList('checked',ingredientIds,idMap),shoppingExcluded=mappedList('shoppingExcluded',ingredientIds,idMap);
  if(data.extraRecipes!==undefined&&(!Array.isArray(data.extraRecipes)||data.extraRecipes.length>30000))throw new Error('Ungültige Einkaufszuordnungen in der Datei.');
  const extraRecipes=[],originKeys=new Set();
  (data.extraRecipes||[]).forEach(source=>{
    if(!source||!idMap.has(source.ingredientId)||!recipeIds.has(source.recipeId))throw new Error('Ungültige Einkaufszuordnung in der Datei.');
    const ingredientId=idMap.get(source.ingredientId),r=recipes.find(r=>r.id===source.recipeId),key=ingredientId+'|'+r.id;
    if(!r.items.some(it=>it.ingredientId===ingredientId))throw new Error('Eine Einkaufszuordnung verweist auf eine fremde Rezeptzutat.');
    if(originKeys.has(key))return;
    originKeys.add(key);extraRecipes.push({...source,ingredientId,recipeId:r.id});
  });
  if(data.ingredientGroups!==undefined&&(!Array.isArray(data.ingredientGroups)||data.ingredientGroups.length>100))throw new Error('Ungültige Gruppen austauschbarer Zutaten.');
  const grouped=new Set(),groupIds=new Set();
  const ingredientGroups=(data.ingredientGroups||[]).map(group=>{
    if(!group||!validId(group.id)||groupIds.has(group.id)||typeof group.name!=='string'||!group.name.trim()||group.name.length>80||!Array.isArray(group.ingredientIds)||group.ingredientIds.length>1500||group.ingredientIds.some(id=>!idMap.has(id)))throw new Error('Ungültige Gruppe austauschbarer Zutaten.');
    groupIds.add(group.id);
    const ids=[...new Set(group.ingredientIds.map(id=>idMap.get(id)))];
    if(ids.length<2||ids.some(id=>grouped.has(id)))throw new Error('Jede Gruppe braucht mindestens zwei Zutaten. Eine Zutat darf nur zu einer Gruppe gehören.');
    ids.forEach(id=>grouped.add(id));
    return{...group,id:group.id,name:group.name.trim(),ingredientIds:ids};
  });
  // Zusätzliche JSON-Felder bleiben erhalten. Alte Entwurfsmetadaten sind keine App-Daten.
  const {savedAt,_fileMeta,...retained}=data;
  return{...retained,format:'meal-match',schemaVersion:2,ingredients,recipes,pantry,plan,extras,checked,shoppingExcluded,extraRecipes,categories,ingredientGroups};
}
function getCategories(data=state){return[...new Set([...CATEGORY_NAMES,...data.categories,...data.ingredients.map(i=>i.category)])];}
function categoryOptions(selected='Sonstiges'){
  return getCategories().map(category=>'<option value="'+esc(category)+'" '+(category===selected?'selected':'')+'>'+esc(category)+'</option>').join('')+'<option value="__new__">+ Neue Kategorie …</option>';
}
function showCategoryField(selectId,inputId){const field=document.getElementById(inputId+'-field');if(field){field.hidden=document.getElementById(selectId).value!=='__new__';if(!field.hidden)document.getElementById(inputId).focus();}}
function chosenCategory(selectId,inputId){
  const selected=document.getElementById(selectId).value;
  if(selected!=='__new__'){if(!getCategories().includes(selected))throw new Error('Wähle eine gültige Kategorie.');return selected;}
  const name=document.getElementById(inputId).value.trim().replace(/\s+/g,' ');
  if(!name||name==='__new__'||name.length>80)throw new Error('Gib eine Kategorie mit höchstens 80 Zeichen ein.');
  const existing=getCategories().find(category=>fold(category)===fold(name));if(existing)return existing;
  if(getCategories().length>=100)throw new Error('Es sind höchstens 100 Kategorien möglich.');return name;
}
function registerCategory(category){if(!getCategories().includes(category))state.categories.push(category);}

const fileMeta={name:'meal-match.json',hasFile:false,savedFingerprint:'',lastSavedAt:'',lastAction:'',busy:false};
function fingerprint(data){
  const result={...data};
  for(const key of ['pantry','plan','extras','checked','shoppingExcluded'])result[key]=[...(data[key]||[])].sort();
  result.extraRecipes=[...(data.extraRecipes||[])].sort((a,b)=>a.ingredientId.localeCompare(b.ingredientId)||a.recipeId.localeCompare(b.recipeId));
  // JSONB may reorder object keys. Compare content while preserving array order.
  return JSON.stringify(result,(_key,value)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.keys(value).sort().map(key=>[key,value[key]])):value);
}
let state=createInitialState();
fileMeta.savedFingerprint=fingerprint(state);
function isDirty(){return fileMeta.savedFingerprint!==fingerprint(state);}
const ui={tab:'gerichte',query:'',filter:'all',sort:'match',pantryQuery:'',availableOnly:false,budget:3,value:null,valueBusy:false,valueProgress:'',detailId:null,ingredientId:null,pendingRemoval:null,pendingImport:null,collapsedCategories:new Set(),planExpanded:false,groupDraft:null,dialogTrail:[],viewScroll:{gerichte:0,vorrat:0,einkauf:0},dialogBaseline:''};
let valueRun=0,toastTimer=null,revision=0;
const app=document.getElementById('app'),modal=document.getElementById('modal');
let committedState=JSON.parse(JSON.stringify(state)),undoStack=[];
function resetHistory(){undoStack=[];committedState=JSON.parse(JSON.stringify(state));}
function undoLastChange(){
  if(!undoStack.length)return;
  state=undoStack.pop();committedState=JSON.parse(JSON.stringify(state));
  ui.pendingRemoval=null;ui.pendingImport=null;ui.groupDraft=null;
  modal.close();commit({history:false});toast('Letzte Änderung rückgängig gemacht.');
}
function ingredientGroup(id,data=state){return(data.ingredientGroups||[]).find(g=>g.ingredientIds.includes(id));}
function equivalentKey(id,data=state){const group=ingredientGroup(id,data);return group?'group:'+group.id:'ingredient:'+id;}
function availableIngredientIds(pantry=state.pantry,data=state){
  const result=new Set(pantry);
  for(const group of data.ingredientGroups||[])if(group.ingredientIds.some(id=>result.has(id)))group.ingredientIds.forEach(id=>result.add(id));
  return result;
}
function availableReplacement(id,data=state){
  if(data.pantry.includes(id))return null;
  return ingredientGroup(id,data)?.ingredientIds.map(value=>data.ingredients.find(i=>i.id===value)).find(i=>i&&data.pantry.includes(i.id))||null;
}
function shoppingIsChecked(row,data=state){const key=equivalentKey(row.id,data);return data.checked.some(id=>equivalentKey(id,data)===key);}
function ingredient(id){return state.ingredients.find(i=>i.id===id);}
function recipe(id){return state.recipes.find(r=>r.id===id);}
function recipeLabel(r){return r.name+(r.subtitle?' · '+r.subtitle:'');}
function requiredIds(r){return r.items.filter(it=>it.role!=='optional').map(it=>it.ingredientId);}

function getMatch(r,pantry=state.pantry){
  const available=availableIngredientIds(pantry),required=r.items.filter(it=>it.role==='required');
  if(!r.items.length)return{required,missing:[],optionalMissing:[],status:'other',have:0,score:0};
  const missing=required.filter(it=>!available.has(it.ingredientId));
  const optionalMissing=r.items.filter(it=>it.role==='optional'&&!available.has(it.ingredientId));
  const status=missing.length===0?'ready':missing.length<=3?'near':'other';
  return{required,missing,optionalMissing,status,have:required.length-missing.length,score:required.length?(required.length-missing.length)/required.length:1};
}


function getShopping(data=state){
  const pantry=availableIngredientIds(data.pantry,data),excluded=new Set(data.shoppingExcluded.map(id=>equivalentKey(id,data))),map=new Map();
  const add=(id,source,optional=false,manual=false,recipeId=null)=>{
    const key=equivalentKey(id,data);
    if(pantry.has(id)||excluded.has(key))return;
    if(!map.has(key))map.set(key,{id,sources:[],recipeIds:[],optional:true,manual:false});
    const row=map.get(key);if(source&&!row.sources.includes(source))row.sources.push(source);
    if(recipeId&&!row.recipeIds.includes(recipeId))row.recipeIds.push(recipeId);
    if(!optional)row.optional=false;if(manual)row.manual=true;
  };
  data.recipes.filter(r=>data.plan.includes(r.id)).forEach(r=>r.items.forEach(it=>add(it.ingredientId,recipeLabel(r),it.role==='optional',false,r.id)));
  data.extras.forEach(id=>{
    const origins=data.extraRecipes.filter(source=>source.ingredientId===id).map(source=>data.recipes.find(r=>r.id===source.recipeId)).filter(Boolean);
    if(origins.length)origins.forEach(r=>{const item=r.items.find(it=>it.ingredientId===id);if(item)add(id,recipeLabel(r),item.role==='optional',true,r.id);});
    else add(id,'Manuell hinzugefügt',false,true);
  });
  return[...map.values()].sort((a,b)=>{
    const ia=data.ingredients.find(i=>i.id===a.id),ib=data.ingredients.find(i=>i.id===b.id);
    return getCategories(data).indexOf(ia.category)-getCategories(data).indexOf(ib.category)||ia.name.localeCompare(ib.name,'de');
  });
}

// Exakte Suche für bis zu drei Einkäufe. Gezählt werden nur vollständig freigeschaltete Gerichte.
async function calculateBestValue(recipes,pantry,cap,shouldCancel=()=>false,onProgress=()=>{}){
  const available=availableIngredientIds(pantry),representatives=new Map();
  const allMissing=recipes.map(r=>({id:r.id,missing:[...new Set(requiredIds(r).filter(id=>!available.has(id)).map(id=>{
    const key=equivalentKey(id);if(!representatives.has(key))representatives.set(key,id);
    return representatives.get(key);
  }))]}));
  const eligible=allMissing.filter(r=>r.missing.length>0&&r.missing.length<=cap);
  const ids=[...new Set(eligible.flatMap(r=>r.missing))].sort();
  if(!ids.length)return{ids:[],unlocked:[],count:0};
  const position=new Map(ids.map((id,n)=>[id,n]));
  const needs=eligible.map(r=>({id:r.id,missing:r.missing.map(id=>position.get(id))}));
  const frequency=ids.map(id=>allMissing.filter(r=>r.missing.includes(id)).length);
  let best={ids:[],unlocked:[],count:0,bonus:0},cycles=0;
  const evaluate=chosen=>{
    const unlocked=needs.filter(r=>r.missing.every(n=>chosen.includes(n))).map(r=>r.id);
    const count=unlocked.length,bonus=chosen.reduce((sum,n)=>sum+frequency[n],0);
    if(count>best.count||(count===best.count&&count>0&&(chosen.length<best.ids.length||(chosen.length===best.ids.length&&bonus>best.bonus))))best={ids:chosen.map(n=>ids[n]),unlocked,count,bonus};
  };
  const pause=async()=>{onProgress();await new Promise(resolve=>setTimeout(resolve,0));if(shouldCancel())throw new Error('cancelled');};
  for(let a=0;a<ids.length;a++){
    evaluate([a]);
    if(cap>=2)for(let b=a+1;b<ids.length;b++){
      evaluate([a,b]);
      if(cap>=3)for(let c=b+1;c<ids.length;c++){
        evaluate([a,b,c]);if(++cycles%5000===0)await pause();
      }
      if(++cycles%5000===0)await pause();
    }
    if(shouldCancel())throw new Error('cancelled');
  }
  return best;
}


function updateFileStatus(){
  document.querySelectorAll('[data-action="undo"]').forEach(button=>button.disabled=!undoStack.length);
  const same=!isDirty(),el=document.getElementById('file-status');
  document.getElementById('file-name').textContent=fileMeta.hasFile?fileMeta.name:'Noch keine Datei';
  el.textContent=fileMeta.busy?'Datei wird verarbeitet …':!same?'Ungespeicherte Änderungen':fileMeta.hasFile?'Keine Änderungen · '+fileMeta.lastAction:'Leer gestartet · JSON laden oder neu beginnen';
  el.classList.toggle('file-dirty',!same&&!fileMeta.busy);
  document.querySelectorAll('[data-action="save-file"]').forEach(button=>{button.disabled=fileMeta.busy||same;button.title=same?'Keine neuen Änderungen':fileMeta.name+' als vollständige JSON herunterladen';});
  document.querySelectorAll('[data-action="download-data"],[data-action="load-file"]').forEach(button=>button.disabled=fileMeta.busy);
  window.MealMatchSync?.renderStatus();
}
function commit({invalidate=true,render=true,history=true}={}){
  const changed=fingerprint(state)!==fingerprint(committedState);
  if(changed){
    if(history){undoStack.push(committedState);if(undoStack.length>30)undoStack.shift();}
    committedState=JSON.parse(JSON.stringify(state));
  }
  revision++;
  if(invalidate){valueRun++;ui.value=null;ui.valueBusy=false;ui.valueProgress='';}
  if(render)renderApp();else updateFileStatus();
  if(changed&&history)toast('Änderung übernommen.');
  window.dispatchEvent?.(new CustomEvent('meal-match:change'));
}
function toast(message){
  const el=document.getElementById('toast');
  el.innerHTML='<span>'+esc(message)+'</span>'+(undoStack.length?'<button type="button" data-action="undo">Rückgängig</button>':'');
  el.classList.add('show');clearTimeout(toastTimer);
  const duration=undoStack.length?8000:3500;
  const mobile=Boolean(window.matchMedia?.('(max-width:720px), (max-width:960px) and (max-height:500px)').matches);
  toastTimer=setTimeout(()=>el.classList.remove('show'),mobile?duration/2:duration);
}

function renderNavigation(){
  const count=getShopping().length;
  document.getElementById('navigation').innerHTML=[['gerichte','grid','Gerichte',state.recipes.length],['vorrat','pantry','Vorrat',state.pantry.length],['einkauf','bag','Einkauf',count]].map(([tab,ico,label,n])=>'<button class="nav-btn '+(ui.tab===tab?'active':'')+'" data-action="tab" data-tab="'+tab+'" '+(ui.tab===tab?'aria-current="page"':'')+'>'+icon(ico)+'<span>'+label+'</span><span class="nav-count">'+n+'</span></button>').join('');
}
function renderApp(){
  const focused=document.activeElement;let focusSelector=null;
  if(focused&&app.contains(focused)){
    if(focused.id)focusSelector='#'+CSS.escape(focused.id);
    else if(focused.dataset.pantry)focusSelector='[data-pantry="'+CSS.escape(focused.dataset.pantry)+'"]';
    else if(focused.dataset.shopping)focusSelector='[data-shopping="'+CSS.escape(focused.dataset.shopping)+'"]';
    else if(focused.dataset.action)focusSelector='[data-action="'+CSS.escape(focused.dataset.action)+'"]'+(focused.dataset.id?'[data-id="'+CSS.escape(focused.dataset.id)+'"]':'');
  }
  renderNavigation();app.innerHTML=ui.tab==='vorrat'?renderPantry():ui.tab==='einkauf'?renderShopping():renderMeals();
  if(focusSelector){const next=app.querySelector(focusSelector);if(next)next.focus({preventScroll:true});}
  document.querySelector('.main')?.classList.toggle('has-mobile-plan',(ui.tab==='gerichte'&&state.plan.length>0)||(ui.tab==='einkauf'&&getShopping().some(row=>shoppingIsChecked(row))));
  document.getElementById('toast').classList.toggle('over-plan',(ui.tab==='gerichte'&&state.plan.length>0)||(ui.tab==='einkauf'&&getShopping().some(row=>shoppingIsChecked(row))));
  document.getElementById('toast').classList.toggle('plan-open',ui.planExpanded);
  updateFileStatus();
}
function statusLabel(status){return status==='ready'?'Jetzt kochbar':status==='near'?'Fast möglich':'Weitere Gerichte';}

function renderMeals(){
  const matches=state.recipes.map((r,index)=>({r,index,m:getMatch(r)}));
  return '<header class="page-top"><h1>Deine Rezepte</h1><div class="page-actions"><button class="button" data-action="open-value" '+(!matches.length?'disabled':'')+'>'+icon('spark')+'Best Value</button><button class="button primary" data-action="new-recipe">'+icon('plus')+'Neues Rezept</button></div></header>'+
    '<div class="content-grid"><section aria-label="Deine Gerichte"><div class="list-tools"><div class="toolbar" role="search" aria-label="Rezeptsuche"><div class="search-wrap recipe-search">'+icon('search')+'<input class="input" id="meal-search" type="search" placeholder="Rezept oder Zutaten suchen …" aria-label="Rezepte oder Zutaten suchen" aria-controls="meal-results" autocomplete="off" value="'+esc(ui.query)+'"><button class="icon-button search-clear" data-action="clear-meal-query" aria-label="Suche leeren" '+(!ui.query?'hidden':'')+'>'+icon('close')+'</button></div></div><div class="filter-row" id="meal-filters">'+renderFilters(matches)+'</div></div><div id="meal-results">'+renderMealResults(matches)+'</div></section><aside class="side-stack plan-aside recipe-selection" aria-label="Deine Auswahl"><div class="panel" id="plan-panel">'+renderPlanPanel()+'</div></aside></div>'+renderMobilePlan();
}
function renderEmptyMeals(){
  return '<div class="empty first-start"><h3>Lade deine Rezeptsammlung</h3><p>Wähle deine aktuelle JSON. Danach kannst du alle Rezepte durchsuchen.</p><div class="empty-actions"><button class="button" data-action="load-file">'+icon('upload')+'JSON laden</button><button class="button primary" data-action="new-recipe">'+icon('plus')+'Erstes Rezept erstellen</button></div></div>';
}
// Die Suche verändert ausschließlich die Ansicht, niemals die JSON-Daten.
function searchText(value){return fold(value).replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u');}
function matchesMealQuery(r,query=ui.query){
  const terms=String(query).trim().split(/[\s,;]+/).filter(Boolean);
  if(!terms.length)return true;
  const text=searchText([recipeLabel(r),...r.items.map(it=>ingredient(it.ingredientId).name)].join(' '));
  if(text.includes(searchText(canonicalName(query))))return true;
  return terms.every(term=>text.includes(searchText(term))||text.includes(searchText(canonicalName(term))));
}
function renderFilters(matches){
  const found=matches.filter(({r})=>matchesMealQuery(r));
  return[['all','Alle',found.length],['ready','Kochbar',found.filter(x=>x.m.status==='ready').length],['near','Fast möglich',found.filter(x=>x.m.status==='near').length],['other','Weitere',found.filter(x=>x.m.status==='other').length]].map(([value,label,count])=>'<button class="filter '+(ui.filter===value?'active':'')+'" data-action="filter" data-filter="'+value+'" aria-pressed="'+(ui.filter===value)+'">'+label+'<span class="filter-count">'+count+'</span></button>').join('');
}
function renderMealResults(matches=state.recipes.map((r,index)=>({r,index,m:getMatch(r)}))){
  if(!state.recipes.length)return renderEmptyMeals();
  const query=ui.query.trim();
  const rows=matches.filter(({r,m})=>(ui.filter==='all'||m.status===ui.filter)&&matchesMealQuery(r));
  rows.sort((a,b)=>({ready:0,near:1,other:2}[a.m.status]-{ready:0,near:1,other:2}[b.m.status])||b.m.score-a.m.score||a.m.missing.length-b.m.missing.length||a.index-b.index);
  return '<div class="results-note" role="status" aria-live="polite" aria-atomic="true">'+rows.length+' '+(rows.length===1?'Rezept':'Rezepte')+(query?' für „'+esc(query)+'“':' in deiner Sammlung')+'</div><div class="meal-grid">'+(rows.length?rows.map(renderMealCard).join(''):'<div class="empty">'+icon('search')+'<h3>Kein passendes Rezept</h3><p>Versuche andere Begriffe oder setze Suche und Filter zurück.</p><button class="button compact" data-action="clear-search">Alle Rezepte zeigen</button></div>')+'</div>';
}

function renderMealCard({r,m}){
  const planned=state.plan.includes(r.id),names=m.missing.map(it=>ingredient(it.ingredientId).name);
  return '<article class="meal-card '+(planned?'planned':'')+'" data-recipe-card="'+r.id+'"><div class="meal-card-head"><h3><button class="title-button card-open" data-action="detail" data-id="'+r.id+'">'+esc(r.name)+'</button></h3><span class="badge '+m.status+'">'+(m.status==='ready'?icon('check'):'')+(m.status==='ready'?'Kochbar':!r.items.length?'Ohne Zutaten':m.missing.length+(m.missing.length===1?' fehlt':' fehlen'))+'</span></div>'+(r.subtitle?'<p class="card-subtitle">'+esc(r.subtitle)+'</p>':'')+'<div class="meter-label"><span>'+m.have+' / '+m.required.length+' notwendige Zutaten</span></div><div class="meter" aria-hidden="true"><span style="width:'+(m.score*100)+'%"></span></div><div class="missing-area '+(m.status==='ready'?'ready':'')+'">'+(m.missing.length?'<strong>Fehlt:</strong> '+esc(names.slice(0,3).join(', '))+(names.length>3?' und '+(names.length-3)+' weitere':''):!r.items.length?'Noch keine Zutaten. Ergänze sie im Rezept.':'Alles Notwendige vorhanden.'+(m.optionalMissing.length?' <span class="muted">'+m.optionalMissing.length+' zusätzlich offen.</span>':''))+'</div><div class="card-actions"><button class="button compact '+(planned?'lime':'')+'" data-action="plan" data-id="'+r.id+'" aria-pressed="'+planned+'">'+icon(planned?'check':'plus')+(planned?'Geplant':'Einplanen')+'</button></div></article>';
}

function renderValuePanel(budgetId='value-budget'){
  let html='<div class="eyebrow">Best Value</div><h3>Kleiner Einkauf.<br>Mehr Möglichkeiten.</h3><p>Welche Zutaten machen die meisten zusätzlichen Gerichte möglich?</p><label class="visually-hidden" for="'+budgetId+'">Maximale Zahl neuer Zutaten</label><select class="input" id="'+budgetId+'">'+[1,2,3].map(n=>'<option value="'+n+'" '+(ui.budget===n?'selected':'')+'>Bis zu '+n+' '+(n===1?'Zutat':'Zutaten')+' kaufen</option>').join('')+'</select><button class="button lime" data-action="calculate-value" '+(ui.valueBusy?'disabled':'')+'>'+icon('spark')+(ui.valueBusy?'Wird berechnet …':'Vorschlag berechnen')+'</button>';
  if(ui.valueBusy)html+='<p class="small" role="status" style="margin:12px 0 0">Die Kombinationen werden geprüft …</p>';
  if(ui.value){const result=ui.value;
    html+='<div class="value-result">'+(result.count?'<strong>+'+result.count+' '+(result.count===1?'Gericht':'Gerichte')+' mit '+result.ids.length+' '+(result.ids.length===1?'Zutat':'Zutaten')+'</strong><div class="value-list">'+result.ids.map(id=>'<span class="value-chip">'+esc(ingredient(id).name)+'</span>').join('')+'</div><details><summary>Diese Gerichte werden möglich</summary><ul>'+result.unlocked.map(id=>'<li>'+esc(recipeLabel(recipe(id)))+'</li>').join('')+'</ul></details><button class="button lime compact" data-action="add-value">'+icon('bag')+'Zur Einkaufsliste</button>':'<p style="margin-bottom:0">'+(state.recipes.every(r=>getMatch(r).status==='ready')?'Du kannst schon alle deine Gerichte kochen.':'Mit bis zu '+ui.budget+' neuen Zutaten wird noch kein zusätzliches Gericht vollständig möglich. Plane ein Gericht ein; die Einkaufsliste zeigt dir, was fehlt.')+'</p>')+'</div>';
  }
  return html;
}
function renderPlanPanel(){return '<h3>Deine Auswahl <span class="muted small">'+state.plan.length+'</span></h3>'+(state.plan.length?'<ul class="planned-list">'+state.plan.map(id=>{const r=recipe(id);return'<li class="planned-row"><span>'+esc(recipeLabel(r))+'</span><button class="icon-button" data-action="plan" data-id="'+id+'" aria-label="'+esc(r.name)+' aus der Auswahl entfernen">'+icon('close')+'</button></li>';}).join('')+'</ul><p>'+getShopping().length+' unterschiedliche Zutaten fehlen.</p><button class="button compact" style="width:100%" data-action="tab" data-tab="einkauf">Zur Einkaufsliste '+'</button>':'<p>Plane ein paar Gerichte ein. Die fehlenden Zutaten kommen gemeinsam auf deine Einkaufsliste.</p>');}

function renderMobilePlan(){
  if(!state.plan.length)return'';
  return '<section class="mobile-plan" aria-label="Geplante Gerichte"><button type="button" class="mobile-plan-toggle" data-action="toggle-mobile-plan" aria-expanded="'+ui.planExpanded+'" aria-controls="mobile-plan-content"><span class="mobile-plan-icon">'+icon('bag')+'</span><span><strong>'+state.plan.length+' '+(state.plan.length===1?'Gericht':'Gerichte')+' geplant</strong><small>'+getShopping().length+' Zutaten auf der Einkaufsliste</small></span>'+icon('chevron')+'</button><div class="mobile-plan-content" id="mobile-plan-content" '+(!ui.planExpanded?'hidden':'')+'>'+renderPlanSelection()+'<button class="button primary" data-action="tab" data-tab="einkauf">'+icon('bag')+'Zur Einkaufsliste</button></div></section>';
}
function renderPantry(){
  return '<header class="page-top"><h1>Zutaten & Vorrat</h1><div class="page-actions"><button class="button" data-action="open-groups">'+icon('swap')+'Austauschbar</button><button class="button primary" data-action="new-ingredient">'+icon('plus')+'Neue Zutat</button></div></header><div class="list-tools"><div class="toolbar" role="search" aria-label="Zutatensuche"><div class="search-wrap recipe-search">'+icon('search')+'<input class="input" id="pantry-search" type="search" placeholder="Zutat suchen …" aria-label="Zutaten suchen" aria-controls="pantry-results" autocomplete="off" value="'+esc(ui.pantryQuery)+'"><button class="icon-button search-clear" data-action="clear-pantry-query" aria-label="Zutatensuche leeren" '+(!ui.pantryQuery?'hidden':'')+'>'+icon('close')+'</button></div></div><div class="pantry-tools"><button class="filter '+(ui.availableOnly?'active':'')+'" data-action="filter-pantry" aria-pressed="'+ui.availableOnly+'">Nur vorhandene</button><button class="text-button small" data-action="clear-pantry">Vorrat leeren</button></div></div><div id="pantry-results">'+renderPantryResults()+'</div>';
}
function matchesPantryQuery(i,query=ui.pantryQuery){
  const terms=String(query).trim().split(/[\s,;]+/).filter(Boolean);
  if(!terms.length)return true;
  const text=searchText(i.name+' '+i.category);
  if(text.includes(searchText(canonicalName(query))))return true;
  return terms.every(term=>text.includes(searchText(term))||text.includes(searchText(canonicalName(term))));
}
function renderPantryResults(){
  const rows=state.ingredients.filter(i=>(!ui.availableOnly||state.pantry.includes(i.id))&&matchesPantryQuery(i));
  return '<p class="results-note" role="status" aria-live="polite" aria-atomic="true">'+rows.length+' '+(rows.length===1?'Zutat':'Zutaten')+'</p><div class="pantry-grid">'+(rows.length?getCategories().map(category=>{
    const group=rows.filter(i=>i.category===category).sort((a,b)=>a.name.localeCompare(b.name,'de'));if(!group.length)return'';
    return '<details class="category-card" data-category="'+esc(category)+'" '+(ui.pantryQuery.trim()||!ui.collapsedCategories.has(category)?'open':'')+'><summary class="category-top"><span class="category-chevron">'+icon('chevron')+'</span><h3>'+esc(category)+'</h3><span class="category-count">'+group.length+'</span></summary><div class="category-items">'+group.map(i=>{
      const present=state.pantry.includes(i.id);
      return '<div class="pantry-row '+(present?'available':'')+'" data-pantry-row="'+i.id+'"><button type="button" class="pantry-toggle" data-action="toggle-pantry" data-id="'+i.id+'" aria-pressed="'+present+'" aria-label="'+esc(i.name)+' im Vorrat">'+esc(i.name)+'</button><button type="button" class="icon-button ingredient-menu" data-action="ingredient-detail" data-id="'+i.id+'" aria-haspopup="dialog" aria-label="Details zu '+esc(i.name)+'">'+icon('more')+'</button></div>';
    }).join('')+'</div></details>';
  }).join(''):'<div class="empty">'+icon('pantry')+'<h3>Keine Zutaten in dieser Ansicht</h3><p>'+(ui.pantryQuery?'Versuche einen anderen Suchbegriff oder setze die Filter zurück.':ui.availableOnly?'Markiere vorhandene Zutaten oder deaktiviere den Filter.':'Lege über „Neue Zutat“ deine erste Zutat an oder lade deine JSON.')+'</p>'+((ui.pantryQuery||ui.availableOnly)?'<button class="button compact" data-action="reset-pantry-filters">Alle Zutaten zeigen</button>':'')+'</div>')+'</div>';
}
function refreshPantryResults(){
  document.getElementById('pantry-results').innerHTML=renderPantryResults();
  document.querySelector('[data-action="clear-pantry-query"]').hidden=!ui.pantryQuery;
}
function renderIngredientGroupInfo(id){
  const group=ingredientGroup(id),others=group?group.ingredientIds.filter(value=>value!==id).map(value=>ingredient(value).name):[];
  return '<section class="ingredient-group-info"><h3>Austauschbar</h3><p class="muted">'+(group?esc(others.join(', ')):'Lege fest, welche anderen Zutaten hier auch passen.')+'</p><button type="button" class="text-button" data-action="open-groups" data-group="'+(group?group.id:'')+'" data-ingredient="'+id+'">'+icon('swap')+(group?'Gruppe bearbeiten':'Alternativen festlegen')+'</button></section>';
}
function openGroups(id=null,seedId=null){
  if(id||seedId){pushDialog();openGroupEditor(id,seedId);return;}
  const groups=state.ingredientGroups;
  const list=groups.length?'<div class="group-list">'+groups.map(g=>'<div class="group-list-row"><button type="button" class="group-edit" data-action="edit-group" data-id="'+g.id+'"><strong>'+esc(g.name)+'</strong><small>'+esc(g.ingredientIds.map(value=>ingredient(value).name).join(', '))+'</small></button><button type="button" class="icon-button" data-action="delete-group" data-id="'+g.id+'" aria-label="'+esc(g.name)+' als Gruppe entfernen">'+icon('trash')+'</button></div>').join('')+'</div>':'<div class="empty"><h3>Was passt für dich zusammen?</h3><p>Lege zum Beispiel eine Gruppe mit Zitrone und Limette oder bestimmten Käsesorten an.</p></div>';
  showModal(modalHeader('Austauschbare Zutaten')+'<div class="modal-body"><p class="group-intro">Eine vorhandene Zutat aus einer Gruppe genügt für die anderen dieser Gruppe.</p>'+list+'</div><div class="modal-footer"><button class="button" data-action="close-modal">Schließen</button><button class="button primary" data-action="new-group">'+icon('plus')+'Neue Gruppe</button></div>','group-list');
}
function openGroupEditor(id=null,seedId=null){
  const group=state.ingredientGroups.find(g=>g.id===id);
  ui.groupDraft={id:group?.id||null,name:group?.name||'',query:'',selected:new Set(group?group.ingredientIds:seedId?[seedId]:[])};
  showModal(modalHeader('Austauschbare Zutaten')+'<div class="modal-body"><p class="group-intro">Eine vorhandene Zutat aus einer Gruppe genügt für alle anderen dieser Gruppe. Das gilt für Rezepte, Einkauf und Best Value.</p>'+'<form id="group-form"><div class="group-form-title"><h3>'+(group?'Gruppe bearbeiten':'Neue Gruppe')+'</h3>'+'</div><div class="field"><label for="group-name">Gruppenname</label><input class="input" id="group-name" maxlength="80" value="'+esc(ui.groupDraft.name)+'" placeholder="Zitrone & Limette oder Käse" required></div><div class="selected-group-section"><h3>Ausgewählt</h3><div id="group-selected" class="group-selected">'+renderSelectedGroupMembers()+'</div></div><label class="group-members-label" for="group-search">Weitere Zutaten finden</label><input type="search" class="input" id="group-search" placeholder="Zutaten filtern …" autocomplete="off"><p class="search-hint" id="group-selection-note"></p><div class="group-choices" id="group-choices">'+renderGroupChoices()+'</div><p class="form-help">Wähle mindestens zwei Zutaten. Jede Zutat kann zu einer Gruppe gehören.</p><p class="error-message" id="group-error" role="alert"></p><div class="modal-footer"><button type="button" class="button" data-action="close-modal">Schließen</button><button type="submit" class="button primary">'+icon('check')+'Gruppe speichern</button></div></form></div>','groups');
  document.getElementById('group-selection-note').textContent=ui.groupDraft.selected.size+' ausgewählt';
}
function renderGroupChoices(){
  const draft=ui.groupDraft;
  const rows=state.ingredients.filter(i=>matchesPantryQuery(i,draft.query)).sort((a,b)=>a.name.localeCompare(b.name,'de'));
  return rows.filter(i=>!draft.selected.has(i.id)).length?rows.filter(i=>!draft.selected.has(i.id)).map(i=>{
    const current=ingredientGroup(i.id),blocked=current&&current.id!==draft.id,selected=draft.selected.has(i.id);
    return '<button type="button" class="group-choice '+(selected?'selected':'')+'" data-action="toggle-group-member" data-id="'+i.id+'" aria-pressed="'+selected+'" '+(blocked?'disabled':'')+'><span>'+esc(i.name)+'</span>'+(blocked?'<small>'+esc(current.name)+'</small>':selected?icon('check'):icon('plus'))+'</button>';
  }).join(''):'<p class="muted">Keine passenden Zutaten.</p>';
}
function renderSelectedGroupMembers(){
  return [...ui.groupDraft.selected].map(id=>'<button type="button" class="group-selected-chip" data-action="toggle-group-member" data-id="'+id+'" aria-label="'+esc(ingredient(id).name)+' aus der Auswahl entfernen">'+esc(ingredient(id).name)+icon('close')+'</button>').join('')||'<p class="muted">Noch keine Zutaten ausgewählt.</p>';
}
function refreshGroupChoices(){
  document.getElementById('group-choices').innerHTML=renderGroupChoices();
  document.getElementById('group-selected').innerHTML=renderSelectedGroupMembers();
  document.getElementById('group-selection-note').textContent=ui.groupDraft.selected.size+' ausgewählt';
  document.getElementById('group-error').textContent='';
}
function saveGroup(){
  const draft=ui.groupDraft,error=document.getElementById('group-error');
  const name=document.getElementById('group-name').value.trim(),ids=[...draft.selected];
  if(!name||name.length>80){error.textContent='Gib der Gruppe einen Namen mit höchstens 80 Zeichen.';return;}
  if(ids.length<2){error.textContent='Wähle mindestens zwei Zutaten.';return;}
  if(ids.some(id=>!ingredient(id)||state.ingredientGroups.some(g=>g.id!==draft.id&&g.ingredientIds.includes(id)))){error.textContent='Eine Zutat gehört bereits zu einer anderen Gruppe.';return;}
  if(!draft.id&&state.ingredientGroups.length>=100){error.textContent='Maximal 100 Gruppen sind möglich.';return;}
  const old=state.ingredientGroups.find(g=>g.id===draft.id),group={...old,id:draft.id||uid('g'),name,ingredientIds:ids};
  if(old)state.ingredientGroups[state.ingredientGroups.indexOf(old)]=group;else state.ingredientGroups.push(group);
  ui.groupDraft=null;ui.dialogTrail=[];commit();openGroups();toast('Austauschbare Zutaten gespeichert.');
}

function openNewIngredient(){
  showModal(modalHeader('Neue Zutat')+'<div class="modal-body"><form id="add-pantry-form"><div class="field"><label for="add-pantry">Name der Zutat</label><input class="input" id="add-pantry" maxlength="3000" placeholder="Name eingeben" required autocomplete="off"></div><div class="field"><label for="ingredient-category">Kategorie</label><select class="input" id="ingredient-category">'+categoryOptions()+'</select></div><div class="field" id="add-category-name-field" hidden><label for="add-category-name">Neue Kategorie</label><input class="input" id="add-category-name" maxlength="80" placeholder="Name der Kategorie"></div><p class="form-help">Mehrere Zutaten mit Komma trennen. Neue Zutaten werden als vorhanden markiert.</p><p class="error-message" id="ingredient-add-error" role="alert"></p><div class="modal-footer"><button type="button" class="button" data-action="close-modal">Abbrechen</button><button type="submit" class="button primary">'+icon('plus')+'Hinzufügen</button></div></form></div>','new-ingredient');
  document.getElementById('add-pantry').focus();
}

function renderShopping(){
  const rows=getShopping(),checked=rows.filter(row=>shoppingIsChecked(row)).length;
  return '<header class="page-top"><div><h1>Einkaufsliste</h1></div></header><div class="shopping-layout"><section aria-label="Einkaufsliste"><div class="shopping-info"><p class="muted">'+rows.length+' Zutaten · '+checked+' abgehakt</p><span class="small muted">Auch zusätzliche Zutaten</span></div>'+renderShoppingRows(rows)+'<div class="shopping-actions"><button class="button primary" data-action="buy-checked" '+(!checked?'disabled':'')+'>'+icon('check')+'Abgehaktes in den Vorrat</button></div><div class="add-panel"><form class="add-form" id="add-shopping-form" style="width:100%"><label class="visually-hidden" for="add-shopping">Weitere Zutaten für die Einkaufsliste</label><input class="input" id="add-shopping" maxlength="3000" placeholder="Zutatenname, mehrere mit Komma trennen" required><button class="button" type="submit">'+icon('plus')+'Ergänzen</button></form></div></section><aside class="side-stack plan-aside"><div class="panel"><div class="eyebrow">Geplante Gerichte</div><div class="big-number">'+state.plan.length+'</div>'+renderPlanSelection()+'</div></aside></div>'+renderShoppingDock();
}
function renderShoppingAlternatives(id){
  const group=ingredientGroup(id);if(!group)return'';
  const names=group.ingredientIds.filter(value=>value!==id).map(value=>ingredient(value).name);
  return '<span class="shopping-alternatives">Auch möglich: '+esc(names.slice(0,3).join(', '))+(names.length>3?' und '+(names.length-3)+' weitere':'')+'</span>';
}
function renderShoppingItem(row){
  const done=shoppingIsChecked(row),name=ingredient(row.id).name;
  return '<li class="shopping-item '+(done?'done':'')+'" data-shopping-row="'+row.id+'"><label class="shopping-purchase"><input type="checkbox" data-shopping="'+row.id+'" '+(done?'checked':'')+' aria-label="'+esc(name)+' gekauft"><span class="shopping-description"><span class="shopping-name">'+esc(name)+(row.optional?' <span class="badge optional">Zusätzlich</span>':'')+'</span>'+renderShoppingAlternatives(row.id)+'<span class="shopping-source">'+esc(row.sources.join(' · '))+'</span></span></label><button class="icon-button shopping-detail" data-action="ingredient-detail" data-id="'+row.id+'" aria-haspopup="dialog" aria-label="Details zu '+esc(name)+'">'+icon('more')+'</button><button class="icon-button shopping-trash" data-action="remove-shopping" data-id="'+row.id+'" aria-label="'+esc(name)+' aus Einkauf entfernen">'+icon('trash')+'</button></li>';
}
function renderShoppingRows(rows){
  if(!rows.length)return '<div class="empty" style="margin-bottom:20px">'+icon('check')+'<h3>Keine offenen Einkaufspositionen</h3><p>'+(state.shoppingExcluded.length?'Entfernte Zutaten kannst du im Rezept oder über das Eingabefeld wieder hinzufügen.':'Plane Gerichte ein oder ergänze unten eigene Zutaten.')+'</p><button class="button compact" data-action="tab" data-tab="gerichte">Gerichte auswählen</button></div>';
  const open=rows.filter(row=>!shoppingIsChecked(row)),done=rows.filter(row=>shoppingIsChecked(row));
  return getCategories().map(category=>{
    const group=open.filter(row=>ingredient(row.id).category===category);
    return group.length?'<section class="shopping-group"><h3>'+esc(category)+'</h3><ul class="shopping-items">'+group.map(renderShoppingItem).join('')+'</ul></section>':'';
  }).join('')+(done.length?'<details class="shopping-completed" open><summary>'+icon('check')+'Erledigt <span>'+done.length+'</span></summary><ul class="shopping-items">'+done.map(renderShoppingItem).join('')+'</ul></details>':'');
}
function renderShoppingDock(){
  const count=getShopping().filter(row=>shoppingIsChecked(row)).length;
  return count?'<div class="shopping-dock"><button class="button primary" data-action="buy-checked">'+icon('check')+count+' '+(count===1?'Zutat':'Zutaten')+' in den Vorrat übernehmen</button></div>':'';
}

function renderPlanSelection(){return state.plan.length?'<ul class="planned-list">'+state.plan.map(id=>{const r=recipe(id);return'<li class="planned-row"><span>'+esc(recipeLabel(r))+'</span><button class="icon-button" data-action="plan" data-id="'+id+'" aria-label="'+esc(r.name)+' aus der Auswahl entfernen">'+icon('close')+'</button></li>';}).join('')+'</ul><button class="text-button small" data-action="clear-plan">Auswahl leeren</button>':'<button class="button compact" data-action="tab" data-tab="gerichte">Gerichte auswählen '+'</button>';}
function dialogFingerprint(){
  const form=modal.querySelector('form');if(!form)return'';
  const fields=[...form.querySelectorAll('input,textarea,select,[data-action="toggle-editor-role"]')].map(el=>[el.id||el.className,el.type,el.value,el.checked,el.dataset.role]);
  return JSON.stringify([fields,modal.dataset.kind==='groups'?[...(ui.groupDraft?.selected||[])]:null]);
}
function canLeaveDialog(proceed){
  if(!modal.open||!ui.dialogBaseline||dialogFingerprint()===ui.dialogBaseline)return true;
  ui.pendingDialogAction=proceed||null;
  if(!modal.querySelector('.discard-prompt'))modal.insertAdjacentHTML('afterbegin','<div class="discard-prompt" role="alert"><p>Du hast noch nicht übernommene Eingaben.</p><div><button type="button" class="button" data-action="keep-dialog">Weiter bearbeiten</button><button type="button" class="button danger" data-action="discard-dialog">Verwerfen</button></div></div>');
  modal.querySelector('[data-action="keep-dialog"]')?.focus({preventScroll:true});
  return false;
}
function resolveDiscard(discard){
  const proceed=ui.pendingDialogAction;ui.pendingDialogAction=null;
  modal.querySelector('.discard-prompt')?.remove();
  if(discard){ui.dialogBaseline='';proceed?.();}
}
function dialogFrame(){
  return{kind:modal.dataset.kind,id:modal.dataset.kind==='ingredient'?ui.ingredientId:modal.dataset.kind==='groups'?ui.groupDraft?.id:ui.detailId,tab:ui.tab,query:ui.query,filter:ui.filter,pantryQuery:ui.pantryQuery,availableOnly:ui.availableOnly,scroll:ui.viewScroll[ui.tab],modalScroll:modal.querySelector('.modal-body')?.scrollTop||0};
}
function pushDialog(){
  if(modal.open){ui.dialogTrail.push(dialogFrame());if(ui.dialogTrail.length>12)ui.dialogTrail.shift();}
}
function frameLabel(frame){
  if(frame.kind==='detail'||frame.kind==='editor')return recipe(frame.id)?.name||'Rezept';
  if(frame.kind==='ingredient')return ingredient(frame.id)?.name||'Zutat';
  return'Austauschbare Zutaten';
}
function showModal(content,kind){
  if(!modal.open){ui.viewScroll[ui.tab]=window.scrollY||0;}
  const previous=ui.dialogTrail[ui.dialogTrail.length-1];
  ui.pendingDialogAction=null;
  modal.innerHTML=(previous?'<div class="dialog-context"><button type="button" class="text-button" data-action="dialog-back">'+icon('back')+'<span>Zurück zu '+esc(frameLabel(previous))+'</span></button></div>':'')+content;
  modal.dataset.kind=kind;
  // Keep actions outside the scroll area; preserve native HTML form validation.
  const footer=modal.querySelector('.modal-footer');
  if(footer){
    const form=footer.closest('form');
    if(form)footer.querySelectorAll('button[type="submit"]').forEach(button=>button.setAttribute('form',form.id));
    modal.append(footer);
  }
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;ui.dialogBaseline=dialogFingerprint();
  const heading=modal.querySelector('.modal-head h2');heading?.setAttribute('tabindex','-1');
  (modal.querySelector('.dialog-context button')||heading)?.focus({preventScroll:true});
}
function closeDialog(force=false){
  if(!force&&!canLeaveDialog(()=>closeDialog(true)))return false;
  ui.pendingRemoval=null;ui.pendingImport=null;ui.pendingDialogAction=null;ui.dialogTrail=[];ui.dialogBaseline='';
  modal.close();window.scrollTo({top:ui.viewScroll[ui.tab]||0,behavior:'instant'});return true;
}
function backDialog(){
  if(!canLeaveDialog(backDialog))return;
  const frame=ui.dialogTrail.pop();if(!frame){closeDialog(true);return;}
  ui.query=frame.query;ui.filter=frame.filter;ui.pantryQuery=frame.pantryQuery;ui.availableOnly=frame.availableOnly;
  setTab(frame.tab,{remember:false});ui.viewScroll[frame.tab]=frame.scroll||0;window.scrollTo({top:frame.scroll||0,behavior:'instant'});
  if(frame.kind==='detail'&&recipe(frame.id))openDetail(frame.id);
  else if(frame.kind==='ingredient'&&ingredient(frame.id))openIngredient(frame.id);
  else if(frame.kind==='editor'&&recipe(frame.id))openEditor(frame.id);
  else if(frame.kind==='groups')openGroupEditor(frame.id);
  else openGroups();
  const body=modal.querySelector('.modal-body');if(body)body.scrollTop=frame.modalScroll;
}

function modalHeader(title,subtitle=''){return '<div class="modal-head"><div><h2 id="modal-title">'+esc(title)+'</h2>'+(subtitle?'<p class="muted">'+esc(subtitle)+'</p>':'')+'</div><button class="icon-button" data-action="close-modal" aria-label="Fenster schließen">'+icon('close')+'</button></div>';}

function roleButton(role,attrs='',editor=false){
  const optional=role==='optional';
  return '<button type="button" class="role-toggle '+(editor?'ingredient-role ':'')+(optional?'additional':'necessary')+'" '+attrs+' data-role="'+role+'" aria-pressed="'+optional+'" aria-label="'+(optional?'Zusätzlich; zu notwendig wechseln':'Notwendig; zu zusätzlich wechseln')+'">'+(optional?'Zusätzlich':'Notwendig')+'</button>';
}
function openDetail(id){
  const r=recipe(id);if(!r)return;ui.detailId=id;const planned=state.plan.includes(id),shopping=new Set(getShopping().map(row=>row.id));
  showModal('<div class="modal-head"><h2 id="modal-title">'+esc(r.name)+'</h2><div class="detail-head-actions"><button class="icon-button" data-action="edit-recipe" data-id="'+id+'" aria-label="Rezept bearbeiten">'+icon('edit')+'</button><button class="icon-button" data-action="close-modal" aria-label="Fenster schließen">'+icon('close')+'</button></div></div><div class="modal-body"><div class="detail-layout"><section aria-label="Rezeptzutaten"><h3 class="detail-section-title">Zutaten</h3><ul class="detail-list">'+r.items.map(it=>{
    const i=ingredient(it.ingredientId),present=availableIngredientIds().has(i.id),replacement=availableReplacement(i.id),onList=[...shopping].some(value=>equivalentKey(value)===equivalentKey(i.id));
    return '<li class="detail-row '+(present?'available':'')+'"><div class="detail-ingredient"><button type="button" class="ingredient-open" data-action="ingredient-detail" data-id="'+i.id+'" aria-haspopup="dialog" aria-label="Details zu '+esc(i.name)+(present?' – im Vorrat':' – nicht im Vorrat')+'">'+esc(i.name)+(replacement?'<small class="replacement-note">Stattdessen: '+esc(replacement.name)+'</small>':'')+'</button></div>'+roleButton(it.role,'data-action="toggle-detail-role" data-id="'+id+'" data-ingredient="'+i.id+'"')+'<button class="icon-button ingredient-shop" data-action="add-ingredient-shopping" data-id="'+i.id+'" data-recipe="'+id+'" aria-label="'+esc(i.name)+(present?' bereits im Vorrat':onList?' bereits auf Einkaufsliste':' auf Einkaufsliste')+'" '+(present||onList?'disabled':'')+'>'+icon(onList?'check':'bag')+'</button></li>';
  }).join('')+'</ul></section><aside class="detail-summary"><h3>Dein Stand</h3><p class="recipe-readiness">'+(getMatch(r).status==='ready'?'Alles Notwendige ist da.':getMatch(r).missing.length+(getMatch(r).missing.length===1?' notwendige Zutat fehlt.':' notwendige Zutaten fehlen.'))+'</p>'+(r.subtitle?'<p>'+esc(r.subtitle)+'</p>':'')+(r.notes?'<h3>Notizen</h3><p class="recipe-notes">'+esc(r.notes)+'</p>':'')+'<p class="muted">Tippe eine Zutat für Details an. Über „Notwendig“ und „Zusätzlich“ änderst du ihre Rolle.</p></aside></div><div class="modal-footer detail-footer"><button class="button '+(planned?'lime':'primary')+'" data-action="plan" data-id="'+id+'" aria-pressed="'+planned+'">'+icon(planned?'check':'bag')+(planned?'Von Einkaufsliste nehmen':'Alle fehlenden einkaufen')+'</button></div></div>','detail');
}
function goToRecipe(id){
  if(!recipe(id)||!canLeaveDialog(()=>goToRecipe(id)))return;
  pushDialog();ui.ingredientId=null;setTab('gerichte');openDetail(id);
}
function goToIngredient(id){
  if(!ingredient(id)||!canLeaveDialog(()=>goToIngredient(id)))return;
  pushDialog();ui.detailId=null;
  if(ui.tab!=='vorrat')setTab('vorrat');
  openIngredient(id);
}

function openIngredient(id){
  const i=ingredient(id);if(!i)return;
  ui.ingredientId=id;
  const uses=state.recipes.filter(r=>r.items.some(it=>it.ingredientId===id)).sort((a,b)=>recipeLabel(a).localeCompare(recipeLabel(b),'de'));
  const header=modalHeader(i.name,'Zutat bearbeiten').replace('data-action="close-modal"','data-action="close-ingredient"');
  showModal(header+'<div class="modal-body"><form id="ingredient-form" data-id="'+id+'"><div class="ingredient-form-grid"><section class="ingredient-fields"><div class="field"><label for="edit-ingredient-name">Name der Zutat</label><input class="input" id="edit-ingredient-name" value="'+esc(i.name)+'" maxlength="120" required autocomplete="off"></div><div class="field"><label for="edit-ingredient-category">Zutatenkategorie</label><select class="input" id="edit-ingredient-category">'+categoryOptions(i.category)+'</select></div><div class="field" id="edit-category-name-field" hidden><label for="edit-category-name">Neue Kategorie</label><input class="input" id="edit-category-name" maxlength="80" placeholder="Name der Kategorie"></div><p class="form-help">Änderungen gelten für alle Listen und Rezepte.</p><p class="error-message" id="ingredient-edit-error" role="alert"></p>'+renderIngredientGroupInfo(id)+'</section><section class="ingredient-usage" aria-labelledby="ingredient-usage-title"><h3 id="ingredient-usage-title">'+(uses.length?'In '+uses.length+' '+(uses.length===1?'Rezept':'Rezepten'):'In Rezepten')+'</h3>'+(uses.length?'<ul class="ingredient-recipes">'+uses.map(r=>{const item=r.items.find(it=>it.ingredientId===id);return '<li><button type="button" class="usage-recipe-name text-button" data-action="ingredient-recipe" data-id="'+r.id+'" aria-haspopup="dialog">'+esc(recipeLabel(r))+'</button><span class="badge '+(item.role==='optional'?'optional':'ingredient-required')+'">'+(item.role==='optional'?'Zusätzlich':'Notwendig')+'</span></li>';}).join('')+'</ul>':'<p class="muted ingredient-unused">Diese Zutat wird noch in keinem Rezept verwendet.</p>')+'</section></div><div class="modal-footer ingredient-footer"><button type="button" class="button danger" data-action="delete-ingredient" data-id="'+id+'">'+icon('trash')+'Löschen</button><div class="ingredient-save-actions"><button type="button" class="button" data-action="close-ingredient">Schließen</button><button type="submit" id="ingredient-apply" class="button primary" disabled>'+icon('check')+'Übernehmen</button></div></div></form></div>','ingredient');
}
function closeIngredient(){
  if(closeDialog())ui.ingredientId=null;
}

function updateIngredientForm(){
  const form=document.getElementById('ingredient-form');if(!form)return;
  const i=ingredient(form.dataset.id);if(!i)return;
  document.getElementById('ingredient-edit-error').textContent='';
  document.getElementById('ingredient-apply').disabled=canonicalName(document.getElementById('edit-ingredient-name').value)===i.name&&document.getElementById('edit-ingredient-category').value===i.category;
}
function saveIngredient(form){
  const errorEl=document.getElementById('ingredient-edit-error');errorEl.textContent='';
  try{
    const i=ingredient(form.dataset.id);if(!i)throw new Error('Diese Zutat ist nicht mehr vorhanden.');
    const raw=document.getElementById('edit-ingredient-name').value.trim(),name=canonicalName(raw),category=chosenCategory('edit-ingredient-category','edit-category-name');
    if(!raw||raw.length>120||name.length>120)throw new Error('Gib einen Namen mit höchstens 120 Zeichen ein.');
    const duplicate=findIngredient(name);
    if(duplicate&&duplicate.id!==i.id)throw new Error('„'+duplicate.name+'“ ist bereits als Zutat vorhanden. Wähle einen anderen Namen.');
    if(name===i.name&&category===i.category){closeIngredient();return;}
    registerCategory(category);i.name=name;i.category=category;commit();closeDialog(true);toast('Zutat aktualisiert.');
  }catch(error){errorEl.textContent=error.message;}
}
function editorRow(name='',role='required'){
  return '<div class="edit-row"><input class="input ingredient-name" list="ingredient-options" aria-label="Zutat" maxlength="120" value="'+esc(name)+'" placeholder="Zutat auswählen oder neu eingeben">'+roleButton(role,'data-action="toggle-editor-role"',true)+'<button type="button" class="icon-button" data-action="remove-editor-row" aria-label="Zutatenzeile entfernen">'+icon('close')+'</button></div>';
}
function openEditor(id=null){
  const r=id?recipe(id):null;if(id&&!r)return;ui.detailId=id;
  const rows=r&&r.items.length?r.items.map(it=>editorRow(ingredient(it.ingredientId).name,it.role)).join(''):editorRow();
  showModal(modalHeader(r?'Rezept bearbeiten':'Neues Rezept')+'<div class="modal-body"><form id="recipe-form" data-id="'+(id||'')+'"><div class="field"><label for="recipe-name">Name des Rezepts</label><input class="input" id="recipe-name" maxlength="140" value="'+esc(r?r.name:'')+'" required placeholder="Wie heißt dein Rezept?"></div><div class="field"><label>Zutaten</label><p class="form-help" style="margin:0 0 12px">Vorhandene auswählen oder einen neuen Namen eingeben. Tippe auf Notwendig oder Zusätzlich zum Wechseln.</p><div id="editor-rows">'+rows+'</div><datalist id="ingredient-options">'+state.ingredients.map(i=>'<option value="'+esc(i.name)+'"></option>').join('')+'</datalist><div class="edit-tools"><button type="button" class="button compact" data-action="add-editor-row">'+icon('plus')+'Zutat hinzufügen</button></div><details class="small" style="margin-top:14px"><summary>Zutatenliste einfügen</summary><div class="bulk-area"><label class="visually-hidden" for="bulk-recipe-ingredients">Zutatenliste</label><textarea class="input" id="bulk-recipe-ingredients" maxlength="6000" placeholder="Eine Zutat pro Zeile"></textarea><button type="button" class="button compact" data-action="bulk-editor">Zeilen übernehmen</button></div></details></div><p class="error-message" id="recipe-error" role="alert"></p><div class="modal-footer"><div>'+(r?'<button type="button" class="button danger compact" data-action="delete-recipe" data-id="'+id+'">'+icon('trash')+'Löschen</button>':'<button type="button" class="button" data-action="close-modal">Abbrechen</button>')+'</div><button type="submit" class="button primary">'+icon('check')+'Rezept übernehmen</button></div></form></div>','editor');
  document.getElementById('recipe-name').focus();
}

function splitNames(text){return String(text).split(/[,;\n\r]+/).map(value=>value.replace(/^\s*[-*•]\s*/,'').trim()).filter(Boolean);}
function findIngredient(name){const canonical=fold(canonicalName(name));return state.ingredients.find(i=>fold(i.name)===canonical);}
function ensureIngredient(name){
  const existing=findIngredient(name);if(existing)return existing;
  const canonical=canonicalName(name);
  const added={id:uid('i'),name:canonical.charAt(0).toUpperCase()+canonical.slice(1),category:'Sonstiges'};
  state.ingredients.push(added);return added;
}
function validateNewNames(names){
  if(!names.length)throw new Error('Füge mindestens eine Zutat hinzu.');
  if(names.length>100)throw new Error('Bitte höchstens 100 Zutaten auf einmal ergänzen.');
  if(names.some(name=>!name.trim()||canonicalName(name).length>120))throw new Error('Ein Zutatenname darf höchstens 120 Zeichen lang sein.');
  const newNames=new Set(names.filter(name=>!findIngredient(name)).map(name=>fold(canonicalName(name))));
  if(state.ingredients.length+newNames.size>1500)throw new Error('Es sind höchstens 1.500 Zutaten möglich.');
}
function addNames(text,target){
  try{
    const names=splitNames(text);validateNewNames(names);const ids=[...new Set(names.map(name=>ensureIngredient(name).id))];
    if(target==='pantry')state.pantry=[...new Set([...state.pantry,...ids])];
    else{state.extras=[...new Set([...state.extras,...ids.filter(id=>!state.pantry.includes(id))])];restoreShopping(ids);}
    commit();toast(target==='pantry'?ids.length+' Zutaten zum Vorrat hinzugefügt.':'Einkaufsliste ergänzt. Vorhandene Zutaten werden ausgelassen.');
  }catch(error){toast(error.message);}
}
function setPantry(id,present){
  if(!ingredient(id))return;
  state.pantry=present?[...new Set([...state.pantry,id])]:state.pantry.filter(value=>value!==id);
  // Beim Abwählen soll die Zutat wieder offen auf der Einkaufsliste stehen.
  state.checked=state.checked.filter(value=>equivalentKey(value)!==equivalentKey(id));
  commit();
  if(modal.open&&modal.dataset.kind==='detail'){
    const scroll=modal.querySelector('.modal-body')?.scrollTop||0;openDetail(ui.detailId);if(modal.querySelector('.modal-body'))modal.querySelector('.modal-body').scrollTop=scroll;
    modal.querySelector('[data-action="ingredient-detail"][data-id="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});
  }
}
function togglePlan(id){
  if(!recipe(id))return;const wasPlanned=state.plan.includes(id);
  state.plan=wasPlanned?state.plan.filter(value=>value!==id):[...state.plan,id];
  if(!wasPlanned)restoreShopping(recipe(id).items.map(it=>it.ingredientId));
  commit({invalidate:false});
  if(modal.open&&modal.dataset.kind==='detail')openDetail(id);
  toast(wasPlanned?'Gericht aus der Auswahl entfernt.':'Gericht eingeplant. Fehlende Zutaten stehen auf der Einkaufsliste.');
}
function setTab(tab,{remember=true}={}){
  if(!['gerichte','vorrat','einkauf'].includes(tab))return;
  if(remember)ui.viewScroll[ui.tab]=window.scrollY||0;
  const changed=ui.tab!==tab;
  ui.tab=tab;if(location.hash!=='#'+tab)location.hash=tab;
  renderApp();window.scrollTo({top:ui.viewScroll[tab]||0,behavior:'instant'});
  if(changed&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)app.animate?.([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:190,easing:'cubic-bezier(.22,1,.36,1)'});
}

function refreshMeals(){const matches=state.recipes.map((r,index)=>({r,index,m:getMatch(r)}));document.getElementById('meal-results').innerHTML=renderMealResults(matches);document.getElementById('meal-filters').innerHTML=renderFilters(matches);document.querySelector('[data-action="clear-meal-query"]').hidden=!ui.query;}
function refreshValuePanel(){const el=document.getElementById('value-panel');if(el)el.innerHTML=renderValuePanel();const mobile=document.getElementById('value-panel-modal');if(mobile)mobile.innerHTML=renderValuePanel('value-budget-modal');}
async function runValue(){
  const run=++valueRun;ui.valueBusy=true;ui.value=null;refreshValuePanel();
  await new Promise(resolve=>setTimeout(resolve,0));
  try{const result=await calculateBestValue(state.recipes,state.pantry,ui.budget,()=>run!==valueRun);if(run!==valueRun)return;ui.value=result;ui.valueBusy=false;refreshValuePanel();}
  catch(error){if(run!==valueRun)return;ui.valueBusy=false;refreshValuePanel();toast('Der Vorschlag konnte nicht berechnet werden. Versuche es erneut.');}
}
function downloadText(filename,text,type='text/plain;charset=utf-8'){
  const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}

function saveRecipe(form){
  const errorEl=document.getElementById('recipe-error');errorEl.textContent='';
  try{
    const name=document.getElementById('recipe-name').value.trim(),old=recipe(form.dataset.id),subtitle=old?.subtitle||'',notes=old?.notes||'';
    if(!name||name.length>140)throw new Error('Gib einen Namen mit höchstens 140 Zeichen ein.');
    const rows=[...document.querySelectorAll('#editor-rows .edit-row')].map(row=>({name:row.querySelector('.ingredient-name').value.trim(),role:row.querySelector('.ingredient-role').dataset.role})).filter(row=>row.name);
    validateNewNames(rows.map(row=>row.name));
    const normalized=rows.map(row=>fold(canonicalName(row.name)));if(new Set(normalized).size!==normalized.length)throw new Error('Eine Zutat ist doppelt enthalten. Entferne die doppelte Zeile.');
    const id=form.dataset.id||uid('r');if(!form.dataset.id&&state.recipes.length>=300)throw new Error('Es sind höchstens 300 Gerichte möglich.');
    const r={...old,id,name,subtitle,notes,items:rows.map(row=>{const ingredientId=ensureIngredient(row.name).id;return{...old?.items.find(item=>item.ingredientId===ingredientId),ingredientId,role:row.role};})};
    const index=state.recipes.findIndex(value=>value.id===id);if(index===-1)state.recipes.push(r);else state.recipes[index]=r;
    modal.close();commit();openDetail(id);toast(window.MealMatchSync?'Rezept lokal gespeichert. Zum Übertragen oben auf Synchronisieren tippen.':'Rezept übernommen. Speichere deine Änderungen als JSON.');
  }catch(error){errorEl.textContent=error.message;}
}


const MAX_FILE_BYTES=3*1024*1024;
function serializeState(data=state){return JSON.stringify({...data,savedAt:new Date().toISOString()},null,2);}
function readDocument(text){
  if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_FILE_BYTES)throw new Error('Bitte eine Meal-Match-Datei unter 3 MB verwenden.');
  return validateState(JSON.parse(text.replace(/^\uFEFF/,'')));
}
function clearFileError(){document.getElementById('file-error').hidden=true;document.getElementById('file-error-message').textContent='';}
function showImportError(error){
  const message=error instanceof SyntaxError?'Die Datei enthält keinen gültigen JSON-Text.':error.message||'Die Datei konnte nicht geladen werden.';
  document.getElementById('file-error-message').textContent=message+' Dein aktueller Stand bleibt erhalten.';document.getElementById('file-error').hidden=false;
}
function jsonFilename(value){
  const clean=String(value||'meal-match.json').split(/[\\/]/).pop().replace(/[\x00-\x1f]/g,'').trim().slice(0,200)||'meal-match.json';
  return /\.json$/i.test(clean)?clean:clean+'.json';
}
function applyImport(next,name){
  state=next;resetHistory();fileMeta.name=name;fileMeta.hasFile=true;fileMeta.savedFingerprint=fingerprint(next);fileMeta.lastSavedAt=new Date().toISOString();fileMeta.lastAction='JSON geladen';
  ui.query='';ui.filter='all';ui.pantryQuery='';ui.availableOnly=false;ui.detailId=null;ui.ingredientId=null;ui.pendingRemoval=null;ui.pendingImport=null;ui.groupDraft=null;ui.planExpanded=false;ui.dialogTrail=[];ui.viewScroll={gerichte:0,vorrat:0,einkauf:0};
  clearFileError();modal.close();commit();toast('JSON geladen. Dein gesamter Stand wurde ersetzt.');return true;
}
function acceptImport(text,name='meal-match.json'){
  // Erst vollständig prüfen. Bis zur Bestätigung bleiben Daten und Dateiname unverändert.
  const next=readDocument(text),filename=jsonFilename(name);
  const cloudReplace=Boolean(window.MealMatchSync?.connected()&&(state.ingredients.length||state.recipes.length));
  if(isDirty()||cloudReplace){
    ui.pendingImport={state:next,name:filename};
    showModal(modalHeader(cloudReplace?'Datenstand ersetzen?':'Ungespeicherte Änderungen')+'<div class="modal-body"><p>Die neue JSON ersetzt deinen aktuellen Stand vollständig.'+(cloudReplace?' Nach der Übernahme bleibt dieser Stand lokal. Mit Synchronisieren überträgst du ihn auf deine anderen Geräte.':' Deine ungespeicherten Änderungen gehen dabei verloren.')+'</p><p class="muted">Wenn du den bisherigen Stand behalten möchtest, brich ab und lade zuerst eine JSON-Sicherung über das Menü herunter.</p><div class="import-summary"><strong>'+esc(filename)+'</strong>'+next.recipes.length+' Rezepte · '+next.ingredients.length+' Zutaten</div><div class="modal-footer"><button class="button" data-action="cancel-import">Aktuellen Stand behalten</button><button class="button primary" data-action="confirm-import">'+icon('upload')+'JSON laden</button></div></div>','import-confirm');return false;
  }
  return applyImport(next,filename);
}
async function fileText(file){
  if(typeof file.text==='function')return file.text();
  return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Die Datei konnte nicht gelesen werden.'));reader.readAsText(file);});
}
async function importData(file){
  if(!file||fileMeta.busy)return;
  fileMeta.busy=true;updateFileStatus();
  try{if(file.size>MAX_FILE_BYTES)throw new Error('Bitte eine JSON-Datei unter 3 MB auswählen.');acceptImport(await fileText(file),file.name);}
  catch(error){showImportError(error);}
  finally{document.getElementById('data-file-input').value='';fileMeta.busy=false;updateFileStatus();}
}
function loadFile(){
  if(fileMeta.busy)return;
  const input=document.getElementById('data-file-input');input.value='';input.click();
}
function markFileSaved(data,name){
  fileMeta.name=name;fileMeta.hasFile=true;fileMeta.savedFingerprint=fingerprint(data);fileMeta.lastSavedAt=new Date().toISOString();fileMeta.lastAction='Download erstellt';updateFileStatus();
}
function downloadData(){
  if(fileMeta.busy)return;
  fileMeta.busy=true;updateFileStatus();
  try{
    const snapshot=JSON.parse(JSON.stringify(state)),filename=fileMeta.name,text=serializeState(snapshot);
    downloadText(filename,text,'application/json;charset=utf-8');markFileSaved(snapshot,filename);clearFileError();toast('JSON-Download erstellt. Sichere die Datei am gewünschten Ort.');
  }catch(error){toast('Download fehlgeschlagen: '+error.message);}
  finally{fileMeta.busy=false;updateFileStatus();}
}
function isAppleMobile(){return /iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);}
function shareableJSON(text,name){
  if(typeof navigator.share!=='function'||typeof navigator.canShare!=='function'||typeof File!=='function')return null;
  for(const type of ['application/json','text/plain']){
    try{const file=new File([text],name,{type});if(navigator.canShare({files:[file]}))return file;}catch(error){}
  }
  return null;
}
async function saveFile(){
  if(fileMeta.busy||!isDirty())return;
  const snapshot=JSON.parse(JSON.stringify(state)),file=isAppleMobile()?shareableJSON(serializeState(snapshot),fileMeta.name):null;
  if(!file){downloadData();return;}
  fileMeta.busy=true;updateFileStatus();
  try{await navigator.share({files:[file]});markFileSaved(snapshot,fileMeta.name);fileMeta.lastAction='Datei bereitgestellt';updateFileStatus();clearFileError();toast('JSON bereitgestellt. Speichere sie über „In Dateien sichern“.');}
  catch(error){if(error.name!=='AbortError')toast('Speichern wurde nicht abgeschlossen. Verwende den Download-Button.');}
  finally{fileMeta.busy=false;updateFileStatus();}
}
function toggleDetailRole(recipeId,ingredientId){
  const r=recipe(recipeId),it=r?.items.find(item=>item.ingredientId===ingredientId);if(!it)return;
  it.role=it.role==='required'?'optional':'required';const scroll=modal.querySelector('.modal-body')?.scrollTop||0;commit();openDetail(recipeId);if(modal.querySelector('.modal-body'))modal.querySelector('.modal-body').scrollTop=scroll;
  modal.querySelector('[data-action="toggle-detail-role"][data-ingredient="'+ingredientId+'"]')?.focus({preventScroll:true});
}

function restoreShopping(ids){const keys=new Set(ids.map(id=>equivalentKey(id)));state.shoppingExcluded=state.shoppingExcluded.filter(id=>!keys.has(equivalentKey(id)));}
function addIngredientShopping(id,recipeId=null){
  if(!ingredient(id)||availableIngredientIds().has(id))return;
  state.extras=[...new Set([...state.extras,id])];restoreShopping([id]);
  if(recipeId&&recipe(recipeId)?.items.some(it=>it.ingredientId===id)&&!state.extraRecipes.some(source=>source.ingredientId===id&&source.recipeId===recipeId))state.extraRecipes.push({ingredientId:id,recipeId});
  const scroll=modal.querySelector('.modal-body')?.scrollTop||0;commit({invalidate:false});if(modal.open&&modal.dataset.kind==='detail'){openDetail(ui.detailId);if(modal.querySelector('.modal-body'))modal.querySelector('.modal-body').scrollTop=scroll;}toast('Zutat auf der Einkaufsliste.');
}
function createIngredients(form){
  const errorEl=document.getElementById('ingredient-add-error');errorEl.textContent='';
  try{
    const names=splitNames(document.getElementById('add-pantry').value),category=chosenCategory('ingredient-category','add-category-name');
    validateNewNames(names);

    const normalized=names.map(name=>fold(canonicalName(name))),duplicates=names.filter((name,index)=>findIngredient(name)||normalized.indexOf(normalized[index])!==index);
    if(duplicates.length)throw new Error('Bereits vorhanden oder doppelt: '+[...new Set(duplicates.map(canonicalName))].join(', ')+'. Markiere vorhandene Zutaten in der Liste.');
    registerCategory(category);const ids=names.map(name=>{const item=ensureIngredient(name);item.category=category;return item.id;});
    state.pantry=[...new Set([...state.pantry,...ids])];ui.pantryQuery='';ui.availableOnly=false;modal.close();commit();toast(ids.length===1?'Zutat hinzugefügt.':ids.length+' Zutaten hinzugefügt.');
  }catch(error){errorEl.textContent=error.message;}
}
function removalDialog(kind,id,affected){
  const i=ingredient(id);if(!i)return;ui.pendingRemoval={kind,id};
  const deleting=kind==='ingredient';
  showModal(modalHeader(deleting?'Zutat löschen?':'Aus Einkauf entfernen?')+'<div class="modal-body"><p><strong>'+esc(i.name)+'</strong></p><p>'+(deleting?'Diese Zutat wird auch aus den folgenden Rezepten entfernt:':'Diese Zutat ist notwendig für folgende Gerichte auf deiner Einkaufsliste:')+'</p><ul class="affected-recipes">'+affected.map(r=>'<li>'+esc(recipeLabel(r))+'</li>').join('')+'</ul>'+(deleting?'<p class="form-help">Die Rezepte bleiben erhalten. Falls ein Rezept danach keine Zutaten mehr hat, kannst du sie über „Bearbeiten“ wieder ergänzen.</p>':'<p class="form-help">Die Zutat wird nur aus der Einkaufsliste entfernt. Die Rezepte behalten ihre Zutaten.</p>')+'<div class="modal-footer"><button class="button" data-action="close-modal">Abbrechen</button><button class="button danger" data-action="confirm-removal">'+icon('trash')+(deleting?'Zutat löschen':'Entfernen')+'</button></div></div>','removal');
}
function requestIngredientRemoval(id){
  if(!ingredient(id))return;
  const affected=state.recipes.filter(r=>r.items.some(it=>it.ingredientId===id));
  if(affected.length)removalDialog('ingredient',id,affected);else removeIngredient(id);
}
function removeIngredient(id){
  state.ingredientGroups=state.ingredientGroups.map(g=>({...g,ingredientIds:g.ingredientIds.filter(value=>value!==id)})).filter(g=>g.ingredientIds.length>=2);
  state.ingredients=state.ingredients.filter(i=>i.id!==id);
  state.recipes.forEach(r=>{r.items=r.items.filter(it=>it.ingredientId!==id);});
  for(const key of ['pantry','extras','checked','shoppingExcluded'])state[key]=state[key].filter(value=>value!==id);
  state.extraRecipes=state.extraRecipes.filter(source=>source.ingredientId!==id);
  ui.pendingRemoval=null;modal.close();commit();toast('Zutat gelöscht.');
}
function requestShoppingRemoval(id){
  const row=getShopping().find(row=>equivalentKey(row.id)===equivalentKey(id));if(!row)return;
  const affected=state.recipes.filter(r=>row.recipeIds.includes(r.id)&&r.items.some(it=>equivalentKey(it.ingredientId)===equivalentKey(id)&&it.role==='required'));
  if(affected.length)removalDialog('shopping',id,affected);else removeShopping(id);
}
function removeShopping(id){
  const key=equivalentKey(id);state.shoppingExcluded=[...new Set([...state.shoppingExcluded,id])];state.extras=state.extras.filter(value=>equivalentKey(value)!==key);state.checked=state.checked.filter(value=>equivalentKey(value)!==key);
  state.extraRecipes=state.extraRecipes.filter(source=>equivalentKey(source.ingredientId)!==key);
  ui.pendingRemoval=null;modal.close();commit({invalidate:false});toast('Zutat aus der Einkaufsliste entfernt.');
}

window.MealMatchFiles={getState:()=>JSON.parse(JSON.stringify(state)),exportText:serializeState,importText:acceptImport,isDirty};

document.addEventListener('click',event=>{
  const button=event.target.closest('[data-action]');if(!button||button.disabled)return;const action=button.dataset.action,id=button.dataset.id;
  const fileMenu=document.getElementById('file-menu');if(fileMenu)fileMenu.open=false;
  if(action==='discard-dialog')resolveDiscard(true);
  else if(action==='keep-dialog')resolveDiscard(false);
  else if(action==='undo')undoLastChange();
  else if(action==='dialog-back')backDialog();
  else if(action==='toggle-mobile-plan'){ui.planExpanded=!ui.planExpanded;renderApp();}
  else if(action==='open-groups'){if(canLeaveDialog(()=>openGroups(button.dataset.group||null,button.dataset.ingredient||null)))openGroups(button.dataset.group||null,button.dataset.ingredient||null);}
  else if(action==='edit-group'){if(canLeaveDialog(()=>{pushDialog();openGroupEditor(id);})){pushDialog();openGroupEditor(id);}}
  else if(action==='new-group'){if(canLeaveDialog(()=>{pushDialog();openGroupEditor();})){pushDialog();openGroupEditor();}}
  else if(action==='delete-group'){state.ingredientGroups=state.ingredientGroups.filter(g=>g.id!==id);commit();openGroups();toast('Gruppe entfernt.');}
  else if(action==='toggle-group-member'){
    const draft=ui.groupDraft;if(!draft)return;
    if(draft.selected.has(id))draft.selected.delete(id);else draft.selected.add(id);
    refreshGroupChoices();
  }
  else if(action==='tab')setTab(button.dataset.tab);
  else if(action==='filter'){ui.filter=button.dataset.filter;refreshMeals();const active=document.querySelector('.filter.active');if(active)active.focus({preventScroll:true});}
  else if(action==='clear-search'||action==='clear-meal-query'){ui.query='';if(action==='clear-search')ui.filter='all';document.getElementById('meal-search').value='';refreshMeals();document.getElementById('meal-search').focus({preventScroll:true});}
  else if(action==='detail'){ui.dialogTrail=[];openDetail(id);}
  else if(action==='ingredient-detail')goToIngredient(id);
  else if(action==='ingredient-recipe')goToRecipe(id);
  else if(action==='new-ingredient')openNewIngredient();
  else if(action==='toggle-pantry')setPantry(id,!state.pantry.includes(id));
  else if(action==='clear-pantry-query'||action==='reset-pantry-filters'){
    ui.pantryQuery='';
    if(action==='reset-pantry-filters'){ui.availableOnly=false;renderApp();}
    document.getElementById('pantry-search').value='';refreshPantryResults();document.getElementById('pantry-search').focus({preventScroll:true});
  }
  else if(action==='filter-pantry'){
    ui.availableOnly=!ui.availableOnly;renderApp();
    document.querySelector('[data-action="filter-pantry"]').focus({preventScroll:true});
  }
  else if(action==='close-ingredient')closeIngredient();
  else if(action==='plan')togglePlan(id);
  else if(action==='new-recipe')openEditor();
  else if(action==='edit-recipe'){pushDialog();openEditor(id);}
  else if(action==='close-modal')closeDialog();
  else if(action==='cancel-import'){ui.pendingImport=null;modal.close();}
  else if(action==='confirm-import'){const pending=ui.pendingImport;if(pending)applyImport(pending.state,pending.name);}
  else if(action==='dismiss-file-error')clearFileError();
  else if(action==='load-file')loadFile();
  else if(action==='save-file'){if(window.MealMatchSync)window.MealMatchSync.updateNow();else saveFile();}
  else if(action==='download-data')downloadData();
  else if(action==='toggle-detail-role')toggleDetailRole(id,button.dataset.ingredient);
  else if(action==='add-ingredient-shopping')addIngredientShopping(id,button.dataset.recipe);
  else if(action==='delete-ingredient')requestIngredientRemoval(id);
  else if(action==='remove-shopping')requestShoppingRemoval(id);
  else if(action==='confirm-removal'){const pending=ui.pendingRemoval;if(pending){if(pending.kind==='ingredient')removeIngredient(pending.id);else removeShopping(pending.id);}}
  else if(action==='toggle-editor-role'){const next=button.dataset.role==='required'?'optional':'required';button.outerHTML=roleButton(next,'data-action="toggle-editor-role"',true);}
  else if(action==='open-value'){showModal(modalHeader('Best Value')+'<div class="modal-body value-mobile-dialog"><div class="panel value-panel" id="value-panel-modal">'+renderValuePanel('value-budget-modal')+'</div></div>','value');}
  else if(action==='add-editor-row'){document.getElementById('editor-rows').insertAdjacentHTML('beforeend',editorRow());const rows=document.querySelectorAll('#editor-rows .ingredient-name');rows[rows.length-1].focus();}
  else if(action==='remove-editor-row')button.closest('.edit-row').remove();
  else if(action==='bulk-editor'){
    try{const names=splitNames(document.getElementById('bulk-recipe-ingredients').value);validateNewNames(names);const existing=[...document.querySelectorAll('#editor-rows .ingredient-name')].map(input=>fold(canonicalName(input.value))).filter(Boolean);const used=new Set(existing),added=[];names.forEach(name=>{const canonical=canonicalName(name),key=fold(canonical);if(!used.has(key)){used.add(key);added.push(canonical);}});if(existing.length+added.length>100)throw new Error('Ein Gericht darf höchstens 100 Zutaten enthalten.');document.querySelectorAll('#editor-rows .edit-row').forEach(row=>{if(!row.querySelector('.ingredient-name').value.trim())row.remove();});const unique=[...new Set(added.map(canonicalName))];document.getElementById('editor-rows').insertAdjacentHTML('beforeend',unique.map(name=>editorRow(name)).join(''));document.getElementById('bulk-recipe-ingredients').value='';}catch(error){document.getElementById('recipe-error').textContent=error.message;}
  }
  else if(action==='delete-recipe'){
    const r=recipe(id);if(r&&window.confirm('„'+recipeLabel(r)+'“ wirklich löschen?')){state.recipes=state.recipes.filter(value=>value.id!==id);state.plan=state.plan.filter(value=>value!==id);state.extraRecipes=state.extraRecipes.filter(source=>source.recipeId!==id);modal.close();commit();toast('Gericht gelöscht.');}
  }
  else if(action==='clear-pantry'){if(state.pantry.length&&window.confirm('Alle Zutaten im Vorrat abwählen?')){state.pantry=[];state.checked=[];commit();toast('Vorrat geleert.');}}
  else if(action==='calculate-value')runValue();
  else if(action==='add-value'){if(ui.value){state.extras=[...new Set([...state.extras,...ui.value.ids.filter(value=>!state.pantry.includes(value))])];restoreShopping(ui.value.ids);commit({invalidate:false});toast('Vorschlag zur Einkaufsliste hinzugefügt.');}}
  else if(action==='clear-plan'){state.plan=[];commit({invalidate:false});toast('Gerichteauswahl geleert.');}
  else if(action==='buy-checked'){
    const bought=getShopping().filter(row=>shoppingIsChecked(row)).map(row=>state.checked.find(id=>equivalentKey(id)===equivalentKey(row.id))||row.id);if(!bought.length)return;state.pantry=[...new Set([...state.pantry,...bought])];const keys=new Set(bought.map(id=>equivalentKey(id)));state.extras=state.extras.filter(value=>!keys.has(equivalentKey(value)));state.checked=state.checked.filter(value=>!keys.has(equivalentKey(value)));commit();toast(bought.length+' Zutaten in den Vorrat übernommen.');
  }

});
document.addEventListener('click',event=>{
  const menu=document.getElementById('file-menu');
  if(menu&&(!menu.contains(event.target)||event.target.closest('[data-update-action]')))menu.open=false;
});
document.addEventListener('input',event=>{
  if(event.target.id==='edit-ingredient-name'||event.target.id==='edit-category-name')updateIngredientForm();
  if(event.target.id==='meal-search'){ui.query=event.target.value;refreshMeals();}
  if(event.target.id==='pantry-search'){ui.pantryQuery=event.target.value;refreshPantryResults();}
  if(event.target.id==='group-search'){ui.groupDraft.query=event.target.value;refreshGroupChoices();}
  if(event.target.id==='group-name')ui.groupDraft.name=event.target.value;
  if(event.target.id==='add-pantry'){const error=document.getElementById('ingredient-add-error');if(error)error.textContent='';}
});
document.addEventListener('toggle',event=>{
  const target=event.target;
  if(!target.matches?.('details[data-category]')||!app.contains(target)||ui.pantryQuery.trim())return;
  if(target.open)ui.collapsedCategories.delete(target.dataset.category);else ui.collapsedCategories.add(target.dataset.category);
},true);
document.addEventListener('keydown',event=>{
  if((event.ctrlKey||event.metaKey)&&!event.shiftKey&&event.key.toLowerCase()==='z'&&!modal.open&&!event.target.closest('input,textarea,select,[contenteditable="true"]')){
    if(undoStack.length){event.preventDefault();undoLastChange();}return;
  }
  if(event.target.id==='meal-search'&&event.key==='Escape'){event.preventDefault();ui.query='';event.target.value='';refreshMeals();}
  if(event.target.id==='pantry-search'&&event.key==='Escape'){event.preventDefault();ui.pantryQuery='';event.target.value='';refreshPantryResults();}
});
document.addEventListener('change',event=>{
  const target=event.target;
  if(target.id==='edit-ingredient-category'){showCategoryField('edit-ingredient-category','edit-category-name');updateIngredientForm();}
  else if(target.id==='ingredient-category')showCategoryField('ingredient-category','add-category-name');
  else if(target.dataset.shopping){const key=equivalentKey(target.dataset.shopping);state.checked=state.checked.filter(id=>equivalentKey(id)!==key);if(target.checked)state.checked.push(target.dataset.shopping);commit({invalidate:false});}
  else if(target.id==='value-budget'||target.id==='value-budget-modal'){ui.budget=Number(target.value);valueRun++;ui.value=null;ui.valueBusy=false;refreshValuePanel();}
  else if(target.id==='data-file-input')importData(target.files[0]);
});
document.addEventListener('submit',event=>{
  if(event.target.id==='group-form'){event.preventDefault();saveGroup();}
  else if(event.target.id==='ingredient-form'){event.preventDefault();saveIngredient(event.target);}
  else if(event.target.id==='recipe-form'){event.preventDefault();saveRecipe(event.target);}
  else if(event.target.id==='add-pantry-form'){event.preventDefault();createIngredients(event.target);}
  else if(event.target.id==='add-shopping-form'){event.preventDefault();addNames(document.getElementById('add-shopping').value,'shopping');}
});
modal.addEventListener('click',event=>{if(event.target===modal){const rect=modal.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom){closeDialog();}}});
window.addEventListener('hashchange',()=>{const tab=location.hash.slice(1);if(['gerichte','vorrat','einkauf'].includes(tab)&&tab!==ui.tab){setTab(tab);}});

modal.addEventListener('cancel',event=>{event.preventDefault();closeDialog();});
modal.addEventListener('close',()=>{ui.dialogBaseline='';});
window.addEventListener('beforeunload',event=>{if(window.MealMatchSync?!window.MealMatchSync.canReload():isDirty()){event.preventDefault();event.returnValue='';}});
if(['gerichte','vorrat','einkauf'].includes(location.hash.slice(1)))ui.tab=location.hash.slice(1);
function updateVisualViewport(){
  const viewport=window.visualViewport;
  document.documentElement?.style.setProperty('--viewport-height',(viewport?.height||window.innerHeight)+'px');
  document.documentElement?.style.setProperty('--viewport-top',(viewport?.offsetTop||0)+'px');
}
window.visualViewport?.addEventListener('resize',updateVisualViewport);
window.visualViewport?.addEventListener('scroll',updateVisualViewport);
window.addEventListener('resize',updateVisualViewport);
updateVisualViewport();
renderApp();
updateFileStatus();
window.MealMatchBridge={
  state:()=>JSON.parse(JSON.stringify(state)),validate:validateState,fingerprint,empty:createInitialState,
  meaningful:()=>fingerprint(state)!==fingerprint(createInitialState()),
  applyCloud(data){
    const next=validateState(data);state=next;resetHistory();fileMeta.savedFingerprint=fingerprint(state);fileMeta.lastAction='Cloud geladen';
    ui.pendingImport=null;ui.pendingRemoval=null;ui.value=null;ui.valueBusy=false;ui.dialogTrail=[];valueRun++;revision++;
    modal.close();clearFileError();renderApp();
  },
  clear(){
    state=createInitialState();resetHistory();fileMeta.savedFingerprint=fingerprint(state);fileMeta.hasFile=false;fileMeta.name='meal-match.json';
    ui.pendingImport=null;ui.pendingRemoval=null;ui.value=null;ui.valueBusy=false;ui.dialogTrail=[];valueRun++;revision++;
    modal.close();clearFileError();renderApp();
  },
  ackCloud(){fileMeta.savedFingerprint=fingerprint(state);fileMeta.lastAction='Cloud gespeichert';},
  fileBusy:()=>fileMeta.busy,dialogOpen:()=>modal.open,
  dialogDirty:()=>Boolean(modal.open&&ui.dialogBaseline&&dialogFingerprint()!==ui.dialogBaseline),
  dialog:(title,body)=>showModal(modalHeader(title)+'<div class="modal-body">'+body+'</div>','cloud'),
  closeDialog:()=>closeDialog(true),toast,loadFile,
  exportJSON:(data,name)=>downloadText(jsonFilename(name),serializeState(data),'application/json;charset=utf-8')
};
window.MealMatchUpdates={canReload:()=>window.MealMatchSync?window.MealMatchSync.canReload():!isDirty()};
