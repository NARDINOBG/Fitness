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
 const t=tr,loc=workoutLocationLabel(log.location);
 return (loc?'<small>'+t('Location: ','محل: ')+loc+'</small>':'')+workoutReportExercises(log);
}
function workoutSavedDetails(log){
 const sets=Array.isArray(log.sets)?log.sets:[];
 return '<details class="workout-read-only"><summary>'+tr('View saved workout','دیدن تمرین ثبت‌شده')+' · '+sets.filter(x=>!x.skipped).length+' '+tr('sets completed','ست انجام‌شده')+'</summary>'+workoutReadOnly(log)+'</details>';
}
function workoutPreviewDetails(loc){
 const demo=workoutDemo(loc);
 return '<details class="workout-read-only"><summary>'+tr('View workout · read only','دیدن تمرین · فقط مشاهده')+'</summary>'+(demo?'<ul>'+demo.plan.map(x=>'<li>'+esc(workoutExerciseName(x))+'</li>').join('')+'</ul>':'<p>'+tr('No workout available for this location or style.','تمرینی برای این محل یا سبک در دسترس نیست.')+'</p>')+'</details>';
}
let workoutHistorySelected=null,workoutHistoryMove=0,workoutHistoryScroll=0;
function workoutHistoryListOpen(){
 workoutHistorySelected=null;workoutHistoryMove=0;workoutHistoryScroll=0;go('History');window.scrollTo(0,0);
}
function workoutHistoryOpen(index){
 const log=db.logs[index];if(!log||log.previewOnly||!journeyDate(log.date)||log.date>today())return;
 if(page==='History'&&workoutHistorySelected===null)workoutHistoryScroll=window.scrollY||0;
 workoutHistorySelected=index;workoutHistoryMove=0;go('History');window.scrollTo(0,0);
}
function workoutHistoryBack(){workoutHistorySelected=null;workoutHistoryMove=0;workoutHistoryPage();requestAnimationFrame(()=>window.scrollTo(0,workoutHistoryScroll))}
function workoutHistorySelectMove(i){if(!Number.isInteger(i))return;const log=db.logs[workoutHistorySelected];if(!log||!workoutReportGroups(log)[i])return;const y=window.scrollY;workoutHistoryMove=i;workoutHistoryPage();window.scrollTo(0,y)}
function workoutHistorySetTable(group){
 const t=tr,move=group.move,rows=group.rows;
 const heading=[t('Set','ست'),t('Weight','وزنه'),t('Reps / time','تکرار / زمان'),t('Tempo','تمپو'),t('Planned rest','استراحت برنامه'),t('Status','وضعیت')];
 return '<div class="workout-history-table" style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;font-size:12px"><thead><tr>'+heading.map(x=>'<th style="padding:8px;color:#e0bd78;text-align:start;border-bottom:1px solid #41665a">'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,j)=>{const k=Math.max(0,Number(r.setNumber||j+1)-1),cfg=move?.[4]||{},row=cfg.prescribedSets?.[k]||{},tempo=(row.tempo??cfg.tempo)?wpTempo(move,k)?.label:null,rest=row.restSeconds??cfg.restSeconds,status=r.skipped?t('Skipped','انصراف')+(wpSkipReason(r.reasonCode)?' · '+wpSkipReason(r.reasonCode):''):t('Done','انجام‌شده'),reps=Number.isFinite(r.actualHoldSeconds)?trackFormat(r.actualHoldSeconds)+' '+t('sec','ثانیه'):Number.isFinite(r.reps)?trackFormat(r.reps)+(r.repsSource==='prescribed'?' · '+t('plan','برنامه'):''):'—',weight=workoutWeightText(r.weight,r)||'—';return '<tr style="border-bottom:1px solid #35564c">'+[trackFormat(r.setNumber||j+1),r.skipped?'—':weight,r.skipped?'—':reps,tempo||'—',Number.isFinite(rest)?trackFormat(rest)+' '+t('sec','ثانیه'):'—',status].map((v,k)=>'<td style="padding:8px 6px;white-space:nowrap;'+(k===5?'color:'+(r.skipped?'#ffad82':'#b6ef59'):'')+'">'+esc(v)+'</td>').join('')+'</tr>'}).join('')+'</tbody></table></div>';
}
function workoutHistoryPage(){
 const t=tr,selected=workoutHistorySelected===null?null:db.logs[workoutHistorySelected];
 if(selected&&!selected.previewOnly){
 const groups=workoutReportGroups(selected),st=workoutReportStats(selected),current=groups[workoutHistoryMove]||groups[0],title=workoutRowDate(selected.date);
 let nav=groups.map((g,j)=>'<button type="button" class="wp-move '+(j===workoutHistoryMove?'active':'')+'" aria-label="'+esc(workoutExerciseName(g.move))+'" aria-pressed="'+(j===workoutHistoryMove)+'" onclick="workoutHistorySelectMove('+j+')">'+workoutExerciseThumbnail(g.move)+'</button>').join('');
 const visual=current?(workoutExerciseGraphic(current.move)||'<div class="workout-report-thumbnail">'+workoutExerciseThumbnail(current.move)+'</div>'):'';
 app.innerHTML='<section class="workout-player" dir="'+t('ltr','rtl')+'"><div class="wp-head wp-head-compact"><button type="button" onclick="workoutHistoryBack()">'+t('Back','بازگشت')+'</button><h2>'+t('Workout history','سابقهٔ تمرینی')+'</h2><small>'+title+'</small></div><div class="wp-card" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>'+trackFormat(st.done)+' / '+(st.total??'—')+' '+t('sets','ست')+'</b><span>'+ (st.completion===null?'—':trackFormat(Math.round(st.completion))+'%')+'</span>'+wpCompletionStars(st.completion,'wp-history-stars',20)+'</div><nav class="wp-moves wp-photo-nav" style="--wp-tiles:'+Math.max(1,groups.length)+'" aria-label="'+t('Exercises','حرکت‌ها')+'">'+nav+'</nav>'+(current?'<section class="wp-card"><h3>'+esc(workoutExerciseName(current.move))+'</h3>'+visual+workoutHistorySetTable(current)+'</section>':'')+'</section>';
 return;}
 workoutHistorySelected=null;const entries=db.logs.map((log,index)=>({log,index})).filter(x=>journeyDate(x.log?.date)&&x.log.date<=today()&&!x.log.previewOnly).sort((a,b)=>b.log.date.localeCompare(a.log.date)||b.index-a.index);
 app.innerHTML='<section class="workout-calendar" dir="'+t('ltr','rtl')+'"><div class="track-top"><h2>'+t('Training history','سابقهٔ تمرینی')+'</h2><button type="button" onclick="fitnessReturn(\'Workout\')">'+t('Back','بازگشت')+'</button></div>'+(entries.length?entries.map(({log,index})=>'<button type="button" class="workout-calendar-card" style="display:flex;width:100%;justify-content:space-between;align-items:center;text-align:start;gap:10px;margin:8px 0" onclick="workoutHistoryOpen('+index+')"><b>'+workoutRowDate(log.date)+'</b><span style="color:#e0bd78">'+t('View session','نمایش سابقه')+'</span></button>').join(''):'<p>'+t('No saved sessions yet.','هنوز جلسه‌ای ثبت نشده.')+'</p>')+'</section>';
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
 if(!demo){alert(tr('No workout available for this location or style.','تمرینی برای این محل یا سبک در دسترس نیست.'));return;}
 session={date,location:loc,equipment:demo.equipment,stage:0,exercise:0,sets:[],warm:{},start:Date.now(),weight:null,plan:demo.plan};
 workout();
}
function workoutTodayPerformance(){
 const logs=db.logs.filter(l=>l?.date===today()&&!l.previewOnly&&wpSessionPerformed(l)),rows=logs.flatMap(l=>Array.isArray(l.sets)?l.sets.filter(Boolean):[]);
 const done=rows.filter(r=>!r.skipped).length,skipped=rows.filter(r=>r.skipped).length,total=logs.length&&logs.every(l=>Array.isArray(l.plan)&&l.plan.length)?logs.reduce((n,l)=>n+l.plan.reduce((sum,x)=>sum+wpSetCount(x),0),0):null,completion=wpCompletionPercent(done,total),energy=logs.length&&logs.every(l=>Number.isFinite(l.energyEstimateKcal)&&l.energyEstimateKcal>=0)?logs.reduce((n,l)=>n+l.energyEstimateKcal,0):null,t=tr;
 return '<aside class="workout-today-performance" dir="'+t('ltr','rtl')+'" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin:10px 0;padding:9px 12px;border:1px solid #42685a;border-radius:12px;background:#153932"><b style="font-size:12px;color:#e0bd78">'+t('Today’s training','عملکرد تمرینی امروز')+'</b><span style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;font-size:11px"><span><b style="color:#b6ef59">'+done+'</b> '+t('sets completed','ست انجام‌شده')+'</span>'+(skipped?'<span><b style="color:#ffad82">'+skipped+'</b> '+t('skipped sets','ست انصرافی')+'</span>':'')+'<b style="color:#b6ef59;white-space:nowrap">'+(completion===null?'—':Math.round(completion)+'%')+'</b>'+wpCompletionStars(completion,'wp-daily',18)+(energy===null?'':'<span title="'+t('Estimated active energy','انرژی فعال برآوردی')+'"><b style="color:#e0bd78">≈ '+Math.round(energy)+' kcal</b> '+t('Calories burned','کالری مصرف‌شده')+'</span>')+'</span></aside>';
}
function workoutPersonalRecords(){
 const t=tr,now=today(),actual=db.logs.filter(l=>l&&journeyDate(l.date)&&l.date<=now&&!l.previewOnly&&wpSessionPerformed(l));
 let strength=null,endurance=null;
 for(const l of actual)for(const x of l.sets||[]){if(!x||x.skipped||typeof x.exercise!=='string')continue;
 if(Number.isFinite(x.weight)&&x.weight>0&&(!strength||x.weight>strength.row.weight))strength={row:x,date:l.date};
 if(Number.isFinite(x.actualHoldSeconds)&&x.actualHoldSeconds>0&&(!endurance||x.actualHoldSeconds>endurance.row.actualHoldSeconds))endurance={row:x,date:l.date};}
 const fmt=v=>new Intl.NumberFormat(t('en-AU','fa-IR'),{maximumFractionDigits:1}).format(v),record=(label,r,field,unit)=>'<span style="display:flex;align-items:center;justify-content:flex-start;gap:7px;min-width:0;white-space:nowrap" title="'+(r?esc(workoutExerciseName(r.row.exercise)+' · '+workoutRowDate(r.date)):'')+'"><small>'+label+'</small><b style="color:#b6ef59;white-space:nowrap">'+(r?fmt(r.row[field])+' '+unit:'— '+unit)+'</b></span>';
 return '<aside class="workout-personal-records" dir="'+t('ltr','rtl')+'" style="margin:10px 0;padding:10px 12px;border:1px solid #42685a;border-radius:12px;background:#153932"><b style="display:block;color:#e0bd78;font-size:12px;margin-bottom:8px">'+t('Personal records','رکوردهای شخصی')+'</b><div style="display:flex;align-items:center;justify-content:flex-start;flex-wrap:wrap;column-gap:20px;row-gap:7px;font-size:12px">'+record(t('Strength','قدرتی'),strength,'weight',t('kg','کیلوگرم'))+record(t('Endurance','استقامتی'),endurance,'actualHoldSeconds',t('sec','ثانیه'))+'</div></aside>';
}
function workoutWeekday(date){return new Intl.DateTimeFormat(db.language==='fa'?'fa-IR':'en-AU',{weekday:'long',timeZone:'UTC'}).format(journeyDate(date))}
function workoutCalendarPage(){
 document.body.classList.remove('wp-in-session');
 if(entryMode==='dailyEquipment'){dailyEquipmentPage();return;}
 const slots=trainingSlots(0).slice(0,7),now=today(),t=tr;
 const list=slots.map(x=>{
  const done=x.done,future=x.date>now,state=done?'done':x.rest?'rest':future?'locked':x.date<now?'past':'today',loc=state==='today'?dailyLocation():db.profile.trainingLocation||'full',demo=workoutDemo(loc);
  const logged=db.logs.filter(l=>l.date===x.date&&!l.previewOnly),actual=logged.flatMap(l=>(l.sets||[]).filter(s=>s&&!s.skipped).map(s=>s.exercise));
  const title=done?(logged.some(l=>Array.isArray(l.sets)&&l.sets.some(r=>r.skipped))?t('Session partly completed','تمرین نیمه‌تمام'):t('Workout completed','تمرین انجام‌شده')):x.rest?t('Rest day','استراحت'):state==='past'?t('Workout not recorded','تمرین ثبت نشده'):t('Workout plan','برنامه تمرین');
  const muscles=done?workoutMusclePills(actual):!x.rest&&demo?workoutMusclePills(demo.plan):'';
  const start=state==='today'&&demo&&!session?'<button type="button" class="primary" onclick="event.preventDefault();event.stopPropagation();start(\''+x.date+'\')">'+t('Start workout','شروع تمرین')+'</button>':x.rest?'<small>'+t('Rest','استراحت')+'</small>':'<span class="workout-view-label">'+t('View workout','نمایش تمرین')+'</span>';
  const content=logged.length?'<button type="button" onclick="workoutHistoryOpen('+db.logs.indexOf(logged.at(-1))+')">'+t('View session history','نمایش سابقهٔ تمرین')+'</button>':x.rest?'<p>'+t('Rest day','روز استراحت')+'</p>':demo?'<ul class="workout-day-exercises">'+demo.plan.map(v=>'<li>'+esc(workoutExerciseName(v))+'</li>').join('')+'</ul>':'<p>'+t('No workout available','تمرینی در دسترس نیست')+'</p>';
  return '<details class="workout-calendar-card workout-day-expand '+state+'" data-date="'+x.date+'"><summary class="day-slot '+state+'"><div class="day-date"><time datetime="'+x.date+'" title="'+esc(workoutRowDate(x.date))+'">'+workoutWeekday(x.date)+'</time></div><div class="day-info"><h3>'+title+'</h3>'+muscles+'</div><div class="day-status">'+start+'</div></summary><div class="workout-day-content">'+content+'</div></details>';
 }).join('');
 app.innerHTML='<section class="workout-calendar"><h2>'+tr('Daily workouts','تمرین روزانه')+'</h2>'+checkReminder()+dailyLocationCard()+workoutTodayPerformance()+workoutPersonalRecords()+(session?'<aside class="tm-workout-sandbox"><b>'+t('Session in progress','جلسه در حال انجام')+'</b><button type="button" onclick="workout()">'+t('Resume','ادامهٔ جلسه')+'</button></aside>':'')+'<div class="workout-week-heading"><b>'+t('This week’s workouts','تمرین‌های این هفته')+'</b></div>'+list+'<button type="button" class="primary" onclick="workoutHistoryListOpen()">'+t('Training history','سابقهٔ تمرینی')+'</button></section>';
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
