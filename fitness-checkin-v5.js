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
 routineMode=routineModes.includes(mode)?mode:'workout';
 checkDate=checkValidDate(date)?date:todayISO();
 try{sessionStorage.setItem('fitnessCheckDate',checkDate);sessionStorage.setItem('tanfitRoutineMode',routineMode)}catch{}
 go('CheckIn');window.scrollTo(0,0);
}
function checkReminder(){
 const pending=checkPending();if(!pending.length)return '';
 return '<aside class="track-entry check-reminder" dir="'+tr('ltr','rtl')+'"><div><b>'+tr('Post-workout check-in','ثبت بعد از تمرین')+'</b><small>'+tr('Still to log: ','هنوز ثبت نشده: ')+trackFormat(pending.length)+' '+tr('days','روز')+'</small></div><button type="button" onclick="openCheckin(\''+pending[0]+'\')">'+tr('Open check-in','تکمیل ثبت')+'</button></aside>';
}
function checkMealPlan(){
 return Array.isArray(db.profile.checkMealPlan)?db.profile.checkMealPlan.filter(x=>typeof x==='string'&&x.trim()).slice(0,8):[];
}
function checkMealSetup(){
 return '<details class="check-meal-setup" dir="'+tr('ltr','rtl')+'"><summary>'+tr('Meal plan for check-ins','وعده‌های برنامه برای ثبت روزانه')+'</summary><form onsubmit="event.preventDefault();checkSaveMeals(this)"><p>'+tr('If you already have a meal plan, enter its meal names, one per line. This does not create a meal plan.','اگر برنامهٔ غذایی داری، اسم هر وعدهٔ برنامه رو در یک خط بنویس. این بخش رژیم نمی‌سازه.')+'</p><label>'+tr('Meal names','اسم وعده‌ها')+'<textarea name="meals" rows="5" maxlength="480">'+esc(checkMealPlan().join('\n'))+'</textarea></label><button type="submit">'+tr('Save meal names','ذخیرهٔ وعده‌ها')+'</button><small id="check-meals-saved" role="status"></small></form></details>';
}
function checkSaveMeals(form){
 db.profile.checkMealPlan=[...new Set(form.elements.meals.value.split(/\r?\n/).map(x=>x.trim().slice(0,50)).filter(Boolean))].slice(0,8);
 save();nutritionPage();const out=document.getElementById('check-meals-saved');out.closest('details').open=true;out.textContent=tr('Saved','ذخیره شد');
}
function checkMeals(d){
 const stored=db.daily[d]?.mealCheck;
 return Array.isArray(stored)&&stored.length?stored.filter(x=>typeof x?.label==='string').slice(0,8):checkMealPlan().map(label=>({label,value:null}));
}
function checkMealAverage(d){
 const vals=Array.isArray(d?.mealCheck)?d.mealCheck.map(m=>dashNum(m?.value)).filter(n=>n!==null&&n>=0&&n<=100):[];
 return vals.length?Math.round(vals.reduce((a,b)=>a+b,0)/vals.length):null;
}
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
 const mode=routineModes.includes(routineMode)?routineMode:'workout',d=checkDate,row=db.daily[d]||{},t=tr,meals=checkMeals(d);
 const glasses=t('glasses','لیوان'),dir=t('ltr','rtl'),logged=db.logs.some(x=>x.date===d&&wpSessionPerformed(x));
 const workout=mode==='workout'||mode==='all',dailyWater=mode==='water'||mode==='all',nutrition=mode==='nutrition'||mode==='all',recovery=mode==='recovery'||mode==='all';
 const title={workout:t('Post-workout check-in','ثبت بعد از تمرین'),water:t('Daily water','مصرف آب روزانه'),nutrition:t('Meal plan adherence','رعایت برنامهٔ غذایی'),recovery:t('Sleep and rest','خواب و استراحت'),all:t('Daily check-in','ثبت روزانه')}[mode];
 const mealFields=meals.length?'<p>'+t('Log only the meals you can report. This is adherence, not calories or nutrients.','فقط وعده‌هایی رو که یادت هست وارد کن. این درصد رعایته، نه کالری یا مواد غذایی مصرف‌شده.')+'</p>'+meals.map((m,i)=>{
  const measured=dashNum(m.value),key='check-meal-'+i;
  return '<div class="check-meal"><label class="check-toggle"><input type="checkbox" name="use'+i+'" '+(measured!==null?'checked':'')+' onchange="checkAdjust(this)">'+esc(m.label)+'</label><input type="range" min="0" max="100" step="1" name="meal'+i+'" id="'+key+'" aria-label="'+esc(m.label)+'" value="'+(measured??50)+'" '+(measured===null?'disabled':'')+' oninput="checkAdjust(this)"><output for="'+key+'">'+(measured!==null?trackFormat(measured)+'%':'—')+'</output></div>';
 }).join(''):'<p>'+t('No meal plan is connected. You can enter your own meal names in Nutrition.','برنامهٔ غذایی وصل نیست. می‌تونی اسم وعده‌های برنامهٔ خودت رو در تغذیه وارد کنی.')+'</p><button type="button" onclick="go(\'Nutrition\');document.querySelector(\'.check-meal-setup\').open=true">'+t('Set meal names','تنظیم وعده‌ها')+'</button>';
 const workoutWater=workout?'<article class="track-card"><h3>'+t('Water around your workout','آب قبل و حین تمرین')+'</h3><div class="track-fields">'+checkNumeric('waterBefore','From waking to workout','از صبح تا شروع تمرین',glasses,'.5',100,row)+checkNumeric('waterDuring','During workout','حین تمرین',glasses,'.5',100,row)+'</div></article>':'';
 const total=dailyWater?'<article class="track-card"><div class="track-fields">'+checkNumeric('water','Full-day total','مجموع آب روز',glasses,'.5',100,row)+'</div><small>'+t('Include workout water in the full-day total.','آب حین تمرین هم جزو مجموع آب روزه.')+'</small></article>':'';
 const sleep=recovery?'<article class="track-card"><h3>'+t('Sleep and rest','خواب و استراحت')+'</h3><small>'+t('Record last night’s sleep and today’s rest separately.','خواب دیشب و استراحت امروز رو جدا ثبت کن.')+'</small><div class="track-fields">'+checkNumeric('sleep','Hours slept','مدت خواب دیشب',t('hours','ساعت'),'.25',24,row)+routineQualityField('sleepQuality','Sleep quality','کیفیت خواب',row)+checkNumeric('restHours','Time spent resting','مدت استراحت امروز',t('hours','ساعت'),'.25',24,row)+routineQualityField('restQuality','Rest quality','کیفیت استراحت',row)+'</div></article>':'';
 app.innerHTML='<section class="tracking checkin" dir="'+dir+'"><div class="track-top"><div><small>'+trackDateLabel(d)+'</small><h2>'+title+'</h2><small>'+(logged&&workout?t('Workout saved. All fields are optional.','جلسه ثبت شد. همهٔ فیلدها اختیاری‌ان.'):t('Fill only what you know.','فقط چیزهایی رو که می‌دونی پر کن.'))+'</small></div>'+routineCheckDateInput(d)+'</div><form onsubmit="event.preventDefault();checkSubmit(this)">'+workoutWater+(workout?goalCheckFields(row):'')+total+(nutrition?'<article class="track-card"><h3>'+t('Meal plan adherence','رعایت برنامهٔ غذایی')+'</h3>'+mealFields+'</article>':'')+sleep+'<div class="check-actions"><button type="submit" class="primary">'+t('Save check-in','ذخیرهٔ ثبت')+'</button><button type="button" onclick="go(routineMode===\'workout\'?\'Workout\':\'Dashboard\');window.scrollTo(0,0)">'+t('Later','بعداً')+'</button></div></form>'+(workout?routineMeasurePrompt():'')+'</section>';
}
function checkSubmit(form){
 if(!form.reportValidity()||!checkValidDate(checkDate))return;
 const d=checkDate,row={...(db.daily[d]||{})},mode=routineMode;
 let workoutData=false;
 for(const k of ['waterBefore','waterDuring','water','sleep','sleepQuality','restHours','restQuality']){
  const field=form.elements[k];if(!field)continue;
  const n=dashNum(field.value);
  if(n!==null){row[k]=n;if(k==='waterBefore'||k==='waterDuring')workoutData=true}else if(Object.hasOwn(row,k))row[k]='';
 }
 if(form.elements.use0){
  const meals=checkMeals(d).map(({label},i)=>({label,value:form.elements['use'+i]?.checked?Number(form.elements['meal'+i].value):null}));
  if(meals.some(m=>m.value!==null))row.mealCheck=meals;else delete row.mealCheck;
 }
 if(mode==='workout'||mode==='all'){
  workoutData=goalReadCheck(form,row)||workoutData;
  if(workoutData)row.checkinStatus='done';else if(db.logs.some(x=>x.date===d&&wpSessionPerformed(x)))row.checkinStatus='pending';
 }
 db.daily[d]=row;save();
 trackState.date=d;trackSnapshot();
 go(mode==='workout'?'Workout':'Dashboard');window.scrollTo(0,0);
}
