/* Daily self-reports, separate from training records and measured nutrition. */
let checkDate='';
try{checkDate=sessionStorage.getItem('fitnessCheckDate')||''}catch{}
function checkValidDate(d){return !!journeyDate(d)&&d<=todayISO()}
function checkPending(){return Object.keys(db.daily).filter(d=>checkValidDate(d)&&db.daily[d]?.checkinStatus==='pending'&&db.logs.some(l=>l.date===d&&wpSessionPerformed(l))).sort().reverse()}
function finishLoggedWorkout(){
 if(!session||session.stage<4)return;
 if(session.previewOnly){finishWorkoutSandbox();return;}
 const date=checkValidDate(session.date)?session.date:todayISO();
 const performed=wpSessionPerformed(session);
 db.logs.push(session);session=null;if(typeof resetDailyLocationAfterFinish==='function')resetDailyLocationAfterFinish(date);
 if(!performed){save();go('Workout');window.scrollTo(0,0);return;}
 const row=db.daily[date]||(db.daily[date]={});
 if(row.checkinStatus!=='done')row.checkinStatus='pending';
 save();openCheckin(date,'workout');
}
function openCheckin(date,mode='workout'){
 if(mode==='water'){openWaterLog(date);return}const origin=fitnessView();
 routineMode=routineModes.includes(mode)?mode:'workout';
 checkDate=checkValidDate(date)?date:todayISO();
 try{sessionStorage.setItem('fitnessCheckDate',checkDate);sessionStorage.setItem('tanfitRoutineMode',routineMode)}catch{}
 go('CheckIn',origin);window.scrollTo(0,0);
}
function checkReminder(){
 const pending=checkPending();if(!pending.length)return '';
 return '<aside class="track-entry check-reminder" dir="'+tr('ltr','rtl')+'"><div><b>'+tr('Post-workout check-in','ثبت بعد از تمرین')+'</b><small>'+tr('Still to log: ','هنوز ثبت نشده: ')+trackFormat(pending.length)+' '+tr('days','روز')+'</small></div><button type="button" onclick="openCheckin(\''+pending[0]+'\')">'+tr('Open check-in','تکمیل ثبت')+'</button></aside>';
}

/* Date-specific food plans: food portion weight is independent from nutrient weight. */
const nutritionCore=[['protein','Protein','پروتئین','g'],['carbs','Carbohydrates','کربوهیدرات','g'],['fat','Fat','چربی','g'],['calories','Energy','انرژی','kcal'],['fiber','Fibre','فیبر','g'],['leucine','Leucine','لوسین','g'],['vitaminC','Vitamin C','ویتامین C','mg'],['iron','Iron','آهن','mg']];
function nutritionEntitled(){return (db.testMembership?.extras||[]).includes(1)}
function nutritionPreview(){try{return new URLSearchParams(location.search).get('nutrition-preview')==='1'}catch{return false}}
function nutritionSample(){
 // Explicitly fictional test fixture, not dietary recommendations or measured food data.
 const item=(id,en,fa,qty,protein,carbs,fat,calories)=>({id,label:tr(en,fa),quantity:qty,unit:'g',nutrients:{protein,carbs,fat,calories}});
 const meal=(id,en,fa,foods)=>({id,label:tr(en,fa),foods});
 return {id:'demo-six-meals-v1',sample:true,meals:[
 meal('breakfast','Breakfast','صبحانه',[item('egg','Egg','تخم‌مرغ',150,18,1,15,211),item('bread','Bread','نان',60,6,30,2,162)]),
 meal('morning','Morning snack','میان‌وعده صبح',[item('yogurt','Yogurt','ماست',170,10,12,4,124)]),
 meal('lunch','Lunch','ناهار',[item('chicken','Chicken','مرغ',150,40,0,5,205),item('rice','Rice','برنج پخته',160,4,45,1,205),item('veg','Vegetables','سبزیجات',100,2,8,0,40)]),
 meal('afternoon','Afternoon snack','میان‌وعده عصر',[item('apple','Apple','سیب',150,0,20,0,80)]),
 meal('dinner','Dinner','شام',[item('fish','Fish','ماهی',150,31,0,9,205),item('potato','Potato','سیب‌زمینی',150,3,27,0,120)]),
 meal('evening','Last meal','وعدهٔ پایانی',[item('milk','Milk','شیر',200,7,10,5,113)])]};
}
function nutritionPlanFor(date,preview=true){
 if(!journeyDate(date))return null;
 const old=db.daily[date]?.nutritionLog;const raw=nutritionEntitled()?(db.nutritionProgram?.days?.[date]||(Array.isArray(old?.mealSnapshot)?{id:old.planId,meals:old.mealSnapshot}:null)):null;
 if(!raw){return preview&&nutritionPreview()?nutritionSample():null}
 if(!Array.isArray(raw.meals))return null;
 const seen=new Set(),meals=raw.meals.slice(0,16).flatMap((m,i)=>{
  if(typeof m?.label!=='string'||!Array.isArray(m.foods))return [];
  const foods=m.foods.slice(0,40).flatMap((food,j)=>{
   const id=typeof food?.id==='string'&&food.id.length<=120?food.id:null;
   if(!id||seen.has(id)||typeof food.label!=='string'||!food.label.trim()||!Number.isFinite(food.quantity)||food.quantity<=0||!['g','ml','portion','piece'].includes(food.unit))return [];
   seen.add(id);const values={};for(const [k] of nutritionCore){const n=food.nutrients?.[k];if(typeof n==='number'&&Number.isFinite(n)&&n>=0)values[k]=n;}
   return [{id,label:food.label.trim().slice(0,120),quantity:food.quantity,unit:food.unit,nutrients:values}];
  });return foods.length?[{id:String(m.id||i),label:m.label.trim().slice(0,80),foods}]:[];
 });
 return meals.length?{id:String(raw.id||db.nutritionProgram.id||date),sample:false,meals}:null;
}
function nutritionAssigned(date=todayISO()){return nutritionPlanFor(date,false)}
function nutritionItems(plan){return plan?.meals?.flatMap(m=>m.foods)||[]}
function nutritionTotals(plan,checked){
 const all=nutritionItems(plan),ids=new Set(checked||[]),selected=all.filter(x=>ids.has(x.id)),values={},planned={};
 for(const [k] of nutritionCore){
  // Missing data never becomes zero for a consumed or planned food.
  const sum=rows=>rows.every(x=>Object.hasOwn(x.nutrients,k))?Math.round(rows.reduce((n,x)=>n+x.nutrients[k],0)*10)/10:null;
  if(all.some(x=>Object.hasOwn(x.nutrients,k))){planned[k]=sum(all);values[k]=sum(selected);}
 }
 return {count:selected.length,total:all.length,adherence:all.length?Math.round(selected.length/all.length*100):null,values,planned};
}
function nutritionSaved(plan,date){
 return plan.sample?db.nutritionPreviewDaily?.[date]:db.daily[date]?.nutritionLog;
}
function nutritionChecked(plan,date){
 const saved=nutritionSaved(plan,date);return saved?.planId===plan.id&&Array.isArray(saved.checked)?saved.checked.filter(id=>nutritionItems(plan).some(x=>x.id===id)):[];
}
function nutritionSummary(plan,checked,hasSaved=true){
 const t=tr,stats=nutritionTotals(plan,checked),fmt=(v,u)=>v===null||v===undefined?'—':trackFormat(v)+' '+t(u,u==='g'?'گرم':u==='mg'?'میلی‌گرم':'کیلوکالری');
 return '<div class="nutrition-summary"><div class="nutrition-adherence"><strong>'+(hasSaved?trackFormat(stats.adherence??0)+'%':'—')+'</strong><span>'+t('Planned items logged','اقلام برنامه ثبت‌شده')+' · '+(hasSaved?trackFormat(stats.count)+' / '+trackFormat(stats.total):t('Not recorded yet','هنوز ثبت نشده'))+'</span></div><div class="nutrition-macro-grid">'+nutritionCore.filter(([k])=>Object.hasOwn(stats.planned,k)).map(([k,en,fa,u])=>'<div><small>'+t(en,fa)+'</small><strong>'+fmt(hasSaved?stats.values[k]:null,u)+'</strong><span>'+t('Plan','برنامه')+': '+fmt(stats.planned[k],u)+'</span></div>').join('')+'</div></div>';
}
function nutritionPageContent(date=todayISO()){
 const t=tr,plan=nutritionPlanFor(date),paid=nutritionEntitled();
 return '<section class="tracking nutrition-record" dir="'+t('ltr','rtl')+'"><h2>'+t('Daily nutrition','تغذیه روزانه')+'</h2><small>'+trackDateLabel(date)+'</small>'+
 (!plan?'<article class="track-card"><h3>'+(paid?t('Your meal plan is not assigned yet','برنامهٔ غذایی هنوز تعیین نشده'):t('Nutrition plan subscription','اشتراک برنامهٔ تغذیه'))+'</h3><p>'+(paid?t('Your daily meals will appear here after the program is assigned.','پس از تعیین برنامه، وعده‌های هر روز اینجا نمایش داده می‌شود.'):t('Daily meal tracking is available with the nutrition plan.','ثبت وعده‌های غذایی مخصوص دارندگان برنامهٔ تغذیه است.'))+'</p></article>':
 (plan.sample?'<div class="nutrition-demo">'+t('Software test only — fictional nutrient values; not a meal recommendation.','فقط نمونهٔ آزمایشی نرم‌افزار؛ اعداد فرضی‌اند و توصیهٔ غذایی نیستند.')+'</div>':'')+nutritionSummary(plan,nutritionChecked(plan,date),!!nutritionSaved(plan,date))+'<div class="check-actions"><button class="primary" type="button" onclick="openCheckin(todayISO(),\'nutrition\')">'+t('Open today’s meals','ثبت وعده‌های امروز')+'</button></div>')+'</section>';
}
function nutritionCheckinPage(date){
 const t=tr,plan=nutritionPlanFor(date);
 if(!plan){app.innerHTML='<section class="tracking"><div class="track-top"><h2>'+t('Daily nutrition','تغذیه روزانه')+'</h2><button type="button" onclick="fitnessReturn(\'Nutrition\')">'+t('Back','بازگشت')+'</button></div><article class="track-card">'+t('No nutrition plan is assigned for this date.','برای این تاریخ برنامهٔ تغذیه‌ای تعیین نشده.')+'</article>'+routineCheckDateInput(date)+'</section>';return;}
 const selected=new Set(nutritionChecked(plan,date));
 app.innerHTML='<section class="tracking nutrition-record" dir="'+t('ltr','rtl')+'"><div class="track-top"><div><h2>'+t('Daily meal plan','وعده‌های غذایی روزانه')+'</h2><small>'+trackDateLabel(date)+'</small></div>'+routineCheckDateInput(date)+'</div>'+
 (plan.sample?'<div class="nutrition-demo">'+t('Test example only; this is not your diet program.','نمونهٔ تست؛ برنامهٔ غذایی اختصاصی شما نیست.')+'</div>':'')+
 '<p class="nutrition-instruction">'+t('Tick each food if you consumed the specified portion. Totals are calculated automatically.','کنار خوراکی‌ای که به مقدار تعیین‌شده مصرف کردی تیک بزن. جمع مواد غذایی خودکار محاسبه می‌شود.')+'</p><div id="nutrition-live">'+nutritionSummary(plan,[...selected],!!nutritionSaved(plan,date))+'</div><form id="nutrition-form" onsubmit="event.preventDefault();nutritionSave(this,checkDate)">'+
 plan.meals.map((m,i)=>'<details class="track-card nutrition-meal" '+(i===0?'open':'')+'><summary><b>'+esc(m.label)+'</b><small>'+trackFormat(m.foods.filter(x=>selected.has(x.id)).length)+' / '+trackFormat(m.foods.length)+'</small></summary>'+m.foods.map(x=>'<label class="nutrition-food"><input type="checkbox" data-food-id="'+esc(x.id)+'" '+(selected.has(x.id)?'checked':'')+' onchange="nutritionLive(this.form)"><span><b>'+esc(x.label)+'</b><small>'+trackFormat(x.quantity)+' '+t(x.unit,x.unit==='g'?'گرم':x.unit==='ml'?'میلی‌لیتر':x.unit==='piece'?'عدد':'وعده')+'</small></span></label>').join('')+'</details>').join('')+
 '<div class="check-actions"><button type="submit" class="primary">'+t('Save meals','ذخیرهٔ وعده‌ها')+'</button><button type="button" onclick="fitnessReturn(\'Nutrition\')">'+t('Back','بازگشت')+'</button></div></form></section>';
}
function nutritionLive(form){const plan=nutritionPlanFor(checkDate);if(!plan)return;const ids=[...form.querySelectorAll('[data-food-id]:checked')].map(x=>x.dataset.foodId),out=document.getElementById('nutrition-live');if(out)out.innerHTML=nutritionSummary(plan,ids,true);
 for(const m of form.querySelectorAll('.nutrition-meal')){const v=m.querySelector('summary small');if(v)v.textContent=trackFormat(m.querySelectorAll('[data-food-id]:checked').length)+' / '+trackFormat(m.querySelectorAll('[data-food-id]').length);}}
function nutritionSave(form,date){
 const plan=nutritionPlanFor(date);if(!plan||!checkValidDate(date)||!form.reportValidity())return;
 const checked=[...form.querySelectorAll('[data-food-id]:checked')].map(x=>x.dataset.foodId).filter(id=>nutritionItems(plan).some(x=>x.id===id)),stats=nutritionTotals(plan,checked);
 const record={planId:plan.id,checked,adherence:stats.adherence,consumed:stats.values,planned:stats.planned,mealSnapshot:plan.meals,loggedAt:new Date().toISOString()};
 if(plan.sample){db.nutritionPreviewDaily={...(db.nutritionPreviewDaily||{}),[date]:record};}
 else{const row={...(db.daily[date]||{})};row.nutritionLog=record;db.daily[date]=row;}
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
function checkinPage(){
 if(!checkValidDate(checkDate))checkDate=checkPending()[0]||todayISO();
 const mode=routineModes.includes(routineMode)?routineMode:'workout',d=checkDate,row=db.daily[d]||{},t=tr,meals=checkMeals(d);if(mode==='water'){openWaterLog(d);return}if(mode==='nutrition'){nutritionCheckinPage(d);return}
 const glasses=t('glasses','لیوان'),dir=t('ltr','rtl'),logged=db.logs.some(x=>x.date===d&&wpSessionPerformed(x));
 const workout=mode==='workout'||mode==='all',dailyWater=mode==='water'||mode==='all',nutrition=false,recovery=mode==='recovery'||mode==='all';
 const title={goals:t('Goals · daily record','هدف‌ها · ثبت روزانه'),workout:t('Post-workout check-in','ثبت بعد از تمرین'),water:t('Daily water','مصرف آب روزانه'),nutrition:t('Meal plan adherence','رعایت برنامهٔ غذایی'),recovery:t('Sleep and rest','خواب و استراحت'),all:t('Daily check-in','ثبت روزانه')}[mode];
 const mealFields='';
 const workoutWater=workout?'<article class="track-card"><h3>'+t('Daily water','آب روزانه')+'</h3><small>'+t('Record water once, including before and during your session, in the Daily Water log.','آب قبل و حین تمرین و مجموع روز را فقط در ثبت آب روزانه وارد کن.')+'</small><button type="button" onclick="openWaterLog(checkDate)">'+t('Open daily water','ثبت آب روزانه')+'</button></article>':'';
 const total='';
 const shared=mode==='goals'?goalCommonFields(row,d):'';
 const sleep=recovery?'<article class="track-card"><h3>'+t('Sleep and rest','خواب و استراحت')+'</h3><small>'+t('Record last night’s sleep and today’s rest separately.','خواب دیشب و استراحت امروز رو جدا ثبت کن.')+'</small><div class="track-fields">'+checkNumeric('sleep','Hours slept','مدت خواب دیشب',t('hours','ساعت'),'.25',24,row)+routineQualityField('sleepQuality','Sleep quality','کیفیت خواب',row)+checkNumeric('restHours','Time spent resting','مدت استراحت امروز',t('hours','ساعت'),'.25',24,row)+routineQualityField('restQuality','Rest quality','کیفیت استراحت',row)+'</div></article>':'';
 app.innerHTML='<section class="tracking checkin" dir="'+dir+'"><div class="track-top"><div><small>'+trackDateLabel(d)+'</small><h2>'+title+'</h2><small>'+(mode==='goals'?'':logged&&workout?t('Workout saved. All fields are optional.','جلسه ثبت شد. همهٔ فیلدها اختیاری‌ان.'):t('Fill only what you know.','فقط چیزهایی رو که می‌دونی پر کن.'))+'</small></div>'+routineCheckDateInput(d)+'</div>'+'<form onsubmit="event.preventDefault();checkSubmit(this)">'+workoutWater+shared+total+(nutrition?'<article class="track-card"><h3>'+t('Meal plan adherence','رعایت برنامهٔ غذایی')+'</h3>'+mealFields+'</article>':'')+sleep+'<div class="check-actions"><button type="submit" class="primary">'+t('Save check-in','ذخیرهٔ ثبت')+'</button><button type="button" onclick="fitnessReturn(routineMode===\'workout\'?\'Workout\':\'Dashboard\')">'+t('Later','بعداً')+'</button></div></form>'+(workout?routineMeasurePrompt():'')+'</section>';
}
function checkSubmit(form){
 if(!form.reportValidity()||!checkValidDate(checkDate))return;
 const d=checkDate,row={...(db.daily[d]||{})},mode=routineMode;
 if(mode==='goals')goalCommonSubmit(form,row,d);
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
