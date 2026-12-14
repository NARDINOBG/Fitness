/* Daily self-reports, separate from training records and measured nutrition. */
let checkDate='';
try{checkDate=sessionStorage.getItem('fitnessCheckDate')||''}catch{}
function checkValidDate(d){return !!journeyDate(d)&&d<=todayISO()}
function checkPending(){return Object.keys(db.daily).filter(d=>checkValidDate(d)&&db.daily[d]?.checkinStatus==='pending').sort().reverse()}
function finishLoggedWorkout(){
 if(!session||session.stage<4)return;
 const date=checkValidDate(session.date)?session.date:todayISO();
 db.logs.push(session);session=null;
 const row=db.daily[date]||(db.daily[date]={});
 if(row.checkinStatus!=='done')row.checkinStatus='pending';
 save();openCheckin(date);
}
function openCheckin(date){
 checkDate=checkValidDate(date)?date:todayISO();
 try{sessionStorage.setItem('fitnessCheckDate',checkDate)}catch{}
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
 const d=checkDate,row=db.daily[d]||{},t=tr,meals=checkMeals(d);
 const glasses=t('glasses','لیوان'), directions=t('ltr','rtl'), quality=dashNum(row.sleepQuality);
 const logged=db.logs.some(x=>x.date===d);
 const mealFields=meals.length?'<p>'+t('Turn on a meal to log a percentage. The score is how closely you followed your plan, not calories eaten.','تیک هر وعده رو بزن و درصد رعایتش رو مشخص کن. این درصد، کالری یا پروتئینِ مصرف‌شده نیست.')+'</p>'+meals.map((m,i)=>{
  const measured=dashNum(m.value),key='check-meal-'+i;
  return '<div class="check-meal"><label class="check-toggle"><input type="checkbox" name="use'+i+'" '+(measured!==null?'checked':'')+' onchange="checkAdjust(this)">'+esc(m.label)+'</label><input type="range" min="0" max="100" step="1" name="meal'+i+'" id="'+key+'" aria-label="'+esc(m.label)+'" value="'+(measured??50)+'" '+(measured===null?'disabled':'')+' oninput="checkAdjust(this)"><output for="'+key+'">'+(measured!==null?trackFormat(measured)+'%':'—')+'</output></div>';
 }).join(''):'<p>'+t('No meal plan is connected. If you already follow one, add its meal names in Nutrition.','برنامهٔ غذایی وصل نیست. اگر از قبل برنامه داری، اسم وعده‌هاش رو از بخش تغذیه وارد کن.')+'</p><button type="button" onclick="go(\'Nutrition\');document.querySelector(\'.check-meal-setup\').open=true">'+t('Set meal names','تنظیم وعده‌ها')+'</button>';
 app.innerHTML='<section class="tracking checkin" dir="'+directions+'"><div class="track-top"><div><small>'+trackDateLabel(d)+'</small><h2>'+t('Daily check-in','ثبت روزانه')+'</h2><small>'+(logged?t('Workout saved. Fill in what you know.','جلسه ثبت شد. فقط چیزهایی رو که می‌دونی پر کن.'):t('Fill in what you know.','فقط چیزهایی رو که می‌دونی پر کن.'))+'</small></div></div><form onsubmit="event.preventDefault();checkSubmit(this)"><article class="track-card"><h3>'+t('Water','آب')+'</h3><small>'+t('Use the same glass size. For the full day, enter the total separately when the day is over.','از یه اندازه لیوان ثابت استفاده کن. مجموع کل روز رو جداگانه، وقتی روز تموم شد، وارد کن.')+'</small><div class="track-fields">'+checkNumeric('waterBefore','From waking to workout','از صبح تا شروع تمرین',glasses,'.5',100,row)+checkNumeric('waterDuring','During workout','حین تمرین',glasses,'.5',100,row)+checkNumeric('water','Full-day total (optional)','کل روز (اختیاری)',glasses,'.5',100,row)+'</div></article><article class="track-card"><h3>'+t('Meal plan adherence','رعایت برنامهٔ غذایی')+'</h3>'+mealFields+'</article><article class="track-card"><h3>'+t('Last night’s sleep','خواب دیشب')+'</h3><div class="track-fields">'+checkNumeric('sleep','Hours slept','مدت خواب',t('hours','ساعت'),'.25',24,row)+'<label>'+t('Sleep quality (how it felt)','کیفیت خواب از نظر خودت')+'<select name="sleepQuality"><option value="">'+t('Not logged','ثبت نشده')+'</option>'+[1,2,3,4].map(n=>'<option value="'+n+'" '+(n===quality?'selected':'')+'>'+checkQuality(n)+'</option>').join('')+'</select></label></div></article>'+goalCheckFields(row)+'<div class="check-actions"><button type="submit" class="primary">'+t('Save check-in','ذخیرهٔ ثبت')+'</button><button type="button" onclick="go(\'Workout\');window.scrollTo(0,0)">'+t('Later','بعداً')+'</button></div></form></section>';
}
function checkSubmit(form){
 if(!form.reportValidity()||!checkValidDate(checkDate))return;
 const d=checkDate,row={...(db.daily[d]||{})};
 let useful=false;
 for(const k of ['waterBefore','waterDuring','water','sleep','sleepQuality']){
  const n=dashNum(form.elements[k].value);
  if(n!==null){row[k]=n;useful=true}else if(Object.hasOwn(row,k))row[k]='';
 }
 const meals=checkMeals(d).map(({label},i)=>({label,value:form.elements['use'+i]?.checked?Number(form.elements['meal'+i].value):null}));
 if(meals.some(m=>m.value!==null)){row.mealCheck=meals;useful=true}else if(Object.hasOwn(row,'mealCheck'))delete row.mealCheck;
 useful=goalReadCheck(form,row)||useful;
 if(useful)row.checkinStatus='done';else if(db.logs.some(x=>x.date===d))row.checkinStatus='pending';
 db.daily[d]=row;save();trackState.date=d;trackState.group='food';trackState.metric='waterDuring';trackSnapshot();go('Tracking');window.scrollTo(0,0);
}
