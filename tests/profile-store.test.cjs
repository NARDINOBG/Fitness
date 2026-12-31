const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const code=html.match(/\/\* FITNESS_STATE_STORE_BEGIN \*\/([\s\S]*?)\/\* FITNESS_STATE_STORE_END \*\//)[1];
const create=new Function(code+'\nreturn createFitnessStateStore;')();
function setup(initial){
 let data=JSON.stringify(initial),fail=false;
 const storage={getItem(){return data},setItem(k,v){if(fail)throw Error('quota');data=v}};
 const make=()=>{const errors=[],store=create(()=>storage,x=>errors.push(x)),state=store.load();return {store,state,errors}};
 return {make,read:()=>JSON.parse(data),setFail:x=>fail=x};
}
test('stale tab cannot erase another tab\'s muscle choices or pain areas when editing weight or avatar',()=>{
 const h=setup({profile:{weight:80,name:'Test'},logs:[{n:1}],daily:{}}),a=h.make(),b=h.make();
 a.state.profile.focus=['Biceps','Abs / core'];a.state.profile.limitations=['Knees'];assert.equal(a.store.save(a.state),true);
 b.state.profile.avatar='photo';b.state.profile.weight=81;assert.equal(b.store.save(b.state),true);
 assert.deepEqual(h.read().profile,{weight:81,name:'Test',focus:['Biceps','Abs / core'],limitations:['Knees'],avatar:'photo'});
 const reloaded=h.make();assert.deepEqual(reloaded.state.profile.focus,['Biceps','Abs / core']);assert.deepEqual(reloaded.state.profile.limitations,['Knees']);
});
test('concurrent additions, and intentional removal, are not overwritten by stale values',()=>{
 const h=setup({profile:{focus:[],limitations:['Neck']}}),a=h.make(),b=h.make();
 a.state.profile.focus.push('Biceps');a.store.save(a.state);
 b.state.profile.focus.push('Chest');b.store.save(b.state);
 assert.deepEqual(h.read().profile.focus,['Biceps','Chest']);
 const c=h.make(),d=h.make();c.state.profile.limitations=[];c.store.save(c.state);
 d.state.profile.weight=78;d.store.save(d.state);assert.deepEqual(h.read().profile.limitations,[]);
});
test('other independently updated fields and nested date entries survive',()=>{
 const h=setup({profile:{weight:80},daily:{'2026-12-31':{water:4}},logs:[]}),a=h.make(),b=h.make();
 a.state.daily['2026-12-31'].water=6;a.store.save(a.state);
 b.state.daily['2026-12-31'].sleep=7;b.state.profile.focus=['Glutes'];b.store.save(b.state);
 assert.deepEqual(h.read().daily['2026-12-31'],{water:6,sleep:7});
 assert.deepEqual(h.read().profile.focus,['Glutes']);
});
test('a failed save leaves changes in memory and visibly reports the error; retry succeeds',()=>{
 const h=setup({profile:{focus:['Chest']}}),a=h.make(),b=h.make();
 h.setFail(true);a.state.profile.limitations=['Wrists'];assert.equal(a.store.save(a.state),false);
 assert.equal(h.read().profile.limitations,undefined);assert.deepEqual(a.errors,[true]);assert.deepEqual(a.state.profile.limitations,['Wrists']);
 h.setFail(false);b.state.profile.weight=85;b.store.save(b.state);assert.equal(a.store.save(a.state),true);
 assert.deepEqual(h.read().profile,{focus:['Chest'],weight:85,limitations:['Wrists']});assert.deepEqual(a.errors,[true,false]);
});
test('cross-tab incoming update preserves unsaved changes and dashboard reads updated selections',()=>{
 const h=setup({profile:{weight:80}}),a=h.make(),b=h.make();
 a.state.profile.avatar='draft';b.state.profile.focus=['Triceps'];b.store.save(b.state);
 assert.equal(a.store.sync(a.state,JSON.stringify(h.read())),true);
 assert.deepEqual(a.state.profile,{weight:80,focus:['Triceps'],avatar:'draft'});
 a.store.save(a.state);assert.deepEqual(h.read().profile,a.state.profile);
});
