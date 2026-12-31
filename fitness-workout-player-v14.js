const wpStorage='tanfitActiveWorkoutPreview-v1';
let wpTimer=null,wpAudio=null,wpSound=false;
function wpPainReported(){
 return ['limitations','dailyPain'].some(key=>areaValues(key).some(v=>v&&!['none','no pain','no limitations'].includes(v.trim().toLowerCase())));
}
function wpBack(){
 if(typeof wallRigUnmount==='function')wallRigUnmount(app);
 wpSave();document.body.classList.remove('wp-in-session');dailyWorkoutPage();window.scrollTo(0,0);
}
function wpEndRest(){
 if(wpTimer!==null)clearInterval(wpTimer);wpTimer=null;
 if(!session?.rest)return;
 delete session.rest;wpSave();
 document.getElementById('wp-clock')?.remove();
 const cell=document.querySelector('.wp-row-rest-live');
 if(cell){
  cell.querySelector('b').textContent=wpLocalDigits(cell.dataset.planned);
  cell.classList.remove('wp-row-rest-live','rest-half','ending');
 }
}
function wpTodayGuide(cool=false){
 if(wpPainReported())return '<p>'+tr('Pain or a limitation is on your profile. Follow the movements and settings your coach cleared; this sample does not select corrective moves.','در پروفایل درد یا محدودیت ثبت شده. فقط حرکت‌ها و تنظیماتی رو انجام بده که مربی برایت تأیید کرده؛ نمونه حرکت اصلاحی تعیین نمی‌کنه.')+'</p>';
 const gymSite=session?.location==='full';
 const move=cool?(gymSite?tr('Ease down with a flat walk or light stationary cycling.','با پیاده‌روی روی سطح صاف یا رکاب سبک کم‌کم سرد کن.') : tr('Slow down with easy walking.','با پیاده‌روی آرام کم‌کم سرد کن.')):(gymSite?tr('Start with a comfortable flat walk or light stationary cycling.','با راه‌رفتن راحت روی سطح صاف یا دوچرخهٔ ثابت با مقاومت کم شروع کن.'):tr('Start with easy walking or marching in place.','با راه‌رفتن آرام یا درجا قدم‌زدن شروع کن.'));
 return '<ol><li>'+move+' '+(cool?tr('About five minutes in this example.','در این نمونه حدود پنج دقیقه.'):tr('About five to ten minutes in this example.','در این نمونه حدود پنج تا ده دقیقه.'))+'</li><li>'+(cool?tr('If comfortable, finish with gentle stretches. Do not stretch into pain.','اگر راحت بودی، با کشش ملایم تموم کن؛ کشش دردناک انجام نده.'):tr('Then use a few comfortable mobility movements for today’s training. Follow your coach for exact settings and any corrective work.','بعد چند حرکت تحرکِ راحت متناسب با تمرین امروز انجام بده. عددهای دستگاه و حرکات اصلاحی طبق برنامهٔ مربی‌اند.'))+'</li></ol>';
}
function wpGuideDetails(daily){
 const title=daily?tr('Warm-up before today’s workout','گرم‌کردن قبل از تمرین امروز'):tr('Warm-up for this exercise','گرم‌کردن این حرکت');
 const note=daily?wpTodayGuide():('<p>'+ (wpPainReported()?tr('Follow your coach’s instructions if you want to rehearse this movement.','برای مرور این حرکت از راهنمای مربی پیروی کن.'):tr('Optional: rehearse the movement slowly without load or with a light load if appropriate. It does not count as a working set.','اختیاری: اگر مناسبته، حرکت رو آرام بدون وزنه یا با وزنهٔ سبک مرور کن. این تمرین جزو ست‌های اصلی نیست.'))+'</p>');
 return '<details class="wp-guide '+(daily?'wp-daily-guide':'wp-move-guide')+'"><summary>'+title+'</summary>'+note+'<button type="button" onclick="const el=this.closest(\'details\');el.open=false;el.querySelector(\'summary\').focus()">'+tr('Close','بستن')+'</button></details>';
}
function wpCoolDone(){if(session?.stage!==3)return;session.warm.coolDone=true;session.stage=4;wpSave();workout();}
function wpID(){return globalThis.crypto?.randomUUID?.()||'session-'+Date.now()+'-'+Math.random().toString(36).slice(2)}
function wpSave(){if(session?.previewOnly)return;try{sessionStorage.setItem(wpStorage,JSON.stringify(session))}catch{}}
function wpClear(){try{sessionStorage.removeItem(wpStorage)}catch{}}
function wpRestore(){
 if(session)return;
 try{
  const v=JSON.parse(sessionStorage.getItem(wpStorage));
  if(!v?.playerId||v.date!==today()||!Array.isArray(v.plan)||!Array.isArray(v.sets)||db.logs.some(x=>x.playerId===v.playerId||(x.date===v.date&&wpSessionPerformed(x)))){wpClear();return}
  session=v;wpClock();
 }catch{wpClear()}
}
function wpName(x){return typeof workoutExerciseName==='function'?workoutExerciseName(x):x?.[0]||''}
function wpSetCount(x){const n=x?.[4]?.sets;return Number.isInteger(n)&&n>=1&&n<=12?n:3}
function wpRestSeconds(x,k){const n=x?.[4]?.prescribedSets?.[k]?.restSeconds??x?.[4]?.restSeconds;return Number.isInteger(n)&&n>=0&&n<=600?n:60}
function wpSessionPerformed(log){return !!log&&(!Array.isArray(log.sets)||log.sets.some(r=>r&&!r.skipped))}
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
   const half=n>5&&n<=Math.ceil((session.rest.seconds||60)/2),ending=n<=5;
   if(box){box.querySelector('strong').textContent=wpLocalDigits(n);box.classList.toggle('rest-half',half);box.classList.toggle('ending',ending);box.querySelector('.wp-warning').hidden=!ending;}
   const cell=document.querySelector('.wp-row-rest-live');
   if(cell){cell.querySelector('b').textContent=wpLocalDigits(n);cell.classList.toggle('rest-half',half);cell.classList.toggle('ending',ending);}
   return;
  }
  wpEndRest();wpBeep();
 }
 wpTimer=setInterval(tick,240);tick();
}
function wpSelect(i){
 if(session?.stage!==2||!Number.isInteger(i)||!session.plan[i])return;
 session.exercise=i;wpSave();workout();document.getElementById('wp-tile-'+i)?.focus({preventScroll:true});
}
function wpTapGo(){if(session?.stage===0){session.stage=2;session.mainStartedAt=Date.now();session.exercise=wpUnfinished()[0]??0;wpSave();workout();window.scrollTo(0,0)}}
const wpLbPerKg=2.20462262185;
function wpDigits(value){
 return String(value??'').replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=1776?1776:1632))).replace(/[٫,]/g,'.').replace(/[−]/g,'-');
}
function wpTimedHold(x,k){
 const cfg=x?.[4]||{},r=cfg.prescribedSets?.[k]||{},name=String(x?.[0]||'');
 const explicit=r.setType==='timed-hold'||cfg.setType==='timed-hold'||r.isTimedHold===true||cfg.isTimedHold===true||/\b(plank|wall sit|dead hang|hollow hold|isometric hold)\b/i.test(name);
 if(!explicit)return null;
 const n=r.holdSeconds??cfg.holdSeconds??r.tempo?.holdSeconds??cfg.tempo?.holdSeconds;
 return {target:Number.isInteger(n)&&n>0&&n<=999?n:null};
}
function wpLocalDigits(value){const v=String(value??'');return db.language==='fa'?v.replace(/[0-9]/g,c=>'۰۱۲۳۴۵۶۷۸۹'[Number(c)]).replace(/\./g,'٫'):v}
function wpIsBody(s,x){return s.equipment==='Bodyweight only'||x?.[4]?.bodyweight===true||(x?.[4]?.weighted!==true&&/\b(plank|wall sit|dead hang|hollow hold)\b/i.test(String(x?.[0]||'')))}
/* Load guidance: coach-approved prescription or repeat a recent, comparable logged load.
   Body size/BMI alone does not determine exercise capacity; no automatic load increases.
   https://pubmed.ncbi.nlm.nih.gov/41843416/ */
function wpPrescriptionKg(x,k){
 const cfg=x?.[4]||{},row=cfg.prescribedSets?.[k]||{},raw=row.load??cfg.load,unit=row.loadUnit??cfg.loadUnit??'kg';
 return typeof raw==='number'&&Number.isFinite(raw)&&raw>=0?raw/(unit==='lb'?wpLbPerKg:1):null;
}
function wpRoundAdjustedKg(kg,cfg){
 const inc=Number(cfg?.loadIncrementKg);
 return Number.isFinite(inc)&&inc>0?Math.max(0,Math.floor((kg+1e-9)/inc)*inc):Math.floor((kg+1e-9)*10)/10;
}
function wpPlanReduction(s,x,k){
 const cfg=x?.[4]||{},row=cfg.prescribedSets?.[k]||{};
 if(cfg.autoAdjust===false||row.autoAdjust===false||row.loadLocked===true)return 1;
 const i=s.plan?.indexOf(x),match=r=>Number.isInteger(i)&&i>=0?r.exerciseIndex===i:r.exercise===x[0],past=(s.sets||[]).filter(r=>r&&match(r)&&!r.skipped&&Number.isFinite(r.weight)&&r.weight>=0&&r.setNumber<=k);
 let factor=1;
 for(const r of past){const prior=wpPrescriptionKg(x,r.setNumber-1);if(prior>0)factor=Math.min(factor,r.weight/prior);}
 if(Number.isInteger(i)&&i>=0){const n=(s.sets||[]).filter(r=>r&&match(r)).length,raw=s.drafts?.[i+':'+n]?.load;if(n<k&&typeof raw==='string'&&raw.trim()!==''&&/^\d*\.?\d+$/.test(raw)){const prior=wpPrescriptionKg(x,n),kg=Number(raw)/(s.loadUnit==='lb'?wpLbPerKg:1);if(prior>0&&Number.isFinite(kg)&&kg>=0)factor=Math.min(factor,kg/prior)}}
 return Math.max(0,Math.min(1,factor));
}
function wpSuggestedLoad(s,x,k,reps,profile,logs,painReported){
 if(wpIsBody(s,x))return {load:'',source:null,kg:null};
 const cfg=x?.[4]||{},row=cfg.prescribedSets?.[k]||{},age=Number(profile?.age),blocked=painReported||!Number.isFinite(age)||age<18,base=wpPrescriptionKg(x,k);
 const convert=(kg,source)=>({load:Math.round(kg*(s.loadUnit==='lb'?wpLbPerKg:1)*100)/100,source,kg});
 const declared=()=>{const factor=wpPlanReduction(s,x,k);return convert(factor<1?wpRoundAdjustedKg(base*factor,cfg):base,factor<1?'adjusted':'plan')};
 if(base!==null&&(!blocked||row.coachApproved===true||cfg.coachApproved===true))return declared();
 if(blocked)return {load:'',source:null,kg:null};
 const same=r=>r&&!r.skipped&&r.exercise===x[0]&&Number.isFinite(r.weight)&&r.weight>=0&&(r.prescribedReps??r.reps)===reps&&!Number.isFinite(r.actualHoldSeconds);
 const unsafe=rows=>rows.some(r=>r&&r.exercise===x[0]&&r.skipped&&['pain','fatigue'].includes(r.reasonCode));
 const current=s.sets||[],index=s.plan?.indexOf(x),n=Number.isInteger(index)&&index>=0?current.filter(r=>r.exerciseIndex===index).length:-1,raw=n>=0&&n<k?s.drafts?.[index+':'+n]?.load:null;
 if(!unsafe(current)){
  const last=current.filter(same).at(-1),previous=last?Math.min(last.weight,Number.isFinite(last.suggestedWeightKg)?last.suggestedWeightKg:last.weight):null;
  if(typeof raw==='string'&&raw.trim()!==''&&/^\d*\.?\d+$/.test(raw)){
   const v=Number(raw)/(s.loadUnit==='lb'?wpLbPerKg:1);
   const currentDef=cfg.prescribedSets?.[n]?.reps??cfg.reps??8;if(Number.isFinite(v)&&v>=0&&currentDef===reps)return convert(previous===null?v:Math.min(v,previous),'same-session')
  }
  if(previous!==null)return convert(previous,'same-session');
 }
 if(s.previewOnly||unsafe(current))return {load:'',source:null,kg:null};
 const date=journeyDate(s.date);if(!date)return {load:'',source:null,kg:null};
 const history=(logs||[]).filter(l=>l&&!l.previewOnly&&l.location===s.location&&l.equipment===s.equipment&&journeyDate(l.date)&&l.date<s.date&&date-journeyDate(l.date)<=28*86400000&&Array.isArray(l.sets)&&l.sets.some(r=>r?.exercise===x[0])).sort((a,b)=>b.date.localeCompare(a.date));
 if(history.length){const lastLog=history[0];if(!unsafe(lastLog.sets)){let last=lastLog.sets.filter(same).at(-1);if(last)return convert(last.weight,'history')}}
 return {load:'',source:null,kg:null};
}
function wpSetDefaults(x,k){
 const cfg=x?.[4]||{},row=cfg.prescribedSets?.[k]||{},r=row.reps??cfg.reps,reps=Number.isInteger(r)&&r>0&&r<=999?r:8;
 return {...wpSuggestedLoad(session,x,k,reps,db.profile,db.logs,wpPainReported()),reps};
}
function wpDraft(el){
 if(session?.stage!==2||!['load','hold'].includes(el.name))return;
 const i=session.exercise,k=Number(el.form.dataset.set),s=session;
 if(k!==wpSets(i).length)return;
 const value=wpDigits(el.value),display=wpLocalDigits(value);
 if(display!==el.value){const at=el.selectionStart;el.value=display;if(at!==null)el.setSelectionRange(at,at);}
 s.drafts=s.drafts||{};
 (s.drafts[i+':'+k]||(s.drafts[i+':'+k]={}))[el.name]=value;
 el.setCustomValidity('');
 if(el.name==='load')for(const row of document.querySelectorAll('.wp-set-row[data-set]')){let j=Number(row.dataset.set);if(j<=k)continue;const input=row.querySelector('input[name=load]');if(input&&input.disabled)input.value=wpLocalDigits(wpSetDefaults(s.plan[i],j).load)}
 wpSave();
}
function wpAfterSet(i){
 const still=wpUnfinished();
 if(!still.length){session.mainFinishedAt=Date.now();session.stage=3;wpEndRest();}
 else if(!wpRemaining(i)){session.exercise=still.find(x=>x>i)??still[0];}
 wpSave();workout();
}
function wpReadValue(input,kind){
 if(!input)return null;
 const raw=wpDigits(input.value).trim(),n=Number(raw),decimal=kind==='load';
 if(!raw&&kind!=='reps')return null;
 const ok=(decimal?/^(?:\d+(?:\.\d*)?|\.\d+)$/:/^\d+$/).test(raw)&&Number.isFinite(n)&&n>=(kind==='reps'?1:0)&&n<=(decimal?9999:999);
 if(ok)return n;
 input.setCustomValidity(kind==='reps'?tr('Enter 1–999 reps.','تعداد تکرار را از ۱ تا ۹۹۹ وارد کن.'):tr('Enter a valid number.','عدد درست وارد کن.'));
 input.reportValidity();return undefined;
}
function wpRecord(form){
 const s=session;if(s?.stage!==2||!wpRemaining(s.exercise))return;
 const i=s.exercise,x=s.plan[i],n=wpSets(i).length;
 if(Number(form.dataset.set)!==n)return;
 const def=wpSetDefaults(x,n),base=def.reps,extra=0,hold=wpTimedHold(x,n),actualHold=hold?wpReadValue(form.elements.hold,'reps'):null;if(hold&&(actualHold===undefined||actualHold===null))return;
 const enteredWeight=wpReadValue(form.elements.load,'load');if(enteredWeight===undefined)return;if(!wpIsBody(s,x)&&enteredWeight===null){form.elements.load.setCustomValidity(tr('Enter the weight you used (0 if no added load).','وزنه‌ای که استفاده کردی وارد کن (اگر وزنه نداشتی، صفر).'));form.elements.load.reportValidity();return;}
 const weight=wpIsBody(s,x)?'Bodyweight':enteredWeight===null?null:s.loadUnit==='lb'?enteredWeight/wpLbPerKg:enteredWeight;
 if(typeof weight==='number'&&((Number.isFinite(def.kg)&&def.kg>0&&weight>def.kg*1.2&&weight-def.kg>=2)||(def.kg===0&&weight>=20)||(def.kg===null&&weight>=100))&&!confirm(tr('This load is unusually higher than the available suggestion. Check the entered weight. Record it only if it was really lifted safely.','این وزنه به‌طور غیرمعمول بالاتر از پیشنهاد موجود است. عدد را بررسی کن؛ فقط اگر واقعاً با ایمنی انجام دادی، ثبت کن.')))return;
 s.sets.push({exercise:x[0],exerciseIndex:i,setNumber:n+1,reps:hold?null:base,prescribedReps:hold?null:base,repsSource:hold?'timed-hold':'prescribed',actualHoldSeconds:hold?actualHold:null,prescribedHoldSeconds:hold?.target??null,suggestedWeightKg:def.kg,suggestionSource:def.source,extraReps:extra,weight,enteredWeight,weightUnit:s.loadUnit,skipped:false});
 if(s.drafts)delete s.drafts[i+':'+n];
 delete s.lastSkippedExercise;
 const seconds=wpRestSeconds(x,n);
 if(wpUnfinished().length>0&&seconds>0){
  wpSoundToggle(true);
  s.rest={until:Date.now()+seconds*1000,seconds,exercise:i,setIndex:n};
 }else wpEndRest();
 wpAfterSet(i);wpClock();
}
function wpSkipReason(code){
 const labels={time:tr('Short on time','کمبود وقت'),fatigue:tr('Fatigue','خستگی'),pain:tr('Pain or discomfort','احساس درد'),other:tr('Other reason','دلیل دیگر')};
 return Object.prototype.hasOwnProperty.call(labels,code)?labels[code]:'';
}
function wpSkipDialog(){
 return '<dialog id="wp-skip-dialog" aria-labelledby="wp-skip-title"><form onsubmit="event.preventDefault();wpConfirmSkip(this)"><h3 id="wp-skip-title">'+tr('Skip remaining sets?','ست‌های باقی‌مانده رد بشن؟')+'</h3><p id="wp-skip-message"></p><label>'+tr('Reason for skipping','دلیل رد کردن')+'<select name="reason" required autofocus><option value="">'+tr('Choose a reason','دلیل رو انتخاب کن')+'</option>'+['time','fatigue','pain','other'].map(k=>'<option value="'+k+'">'+wpSkipReason(k)+'</option>').join('')+'</select></label><div class="wp-actions"><button type="button" onclick="this.closest(\'dialog\').close()">'+tr('Cancel','انصراف')+'</button><button type="submit" class="primary">'+tr('I know','می‌دونم')+'</button></div></form></dialog>';
}
function wpSkip(k){
 const s=session;if(s?.stage!==2)return;
 const i=s.exercise,count=wpRemaining(i),dialog=document.getElementById('wp-skip-dialog');
 if(!dialog||dialog.open||k!==wpSets(i).length||count<1)return;
 dialog.querySelector('form').reset();dialog.dataset.exercise=i;dialog.dataset.set=k;
 dialog.querySelector('#wp-skip-message').textContent=count+' '+tr('sets remain in this exercise. This set and the rest will be skipped.','ست از این حرکت باقی مونده. این ست و همهٔ ست‌های بعدش رد می‌شن.');
 dialog.showModal();
}
function wpConfirmSkip(form){
 const s=session,dialog=form.closest('dialog'),reasonCode=form.elements.reason.value;
 if(s?.stage!==2||!dialog.open||!wpSkipReason(reasonCode))return;
 const i=s.exercise,x=s.plan[i],start=wpSets(i).length,count=wpSetCount(x);
 if(Number(dialog.dataset.exercise)!==i||Number(dialog.dataset.set)!==start||start>=count){dialog.close();return}
 dialog.close();wpEndRest();
 for(let j=start;j<count;j++)s.sets.push({exercise:x[0],exerciseIndex:i,setNumber:j+1,reps:0,weight:null,skipped:true,reasonCode});
 s.lastSkippedExercise=i;
 wpAfterSet(i);
 if(s.stage===2)document.getElementById('wp-tile-'+s.exercise)?.focus({preventScroll:true});
}
function wpSkippedStart(rows){
 let k=rows.length;
 while(k>0&&rows[k-1].skipped)k--;
 return k<rows.length?k:-1;
}
function wpRestoreSets(i,k){
 const s=session;
 if(!s||![2,3].includes(s.stage)||!s.plan[i])return;
 const first=wpSkippedStart(wpSets(i));
 if(first<0||k!==first)return;
 s.sets=s.sets.filter(r=>r.exerciseIndex!==i||r.setNumber<=k);
 delete s.lastSkippedExercise;s.stage=2;s.exercise=i;wpSave();workout();
 document.querySelector('.wp-set-row.current input:not(:disabled)')?.focus({preventScroll:true});
}
function wpTempo(x,k){
 const cfg=x?.[4]||{},t=cfg.prescribedSets?.[k]?.tempo??cfg.tempo;
 if(Number.isInteger(t?.holdSeconds)&&t.holdSeconds>0&&t.holdSeconds<=600){
  const seconds=t.holdSeconds+' '+tr('sec','ثانیه');
  return {label:'ISO '+seconds,help:tr('Isometric hold: ','مکث ایزومتریک: ')+seconds};
 }
 if(!t&&!wpTimedHold(x,k))return {label:'2–0–2–0',help:tr('Controlled suggested tempo: 2 seconds down, 2 seconds up. Assigned exercise tempo overrides this.','تمپوی پیشنهادی کنترل‌شده: دو ثانیه برگشت و دو ثانیه رفت؛ تمپوی برنامه در اولویت است.')};
 if(!Array.isArray(t?.phases)||t.phases.length!==4||!t.phases.every((n,j)=>(Number.isInteger(n)&&n>=0&&n<=60)||(j===2&&n==='X')))return null;
 return {label:t.phases.join('–'),help:tr('Seconds: lowering · pause · lifting · pause. X: explosive intent.','ثانیه: برگشت · مکث · بالا آوردن یا کشیدن · مکث. X: قصد اجرای انفجاری.')};
}
function wpTrainingMethod(m){
 const id=typeof m==='string'?m:m?.kind;
 const labels={
  'multiple-sets':tr('Multiple Sets','چند ست'),
  'one-and-a-half':tr('1½ Reps','تکرار یک‌ونیم'),
  'last-rep-pause':tr('Pause on Last Rep','مکث در آخرین تکرار'),
  'drop-set':tr('Drop Set','دراپ‌ست')
 };
 return Object.prototype.hasOwnProperty.call(labels,id)?labels[id]:'';
}
function wpMethodGuide(x,count){
 const cfg=x?.[4]||{},m=cfg.method,title=wpTrainingMethod(m);
 const list=Array.from({length:count},(_,k)=>{
  const method=cfg.prescribedSets?.[k]?.method,label=wpTrainingMethod(method);
  return label?'<li>'+tr('Set','ست')+' '+(k+1)+': '+label+wpMethodNote(method)+'</li>':'';
 }).join('');
 if(!title&&!list)return '';
 return '<details class="wp-guide wp-method"><summary>'+tr('Training method','روش تمرین')+(title?': '+title:'')+'</summary>'+(title?'<p>'+title+wpMethodNote(m)+'</p>':'')+(list?'<ul>'+list+'</ul>':'')+'</details>';
}
function wpMethodNote(m){
 if(m?.kind==='last-rep-pause'&&Number.isInteger(m.seconds)&&m.seconds>0&&m.seconds<=60)return ' · '+m.seconds+' '+tr('sec','ثانیه')+(m.position==='top'?' · '+tr('at the top','در انتهای بالا آوردن'):'');
 if(m?.kind==='one-and-a-half'&&m.half==='lower')return ' · '+tr('one full rep plus the lower half','یک تکرار کامل + نیمهٔ پایینی');
 return '';
}
const wpSetMotion=new WeakMap();
function wpSetRail(scroller){
 const rail=scroller.parentElement.querySelector('.wp-set-rail'),motion=wpSetMotion.get(scroller);
 if(!rail||motion?.source==='rail')return;
 const max=scroller.scrollHeight-scroller.clientHeight;
 rail.value=max>0?Math.round(scroller.scrollTop*100/max):0;
}
function wpStopSetMotion(scroller){
 const state=wpSetMotion.get(scroller);
 if(state){cancelAnimationFrame(state.frame);wpSetMotion.delete(scroller);wpSetRail(scroller);}
}
function wpEaseSets(scroller,to,source){
 const max=Math.max(0,scroller.scrollHeight-scroller.clientHeight),target=Math.max(0,Math.min(max,to));
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){wpStopSetMotion(scroller);scroller.scrollTop=target;wpSetRail(scroller);return;}
 const existing=wpSetMotion.get(scroller);
 if(existing){existing.target=target;existing.source=source;return;}
 if(Math.abs(target-scroller.scrollTop)<1){scroller.scrollTop=target;return;}
 const motion={target,source,current:scroller.scrollTop,last:performance.now(),frame:0};
 wpSetMotion.set(scroller,motion);
 function tick(now){
  if(!scroller.isConnected){wpSetMotion.delete(scroller);return;}
  const dt=Math.min(50,Math.max(1,now-motion.last));
  motion.last=now;
  const delta=motion.target-motion.current;
  if(Math.abs(delta)<.85){scroller.scrollTop=motion.target;wpSetMotion.delete(scroller);wpSetRail(scroller);return;}
  motion.current+=delta*(1-Math.exp(-dt/58));
  scroller.scrollTop=motion.current;
  motion.frame=requestAnimationFrame(tick);
 }
 motion.frame=requestAnimationFrame(tick);
}
function wpSetWheel(e,scroller){
 if(e.ctrlKey||e.shiftKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY)||scroller.scrollHeight<=scroller.clientHeight||!e.cancelable)return;
 e.preventDefault();
 const unit=e.deltaMode===1?16:e.deltaMode===2?scroller.clientHeight:1;
 const maxStep=scroller.clientHeight*.65,step=Math.max(-maxStep,Math.min(maxStep,e.deltaY*unit*.55));
 wpEaseSets(scroller,(wpSetMotion.get(scroller)?.target??scroller.scrollTop)+step,'wheel');
}
function wpSetRailMove(rail){
 const scroller=rail.parentElement.querySelector('.wp-set-scroll');
 wpEaseSets(scroller,(scroller.scrollHeight-scroller.clientHeight)*Number(rail.value)/100,'rail');
}
function wpRevealSet(){
 const scroller=document.querySelector('.wp-set-scroll'),active=scroller?.querySelector('.wp-set-row.current');
 if(!scroller)return;
 if(active){
  const a=active.getBoundingClientRect(),b=scroller.getBoundingClientRect();
  if(a.bottom>b.bottom)scroller.scrollTop+=a.bottom-b.bottom;
 }
 wpSetRail(scroller);
}
function wpSetTable(i,count){
 const s=session,x=s.plan[i],saved=wpSets(i),skippedStart=wpSkippedStart(saved),body=wpIsBody(s,x),unit=s.loadUnit;
 const weightLabel=tr('Weight','وزنه')+' ('+(unit==='lb'?'lb':tr('kg','کیلوگرم'))+')',withScroll=count>4;
 const heading='<div class="wp-set-head"><span>'+tr('Set','ست')+'</span>'+(body?'':'<span>'+weightLabel+'</span>')+'<span>'+(wpTimedHold(x,0)?tr('Seconds','ثانیه'):tr('Reps','تکرار'))+'</span><span>'+tr('Tempo','تمپو')+'</span><span>'+tr('Rest','استراحت')+'</span><span></span></div>';
 const rows=Array.from({length:count},(_,k)=>{
  const r=saved[k],active=k===saved.length,def=wpSetDefaults(x,k),draft=s.drafts?.[i+':'+k]||{};
  const load=r&&!r.skipped?(r.enteredWeight??(typeof r.weight==='number'?Math.round(r.weight*(unit==='lb'?wpLbPerKg:1)*100)/100:'')):(draft.load??def.load);
  const restore=tr('Undo Skip','لغو رد کردن');
  const end=k===count-1&&!wpUnfinished().some(j=>j!==i),done=end?tr('Done','تمام'):tr('Done / Rest','تمام / استراحت');
  const off='<button type="button" class="wp-set-done-off" disabled>'+done+'</button>';
  const action=r?(r.skipped?off+(k===skippedStart?'<button type="button" class="wp-set-undo" aria-label="'+restore+' · '+tr('Set','ست')+' '+(k+1)+'" onclick="wpRestoreSets('+i+','+k+')">'+restore+'</button>':''):'<span class="wp-set-check" role="img" aria-label="'+tr('Done','انجام شد')+'">✓</span>'):active?'<button type="submit" class="primary wp-set-done">'+done+'</button><button type="button" class="wp-set-skip" onclick="wpSkip('+k+')">'+tr('Skip','رد کردن')+'</button>':off;
  const t=wpTempo(x,k),m=x?.[4]?.prescribedSets?.[k]?.method??x?.[4]?.method,kind=typeof m==='string'?m:m?.kind;
  const method=kind==='last-rep-pause'?tr('Last rep pause','مکث آخر'):kind==='one-and-a-half'?tr('1½ Reps','یک‌ونیم'):wpTrainingMethod(m);
  const hold=wpTimedHold(x,k),n=r&&!r.skipped?(r.actualReps??r.reps):def.reps;
 const repsCell=hold?(r&&!r.skipped?esc(wpLocalDigits(r.actualHoldSeconds))+' '+tr('sec','ثانیه'):active?'<input type="text" inputmode="numeric" name="hold" autocomplete="off" value="'+esc(wpLocalDigits(draft.hold??''))+'" aria-label="'+tr('Actual seconds','ثانیه واقعی')+'" oninput="wpDraft(this)" style="width:100%;min-width:0;padding:3px"><small>'+tr('Target','هدف')+' '+wpLocalDigits(hold.target??'—')+' '+tr('sec','ثانیه')+'</small>':wpLocalDigits(hold.target??'—')+' '+tr('sec','ثانیه')):esc(wpLocalDigits(n))+(kind==='one-and-a-half'?'<small>('+wpLocalDigits('1+½')+')</small>':method&&kind!=='multiple-sets'?'<small dir="'+tr('ltr','rtl')+'" title="'+esc(wpTrainingMethod(m)+wpMethodNote(m))+'">'+esc(method)+'</small>':'');
  const restSeconds=wpRestSeconds(x,k),isLive=s.rest?.exercise===i&&s.rest?.setIndex===k&&wpRestRemaining()>0;
  return '<form class="wp-set-row '+(r?r.skipped?'skipped':'logged':active?'current':'')+'" data-set="'+k+'" onsubmit="event.preventDefault();wpRecord(this)" novalidate><span class="wp-set-number">'+wpLocalDigits(k+1)+'</span>'+
   (body?'':'<input type="text" dir="ltr" inputmode="decimal" autocomplete="off" name="load" value="'+esc(wpLocalDigits(load))+'" placeholder="'+esc(tr('Starting weight','وزنهٔ اولیه'))+'" title="'+esc(def.source==='adjusted'?tr('Adjusted from your previous set','پیشنهاد تنظیم‌شده بر اساس ست قبلی'):def.source==='plan'?tr('Suggested by the plan','وزنهٔ پیشنهادی برنامه'):def.source==='history'?tr('Suggested from your recent record','پیشنهاد از تمرین قبلی'):def.source==='same-session'?tr('Previous set weight','وزنه ست قبلی'):tr('Enter a comfortable starting weight','وزنهٔ اولیهٔ مناسب را وارد کن'))+'" aria-label="'+weightLabel+' · '+tr('Set','ست')+' '+(k+1)+'" '+(active?'oninput="wpDraft(this)"':'disabled')+'>')+
   '<span class="wp-set-reps" dir="ltr">'+repsCell+'</span>'+
   '<span class="wp-set-tempo" dir="ltr" title="'+esc(t?.help||'')+'">'+esc(wpLocalDigits(t?.label||'—'))+'</span>'+
   '<span class="wp-set-rest'+(isLive?' wp-row-rest-live':'')+'" data-planned="'+restSeconds+'">'+(end?'—':'<b>'+wpLocalDigits(isLive?wpRestRemaining():restSeconds)+'</b><small>'+tr('sec','ثانیه')+'</small>')+'</span>'+
   '<div class="wp-set-actions">'+action+'</div></form>';
 }).join('');
 const rail=withScroll?'<input class="wp-set-rail" type="range" min="0" max="100" step="1" value="0" aria-label="'+tr('Scroll sets','اسکرول ست‌ها')+'" oninput="wpSetRailMove(this)">':'';
 return '<div class="wp-set-table wp-coach-table'+(body?' wp-set-body':'')+(withScroll?' wp-scrollable':'')+'">'+heading+'<div class="wp-set-viewport"><div class="wp-set-scroll" tabindex="'+(withScroll?'0':'-1')+'" aria-label="'+tr('Set rows','ردیف ست‌ها')+'" onscroll="wpSetRail(this)" onwheel="wpSetWheel(event,this)" ontouchstart="wpStopSetMotion(this)" onkeydown="if(event.target===this)wpStopSetMotion(this)">'+rows+'</div>'+rail+'</div></div>';
}
function wpPendingSets(){
 return wpUnfinished().map(i=>({i,name:wpName(session.plan[i]),first:wpSets(i).length+1,last:wpSetCount(session.plan[i]),count:wpRemaining(i)}));
}
function wpPendingFinishDialog(){
 const t=tr;
 return '<dialog id="wp-pending-finish" aria-labelledby="wp-pending-title" style="max-width:min(92vw,480px);width:100%;padding:18px"><h3 id="wp-pending-title">'+t('Unfinished sets','ست‌های ناتمام')+'</h3><p id="wp-pending-message"></p><div id="wp-pending-list" style="display:grid;gap:8px"></div><div class="wp-actions" style="margin-top:12px"><button type="button" onclick="this.closest(\'dialog\').close()">'+t('Continue workout','ادامهٔ تمرین')+'</button></div></dialog>';
}
function wpRequestFinish(){
 if(session?.stage!==2)return;
 const pending=wpPendingSets(),total=pending.reduce((n,x)=>n+x.count,0);
 if(total===0){session.stage=3;wpEndRest();wpSave();workout();return}
 const dialog=document.getElementById('wp-pending-finish');if(!dialog)return;
 dialog.querySelector('#wp-pending-message').textContent=wpLocalDigits(total)+' '+tr('sets remain. Complete or explicitly skip each before ending today’s session.','ست باقی‌مانده است. قبل از پایان جلسه، آن‌ها را انجام بده یا از ادامهٔ حرکت انصراف بده.');
 dialog.querySelector('#wp-pending-list').innerHTML=pending.map(x=>'<button type="button" onclick="wpJumpPending('+x.i+')" style="display:flex;justify-content:space-between;align-items:center;gap:12px;text-align:start"><b>'+esc(x.name)+'</b><span>'+tr('Set','ست')+' '+wpLocalDigits(x.first===x.last?x.first:x.first+'–'+x.last)+' · '+wpLocalDigits(x.count)+' '+tr('remaining','باقی‌مانده')+'</span></button>').join('');
 if(!dialog.open)dialog.showModal();
}
function wpJumpPending(i){
 if(session?.stage!==2||!wpRemaining(i))return;
 document.getElementById('wp-pending-finish')?.close();wpSelect(i);
}
function wpMain(){
 const s=session,i=s.exercise,x=s.plan[i],count=wpSetCount(x);
 const list=s.plan.map((move,j)=>{
  const sets=wpSets(j),complete=sets.length===wpSetCount(move),skipped=complete&&sets.some(r=>r.skipped),name=esc(wpName(move));
  return '<button type="button" id="wp-tile-'+j+'" class="wp-move '+(j===i?'active':'')+(skipped?' omitted':complete?' completed':'')+'" aria-label="'+name+'" aria-pressed="'+(j===i)+'" onclick="wpSelect('+j+')">'+workoutExerciseThumbnail(move)+'</button>';
 }).join('');
 const timer=wpRestRemaining()>0?'<div id="wp-clock" class="wp-rest" role="timer"><small>'+tr('Rest before the next set','استراحت پیش از ست بعدی')+'</small><div class="wp-clock-readout" dir="ltr"><strong>'+wpLocalDigits(wpRestRemaining())+'</strong><span>'+tr('sec','ثانیه')+'</span></div><small class="wp-warning" hidden>'+tr('Five seconds or less','پنج ثانیه یا کمتر')+'</small></div>':'';
 const visual=x?.[0]==='Bird Dog'?'<p class="wp-guide">'+tr('Demonstration under review','نمایش حرکت در دست بازبینی')+'</p>':(typeof workoutMotionDemo==='function'&&workoutMotionDemo(x))||(typeof workoutExerciseGraphic==='function'?workoutExerciseGraphic(x)||'':'');
 return '<nav class="wp-moves wp-photo-nav" style="--wp-tiles:'+s.plan.length+'" aria-label="'+tr('Exercises','حرکت‌ها')+'">'+list+'</nav>'+timer+'<section class="wp-card wp-move-card"><h3>'+esc(wpName(x))+'</h3>'+visual+wpGuideDetails(false)+wpSetTable(i,count)+'</section><button type="button" class="wp-finish-review" style="width:100%;margin-top:10px;border-color:#b6ef59;color:#b6ef59" onclick="wpRequestFinish()">'+tr('Finish today’s workout','پایان جلسهٔ تمرینی امروز')+'</button>'+wpSkipDialog()+wpPendingFinishDialog();
}
function wpCompletionPercent(finished,total){return Number.isFinite(finished)&&Number.isFinite(total)&&total>0?Math.max(0,Math.min(100,finished/total*100)):null}
function wpCompletionStars(completion,prefix='wp-star',size=32){
 const value=completion==null?0:completion/20,label=completion==null?tr('Not recorded','هنوز ثبت نشده'):tr('Completion rating','ستارهٔ تکمیل تمرین')+' '+value.toFixed(1)+' / 5';
 return '<span aria-label="'+label+'" role="img" style="display:inline-flex;gap:3px;align-items:center;white-space:nowrap" dir="ltr">'+Array.from({length:5},(_,j)=>{const fill=Math.max(0,Math.min(100,(value-j)*100)),id=prefix+'-'+j;return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="'+id+'"><stop offset="'+fill+'%" stop-color="#e0bd78"/><stop offset="'+fill+'%" stop-color="#203d35"/></linearGradient></defs><path d="M12 2.8l2.9 6 6.6 1-4.8 4.7 1.2 6.6-5.9-3.1-5.9 3.1 1.2-6.6-4.8-4.7 6.6-1z" fill="url(#'+id+')" stroke="#e0bd78" stroke-width="1.3" stroke-linejoin="round"/></svg>'}).join('')+'</span>';
}
/* 2024 Adult Compendium, code 02054 (3.5 MET): varied resistance training, 8–15 reps.
   Active kcal above rest = (MET - 1) × kg × actual workout hours.
   https://pacompendium.com/conditioning-exercise/ */
function wpEstimatedActiveKcal(s,minutes,kg,age){
 if(!Number.isFinite(minutes)||minutes<=0||minutes>180||!Number.isFinite(kg)||kg<=0||!Number.isFinite(age)||age<19||age>59)return null;
 const rows=(s?.sets||[]).filter(r=>r&&!r.skipped);
 if(rows.length<2||new Set(rows.map(r=>r.exercise)).size<2||rows.some(r=>!Number.isFinite(r.weight)||r.weight<=0||!Number.isFinite(r.reps)||r.reps<8||r.reps>15||Number.isFinite(r.actualHoldSeconds)))return null;
 return Math.round((3.5-1)*kg*minutes/60);
}
function wpWorkoutWeightKg(s){
 const p=db.profile||{},entry=typeof trackEntries==='function'?trackEntries('weight').filter(([date,v])=>date<=s.date&&Number.isFinite(v)&&v>0)[0]:null;
 const v=entry?entry[1]:Number(p.weight),unit=entry&&typeof trackUnit==='function'?trackUnit('weight'):p.weightUnit;
 return Number.isFinite(v)&&v>0?v/(unit==='lb'?wpLbPerKg:1):null;
}
function wpMeasuredWorkoutMinutes(s){
 if(Object.hasOwn(s,'workoutMinutes'))return s.workoutMinutes;
 if(!Number.isFinite(s.mainStartedAt)||!Number.isFinite(s.mainFinishedAt))return null;
 const n=Math.round((s.mainFinishedAt-s.mainStartedAt)/60000);
 return n>=1&&n<=180?n:null;
}
function wpEnergySummary(){
 const s=session,t=tr,kg=wpWorkoutWeightKg(s),age=Number(db.profile.age),m=wpMeasuredWorkoutMinutes(s);
 if(wpEstimatedActiveKcal(s,1,kg,age)===null)return '';
 const kcal=wpEstimatedActiveKcal(s,m,kg,age);
 return '<div class="wp-card" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px"><label style="margin:0">'+t('Workout minutes','مدت تمرین (دقیقه)')+' <input id="wp-duration-minutes" type="number" min="1" max="180" step="1" inputmode="numeric" value="'+esc(m??'')+'" onchange="wpUpdateEnergy(this)" style="width:88px;padding:8px;margin:0" title="'+t('Exclude long interruptions','وقفه‌های طولانی را کم کن')+'"></label><span><small>'+t('Calories burned','کالری مصرف‌شده')+'</small> <strong id="wp-calorie-estimate" style="color:#e0bd78" title="2024 Adult Compendium 02054 · active kcal">'+(kcal===null?'—':'≈ '+kcal+' kcal')+'</strong></span></div>';
}
function wpUpdateEnergy(el){
 if(!session||!el.checkValidity())return;
 const m=el.value===''?null:Number(el.value),kcal=wpEstimatedActiveKcal(session,m,wpWorkoutWeightKg(session),Number(db.profile.age));session.workoutMinutes=m;const out=document.getElementById('wp-calorie-estimate');if(out)out.textContent=kcal===null?'—':'≈ '+kcal+' kcal';wpSave();
}
function wpCaptureEnergy(){
 const s=session,el=document.getElementById('wp-duration-minutes');if(!el)return true;if(!el.reportValidity())return false;
 const m=el.value===''?null:Number(el.value),kcal=wpEstimatedActiveKcal(s,m,wpWorkoutWeightKg(s),Number(db.profile.age));s.workoutMinutes=m;
 if(kcal!==null){s.energyEstimateKcal=kcal;s.energyEstimateMethod='Adult Compendium 02054 · active MET estimate';s.energyEstimateWeightKg=wpWorkoutWeightKg(s);}else{delete s.energyEstimateKcal;delete s.energyEstimateMethod;}
 return true;
}
function wpSummary(){
 const s=session,sets=s.sets,total=s.plan.reduce((n,x)=>n+wpSetCount(x),0),finished=sets.filter(x=>!x.skipped).length;
 const skipped=sets.filter(x=>x.skipped).length;
 const completion=wpCompletionPercent(finished,total);
 const starHtml='<div style="text-align:center;margin:9px auto">'+wpCompletionStars(completion,'wp-summary',32)+'</div><div style="text-align:center;margin-bottom:12px"><strong style="font-size:25px;color:#b6ef59">'+(completion===null?'—':wpLocalDigits(Math.round(completion))+(db.language==='fa'?'٪':'%'))+'</strong> <small>'+tr('of planned sets completed','از ست‌های برنامه انجام شد')+'</small></div>';const count=(v,label,color)=>'<div style="text-align:center;min-width:0;border:1px solid #365953;border-radius:10px;padding:10px 5px;background:#153431"><strong style="display:block;font-size:23px;color:'+color+'">'+wpLocalDigits(v)+'</strong><small style="display:block;font-size:12px;color:#e1f0e7">'+label+'</small></div>';
 return '<div class="wp-card"><h3>'+tr('Today’s workout record','رکورد تمرین امروز')+'</h3>'+starHtml+'<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px">'+count(total,tr('Planned sets','کل ست‌های برنامه'),'#e0bd78')+count(finished,tr('Completed','انجام‌شده'),'#b6ef59')+count(skipped,tr('Skipped','انصراف داده‌شده'),'#ffad82')+'</div></div>'+wpEnergySummary()+'<details class="wp-card"><summary style="cursor:pointer;color:#e0bd78">'+tr('Set details & recorded weights','جزئیات ست‌ها و وزنه‌ها')+'</summary><ul>'+sets.map(r=>'<li>'+esc(wpName(s.plan[r.exerciseIndex]||[r.exercise]))+' · '+tr('Set','ست')+' '+(r.setNumber||'—')+' · '+(r.skipped?tr('Skipped','رد شد')+((wpSkipReason(r.reasonCode)||r.reason)?' · '+esc(wpSkipReason(r.reasonCode)||r.reason):''):(Number.isFinite(r.actualHoldSeconds)?r.actualHoldSeconds+' '+tr('sec','ثانیه'):r.reps+' '+(r.repsSource==='prescribed'?tr('planned reps','تکرار برنامه') : tr('reps','تکرار')))+(r.extraReps?' ('+tr('extra','اضافه')+': '+r.extraReps+')':'')+(workoutWeightText(r.weight,r)?' · '+workoutWeightText(r.weight,r):''))+'</li>').join('')+'</ul></details><button type="button" class="primary" onclick="wpFinish()">'+tr('Finish today’s workout','پایان جلسهٔ تمرینی امروز')+'</button>';
}
function wpFinish(){
 if(session?.stage!==4||wpUnfinished().length||!(session.warm.coolDone||session.warm.cool?.length===3))return;
 if(!wpCaptureEnergy())return;if(!session.previewOnly)wpClear();if(session.drafts)delete session.drafts;
 finishLoggedWorkout();
}
function wpExitPreview(){if(typeof wallRigUnmount==='function')wallRigUnmount(app);if(!session?.previewOnly)return;session=null;if(wpTimer!==null){clearInterval(wpTimer);wpTimer=null}dailyWorkoutPage()}
function workoutPlayer(){
 const previousMotion=typeof wallRigUnmount==='function'?wallRigUnmount(app):null;
 wpRestore();if(!session){dailyWorkoutPage();return;}
 document.body.classList.add('wp-in-session');
 const s=session;
 if(!s.playerId){s.playerId=wpID();s.warm=s.warm||{};wpSave();}
 if(s.stage===1){s.stage=0;wpSave();}
 if(!s.loadUnit){s.loadUnit=db.profile.weightUnit==='lb'?'lb':'kg';wpSave();}
 const title=[null,null,tr('Main exercises','حرکت‌های اصلی'),tr('Finish today’s workout','پایان جلسهٔ تمرینی امروز'),tr('Session summary','خلاصهٔ جلسه')][s.stage];
 let inside='';
 if(s.stage===0)inside=(typeof workoutMuscleOverview==='function'?workoutMuscleOverview(s.plan)||'':'<p>'+s.plan.map(x=>esc(wpName(x))).join(' · ')+'</p>')+'<button type="button" class="primary wp-tap" onclick="wpTapGo()">'+tr('Tap to go','بزن بریم')+'</button>'+wpGuideDetails(true)+'<details class="wp-guide wp-breath-guide"><summary>'+tr('Breathing','تنفس')+'</summary><p>'+tr('For these exercises, breathe out during effort and in as you return. Keep breathing naturally.','در حرکت‌های این جلسه، موقع فشار بازدم و موقع برگشت دم. نفس رو حبس نکن.')+'</p></details>';
 else if(s.stage===2)inside=wpMain();
 else if(s.stage===3)inside='<div class="wp-card">'+wpTodayGuide(true)+(Number.isInteger(s.lastSkippedExercise)?'<button type="button" onclick="wpRestoreSets('+s.lastSkippedExercise+','+wpSkippedStart(wpSets(s.lastSkippedExercise))+')">'+tr('Undo last skip','برگرداندن آخرین رد کردن')+'</button> ':'')+'<button type="button" class="primary" onclick="wpCoolDone()">'+tr('Cool-down done · summary','اتمام سردکردن · خلاصهٔ جلسه')+'</button></div>';
 else if(s.stage===4)inside=wpSummary();
 app.innerHTML='<section class="workout-player" dir="'+tr('ltr','rtl')+'"><div class="wp-head wp-head-compact"><button type="button" onclick="wpBack()">'+tr('Back','بازگشت')+'</button>'+(title?'<h2>'+title+'</h2>':'')+'</div>'+(s.previewOnly?'<div class="wp-preview"><strong>'+tr('Test only · nothing saved','فقط تست · چیزی ثبت نمی‌شود')+'</strong><button type="button" onclick="wpExitPreview()">'+tr('Exit test','خروج از تست')+'</button></div>':'')+inside+'<p class="warn">'+tr('Stop if you experience pain, dizziness, chest discomfort or unusual breathlessness.','در صورت درد، سرگیجه، ناراحتی در قفسهٔ سینه یا تنگی نفس غیرعادی تمرین را متوقف کن.')+'</p></section>';
 if(s.stage===2){
  const motion=app.querySelector('.wall-motion');
  if(motion&&previousMotion?.kind===motion.dataset.motionKind){motion.dataset.initialPhase=previousMotion.phase;motion.dataset.initialSpeed=previousMotion.speed;motion.dataset.initialPlaying=previousMotion.playing;}
  if(typeof wallRigMount==='function')wallRigMount(app);
  const nav=document.querySelector('#nav.member-nav'),shell=document.querySelector('.workout-player');
  if(nav&&shell)shell.style.setProperty('--wp-rest-top',(56+Math.ceil(nav.getBoundingClientRect().height))+'px');
  wpRevealSet();
 }
 if(s.rest)wpClock();
}
