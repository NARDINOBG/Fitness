const wpStorage='tanfitActiveWorkoutPreview-v1';
let wpTimer=null,wpAudio=null,wpSound=false;
const wpWarm=[
 [['Easy walk or march','راه‌رفتن یا درجا قدم‌زدن'],['Easy low-impact movement','حرکت سبک و کم‌ضربه']],
 [['Arm circles','چرخش دست'],['Gentle chest opener','باز کردن ملایم قفسهٔ سینه'],['Gentle hip mobility','حرکت ملایم لگن']]
];
const wpCool=[['Easy walking','راه‌رفتن آرام'],['Gentle chest stretch','کشش ملایم سینه'],['Gentle leg stretch','کشش ملایم پا']];
function wpID(){return globalThis.crypto?.randomUUID?.()||'session-'+Date.now()+'-'+Math.random().toString(36).slice(2)}
function wpSave(){if(session?.previewOnly)return;try{sessionStorage.setItem(wpStorage,JSON.stringify(session))}catch{}}
function wpClear(){try{sessionStorage.removeItem(wpStorage)}catch{}}
function wpRestore(){
 if(session)return;
 try{
  const v=JSON.parse(sessionStorage.getItem(wpStorage));
  if(!v?.playerId||v.date!==today()||!Array.isArray(v.plan)||!Array.isArray(v.sets)||db.logs.some(x=>x.playerId===v.playerId||x.date===v.date)){wpClear();return}
  session=v;wpClock();
 }catch{wpClear()}
}
function wpName(x){return typeof workoutExerciseName==='function'?workoutExerciseName(x):x?.[0]||''}
function wpSetCount(x){const n=x?.[4]?.sets;return Number.isInteger(n)&&n>=1&&n<=12?n:3}
function wpTarget(x){const n=x?.[4]?.reps;return Number.isInteger(n)&&n>0?String(n):'8–10'}
function wpRestSeconds(x){const n=x?.[4]?.restSeconds;return Number.isInteger(n)&&n>=10&&n<=600?n:90}
function wpSets(i){return session.sets.filter(x=>x.exerciseIndex===i)}
function wpRemaining(i){return Math.max(0,wpSetCount(session.plan[i])-wpSets(i).length)}
function wpUnfinished(){return session.plan.map((_,i)=>i).filter(wpRemaining)}
function wpSoundToggle(on){
 wpSound=on;
 if(!on)return;
 try{const A=window.AudioContext||window.webkitAudioContext;if(A){wpAudio=wpAudio||new A();wpAudio.resume().catch(()=>{})}}catch{}
}
function wpBeep(){
 if(!wpSound||document.visibilityState!=='visible'||page!=='Workout'||wpAudio?.state!=='running')return;
 try{
  const o=wpAudio.createOscillator(),g=wpAudio.createGain(),t=wpAudio.currentTime;
  o.frequency.setValueAtTime(570,t);g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);
  o.connect(g);g.connect(wpAudio.destination);o.start(t);o.stop(t+.14);
 }catch{}
}
function wpRestRemaining(){return session?.rest?.until?Math.max(0,Math.ceil((session.rest.until-Date.now())/1000)):0}
function wpClock(){
 if(wpTimer!==null)clearInterval(wpTimer);
 wpTimer=null;
 if(!session?.rest?.until)return;
 function tick(){
  if(!session?.rest?.until){clearInterval(wpTimer);wpTimer=null;return}
  const n=wpRestRemaining(),box=document.getElementById('wp-clock');
  if(n>0){
   if(box){box.querySelector('strong').textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0');box.classList.toggle('ending',n<=5);box.querySelector('.wp-warning').hidden=n>5;}
   return;
  }
  clearInterval(wpTimer);wpTimer=null;delete session.rest;wpSave();wpBeep();
  if(page==='Workout')workout();
 }
 wpTimer=setInterval(tick,240);tick();
}
function wpSelect(i){
 if(session?.stage!==2||!Number.isInteger(i)||!session.plan[i])return;
 session.exercise=i;wpSave();workout();
}
function wpTapGo(){if(session?.stage===0){session.stage=1;wpSave();workout()}}
function wpPhaseList(items,key,button){
 const saved=session.warm[key]||[],active=saved.length;
 const rows=items.map(([en,fa],i)=>{
  const v=saved[i];
  const state=v?(v.skipped?tr('Skipped','رد شد'):tr('Done','انجام شد')):i===active?tr('Current','در حال انجام'):tr('Next','بعدی');
  return '<li class="'+(v?.skipped?'omitted':v?'completed':i===active?'active':'')+'"><div><strong>'+tr(en,fa)+'</strong><small>'+state+(v?.reason?' · '+esc(v.reason):'')+'</small></div>'+(i===active?'<div class="wp-actions"><button type="button" onclick="wpPhaseMark(\''+key+'\',false)">'+button+'</button><button type="button" onclick="wpPhaseMark(\''+key+'\',true)">'+tr('Skip','رد کردن')+'</button></div>':'')+'</li>';
 }).join('');
 return '<ol class="wp-phase-list">'+rows+'</ol>';
}
function wpPhaseMark(key,skip){
 const s=session;
 if(!s)return;
 const expected=s.stage===3?'cool':s.stage===1?(s.warm.cardio?.length===wpWarm[0].length?'mobility':'cardio'):'';
 if(key!==expected)return;
 const items=key==='cool'?wpCool:key==='cardio'?wpWarm[0]:wpWarm[1];
 const values=s.warm[key]||(s.warm[key]=[]);
 if(values.length>=items.length)return;
 const reason=skip?prompt(tr('Reason for skipping (required)','دلیل رد کردن (لازم)')):undefined;
 if(skip&&!reason?.trim())return;
 values.push(skip?{skipped:true,reason:reason.trim().slice(0,160)}:{skipped:false});
 if(values.length===items.length){
  if(key==='mobility'){s.stage=2;s.exercise=wpUnfinished()[0]??0}
  if(key==='cool')s.stage=4;
 }
 wpSave();workout();
}
function wpSetFields(i){
 const s=session,k=wpSets(i).length,id=i+':'+k,d=s.drafts?.[id]||{},body=s.equipment==='Bodyweight only';
 const field=(name,txt,min,max,step,example='')=>'<label>'+txt+'<input type="number" inputmode="'+(step==='any'?'decimal':'numeric')+'" name="'+name+'" min="'+min+'" '+(max?'max="'+max+'"':'')+' step="'+step+'" placeholder="'+example+'" value="'+esc(d[name]??(name==='extra'?0:''))+'" oninput="wpDraft(this)" '+(name==='reps'?'required':'')+'></label>';
 const unsupported=body?'<p>'+tr('Working load: not applicable (bodyweight)','وزنه: کاربرد ندارد (وزن بدن)')+'</p>':field('load',tr('Actual working load (kg)','وزنهٔ واقعی (کیلوگرم)'),0,null,'any','—');
 return unsupported+'<div class="wp-inputs">'+field('reps',tr('Actual reps','تکرار واقعی'),1,999,1)+field('extra',tr('Extra reps (optional)','تکرار اضافه (اختیاری)'),0,999,1)+'</div>';
}
function wpDraft(el){
 if(session?.stage!==2)return;
 const i=session.exercise,k=wpSets(i).length,id=i+':'+k,s=session;
 s.drafts=s.drafts||{};
 (s.drafts[id]||(s.drafts[id]={}))[el.name]=el.value;
 wpSave();
}
function wpAfterSet(i){
 const still=wpUnfinished();
 if(!still.length){session.stage=3;delete session.rest;}
 else if(!wpRemaining(i)){session.exercise=still.find(x=>x>i)??still[0];}
 wpSave();workout();
}
function wpRecord(form){
 const s=session;if(s?.stage!==2||!wpRemaining(s.exercise)||wpRestRemaining()||!form.reportValidity())return;
 const i=s.exercise,x=s.plan[i],n=wpSets(i).length,base=Number(form.elements.reps.value),extra=Number(form.elements.extra.value||0);
 if(!Number.isInteger(base)||base<1||base>999||!Number.isInteger(extra)||extra<0||extra>999)return;
 const raw=form.elements.load?.value,weight=s.equipment==='Bodyweight only'?'Bodyweight':raw==null||raw===''?null:Number(raw);
 if(typeof weight==='number'&&(!Number.isFinite(weight)||weight<0))return;
 s.sets.push({exercise:x[0],exerciseIndex:i,setNumber:n+1,reps:base+extra,actualReps:base,extraReps:extra,weight,skipped:false});
 if(s.drafts)delete s.drafts[i+':'+n];
 if(wpRemaining(i)>0)s.rest={until:Date.now()+wpRestSeconds(x)*1000};
 wpAfterSet(i);wpClock();
}
function wpSkip(mode){
 const s=session;if(s?.stage!==2||wpRestRemaining())return;
 const i=s.exercise,x=s.plan[i],left=wpRemaining(i);if(!left)return;
 const reason=prompt(tr(mode==='movement'?'Reason for skipping remaining sets (required)':'Reason for skipping this set (required)',mode==='movement'?'دلیل رد کردن ست‌های باقی‌مانده (لازم)':'دلیل رد کردن این ست (لازم)'));
 if(!reason?.trim())return;
 const start=wpSets(i).length,limit=mode==='movement'?left:1;
 for(let j=0;j<limit;j++){s.sets.push({exercise:x[0],exerciseIndex:i,setNumber:start+j+1,reps:0,weight:null,skipped:true,reason:reason.trim().slice(0,160)});if(s.drafts)delete s.drafts[i+':'+(start+j)]}
 wpAfterSet(i);
}
function wpSetOutline(i,count){
 const saved=wpSets(i);
 return '<ol class="tm-set-outline" aria-label="'+tr('Set list','فهرست ست‌ها')+'">'+Array.from({length:count},(_,k)=>{
  const row=saved[k],st=row?row.skipped?tr('Skipped','رد شد'):tr('Done','انجام شد'):k===saved.length?tr('Current','ست فعلی'):tr('Waiting','در انتظار');
  return '<li class="'+(row?'logged':k===saved.length?'current':'')+'"><small>'+tr('Set','ست')+' '+(k+1)+'</small><strong>'+st+'</strong></li>';
 }).join('')+'</ol>';
}
function wpMain(){
 const s=session,i=s.exercise,x=s.plan[i],done=wpSets(i).length,count=wpSetCount(x),remain=count-done;
 const list=s.plan.map((move,j)=>{
  const sets=wpSets(j),complete=sets.length===wpSetCount(move),skipped=sets.filter(y=>y.skipped).length;
  const state=complete?skipped===sets.length?tr('Skipped','رد شد'):skipped?tr('Finished · some skipped','پایان · بعضی رد شدند'):tr('Done','انجام شد'):j===i?tr('Active','فعال'):tr('Open','در انتظار');
  return '<button type="button" class="wp-move '+(j===i?'active':complete?'completed':'')+'" aria-pressed="'+(j===i)+'" onclick="wpSelect('+j+')"><span>'+ (j+1) +' · '+esc(wpName(move))+'</span><small>'+state+'</small></button>';
 }).join('');
 const timer=wpRestRemaining()>0?'<div id="wp-clock" class="wp-rest"><small>'+tr('Rest before the next set','استراحت پیش از ست بعدی')+'</small><strong>…</strong><small class="wp-warning" hidden>'+tr('Five seconds or less','پنج ثانیه یا کمتر')+'</small></div>':'';
 const visual=typeof workoutExerciseGraphic==='function'?workoutExerciseGraphic(x)||'':'';
 const target=x?.[4]?.extraReps;
 return '<nav class="wp-moves" aria-label="'+tr('Exercises','حرکت‌ها')+'">'+list+'</nav>'+timer+'<section class="wp-card"><h3>'+esc(wpName(x))+'</h3>'+visual+wpSetOutline(i,count)+'<p>'+tr('Target','هدف')+': '+count+' '+tr('sets','ست')+' × '+wpTarget(x)+' '+tr('reps','تکرار')+'</p>'+(Number.isInteger(target)&&target>0?'<p>'+tr('Coach-assigned extra reps','تکرار اضافهٔ تعیین‌شده توسط مربی')+': '+target+'</p>':'')+(remain?'<form onsubmit="event.preventDefault();wpRecord(this)"><h4>'+tr('Set','ست')+' '+(done+1)+' / '+count+'</h4>'+wpSetFields(i)+'<div class="wp-actions"><button class="primary" type="submit" '+(timer?'disabled':'')+'>'+(remain===1?tr('Done','انجام شد'):tr('Complete set & rest','اتمام ست و شروع استراحت'))+'</button><button type="button" '+(timer?'disabled':'')+' onclick="wpSkip(\'set\')">'+tr('Skip set','رد کردن ست')+'</button><button type="button" '+(timer?'disabled':'')+' onclick="wpSkip(\'movement\')">'+tr('Skip remaining sets','رد کردن ست‌های باقی‌مانده')+'</button></div></form>':'<p>'+tr('All sets accounted for.','وضعیت همهٔ ست‌های این حرکت ثبت شده.')+'</p>')+'</section>';
}
function wpSummary(){
 const s=session,sets=s.sets,total=s.plan.reduce((n,x)=>n+wpSetCount(x),0),finished=sets.filter(x=>!x.skipped).length;
 return '<p>'+tr('Completed sets: ','ست‌های انجام‌شده: ')+finished+' / '+total+' · '+tr('Skipped: ','رد شد: ')+(sets.length-finished)+'</p><ul>'+sets.map(r=>'<li>'+esc(wpName(s.plan[r.exerciseIndex]||[r.exercise]))+' · '+tr('Set','ست')+' '+(r.setNumber||'—')+' · '+(r.skipped?tr('Skipped','رد شد')+(r.reason?' · '+esc(r.reason):''):r.reps+' '+tr('reps','تکرار')+(r.extraReps?' ('+tr('extra','اضافه')+': '+r.extraReps+')':'')+(workoutWeightText(r.weight)?' · '+workoutWeightText(r.weight):''))+'</li>').join('')+'</ul><button type="button" class="primary" onclick="wpFinish()">'+tr('Finish session','اتمام جلسهٔ تمرینی')+'</button>';
}
function wpFinish(){
 if(session?.stage!==4||wpUnfinished().length||session.warm.cool?.length!==wpCool.length)return;
 if(!session.previewOnly)wpClear();if(session.drafts)delete session.drafts;
 finishLoggedWorkout();
}
function wpExitPreview(){if(!session?.previewOnly)return;session=null;if(wpTimer!==null){clearInterval(wpTimer);wpTimer=null}dailyWorkoutPage()}
function workoutPlayer(){
 wpRestore();if(!session){dailyWorkoutPage();return;}
 const s=session;
 if(!s.playerId){s.playerId=wpID();s.warm=s.warm||{};wpSave();}
 const title=[tr('Muscle overview','نمای عضلات'),tr('Warm-up and mobility','گرم‌کردن و تحرک'),tr('Main exercises','حرکت‌های اصلی'),tr('Cool-down','سردکردن'),tr('Session summary','خلاصهٔ جلسه')][s.stage];
 let inside='';
 const locked=s.stage===1?'<nav class="wp-moves tm-locked-moves" aria-label="'+tr('Locked exercises','حرکت‌های قفل‌شده')+'">'+s.plan.map((x,i)=>'<button type="button" disabled>'+(i+1)+' · '+esc(wpName(x))+'</button>').join('')+'</nav>':'';
 if(s.stage===0)inside='<p>'+(s.previewOnly?'':tr('Sample workout · not personalized','تمرین نمونه · نه برنامهٔ اختصاصی'))+'</p>'+(typeof workoutMuscleOverview==='function'?workoutMuscleOverview(s.plan)||'':'<p>'+s.plan.map(x=>esc(wpName(x))).join(' · ')+'</p>')+'<button type="button" class="primary" onclick="wpTapGo()">'+tr('Tap to go','بزن بریم')+'</button>';
 else if(s.stage===1){const key=s.warm.cardio?.length===wpWarm[0].length?'mobility':'cardio';inside='<h3>'+(key==='cardio'?tr('Warm-up / light cardio','گرم‌کردن / هوازی سبک'):tr('Mobility','تحرک پویا'))+'</h3>'+wpPhaseList(key==='cardio'?wpWarm[0]:wpWarm[1],key,tr('Done','انجام شد'));}
 else if(s.stage===2)inside=wpMain();
 else if(s.stage===3)inside=wpPhaseList(wpCool,'cool',tr('Done','انجام شد'));
 else if(s.stage===4)inside=wpSummary();
 app.innerHTML='<section class="workout-player" dir="'+tr('ltr','rtl')+'"><header class="wp-head"><h2>'+title+'</h2><small>'+esc(workoutLocationLabel(s.location))+' · '+s.plan.length+' '+tr('main exercises','حرکت اصلی')+'</small></header>'+(s.previewOnly?'<div class="wp-preview"><strong>'+tr('Test only · shorter rests · nothing saved','فقط تست · استراحت کوتاه‌تر · چیزی ثبت نمی‌شود')+'</strong><button type="button" onclick="wpExitPreview()">'+tr('Exit test','خروج از تست')+'</button></div>':'')+locked+inside+(s.stage===2?'<label class="wp-audio"><input type="checkbox" '+(wpSound?'checked':'')+' onchange="wpSoundToggle(this.checked)">'+tr('Quiet rest sound while on this screen','صدای آرام پایان استراحت فقط در این صفحه')+'</label>':'')+'<p class="warn">'+tr('Stop if you experience pain, dizziness, chest discomfort or unusual breathlessness.','در صورت درد، سرگیجه، ناراحتی در قفسهٔ سینه یا تنگی نفس غیرعادی تمرین را متوقف کن.')+'</p></section>';
 if(s.rest&&wpTimer===null)wpClock();
}
