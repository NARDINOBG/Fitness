/* Daily self-reports, separate from training records and measured nutrition. */
let checkDate='';
try{checkDate=sessionStorage.getItem('fitnessCheckDate')||''}catch{}
function checkValidDate(d){return !!journeyDate(d)&&d<=todayISO()}
function checkPending(){return Object.keys(db.daily).filter(d=>checkValidDate(d)&&db.daily[d]?.checkinStatus==='pending'&&db.logs.some(l=>l.date===d&&!l.previewOnly&&Array.isArray(l.sets))).sort().reverse()}
function finishLoggedWorkout(){
 if(!session||session.stage<4)return;
 if(session.previewOnly){finishWorkoutSandbox();return;}
 const date=checkValidDate(session.date)?session.date:todayISO(),log=session;
 if(!db.logs.some(l=>l.playerId&&l.playerId===log.playerId))db.logs.push(log);
 const row=db.daily[date]||(db.daily[date]={});row.checkinStatus='pending';
 if(typeof resetDailyLocationAfterFinish==='function')resetDailyLocationAfterFinish(date);
 if(!save()){wpSave();return}
 wpClear();session=null;openCheckin(date,'workout');
}
function openCheckin(date,mode='workout'){
 if(mode==='water'){openWaterLog(date);return}const origin=fitnessView();
 const next=routineModes.includes(mode)?mode:'workout';
 if(page==='CheckIn'&&routineMode!==next)fitnessBackStack.push(origin);
 routineMode=next;checkDate=checkValidDate(date)?date:todayISO();
 try{sessionStorage.setItem('fitnessCheckDate',checkDate);sessionStorage.setItem('tanfitRoutineMode',routineMode)}catch{}
 go('CheckIn',origin);window.scrollTo(0,0);
}
function workoutReportReturnDate(){
 try{const d=sessionStorage.getItem('fitnessWorkoutReportReturn');return checkValidDate(d)&&db.logs.some(l=>l.date===d&&!l.previewOnly)?d:''}catch{return ''}
}
function workoutReportClearReturn(){try{sessionStorage.removeItem('fitnessWorkoutReportReturn')}catch{}}
function workoutReportOpen(kind,date){
 if(!checkValidDate(date))return;
 try{sessionStorage.setItem('fitnessWorkoutReportReturn',date)}catch{}
 if(kind==='water')openWaterLog(date);
 else if(kind==='recovery')openTracking('activity','sleep',date);
 else if(kind==='goals')openGoalCheckin(date);
 else if(kind==='nutrition')openCheckin(date,'nutrition');
}
function workoutReportResume(){
 const d=workoutReportReturnDate();if(!d)return false;
 workoutReportClearReturn();routineMode='workout';checkDate=d;page='CheckIn';
 try{sessionStorage.setItem('fitnessCheckDate',d);sessionStorage.setItem('tanfitRoutineMode','workout')}catch{}
 render();window.scrollTo(0,0);return true;
}
function workoutReportDone(date){
 if(!checkValidDate(date))return;const row=db.daily[date]||(db.daily[date]={});row.checkinStatus='done';
 if(!save())return;workoutReportClearReturn();if(typeof workoutCarouselAfterReport==='function')workoutCarouselAfterReport(date);fitnessBackStack.length=0;page='Workout';render();window.scrollTo(0,0);
}
function workoutReportLog(date){return db.logs.filter(l=>l?.date===date&&!l.previewOnly&&Array.isArray(l.sets)).at(-1)||null}
function workoutReportStats(log){
 const rows=Array.isArray(log?.sets)?log.sets.filter(Boolean):[],total=Array.isArray(log?.plan)&&log.plan.length?log.plan.reduce((n,x)=>n+wpSetCount(x),0):null,done=rows.filter(r=>!r.skipped).length,skipped=rows.filter(r=>r.skipped).length;
 return {rows,total,done,skipped,completion:wpCompletionPercent(done,total)};
}
function workoutReportGroups(log){
 const rows=workoutReportStats(log).rows,plan=Array.isArray(log?.plan)?log.plan:[],groups=plan.map((move,i)=>({move,rows:rows.filter(r=>r.exerciseIndex===i)}));
 const extra=rows.filter(r=>!Number.isInteger(r.exerciseIndex)||!plan[r.exerciseIndex]);for(const r of extra){let g=groups.find(g=>g.move?.[0]===r.exercise);if(!g){g={move:[r.exercise||''],rows:[]};groups.push(g)}g.rows.push(r)}
 return groups;
}
function workoutReportSetText(r,includeReasons=true){
 const t=tr;
 const weight=workoutWeightText(r.weight,r);
 const reps=Number.isFinite(r.actualHoldSeconds)?trackFormat(r.actualHoldSeconds)+' '+t('sec','ثانیه'):Number.isFinite(r.reps)?trackFormat(r.reps)+' '+(r.repsSource==='prescribed'?t('planned reps','تکرار برنامه'):t('reps','تکرار')):'';
 return t('Set','ست')+' '+(r.setNumber?trackFormat(r.setNumber):'—')+' · '+(r.skipped?t('Skipped','انصراف')+(includeReasons&&wpSkipReason(r.reasonCode)?' · '+wpSkipReason(r.reasonCode):''):[weight,reps].filter(Boolean).join(' · ')||t('Done','انجام شد'));
}
function workoutReportExercises(log){
 return '<div class="workout-report-exercises">'+workoutReportGroups(log).map(g=>'<article class="workout-report-exercise"><div class="workout-report-thumbnail">'+workoutExerciseThumbnail(g.move)+'</div><div class="workout-report-movement"><b>'+esc(workoutExerciseName(g.move))+'</b><div class="workout-report-sets">'+(g.rows.length?g.rows.map(r=>'<span class="'+(r.skipped?'report-skipped':'report-done')+'">'+esc(workoutReportSetText(r))+'</span>').join(''):'<small>—</small>')+'</div></div></article>').join('')+'</div>';
}
function workoutReportText(date){
 const log=workoutReportLog(date);if(!log)return '';const t=tr,st=workoutReportStats(log),row=db.daily[date]||{},lines=['Fitness · '+t('Workout report','گزارش تمرین')+' · '+trackDateLabel(date),t('Planned sets','کل ست‌ها')+': '+(st.total??'—')+' | '+t('Completed','انجام‌شده')+': '+st.done+' | '+t('Skipped','انصراف')+': '+st.skipped];
 if(st.completion!==null)lines.push(t('Completion','درصد تکمیل')+': '+Math.round(st.completion)+'% · '+(st.completion/20).toFixed(1)+' / 5 ★');
 if(Number.isFinite(log.energyEstimateKcal))lines.push(t('Calories burned','کالری مصرف‌شده')+': ≈ '+log.energyEstimateKcal+' kcal');
 if(dashNum(row.water)!==null)lines.push(t('Daily water','آب روزانه')+': '+row.water+' '+t('glasses','لیوان'));
 for(const g of workoutReportGroups(log))if(g.rows.length)lines.push(workoutExerciseName(g.move)+': '+g.rows.map(r=>workoutReportSetText(r,false)).join(' | '));
 return lines.join('\n');
}
async function workoutReportShare(date){
 const text=workoutReportText(date);if(!text)return;
 if(typeof navigator.share==='function'){try{await navigator.share({title:tr('Fitness · workout report','فیتنس · گزارش تمرین'),text});return}catch(e){if(e?.name==='AbortError')return}}
 if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(text);let out=document.getElementById('workout-share-status');if(out)out.textContent=tr('Report copied','گزارش کپی شد');return}catch{}}
 const dialog=document.getElementById('workout-share-fallback');if(dialog){dialog.querySelector('textarea').value=text;dialog.showModal();dialog.querySelector('textarea').select()}
}
function workoutReportPage(date){
 const t=tr,log=workoutReportLog(date),row=db.daily[date]||{};
 if(!log){app.innerHTML='<section class="tracking"><h2>'+t('Workout report','گزارش تمرین')+'</h2><p>'+t('No workout has been recorded','تمرینی ثبت نشده')+'</p><button type="button" onclick="fitnessReturn(\'Workout\')">'+t('Back','بازگشت')+'</button></section>';return}
 const st=workoutReportStats(log),fmt=v=>v===null||v===undefined?'—':trackFormat(v),water=(k,fa,en)=>'<span><small>'+t(en,fa)+'</small><b>'+fmt(dashNum(row[k]))+' '+t('glasses','لیوان')+'</b></span>',count=(label,v,color)=>'<span><small>'+label+'</small><b style="color:'+color+'">'+fmt(v)+'</b></span>';
 const share='<button type="button" class="workout-report-share" onclick="workoutReportShare(checkDate)"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 10H4v11h16V10h-3"/></svg>'+t('Share','اشتراک‌گذاری')+'</button>';
 const buttons='<button type="button" onclick="workoutReportOpen(\'water\',checkDate)">'+t('Log water','ثبت آب')+'</button><button type="button" onclick="workoutReportOpen(\'recovery\',checkDate)">'+t('Sleep and rest','خواب و استراحت')+'</button>'+(nutritionAssigned(date)?'<button type="button" onclick="workoutReportOpen(\'nutrition\',checkDate)">'+t('Nutrition','تغذیه')+'</button>':'')+((goalMeasurementsNeeded(date)||goalValues().includes('Mobility')&&date>=mobilityDue(date)&&!mobilityDates(date).includes(date))?'<button type="button" onclick="workoutReportOpen(\'goals\',checkDate)">'+t('Scheduled goal records','ثبت اندازه‌ها و ارزیابی')+'</button>':'');
 app.innerHTML='<section class="tracking workout-report" dir="'+t('ltr','rtl')+'"><div class="track-top"><div><small>'+trackDateLabel(date)+'</small><h2>'+t('Workout report','گزارش تمرین')+'</h2></div>'+share+'</div><small id="workout-share-status" role="status"></small><article class="track-card workout-report-score"><div style="text-align:center">'+wpCompletionStars(st.completion,'wp-report',32)+'<div><strong style="font-size:26px;color:#b6ef59">'+(st.completion===null?'—':fmt(Math.round(st.completion))+'%')+'</strong> '+t('completed','تکمیل تمرین')+'</div></div><div class="workout-report-counts">'+count(t('Planned','کل ست‌ها'),st.total,'#e0bd78')+count(t('Completed','انجام‌شده'),st.done,'#b6ef59')+count(t('Skipped','انصرافی'),st.skipped,'#ffad82')+'</div>'+(Number.isFinite(log.energyEstimateKcal)?'<p>≈ '+fmt(log.energyEstimateKcal)+' kcal · '+t('Calories burned','کالری مصرف‌شده')+'</p>':'')+'</article>'+workoutReportExercises(log)+'<article class="track-card"><h3>'+t('Daily water','مصرف آب روزانه')+'</h3><div class="workout-report-counts">'+water('waterBefore','قبل تمرین','Before')+water('waterDuring','حین تمرین','During')+water('water','مجموع روز','Full day')+'</div></article><div class="check-actions">'+buttons+'</div><div class="check-actions"><button type="button" class="primary" onclick="workoutReportDone(checkDate)">'+t('Done','تمام')+'</button></div><dialog id="workout-share-fallback"><h3>'+t('Share workout report','اشتراک‌گذاری گزارش تمرین')+'</h3><textarea rows="10" readonly style="width:100%;min-width:220px"></textarea><button type="button" onclick="this.closest(\'dialog\').close()">'+t('Close','بستن')+'</button></dialog></section>';
}
function checkReminder(){
 const pending=checkPending();if(!pending.length)return '';
 return '<aside class="track-entry check-reminder" dir="'+tr('ltr','rtl')+'"><div><b>'+tr('Post-workout check-in','ثبت بعد از تمرین')+'</b><small>'+tr('Still to log: ','هنوز ثبت نشده: ')+trackFormat(pending.length)+' '+tr('days','روز')+'</small></div><button type="button" onclick="openCheckin(\''+pending[0]+'\')">'+tr('Open check-in','تکمیل ثبت')+'</button></aside>';
}

/* Reference-based portions, weekly programs, and one selected food per slot. */
const nutritionCore=[['protein','Protein','پروتئین','g'],['carbs','Carbohydrates','کربوهیدرات','g'],['fat','Fat','چربی','g'],['calories','Energy','انرژی','kcal'],['fiber','Fibre','فیبر','g'],['leucine','Leucine','لوسین','g'],['vitaminC','Vitamin C','ویتامین C','mg'],['iron','Iron','آهن','mg']];
const nutDays=[['Saturday','شنبه'],['Sunday','یک‌شنبه'],['Monday','دوشنبه'],['Tuesday','سه‌شنبه'],['Wednesday','چهارشنبه'],['Thursday','پنج‌شنبه'],['Friday','جمعه']];
const nutCuisines=[['iranian','Iranian','ایرانی'],['middle-eastern','Middle Eastern','خاورمیانه‌ای'],['mediterranean','Mediterranean','مدیترانه‌ای'],['european','European','اروپایی'],['south-asian','South Asian','جنوب آسیا'],['east-asian','East / Southeast Asian','شرق و جنوب‌شرق آسیا'],['latin','Latin American','آمریکای لاتین'],['african','African','آفریقایی'],['international','Australian / International','استرالیایی / بین‌المللی']];
let nutWeekDay=null,nutPeriodId=null;
function nutritionEntitled(){return (db.testMembership?.extras||[]).includes(1)}
function nutritionPreview(){try{return new URLSearchParams(location.search).get('nutrition-preview')==='1'}catch{return false}}
function nutDayIndex(d){return (journeyDate(d).getUTCDay()+1)%7}
function nutShift(d,n){return roadmapISO(journeyAdd(journeyDate(d),n))}
function nutOption(id,key,quantity){
 const c=fitnessFoodCatalog[key];if(!c)return null;
 return {id,label:tr(c.en,c.fa),quantity,unit:c.unit,photoKey:key,nutrients:Object.fromEntries(Object.entries(c.nutrients).map(([k,v])=>[k,Math.round(v*quantity/100*100)/100]))};
}
function nutSampleDay(index,period){
 const slot=(id,a,q,b,r)=>({id,options:[nutOption(id+'-a',a,q),nutOption(id+'-b',b,r)]});
 const meal=(id,en,fa,slots)=>({id,label:tr(en,fa),slots});
 const swap=(index+period)%2;
 return {id:'weekly-demo-'+period+'-'+index,meals:[
 meal('breakfast','Breakfast','صبحانه',[slot('b1','egg',100,'yogurt',180),slot('b2','bread',60,'potato',150)]),
 meal('snack1','Morning snack','میان‌وعده اول',[slot('s1',swap?'banana':'apple',150,swap?'apple':'banana',120)]),
 meal('lunch','Lunch','ناهار',[slot('l1','chicken',150,'egg',150),slot('l2',swap?'brown-rice':'white-rice',160,swap?'white-rice':'brown-rice',160)]),
 meal('snack2','Afternoon snack','میان‌وعده دوم',[slot('s2','yogurt',170,'milk',220),slot('s3','almonds',25,'bread',35)]),
 meal('dinner','Dinner','شام',[slot('d1','chicken',120,'egg',100),slot('d2','potato',180,'brown-rice',150)]),
 meal('last','Evening snack','میان‌وعده پایانی',[slot('e1','milk',200,'yogurt',170)])]};
}
function nutSamplePeriods(){
 const now=todayISO(),start=db.nutritionPreviewStart||nutShift(now,-nutDayIndex(now));
 return [0,1].map(i=>({id:'demo-period-'+i,start:nutShift(start,i*42),end:nutShift(start,(i+1)*42-1),week:nutDays.map((_,j)=>nutSampleDay(j,i)),sample:true}));
}
function nutPeriods(preview=true){
 const rows=nutritionEntitled()?db.nutritionProgram?.periods:null;
 if(Array.isArray(rows)&&rows.length)return rows.filter(p=>journeyDate(p.start)&&journeyDate(p.end)&&p.end>=p.start&&Array.isArray(p.week)&&p.week.length===7).sort((a,b)=>a.start.localeCompare(b.start));
 return preview&&nutritionPreview()?nutSamplePeriods():[];
}
function nutNormalize(raw,id,sample=false){
 if(!raw||!Array.isArray(raw.meals))return null;
 const ids=new Set(),slotsSeen=new Set();const meals=raw.meals.slice(0,16).flatMap((m,i)=>{
 if(typeof m?.label!=='string')return [];
 const source=Array.isArray(m.slots)?m.slots:Array.isArray(m.foods)?m.foods.map(f=>({id:f.id,options:[f]})):[];
 const slots=source.slice(0,40).flatMap((s,j)=>{
  let sid=String(s.id||'slot-'+i+'-'+j);if(slotsSeen.has(sid))return [];
  const options=(Array.isArray(s.options)?s.options:[]).slice(0,2).flatMap(f=>{
   if(f?.catalogKey&&fitnessFoodCatalog[f.catalogKey]&&Number.isFinite(f.quantity)&&f.quantity>0)f=nutOption(f.id,f.catalogKey,f.quantity);
   if(typeof f?.id!=='string'||ids.has(f.id)||!f.label||!Number.isFinite(f.quantity)||f.quantity<=0||!['g','ml','portion','piece'].includes(f.unit))return [];
   ids.add(f.id);let nutrients={};for(const [k] of nutritionCore){let v=f.nutrients?.[k];if(Number.isFinite(v)&&v>=0)nutrients[k]=v;}
   return [{id:f.id,label:String(f.label).slice(0,120),quantity:f.quantity,unit:f.unit,photoKey:fitnessFoodCatalog[f.photoKey]?f.photoKey:null,nutrients}];
  });if(!options.length)return [];slotsSeen.add(sid);return [{id:sid,options}];
 });return slots.length?[{id:String(m.id||i),label:m.label,slots}]:[];
 });return meals.length?{id:String(id||raw.id),sample,meals}:null;
}
function nutritionPlanFor(date,preview=true){
 if(!journeyDate(date))return null;
 const old=db.daily[date]?.nutritionLog,raw=nutritionEntitled()?(db.nutritionProgram?.days?.[date]||(Array.isArray(old?.mealSnapshot)?{id:old.planId,meals:old.mealSnapshot}:null)):null;
 if(raw)return nutNormalize(raw,raw.id||date);
 const period=nutPeriods(preview).filter(p=>p.start<=date&&p.end>=date).at(-1);
 const day=period?.week[nutDayIndex(date)];
 return day?nutNormalize(day,period.id+'-'+nutDayIndex(date),!!period.sample):null;
}
function nutritionAssigned(date=todayISO()){return nutritionPlanFor(date,false)}
function nutritionSlots(plan){return plan?.meals?.flatMap(m=>m.slots)||[]}
function nutritionItems(plan){return nutritionSlots(plan).flatMap(s=>s.options)}
function nutritionTotals(plan,checked){
 const ids=new Set(checked||[]),slots=nutritionSlots(plan),selected=slots.map(s=>s.options.find(o=>ids.has(o.id))).filter(Boolean),all=slots.map(s=>s.options.find(o=>ids.has(o.id))||s.options[0]),values={},planned={};
 for(const [k] of nutritionCore){
 const sum=rows=>rows.every(x=>Object.hasOwn(x.nutrients,k))?Math.round(rows.reduce((n,x)=>n+x.nutrients[k],0)*10)/10:null;
 if(all.some(x=>Object.hasOwn(x.nutrients,k))){planned[k]=sum(all);values[k]=sum(selected);}
 }
 return {count:selected.length,total:slots.length,adherence:slots.length?Math.round(selected.length/slots.length*100):null,values,planned,selected};
}
function nutritionSaved(plan,date){return plan.sample?db.nutritionPreviewDaily?.[date]:db.daily[date]?.nutritionLog}
function nutritionChecked(plan,date){const s=nutritionSaved(plan,date);return s?.planId===plan.id&&Array.isArray(s.checked)?nutritionTotals(plan,s.checked).selected.map(o=>o.id):[]}
function nutFmt(value){return Number.isFinite(value)?new Intl.NumberFormat(tr('en-AU','fa-IR'),{maximumFractionDigits:1}).format(value):'—'}
function nutritionSummary(plan,checked,hasSaved=true){
 const t=tr,s=nutritionTotals(plan,checked),fmt=(v,u)=>v==null?'—':nutFmt(v)+' '+t(u,u==='g'?'گرم':u==='mg'?'میلی‌گرم':'کیلوکالری');
 return '<div class="nutrition-summary"><div class="nutrition-adherence"><strong>'+(hasSaved?trackFormat(s.adherence??0)+'%':'—')+'</strong><span>'+t('Nutrition plan adherence','درصد رعایت برنامهٔ غذایی')+' · '+(hasSaved?trackFormat(s.count)+' '+t('of','از')+' '+trackFormat(s.total)+' '+t('food choices consumed','خوراکی مصرف‌شده'):t('Not recorded yet','هنوز ثبت نشده'))+'</span></div><div class="nutrition-macro-grid">'+nutritionCore.filter(([k])=>Object.hasOwn(s.planned,k)).map(([k,en,fa,u])=>'<div><small>'+t(en,fa)+'</small><strong>'+fmt(hasSaved?s.values[k]:null,u)+'</strong><span>'+t('Plan','برنامه')+': '+fmt(s.planned[k],u)+'</span></div>').join('')+'</div></div>';
}
function nutPhoto(o){const m=fitnessFoodPhotos[o.photoKey];return m?'<img loading="lazy" src="'+esc(m.path)+'" alt="'+esc(o.label)+'">':'<span class="nut-no-photo" aria-hidden="true">·</span>'}
function nutQuantity(o){return nutFmt(o.quantity)+' '+tr(o.unit,o.unit==='g'?'گرم':o.unit==='ml'?'میلی‌لیتر':o.unit==='piece'?'عدد':'وعده')}
function nutMeals(plan,logging=false,checked=[]){
 let ids=new Set(checked);
 return plan.meals.map((m,i)=>(logging?'<details class="nut-meal-card nut-log-meal"><summary class="nut-meal-title"><small>'+trackFormat(i+1).padStart(2,'0')+'</small><b>'+esc(m.label)+'</b><span class="nut-meal-count">'+trackFormat(m.slots.filter(s=>s.options.some(o=>ids.has(o.id))).length)+' / '+trackFormat(m.slots.length)+'</span><span class="nut-chevron" aria-hidden="true">⌄</span></summary>':'<article class="nut-meal-card"><div class="nut-meal-title"><small>'+trackFormat(i+1).padStart(2,'0')+'</small><b>'+esc(m.label)+'</b></div>')+m.slots.map(s=>'<div class="nut-slot" data-slot="'+esc(s.id)+'">'+s.options.map((o,j)=>(j?'<span class="nut-or">'+tr('OR','یا')+'</span>':'')+'<'+(logging?'label':'div')+' class="nut-option">'+nutPhoto(o)+'<span class="nut-info"><b>'+esc(o.label)+'</b><span>'+nutQuantity(o)+'</span><small>'+(Number.isFinite(o.nutrients.protein)?nutFmt(o.nutrients.protein)+' '+tr('g protein','گرم پروتئین'):'')+'</small></span>'+(logging?'<input type="checkbox" aria-label="'+esc(o.label)+'" data-food-id="'+esc(o.id)+'" '+(ids.has(o.id)?'checked':'')+' onchange="nutritionToggle(this)">':'')+'</'+(logging?'label':'div')+'>').join('')+'</div>').join('')+(logging?'</details>':'</article>')).join('');
}
function nutPreferences(){
 const t=tr,preview=nutritionPreview()&&!nutritionEntitled(),p=(preview?db.nutritionPreviewPreferences:db.profile.nutritionPreferences)||{};
 return '<details class="track-card nut-preferences"><summary>'+t('Food preferences','ذائقه و ترجیحات غذایی')+'</summary><form onsubmit="event.preventDefault();nutSavePreferences(this)"><div class="nut-cuisines">'+nutCuisines.map(([k,en,fa])=>'<label><input type="checkbox" name="cuisine" value="'+k+'" '+((p.cuisines||[]).includes(k)?'checked':'')+'><span>'+t(en,fa)+'</span></label>').join('')+'</div><label>'+t('Allergies and foods to avoid','حساسیت‌ها و خوراکی‌های غیرمجاز')+'<textarea name="avoid" rows="2" maxlength="300">'+esc(p.avoid||'')+'</textarea></label><label>'+t('Foods you dislike','غذاهایی که نمی‌پسندید')+'<textarea name="dislike" rows="2" maxlength="300">'+esc(p.dislike||'')+'</textarea></label><button class="primary" type="submit">'+t('Save preferences','ذخیرهٔ ذائقه')+'</button><small id="nut-pref-saved" role="status"></small></form></details>';
}
function nutSavePreferences(form){const p={cuisines:[...form.querySelectorAll('[name=cuisine]:checked')].map(x=>x.value),avoid:form.elements.avoid.value.trim(),dislike:form.elements.dislike.value.trim()};if(nutritionPreview()&&!nutritionEntitled())db.nutritionPreviewPreferences=p;else if(nutritionEntitled())db.profile.nutritionPreferences=p;else return;if(save())document.getElementById('nut-pref-saved').textContent=tr('Saved','ذخیره شد')}
function nutSelectDay(i){nutWeekDay=i;const el=document.getElementById('nut-week-content');if(el)el.innerHTML=nutWeekContent(todayISO())}
function nutSelectPeriod(i){nutPeriodId=i;nutWeekDay=null;const el=document.getElementById('nut-week-content');if(el)el.innerHTML=nutWeekContent(todayISO())}
function nutWeekContent(d){
 const t=tr,periods=nutPeriods(),active=periods.filter(p=>p.start<=d&&p.end>=d).at(-1),p=periods.find(p=>p.id===nutPeriodId)||active||periods[0];
 if(!p){const plan=nutritionPlanFor(d);return plan?nutMeals(plan):'<article class="track-card">'+t('Your meal plan is not assigned yet','برنامهٔ غذایی هنوز تعیین نشده')+'</article>'}
 const day=nutWeekDay??nutDayIndex(d),raw=p.week[day],plan=nutNormalize(raw,p.id+'-'+day,!!p.sample);
 const days=Math.round((journeyDate(p.end)-journeyDate(p.start))/86400000)+1;
 return '<div class="nut-period"><div><small>'+t('Program period','دورهٔ برنامه')+'</small><b>'+trackDateLabel(p.start)+' – '+trackDateLabel(p.end)+'</b></div><span>'+trackFormat(days%7?days:days/7)+' '+(days%7?t('days','روز'):t('weeks','هفته'))+'</span></div>'+(periods.length>1?'<div class="nut-period-select">'+periods.map((x,i)=>'<button type="button" class="'+(x===p?'active':'')+'" onclick="nutSelectPeriod('+JSON.stringify(x.id).replaceAll('"','&quot;')+')">'+t('Period','دوره')+' '+trackFormat(i+1)+'</button>').join('')+'</div>':'')+'<div class="nut-week-tabs">'+nutDays.map(([en,fa],i)=>'<button type="button" aria-pressed="'+(i===day)+'" class="'+(i===day?'active':'')+'" onclick="nutSelectDay('+i+')">'+t(en,fa)+'</button>').join('')+'</div><h3 class="nut-day-heading">'+t(...nutDays[day])+' <small>'+t('Meals','وعده‌های غذایی')+'</small></h3>'+(plan?nutMeals(plan):'<article class="track-card">'+(raw?.free?t('Flexible day','روز آزاد'):t('No meals assigned','وعده‌ای تعیین نشده'))+'</article>');
}
function nutCredits(){return '<small class="nut-source"><a href="assets/food-v1/NOTICE.html" target="_blank" rel="noopener">'+tr('Food composition and photo sources','منابع ترکیبات غذایی و تصاویر')+'</a></small>'}
function nutritionPageContent(d=todayISO()){
 const t=tr,allowed=nutritionEntitled()||nutritionPreview(),plan=nutritionPlanFor(d);
 return '<section class="tracking nutrition-record nut-page" dir="'+t('ltr','rtl')+'"><div class="nut-heading"><h2>'+t('Daily nutrition','تغذیه روزانه')+'</h2>'+(allowed?'<button class="primary" type="button" onclick="openCheckin(todayISO(),\'nutrition\')">'+t('Daily record','ثبت روزانه')+'</button>':'')+'</div>'+(!allowed?'<article class="track-card">'+t('You do not have a nutrition plan.','شما برنامه تغذیه ندارید.')+'</article>':nutPreferences()+(plan&&nutritionSaved(plan,d)?nutritionSummary(plan,nutritionChecked(plan,d),true):'')+'<div id="nut-week-content">'+nutWeekContent(d)+'</div>'+nutCredits())+'</section>';
}
function nutritionCheckinPage(date){
 const t=tr,plan=nutritionPlanFor(date),base='<section class="tracking nutrition-record nut-page" dir="'+t('ltr','rtl')+'"><div class="track-top"><div><h2>'+t('Daily nutrition record','ثبت روزانهٔ تغذیه')+'</h2><small>'+trackDateLabel(date)+'</small></div>'+routineCheckDateInput(date)+'</div>';
 if(!plan){app.innerHTML=base+'<article class="track-card">'+t('No nutrition plan for this date','برای این تاریخ برنامهٔ تغذیه‌ای تعیین نشده')+'</article><button type="button" onclick="fitnessReturn(\'Nutrition\')">'+t('Back','بازگشت')+'</button></section>';return;}
 const checked=nutritionChecked(plan,date);
 app.innerHTML=base+'<div id="nutrition-live">'+nutritionSummary(plan,checked,!!nutritionSaved(plan,date))+'</div><form id="nutrition-form" onsubmit="event.preventDefault();nutritionSave(this,checkDate)">'+nutMeals(plan,true,checked)+'<div class="check-actions"><button class="primary" type="submit">'+t('Save meals','ذخیره ثبت روزانه')+'</button><button type="button" onclick="fitnessReturn(\'Nutrition\')">'+t('Back','بازگشت')+'</button></div></form>'+nutCredits()+'</section>';
}
function nutritionToggle(el){if(el.checked)for(const x of el.closest('.nut-slot').querySelectorAll('input[type=checkbox]'))if(x!==el)x.checked=false;nutritionLive(el.form)}
function nutritionLive(form){const plan=nutritionPlanFor(checkDate),out=document.getElementById('nutrition-live');if(plan&&out)out.innerHTML=nutritionSummary(plan,[...form.querySelectorAll('[data-food-id]:checked')].map(x=>x.dataset.foodId),true);for(const m of form.querySelectorAll('.nut-log-meal')){let label=m.querySelector('.nut-meal-count');if(label)label.textContent=trackFormat([...m.querySelectorAll('.nut-slot')].filter(s=>s.querySelector('input:checked')).length)+' / '+trackFormat(m.querySelectorAll('.nut-slot').length)}}
function nutritionSave(form,date){
 const plan=nutritionPlanFor(date);if(!plan||!checkValidDate(date)||!form.reportValidity())return;
 const stats=nutritionTotals(plan,[...form.querySelectorAll('[data-food-id]:checked')].map(x=>x.dataset.foodId)),record={planId:plan.id,checked:stats.selected.map(x=>x.id),adherence:stats.adherence,consumed:stats.values,planned:stats.planned,mealSnapshot:plan.meals,loggedAt:new Date().toISOString()};
 if(plan.sample){db.nutritionPreviewStart=db.nutritionPreviewStart||nutShift(todayISO(),-nutDayIndex(todayISO()));db.nutritionPreviewDaily={...(db.nutritionPreviewDaily||{}),[date]:record};}
 else{const row=db.daily[date]||{};db.daily[date]={...row,nutritionLog:record};}
 if(save())fitnessReturn('Nutrition');
}

function checkMealPlan(){return nutritionAssigned()?.meals?.map(m=>m.label)||[];}
function checkMeals(date){return nutritionPlanFor(date)?.meals?.map(m=>({label:m.label,value:null}))||[]}
function checkMealAverage(row){const n=row?.nutritionLog?.adherence;return Number.isFinite(n)&&n>=0&&n<=100?n:null}
function checkQuality(v){return ({1:tr('Poor','ضعیف'),2:tr('Fair','متوسط'),3:tr('Good','خوب'),4:tr('Great','عالی')})[v]||'—'}
function checkNumeric(key,en,fa,unit,step,max,row){
 return '<label><span>'+tr(en,fa)+'</span><span class="track-input"><input type="number" id="check-'+key+'" name="'+key+'" inputmode="decimal" min="0" max="'+max+'" step="any" value="'+esc(row[key])+'" placeholder="—"><small>'+unit+'</small></span></label>';
}
function checkAdjust(el){
 const row=el.closest('.check-meal'),range=row.querySelector('input[type=range]'),toggle=row.querySelector('input[type=checkbox]');
 range.disabled=!toggle.checked;row.querySelector('output').textContent=toggle.checked?trackFormat(Number(range.value))+'%':'—';
}
function nutPendingPostWorkout(d){const t=tr,row=db.daily[d]||{},links=[];if(dashNum(row.water)===null)links.push([t('Daily water','آب روزانه'),"openWaterLog(checkDate)"]);if(nutritionAssigned(d)&&!row.nutritionLog)links.push([t('Daily nutrition','تغذیه روزانه'),"openCheckin(checkDate,'nutrition')"]);if(goalMeasurementsNeeded(d))links.push([t('Measurements & sizes','اندازه‌ها و سایزها'),"openGoalCheckin(checkDate)"]);if(goalValues().includes('Mobility')&&d>=mobilityDue(d)&&!mobilityDates(d).includes(d))links.push([t('Mobility review','ارزیابی انعطاف'),"openGoalCheckin(checkDate)"]);return links.length?'<article class="track-card"><h3>'+t('Pending entries','ثبت‌های باقی‌مانده')+'</h3><small>'+t('For better progress assessment, complete the required records at their scheduled times.','برای نتیجه‌گیری بهتر، ثبت این موارد در موعد مشخص الزامی است.')+'</small><div class="check-actions">'+links.map(([label,action])=>'<button type="button" onclick="'+action+'">'+label+'</button>').join('')+'</div></article>':'';}
function mobilityCheckinPage(date){
 const t=tr,row=db.daily[date]||{};
 app.innerHTML='<section class="tracking checkin" dir="'+t('ltr','rtl')+'"><div class="track-top"><div><h2>'+t('Mobility range','دامنهٔ حرکتی')+'</h2><small>'+trackDateLabel(date)+'</small></div>'+routineCheckDateInput(date)+'</div><form onsubmit="event.preventDefault();mobilityOnlySave(this,checkDate)">'+mobilitySection(row,date,true)+'<div class="check-actions"><button type="submit" class="primary">'+t('Save','ذخیره')+'</button><button type="button" onclick="fitnessReturn(\'TrackingHub\')">'+t('Back','بازگشت')+'</button></div></form></section>';
}
function mobilityOnlySave(form,date){
 if(!checkValidDate(date)||date!==todayISO())return;const row={...(db.daily[date]||{})};if(date<mobilityDue(date)&&!mobilityHasEntry(row.goalCheck))return;mobilitySubmit(form,row,date,true);db.daily[date]=row;if(save())fitnessReturn('TrackingHub');
}
function checkinPage(){
 if(!checkValidDate(checkDate))checkDate=checkPending()[0]||todayISO();
 const mode=routineModes.includes(routineMode)?routineMode:'workout',d=checkDate,row=db.daily[d]||{},t=tr,meals=checkMeals(d);if(mode==='water'){openWaterLog(d);return}if(mode==='nutrition'){nutritionCheckinPage(d);return}if(mode==='workout'){workoutReportPage(d);return}if(mode==='mobility'){mobilityCheckinPage(d);return}
 const glasses=t('glasses','لیوان'),dir=t('ltr','rtl'),logged=db.logs.some(x=>x.date===d&&wpSessionPerformed(x));
 const workout=mode==='workout'||mode==='all',dailyWater=mode==='water'||mode==='all',nutrition=false,recovery=mode==='recovery'||mode==='all';
 const title={goals:t('Goals · daily record','هدف‌ها · ثبت روزانه'),workout:t('Post-workout check-in','ثبت بعد از تمرین'),water:t('Daily water','مصرف آب روزانه'),nutrition:t('Meal plan adherence','رعایت برنامهٔ غذایی'),recovery:t('Sleep and rest','خواب و استراحت'),all:t('Daily check-in','ثبت روزانه')}[mode];
 const mealFields='';
 const workoutWater=workout?'<article class="track-card"><h3>'+t('Daily water','آب روزانه')+'</h3><small>'+t('Record water once, including before and during your session, in the Daily Water log.','آب قبل و حین تمرین و مجموع روز را فقط در ثبت آب روزانه وارد کن.')+'</small><button type="button" onclick="openWaterLog(checkDate)">'+t('Open daily water','ثبت آب روزانه')+'</button></article>':'';
 const total='';
 const shared=mode==='goals'?goalCommonFields(row,d):'';
 const sleep=recovery?'<article class="track-card"><h3>'+t('Sleep and rest','خواب و استراحت')+'</h3><small>'+t('Record last night’s sleep and today’s rest separately.','خواب دیشب و استراحت امروز رو جدا ثبت کن.')+'</small><div class="track-fields">'+checkNumeric('sleep','Hours slept','مدت خواب دیشب',t('hours','ساعت'),'.25',24,row)+routineQualityField('sleepQuality','Sleep quality','کیفیت خواب',row)+checkNumeric('restHours','Time spent resting','مدت استراحت امروز',t('hours','ساعت'),'.25',24,row)+routineQualityField('restQuality','Rest quality','کیفیت استراحت',row)+'</div></article>':'';
 app.innerHTML='<section class="tracking checkin" dir="'+dir+'"><div class="track-top"><div><small>'+trackDateLabel(d)+'</small><h2>'+title+'</h2><small>'+(mode==='goals'?'':logged&&workout?t('Workout saved. All fields are optional.','جلسه ثبت شد. همهٔ فیلدها اختیاری‌ان.'):t('Fill only what you know.','فقط چیزهایی رو که می‌دونی پر کن.'))+'</small></div>'+routineCheckDateInput(d)+'</div>'+'<form onsubmit="event.preventDefault();checkSubmit(this)">'+(workout?nutPendingPostWorkout(d):'')+workoutWater+shared+total+(nutrition?'<article class="track-card"><h3>'+t('Meal plan adherence','رعایت برنامهٔ غذایی')+'</h3>'+mealFields+'</article>':'')+sleep+'<div class="check-actions"><button type="submit" class="primary">'+t('Save check-in','ذخیرهٔ ثبت')+'</button><button type="button" onclick="fitnessReturn(routineMode===\'workout\'?\'Workout\':\'Dashboard\')">'+t('Later','بعداً')+'</button></div></form>'+(workout?routineMeasurePrompt():'')+'</section>';
}
function checkSubmit(form){
 if(!form.reportValidity()||!checkValidDate(checkDate))return;
 const d=checkDate,row={...(db.daily[d]||{})},mode=routineMode;
 if(mode==='goals'&&!goalCommonSubmit(form,row,d))return;
 let workoutData=false;
 for(const k of ['waterBefore','waterDuring','water','sleep','sleepQuality','restHours','restQuality']){
  const field=form.elements[k];if(!field)continue;
  const n=dashNum(field.value);
  if(n!==null){row[k]=n;if(k==='waterBefore'||k==='waterDuring')workoutData=true}else if(Object.hasOwn(row,k))row[k]='';
 }
 
 if(mode==='workout'||mode==='all'){
  if(db.logs.some(x=>x.date===d&&wpSessionPerformed(x)))row.checkinStatus='done';
 }
 db.daily[d]=row;if(!save())return;
 trackState.date=d;trackSnapshot();
 fitnessReturn(mode==='workout'?'Workout':'Dashboard');
}
