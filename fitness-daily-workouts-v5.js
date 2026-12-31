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
let workoutHistorySelected=null,workoutHistoryMove=0,workoutHistoryScroll=0,workoutHistoryPreview=null,workoutHistoryOrigin='list';
function workoutHistoryListOpen(){
 workoutHistorySelected=null;workoutHistoryPreview=null;workoutHistoryOrigin='list';workoutHistoryMove=0;workoutHistoryScroll=0;go('History');window.scrollTo(0,0);
}
function workoutHistoryOpen(index,fromCarousel=false){
 const log=db.logs[index];if(!log||log.previewOnly||!journeyDate(log.date)||log.date>today())return;
 workoutHistoryOrigin=fromCarousel?'carousel':'list';workoutHistoryScroll=window.scrollY||0;workoutHistoryPreview=null;workoutHistorySelected=index;workoutHistoryMove=0;go('History');window.scrollTo(0,0);
}
function workoutHistoryPreviewOpen(date,plan){
 if(!Array.isArray(plan)||!plan.length)return;workoutHistoryOrigin='carousel';workoutHistoryScroll=window.scrollY||0;workoutHistorySelected=null;workoutHistoryPreview={date,plan,sets:[],preview:true};workoutHistoryMove=0;go('History');window.scrollTo(0,0);
}
function workoutHistoryBack(){
 if(typeof wallRigUnmount==='function')wallRigUnmount(app);
 const y=workoutHistoryScroll,origin=workoutHistoryOrigin;workoutHistorySelected=null;workoutHistoryPreview=null;workoutHistoryMove=0;workoutHistoryOrigin='list';
 if(origin==='carousel'){if(fitnessBackStack.at(-1)?.page==='Workout')fitnessBackStack.pop();page='Workout';dailyWorkoutPage();rememberFitnessView();requestAnimationFrame(()=>window.scrollTo(0,y));return}
 workoutHistoryPage();requestAnimationFrame(()=>window.scrollTo(0,y));
}
function workoutHistorySelectMove(i){if(!Number.isInteger(i))return;const log=workoutHistoryPreview||db.logs[workoutHistorySelected];if(!log||!workoutReportGroups(log)[i])return;const y=window.scrollY;workoutHistoryMove=i;workoutHistoryPage();window.scrollTo(0,y)}
function workoutPreviewPlanTable(move){
 const t=tr,cfg=move?.[4]||{},rows=Array.from({length:wpSetCount(move)},(_,k)=>{let r=cfg.prescribedSets?.[k]||{},hold=wpTimedHold(move,k),reps=r.reps??cfg.reps??8,kg=wpPrescriptionKg(move,k),tempo=wpTempo(move,k)?.label||'—',rest=wpRestSeconds(move,k);return [trackFormat(k+1),kg===null?'—':trackFormat(kg)+' '+t('kg','کیلوگرم'),hold?(hold.target===null?'—':trackFormat(hold.target)+' '+t('sec','ثانیه')):trackFormat(reps),tempo,trackFormat(rest)+' '+t('sec','ثانیه')]});
 const heading=[t('Set','ست'),t('Planned weight','وزنهٔ برنامه'),t('Reps / time','تکرار / زمان'),t('Tempo','تمپو'),t('Rest','استراحت')];
 return '<div class="workout-history-table" style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;font-size:12px"><thead><tr>'+heading.map(x=>'<th style="padding:8px;color:#e0bd78;text-align:start;border-bottom:1px solid #41665a">'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr style="border-bottom:1px solid #35564c">'+r.map(x=>'<td style="padding:8px 6px;white-space:nowrap">'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function workoutHistorySetTable(group){
 const t=tr,move=group.move,rows=group.rows;
 const heading=[t('Set','ست'),t('Weight','وزنه'),t('Reps / time','تکرار / زمان'),t('Tempo','تمپو'),t('Planned rest','استراحت برنامه'),t('Status','وضعیت')];
 return '<div class="workout-history-table" style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;font-size:12px"><thead><tr>'+heading.map(x=>'<th style="padding:8px;color:#e0bd78;text-align:start;border-bottom:1px solid #41665a">'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,j)=>{const k=Math.max(0,Number(r.setNumber||j+1)-1),cfg=move?.[4]||{},row=cfg.prescribedSets?.[k]||{},tempo=(row.tempo??cfg.tempo)?wpTempo(move,k)?.label:null,rest=row.restSeconds??cfg.restSeconds,status=r.skipped?t('Skipped','انصراف')+(wpSkipReason(r.reasonCode)?' · '+wpSkipReason(r.reasonCode):''):t('Done','انجام‌شده'),reps=Number.isFinite(r.actualHoldSeconds)?trackFormat(r.actualHoldSeconds)+' '+t('sec','ثانیه'):Number.isFinite(r.reps)?trackFormat(r.reps)+(r.repsSource==='prescribed'?' · '+t('plan','برنامه'):''):'—',weight=workoutWeightText(r.weight,r)||'—';return '<tr style="border-bottom:1px solid #35564c">'+[trackFormat(r.setNumber||j+1),r.skipped?'—':weight,r.skipped?'—':reps,tempo||'—',Number.isFinite(rest)?trackFormat(rest)+' '+t('sec','ثانیه'):'—',status].map((v,k)=>'<td style="padding:8px 6px;white-space:nowrap;'+(k===5?'color:'+(r.skipped?'#ffad82':'#b6ef59'):'')+'">'+esc(v)+'</td>').join('')+'</tr>'}).join('')+'</tbody></table></div>';
}
function workoutHistoryPage(){
 if(typeof wallRigUnmount==='function')wallRigUnmount(app);
 const t=tr,selected=workoutHistoryPreview||(workoutHistorySelected===null?null:db.logs[workoutHistorySelected]),preview=!!workoutHistoryPreview;
 if(selected&&!selected.previewOnly){
 const groups=workoutReportGroups(selected),st=workoutReportStats(selected),current=groups[workoutHistoryMove]||groups[0],title=workoutRowDate(selected.date);
 let nav=groups.map((g,j)=>'<button type="button" class="wp-move '+(j===workoutHistoryMove?'active':'')+'" aria-label="'+esc(workoutExerciseName(g.move))+'" aria-pressed="'+(j===workoutHistoryMove)+'" onclick="workoutHistorySelectMove('+j+')">'+workoutExerciseThumbnail(g.move)+'</button>').join('');
 let visual='';if(current){try{if(typeof workoutMotionDemo==='function')visual=workoutMotionDemo(current.move)||''}catch{}if(!visual)visual=workoutExerciseGraphic(current.move)||'<div class="workout-report-thumbnail">'+workoutExerciseThumbnail(current.move)+'</div>'}
 app.innerHTML='<section class="workout-player" dir="'+t('ltr','rtl')+'"><div class="wp-head wp-head-compact"><button type="button" onclick="workoutHistoryBack()">'+t('Back','بازگشت')+'</button><h2>'+(preview?t('View workout','نمایش تمرین'):t('Workout history','سابقهٔ تمرینی'))+'</h2><small>'+title+'</small></div>'+(preview?'':'<div class="wp-card" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>'+trackFormat(st.done)+' / '+(st.total??'—')+' '+t('sets','ست')+'</b><span>'+ (st.completion===null?'—':trackFormat(Math.round(st.completion))+'%')+'</span>'+wpCompletionStars(st.completion,'wp-history-stars',20)+'</div>')+'<nav class="wp-moves wp-photo-nav" style="--wp-tiles:'+Math.max(1,groups.length)+'" aria-label="'+t('Exercises','حرکت‌ها')+'">'+nav+'</nav>'+(current?'<section class="wp-card"><h3>'+esc(workoutExerciseName(current.move))+'</h3>'+visual+(preview?workoutPreviewPlanTable(current.move):workoutHistorySetTable(current))+'</section>':'')+'</section>';try{if(typeof wallRigMount==='function')wallRigMount(app)}catch{}
 return;}
 workoutHistorySelected=null;const entries=db.logs.map((log,index)=>({log,index})).filter(x=>journeyDate(x.log?.date)&&x.log.date<=today()&&!x.log.previewOnly).sort((a,b)=>b.log.date.localeCompare(a.log.date)||b.index-a.index);
 app.innerHTML='<section class="workout-calendar" dir="'+t('ltr','rtl')+'"><div class="track-top"><h2>'+t('Training history','سابقهٔ تمرینی')+'</h2><button type="button" onclick="fitnessReturn(\'Workout\')">'+t('Back','بازگشت')+'</button></div>'+(entries.length?entries.map(({log,index})=>'<button type="button" class="workout-calendar-card" style="display:flex;width:100%;justify-content:space-between;align-items:center;text-align:start;gap:10px;margin:8px 0" onclick="workoutHistoryOpen('+index+')"><b>'+workoutRowDate(log.date)+'</b><span style="color:#e0bd78">'+t('View session','نمایش سابقه')+'</span></button>').join(''):'<p>'+t('No saved sessions yet.','هنوز جلسه‌ای ثبت نشده.')+'</p>')+'</section>';
}
function workoutMayStart(date){
 if(date!==today()||session||entryMode==='dailyEquipment')return false;
 const slot=workoutCarouselSlot(date);
 if(slot.rest||slot.saved||!slot.plan?.plan?.length)return false;
 return !db.logs.some(l=>l?.date===date&&wpSessionPerformed(l));
}
function workoutStart(date=today()){
 if(!workoutMayStart(date))return;
 const loc=dailyLocation(),demo=workoutCarouselSlot(date).plan;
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
let workoutCarouselDate='',workoutCarouselToday='',workoutCarouselDrag=null,workoutCarouselSuppress=0,workoutCarouselAnimating=false,workoutDeckDelta=0;
function workoutDateShift(d,n){return roadmapISO(journeyAdd(journeyDate(d),n))}
function workoutCarouselBounds(now=today()){
 const base=journeyDate(db.trainingStart)?db.trainingStart:now,logged=db.logs.filter(l=>l&&!l.previewOnly&&journeyDate(l.date)&&l.date<=now).map(l=>l.date).sort(),assigned=Object.keys(db.trainingProgram?.days||{}).filter(d=>journeyDate(d)).sort();
 const start=[base,now,logged[0],assigned[0]].filter(Boolean).sort()[0],plannedEnd=journeyDate(db.roadmapPlan?.end)?db.roadmapPlan.end:null,weekEnd=trainingSlots(0)[6]?.date||now,end=[now,plannedEnd||weekEnd,assigned.at(-1)].filter(Boolean).sort().at(-1);
 return {start,end};
}
function workoutCarouselSlot(date){
 const now=today(),base=journeyDate(db.trainingStart)||journeyDate(now),day=journeyDate(date),delta=Math.round((day-base)/86400000),weekDelta=Math.floor(delta/7)-Math.floor((journeyDate(now)-base)/86400000/7),slot=trainingSlots(weekDelta).find(s=>s.date===date),loc=date===now?dailyLocation():db.profile.trainingLocation||'full',entry=db.trainingProgram?.days?.[date],saved=db.logs.map((l,i)=>({l,i})).filter(x=>x.l?.date===date&&!x.l.previewOnly).at(-1),assigned=Array.isArray(entry?.plan)&&entry.plan.length&&entry.plan.every(m=>Array.isArray(m)&&typeof m[0]==='string')&&(!entry.location||entry.location===loc)?{plan:entry.plan,equipment:entry.equipment||'Full gym'}:null,plan=saved?{plan:saved.l.plan||[]}:assigned||(!entry&&weekDelta===0?workoutDemo(loc):null),rest=entry?.rest===true||(!assigned&&!saved&&!!slot?.rest);
 return {date,saved,plan,rest,loc,today:date===now,past:date<now};
}
function workoutCarouselAfterReport(date){if(date!==today())return;const bounds=workoutCarouselBounds(),next=workoutDateShift(date,1);workoutCarouselToday=date;workoutCarouselDate=next<=bounds.end?next:date;}
function workoutDeckGeometry(position,width){
 const angle=position*52*Math.PI/180,radius=Math.max(80,width*.43),distance=Math.abs(position);
 return {x:Math.sin(angle)*radius,z:(Math.cos(angle)-1)*radius,rot:-position*52,opacity:Math.max(0,1-distance*.45),zIndex:Math.round(100-distance*20)};
}
function workoutDeckPaint(delta,animate=false){
 const deck=document.querySelector('.workout-deck');if(!deck)return;
 workoutDeckDelta=delta;deck.classList.toggle('deck-animating',animate);
 const width=deck.getBoundingClientRect().width||300;
 for(const card of deck.querySelectorAll('[data-deck-step]')){
  const pos=Number(card.dataset.deckStep)+delta,g=workoutDeckGeometry(pos,width),visible=Math.abs(pos)<1.92;
  card.style.transform='translate3d(calc(-50% + '+g.x+'px),-50%,'+g.z+'px) rotateY('+g.rot+'deg)';
  card.style.opacity=visible?String(g.opacity):'0';card.style.zIndex=String(g.zIndex);card.style.pointerEvents=visible&&!workoutCarouselAnimating&&!workoutCarouselDrag?.dragging?'auto':'none';
  card.classList.toggle('deck-focused',Math.abs(pos)<.25);card.setAttribute('aria-hidden',visible?'false':'true');card.tabIndex=visible?0:-1;
 }
}
function workoutCarouselAnimate(step){
 if(workoutCarouselAnimating)return;
 const now=today(),bounds=workoutCarouselBounds(now),next=workoutDateShift(workoutCarouselDate||now,step);
 if(next<bounds.start||next>bounds.end)step=0;
 const deck=document.querySelector('.workout-deck'),reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!deck||reduced){if(step){workoutCarouselDate=workoutDateShift(workoutCarouselDate||now,step);const y=window.scrollY;workoutCalendarPage();window.scrollTo(0,y)}else workoutDeckPaint(0,false);return}
 workoutCarouselAnimating=true;workoutCarouselSuppress=Date.now()+360;workoutDeckPaint(-step,true);
 setTimeout(()=>{workoutCarouselAnimating=false;workoutDeckDelta=0;if(page!=='Workout'||!document.querySelector('.workout-deck'))return;
  if(step){workoutCarouselDate=workoutDateShift(workoutCarouselDate||now,step);const y=window.scrollY;workoutCalendarPage();window.scrollTo(0,y)}else workoutDeckPaint(0,false);
 },320);
}
function workoutCarouselShift(step){if(![-1,1].includes(step))return;workoutCarouselAnimate(step)}
function workoutCarouselChoose(date){
 if(Date.now()<workoutCarouselSuppress||workoutCarouselAnimating)return;const bounds=workoutCarouselBounds();if(date<bounds.start||date>bounds.end)return;
 if(date!==workoutCarouselDate){workoutCarouselShift(date>workoutCarouselDate?1:-1);return}
 const s=workoutCarouselSlot(date);if(s.saved){workoutHistoryOpen(s.saved.i,true);return}
 if(s.rest||!s.plan?.plan?.length)return;
 if(s.today){if(session){workout();return}start(date);return}
 workoutHistoryPreviewOpen(date,s.plan.plan);
}
function workoutCarouselDown(e){
 if(workoutCarouselAnimating||e.button>0)return;
 workoutCarouselDrag={x:e.clientX,y:e.clientY,id:e.pointerId,at:Date.now(),dragging:false,delta:0};
}
function workoutCarouselMove(e){
 const p=workoutCarouselDrag;if(!p||p.id!==e.pointerId||workoutCarouselAnimating)return;
 const dx=e.clientX-p.x,dy=e.clientY-p.y;
 if(!p.dragging){if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy)*1.2)return;p.dragging=true;try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}}
 const bounds=workoutCarouselBounds(),width=e.currentTarget.getBoundingClientRect().width||300,stepWidth=Math.max(70,width*.34);
 let delta=Math.max(-1,Math.min(1,dx/stepWidth));
 if(delta>0&&workoutCarouselDate<=bounds.start||delta<0&&workoutCarouselDate>=bounds.end)delta*=.12;
 p.delta=delta;workoutDeckPaint(delta,false);
}
function workoutCarouselUp(e){
 const p=workoutCarouselDrag;workoutCarouselDrag=null;if(!p||p.id!==e.pointerId||!p.dragging)return;
 workoutCarouselSuppress=Date.now()+400;try{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}catch{}
 const dx=e.clientX-p.x,vel=Math.abs(dx)/Math.max(1,Date.now()-p.at),step=Math.abs(p.delta)>.25||(Math.abs(dx)>22&&vel>.35)?(p.delta>0?-1:1):0;workoutCarouselAnimate(step);
}
function workoutCarouselCancel(){const p=workoutCarouselDrag;workoutCarouselDrag=null;if(p?.dragging)workoutCarouselAnimate(0)}
function workoutCarouselCard(date,offset,bounds){const center=offset===0;
 if(date<bounds.start||date>bounds.end)return '<span class="workout-deck-gap" aria-hidden="true"></span>';
 const s=workoutCarouselSlot(date),t=tr,fullDate=new Intl.DateTimeFormat(db.language==='fa'?'fa-IR':'en-AU',{weekday:'long',day:'numeric',month:'short',timeZone:'UTC'}).format(journeyDate(date)),label=s.saved?t('Workout completed','تمرین انجام‌شده'):s.rest?t('Rest day','استراحت'):s.past?t('Workout not recorded','تمرین ثبت نشده'):s.today?t('Today’s workout','تمرین امروز'):t('Upcoming workout','تمرین آینده'),action=s.saved?t('View history','نمایش سابقه'):s.rest?t('Rest','استراحت'):s.today&&s.plan?.plan?.length?t('Start workout','شروع تمرین'):s.plan?.plan?.length?t('View workout','نمایش تمرین'):t('Plan not assigned','برنامه تعیین نشده'),moves=(s.plan?.plan||[]).slice(0,3);
 return '<button type="button" data-deck-step="'+offset+'" class="workout-deck-card '+(center?'deck-center':'deck-side')+(s.today?' deck-today':'')+'" dir="'+t('ltr','rtl')+'" aria-label="'+esc(fullDate+' · '+label+' · '+action)+'" onclick="workoutCarouselChoose(\''+date+'\')"><time datetime="'+date+'">'+fullDate+'</time><div class="workout-deck-art">'+(moves.length?moves.map(m=>'<span>'+workoutExerciseThumbnail(m)+'</span>').join(''):'<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#e0bd78" stroke-width="1.5"><path d="'+(s.rest?'M18 16A8 8 0 0 1 8 4a8 8 0 1 0 10 12Z':'M4 4h16v16H4zM4 9h16M8 2v4M16 2v4')+'"/></svg>')+'</div><b>'+label+'</b><span class="workout-deck-action">' +action+'</span></button>';
}
function workoutCalendarPage(){
 document.body.classList.remove('wp-in-session');if(entryMode==='dailyEquipment'){dailyEquipmentPage();return;}
 const now=today(),t=tr,bounds=workoutCarouselBounds(now);
 if(workoutCarouselToday!==now||!workoutCarouselDate||workoutCarouselDate<bounds.start||workoutCarouselDate>bounds.end){workoutCarouselToday=now;workoutCarouselDate=now}
 const center=workoutCarouselDate,left=workoutDateShift(center,-1),right=workoutDateShift(center,1);
 app.innerHTML='<section class="workout-calendar"><h2>'+t('Daily workouts','تمرین روزانه')+'</h2>'+checkReminder()+dailyLocationCard()+workoutTodayPerformance()+workoutPersonalRecords()+(session?'<aside class="tm-workout-sandbox"><b>'+t('Session in progress','جلسه در حال انجام')+'</b><button type="button" onclick="workout()">'+t('Resume','ادامهٔ جلسه')+'</button></aside>':'')+'<div class="workout-week-heading"><b>'+t('Workout timeline','مسیر تمرین‌ها')+'</b></div><div class="workout-deck-controls" dir="ltr"><button type="button" aria-label="'+t('Previous day','روز قبل')+'" '+(left<bounds.start?'disabled':'')+' onclick="workoutCarouselShift(-1)">‹</button><div class="workout-deck-clip"><div class="workout-deck" tabindex="0" onpointerdown="workoutCarouselDown(event)" onpointermove="workoutCarouselMove(event)" onpointerup="workoutCarouselUp(event)" onpointercancel="workoutCarouselCancel()" onkeydown="if(event.target===this&&event.key===\'ArrowLeft\'){event.preventDefault();workoutCarouselShift(-1)}else if(event.target===this&&event.key===\'ArrowRight\'){event.preventDefault();workoutCarouselShift(1)}">'+[-2,-1,0,1,2].map(n=>workoutCarouselCard(workoutDateShift(center,n),n,bounds)).join('')+'</div></div><button type="button" aria-label="'+t('Next day','روز بعد')+'" '+(right>bounds.end?'disabled':'')+' onclick="workoutCarouselShift(1)">›</button></div></section>';workoutDeckPaint(0,false);
}
function workoutCarouselCheckDay(){if(page==='Workout'&&!session&&workoutCarouselToday&&workoutCarouselToday!==today()&&document.querySelector('.workout-deck'))workoutCalendarPage()}
window.addEventListener('resize',()=>{if(!workoutCarouselAnimating&&!workoutCarouselDrag)workoutDeckPaint(0,false)});window.addEventListener('focus',workoutCarouselCheckDay);document.addEventListener('visibilitychange',()=>{if(!document.hidden)workoutCarouselCheckDay()});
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
