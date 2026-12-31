/* Read-only calendar previews and saved sessions; not adaptive programming. */
let workoutWeekOffset=0;
function workoutWeekMove(delta){
 workoutWeekOffset=Math.max(-520,Math.min(52,workoutWeekOffset+Math.sign(delta)));
 dailyWorkoutPage();
}
function workoutLocationLabel(loc){
 const option=trainingLocations.find(([id])=>id===loc);
 return option?tr(option[1],option[2]):'';
}
function resetDailyLocationAfterFinish(date){
 if(!journeyDate(date))return;
 delete db.dailyLocation;
 if(entryMode==='dailyEquipment')entryMode='paths';
}
function workoutDemo(loc){
 const styles=equipmentStyles(),bodyOnly=styles.includes('bodyweight');
 if(styles.some(x=>x!=='strength'&&x!=='bodyweight')||!['full','home'].includes(loc))return null;
 return loc==='home'||bodyOnly?{plan:alternatives['Bodyweight only'],equipment:'Bodyweight only'}:{plan:gym,equipment:'Full gym'};
}
function workoutRowDate(d){return new Intl.DateTimeFormat(db.language==='fa'?'fa-IR':'en-AU',{timeZone:'UTC',weekday:'short',day:'numeric',month:'short'}).format(journeyDate(d))}
function workoutWeightText(weight,row){
 if(typeof row?.enteredWeight==='number'&&Number.isFinite(row.enteredWeight))return esc(row.enteredWeight)+' '+(row.weightUnit==='lb'?'lb':tr('kg','کیلوگرم'));
 return typeof weight==='number'&&Number.isFinite(weight)?esc(weight)+' '+tr('kg','کیلوگرم'):
 weight==='Bodyweight'?tr('Bodyweight','وزن بدن'):typeof weight==='string'?esc(weight):'';
}
function workoutReadOnly(log){
 const sets=Array.isArray(log.sets)?log.sets:[];
 const actions=sets.map(x=>{
  const info=x.skipped?tr('Skipped','انجام نشد')+((wpSkipReason(x.reasonCode)||x.reason)?' · '+esc(wpSkipReason(x.reasonCode)||x.reason):''):
    (Number.isFinite(x.reps)?esc(x.reps)+' '+(x.repsSource==='prescribed'?tr('planned reps','تکرار برنامه'):tr('reps','تکرار')):'')+(workoutWeightText(x.weight,x)?' · '+workoutWeightText(x.weight,x):'');
  return '<li><strong>'+esc(workoutExerciseName(x.exercise))+'</strong> · '+info+'</li>';
 }).join('');
 const movements=Array.isArray(log.plan)&&log.plan.length?'<p>'+tr('Movements in this session: ','حرکت‌های این جلسه: ')+log.plan.filter(Array.isArray).map(x=>esc(workoutExerciseName(x))).join(' · ')+'</p>':'';
 const loc=workoutLocationLabel(log.location);
 return (loc?'<p>'+tr('Location: ','محل: ')+loc+'</p>':'')+movements+(actions?'<ul>'+actions+'</ul>':'<p>'+tr('No sets were recorded for this session.','ستّی برای این جلسه ثبت نشده.')+'</p>');
}
function workoutSavedDetails(log){
 const sets=Array.isArray(log.sets)?log.sets:[];
 return '<details class="workout-read-only"><summary>'+tr('View saved workout','دیدن تمرین ثبت‌شده')+' · '+sets.filter(x=>!x.skipped).length+' '+tr('sets completed','ست انجام‌شده')+'</summary>'+workoutReadOnly(log)+'</details>';
}
function workoutPreviewDetails(loc){
 const demo=workoutDemo(loc);
 return '<details class="workout-read-only"><summary>'+tr('View workout · read only','دیدن تمرین · فقط مشاهده')+'</summary><p>'+tr('Example for your default training location. It is not an assigned session.','نمونه برای محل تمرین پیش‌فرض؛ جلسهٔ اختصاصی نیست.')+'</p>'+(demo?'<ul>'+demo.plan.map(x=>'<li>'+esc(workoutExerciseName(x))+'</li>').join('')+'</ul>':'<p>'+tr('No compatible sample for this location or style.','نمونهٔ سازگار با این محل یا سبک فعلاً آماده نیست.')+'</p>')+'</details>';
}
function workoutHistoryPage(){
 const entries=db.logs.filter(l=>journeyDate(l?.date)&&l.date<=today()).slice().reverse().sort((a,b)=>b.date.localeCompare(a.date));
 app.innerHTML='<section><h2>'+tr('Training history','تاریخچهٔ تمرین')+'</h2>'+(entries.length?entries.map(l=>'<article class="workout-calendar-card"><strong>'+workoutRowDate(l.date)+'</strong>'+workoutSavedDetails(l)+'</article>').join(''):'<p>'+tr('No saved sessions yet.','هنوز جلسه‌ای ثبت نشده.')+'</p>')+'<button type="button" onclick="go(\'Workout\')">'+tr('Back to daily workouts','بازگشت به تمرین روزانه')+'</button></section>';
}
function workoutMayStart(date){
 if(date!==today()||session||entryMode==='dailyEquipment')return false;
 const x=trainingSlots(0).find(x=>x.date===date);
 if(!x||x.rest||x.done)return false;
 return !db.logs.some(l=>l?.date===date&&wpSessionPerformed(l));
}
function workoutStart(date=today()){
 if(!workoutMayStart(date))return;
 const loc=dailyLocation(),demo=workoutDemo(loc);
 if(!demo){alert(tr('No compatible sample is available for this location or training style.','برای این محل یا سبک، نمونهٔ سازگار فعلاً آماده نیست.'));return;}
 session={date,location:loc,equipment:demo.equipment,stage:0,exercise:0,sets:[],warm:{},start:Date.now(),weight:null,plan:demo.plan};
 workout();
}
function workoutTodayPerformance(){
 const logs=db.logs.filter(l=>l?.date===today()&&!l.previewOnly&&wpSessionPerformed(l));
 const rows=logs.flatMap(l=>Array.isArray(l.sets)?l.sets.filter(Boolean):[]);
 const done=rows.filter(r=>!r.skipped).length,skipped=rows.filter(r=>r.skipped).length;
 const t=tr;
 return '<aside class="workout-today-performance" dir="'+t('ltr','rtl')+'" style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0;padding:9px 12px;border:1px solid #42685a;border-radius:12px;background:#153932"><b style="font-size:12px;color:#e0bd78">'+t('Today’s training','عملکرد تمرین امروز')+'</b><span style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end;font-size:11px"><span><b style="color:#b6ef59">'+logs.length+'</b> '+t('sessions','جلسه')+'</span><span><b style="color:#b6ef59">'+done+'</b> '+t('sets completed','ست انجام‌شده')+'</span>'+(skipped?'<span><b style="color:#ffad82">'+skipped+'</b> '+t('skipped sets','ست ردشده')+'</span>':'')+'</span></aside>';
}
function workoutWeeklyRecords(){
 const t=tr,now=today(),start=roadmapISO(journeyAdd(journeyDate(now),-6)),actual=db.logs.filter(l=>l&&journeyDate(l.date)&&l.date<=now&&!l.previewOnly&&wpSessionPerformed(l)),week=actual.filter(l=>l.date>=start),sets=week.flatMap(l=>Array.isArray(l.sets)?l.sets:[]).filter(x=>x&&!x.skipped),best=new Map();
 for(const l of actual)for(const x of l.sets||[]){if(!x||x.skipped||typeof x.exercise!=='string'||!Number.isFinite(x.weight)||x.weight<=0)continue;const prior=best.get(x.exercise);if(!prior||x.weight>prior.row.weight)best.set(x.exercise,{row:x,date:l.date});}
 const list=[...best.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([name,v])=>'<div class="dash-record"><span>'+esc(workoutExerciseName(name))+'<small style="display:block;margin-top:3px;color:#aacabd">'+workoutRowDate(v.date)+'</small></span><strong>'+workoutWeightText(v.row.weight,v.row)+(v.row.repsSource!=='prescribed'&&Number.isFinite(Number(v.row.reps))&&Number(v.row.reps)>0?' × '+esc(v.row.reps):'')+'</strong></div>').join('');
 return '<details class="workout-weekly-records" dir="'+t('ltr','rtl')+'" style="margin:10px 0;padding:12px;border:1px solid #42685a;border-radius:12px;background:#153932"><summary style="cursor:pointer;display:flex;justify-content:space-between;gap:8px;align-items:center;color:#e0bd78"><b>'+t('Weekly training & records','تمرین هفتگی و رکوردها')+'</b><small>'+t('Last 7 days','۷ روز اخیر')+' · '+week.length+' '+t('sessions','جلسه')+'</small></summary><div class="dash-stats" style="margin:12px 0"><div><strong>'+week.length+'</strong><small>'+t('Sessions','جلسه')+'</small></div><div><strong>'+sets.length+'</strong><small>'+t('Sets completed','ست انجام‌شده')+'</small></div></div><h3 style="font-size:14px">'+t('Personal records','رکورد وزنه‌ها')+'</h3>'+(list||'<small>'+t('Records appear when you log lifted weights.','پس از ثبت وزنه‌های تمرین، رکوردها نمایش داده می‌شوند.')+'</small>')+'</details>';
}
function workoutCalendarPage(){
 document.body.classList.remove('wp-in-session');
 if(entryMode==='dailyEquipment'){dailyEquipmentPage();return;}
 const slots=trainingSlots(),range=workoutRowDate(slots[0].date)+' – '+workoutRowDate(slots.at(-1).date);
 const list=slots.map(x=>{
  const done=x.done, future=x.date>today(), state=done?'done':future?'locked':x.date<today()?'past':x.rest?'rest':'today';
  const loc=state==='today'?dailyLocation():db.profile.trainingLocation||'full',demo=workoutDemo(loc);
  const title=done?(db.logs.some(l=>l.date===x.date&&wpSessionPerformed(l)&&Array.isArray(l.sets)&&l.sets.some(r=>r.skipped))?tr('Partial session','جلسهٔ نیمه‌تمام'):tr('Completed session','جلسهٔ انجام‌شده')):x.rest?tr('Rest day','روز استراحت'):'';
  const status=done?'':future?tr('Locked until scheduled day','قفل تا روز مقرر'):state==='today'?demo?'':tr('No compatible sample','نمونهٔ سازگار آماده نیست'):state==='past'&&!x.rest?tr('No saved workout','تمرین ثبت نشده'):'';
  const logged=db.logs.filter(l=>l.date===x.date);
  const actual=logged.flatMap(l=>(l.sets||[]).filter(s=>!s.skipped).map(s=>s.exercise));
  const muscles=done?workoutMusclePills(actual):state!=='past'&&!x.rest&&demo?workoutMusclePills(demo.plan):'';
  const rest=x.rest&&!done?'<p class="tm-day-caption">'+tr('Rest or a gentle walk if you feel like it.','استراحت یا پیاده‌روی آرام، اگر مایل بودی.')+'</p>':'';
  const start=state==='today'&&demo&&!session?'<button type="button" class="primary" onclick="start(\''+x.date+'\')">'+tr('Start workout','شروع تمرین')+'</button>':'';
  return '<article class="workout-calendar-card '+state+'" data-date="'+x.date+'"><div class="day-slot '+state+'"><div class="day-date"><time datetime="'+x.date+'">'+workoutRowDate(x.date)+'</time></div><div class="day-info"><h3>'+title+'</h3><small>'+status+'</small>'+rest+muscles+'</div><div class="day-status">'+start+'</div></div>'+(logged.length?logged.map(workoutSavedDetails).join(''):future&&!x.rest?workoutPreviewDetails(loc):'')+'</article>';
 }).join('');
 app.innerHTML='<section class="workout-calendar"><h2>'+tr('Daily workouts','تمرین روزانه')+'</h2><p>'+tr('Sample schedule until personalized training is connected.','تقویم نمونه تا وقتی برنامهٔ اختصاصی متصل شود.')+'</p>'+checkReminder()+dailyLocationCard()+workoutTodayPerformance()+workoutWeeklyRecords()+(session?'<aside class="tm-workout-sandbox"><b>'+tr('Session in progress','جلسه در حال انجام')+'</b><button type="button" onclick="workout()">'+tr('Resume','ادامهٔ جلسه')+'</button></aside>':'<aside class="tm-workout-sandbox"><div><b>'+tr('Try a gym session','تست جلسهٔ باشگاه')+'</b><small>'+tr('Try the buttons without saving to your history.','دکمه‌ها رو تست کن؛ چیزی وارد سابقه‌ات نمی‌شه.')+'</small><small id="tm-sandbox-status" role="status"></small></div><button type="button" onclick="startWorkoutSandbox()">'+tr('Start test','شروع تست')+'</button></aside>')+'<div class="workout-week"><button type="button" onclick="workoutWeekMove(-1)">'+tr('Previous','قبلی')+'</button><strong>'+range+'</strong><button type="button" onclick="workoutWeekMove(1)">'+tr('Next','بعدی')+'</button></div>'+list+'<button type="button" onclick="go(\'History\')">'+tr('Training history','تاریخچهٔ تمرین')+'</button></section>';
}
const tanfitNews=[]; // Optional app-owned announcements; no content until editorial entries exist.
function workoutHomeNews(){
 const items=tanfitNews.filter(x=>typeof x.title==='string'&&x.title.trim()&&typeof x.href==='string').map(x=>{
  try{
   const link=new URL(x.href,location.href);
   if(!['http:','https:'].includes(link.protocol)||link.origin!==location.origin)return '';
   return '<a class="workout-news" href="'+esc(link.href)+'">'+esc(x.title)+'</a>';
  }catch{return '';}
 }).filter(Boolean);
 return items.length?'<aside class="workout-news-list" aria-label="'+tr('News','خبرها')+'">'+items.join('')+'</aside>':'';
}
