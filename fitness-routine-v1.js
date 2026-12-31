/* Local, non-blocking reminders and focused daily logs. */
let routineMode='all';
try{routineMode=sessionStorage.getItem('tanfitRoutineMode')||'all'}catch{}
const routineModes=['all','workout','water','nutrition','recovery','goals'];
const routineCadences=[0,7,15,20,30];
function routineCadence(k){
 const explicit=db.measurementCadence?.[k];
 return routineCadences.includes(explicit)?explicit:k==='height'?0:k==='weight'?7:15;
}
function routineSetCadence(k,n){
 if(!trackGroups.body.some(x=>x[0]===k)||k==='height'||!routineCadences.includes(n))return;
 db.measurementCadence={...(db.measurementCadence||{}),[k]:n};save();trackingPage();
 document.getElementById('track-cadence-'+k)?.focus({preventScroll:true});
}
function routineDue(k){
 const period=routineCadence(k),last=trackEntries(k)[0];
 if(!period||!last)return null;
 return journeyAdd(journeyDate(last[0]),period).toISOString().slice(0,10);
}
function routineMeasureReminder(){
 const due=trackGroups.body.filter(([k])=>{const d=routineDue(k);return d&&d<=todayISO()});
 const bodyGoals=goalValues();
 const keys=['height','weight',...(bodyGoals.includes('Muscle gain')?['arm']:[]),...(bodyGoals.includes('Fat loss')?['waist']:[])];
 const missing=keys.filter(k=>!trackEntries(k).length);
 return {due,missing};
}
function routineReminders(){
 const t=tr,now=todayISO(),day=db.daily[now]||{},items=[];
 const pending=checkPending();
 if(pending.length)items.push([t('Post-workout notes','ثبت بعد از تمرین'),trackFormat(pending.length)+' '+t('days still open','روز هنوز بازه'),"openCheckin('"+pending[0]+"','workout')"]);
 if(db.testMembership||journeyDate(db.trainingStart)){
  if(goalMeasurementsNeeded(now))items.push([t('Measurements & sizes','اندازه‌ها و سایزها'),trackDateLabel(goalMeasurementDue(now)),"openGoalCheckin(todayISO())"]);
  if(goalValues().includes('Mobility')&&now>=mobilityDue(now)&&!mobilityDates(now).includes(now))items.push([t('Weekly mobility review','ارزیابی هفتگی انعطاف'),trackDateLabel(mobilityDue(now)),"openGoalCheckin(todayISO())"]);
  if(new Date().getHours()>=18||db.logs.some(l=>l.date===now&&wpSessionPerformed(l))){
   if(dashNum(day.water)===null)items.push([t('Daily water','مصرف آب روزانه'),t('Full-day number in glasses.','مجموع آب امروز به لیوان.'),"openWaterLog(todayISO())"]);
   if(nutritionAssigned(now)&&!day.nutritionLog)items.push([t('Meal plan adherence','رعایت برنامهٔ غذایی'),t('Tick the foods consumed from your assigned plan.','خوراکی‌های مصرف‌شده را از وعده‌های برنامه تیک بزن.'),"openCheckin(todayISO(),'nutrition')"]);
   if(['sleep','sleepQuality','restHours','restQuality'].every(k=>dashNum(day[k])===null))items.push([t('Sleep and rest','خواب و استراحت'),t('Record sleep and rest.','خواب و استراحت را ثبت کن.'),"openCheckin(todayISO(),'recovery')"]);
  }
 }
 return items;
}
function routineDashboardNotice(){const n=routineReminders().length;if(!n)return '';return '<aside class="track-entry check-reminder" dir="'+tr('ltr','rtl')+'"><div><b>'+tr('Pending records','ثبت‌های باقی‌مانده')+' · '+trackFormat(n)+'</b><small>'+tr('Complete required records at their scheduled times.','برای نتیجه‌گیری بهتر، ثبت این موارد در موعد مشخص الزامی است.')+'</small></div><button type="button" onclick="go(\'Notifications\')">'+tr('View','مشاهده')+'</button></aside>';}
function routineRefreshBell(){
 const b=document.getElementById('routine-bell');if(!b)return;
 b.hidden=!['Home','Dashboard','Workout','Nutrition','Tracking','CheckIn','Notifications'].includes(page);
 if(b.hidden)return;
 const n=routineReminders().length,out=b.querySelector('small');out.hidden=!n;out.textContent=n?trackFormat(n):'';
 b.setAttribute('aria-label',tr('Reminders','یادآوری‌ها')+(n?' · '+trackFormat(n):''));
}
function routineNotifications(){
 const t=tr,items=routineReminders();
 app.innerHTML='<section class="tracking routine-notices" dir="'+t('ltr','rtl')+'"><div class="track-top"><h2>'+t('Reminders','یادآوری‌ها')+'</h2><button type="button" onclick="fitnessReturn(\'Dashboard\')">'+t('Back to dashboard','بازگشت به داشبورد')+'</button></div><p>'+t('Complete required records at their scheduled times for better progress assessment.','برای نتیجه‌گیری بهتر، ثبت این موارد در موعد مشخص الزامی است.')+'</p>'+(items.length?items.map(([title,note,go])=>'<article class="track-card routine-notice"><div><b>'+title+'</b><small>'+note+'</small></div><button type="button" onclick="'+go+'">'+t('Open','باز کردن')+'</button></article>').join(''):'<p>'+t('No pending reminders.','فعلاً یادآوری بازی نداری.')+'</p>')+'<small>'+t('Reminders are shown inside the app.','این یادآوری‌ها داخل برنامه نمایش داده می‌شن.')+'</small></section>';
}
function routineMeasurePrompt(){
 const {due}=routineMeasureReminder();
 return due.length?'<aside class="track-card routine-notice"><div><b>'+tr('Body measurements due','موعد اندازه‌های بدن')+'</b><small>'+due.map(([,en,fa])=>tr(en,fa)).join(tr(', ','، '))+'</small></div><button type="button" onclick="openTracking(\'body\',\''+due[0][0]+'\')">'+tr('Open measurements','ثبت اندازه‌ها')+'</button></aside>':'';
}
function routineCheckDateInput(d){
 return '<label class="routine-date">'+tr('Date of entry','تاریخ داده')+'<input type="date" max="'+todayISO()+'" value="'+d+'" onchange="if(checkValidDate(this.value)){openCheckin(this.value,routineMode)}else this.value=checkDate"></label>';
}
function routineQualityField(key,en,fa,row){
 return '<label>'+tr(en,fa)+'<select name="'+key+'"><option value="">'+tr('Not logged','ثبت نشده')+'</option>'+[1,2,3,4].map(n=>'<option value="'+n+'" '+(n===dashNum(row[key])?'selected':'')+'>'+checkQuality(n)+'</option>').join('')+'</select></label>';
}
function routineMeasurementDetail(k){
 const t=tr,last=trackEntries(k)[0],due=routineDue(k),n=routineCadence(k);
 return '<small>'+(last?t('Last recorded: ','آخرین ثبت: ')+trackDateLabel(last[0])+' · '+trackFormat(last[1]):t('Not recorded','هنوز ثبت نشده'))+'</small>'+(k==='height'?'':'<label class="routine-cadence">'+t('Reminder interval','فاصلهٔ یادآوری')+'<select id="track-cadence-'+k+'" onchange="routineSetCadence(\''+k+'\',Number(this.value))">'+routineCadences.map(v=>'<option value="'+v+'" '+(v===n?'selected':'')+'>'+(v?trackFormat(v)+' '+t('days','روز'):t('Off','خاموش'))+'</option>').join('')+'</select></label>'+(due?'<small>'+t('Next: ','موعد بعد: ')+trackDateLabel(due)+'</small>':''));
}
function trackingPage(){
 const t=tr,today=todayISO();
 if(!Object.hasOwn(trackGroups,trackState.group))trackState.group='body';
 if(!journeyDate(trackState.date)||trackState.date>today)trackState.date=today;
 const g=trackState.group,d=trackState.date,fields=trackGroups[g],row=db.daily[d]||{},draft=trackDrafts.get(d+'|'+g)||{},dir=t('ltr','rtl');
 const labels={body:['◎',t('Body measurements','اندازه‌های بدن')],food:['■',t('Daily water','مصرف آب روزانه')],activity:['●',t('Sleep and rest','خواب و استراحت')]};
 const tabs=Object.entries(labels).map(([k,[i,l]])=>'<button type="button" id="track-tab-'+k+'" class="track-tab-'+k+'" aria-pressed="'+(k===g)+'" onclick="trackSetGroup(\''+k+'\')"><i aria-hidden="true">'+i+'</i>'+l+'</button>').join('');
 const mealTab=(nutritionEntitled()||nutritionPreview())?'<button type="button" onclick="openCheckin(trackState.date,\'nutrition\')">'+t('Nutrition','تغذیه روزانه')+'</button>':'';
 const note=g==='body'?t('Log the date you actually measured. Today is the default. Earlier dates are only for measurements you already took.','تاریخی رو بزن که واقعاً اندازه گرفتی. پیش‌فرض امروز است؛ تاریخ قبلی فقط برای اندازه‌ایه که همون موقع گرفتی.'):g==='food'?t('Use the same glass size. Full day includes water before and during the workout.','اندازهٔ لیوان ثابت باشد. مجموع روز شامل آب قبل و حین تمرین است؛ دوباره جمع نکن.'):t('Sleep and rest are optional and separate.','خواب و استراحت جدا و اختیاری‌ان.');
 const inputs=fields.map(([k,en,fa,u,min,max])=>{
  const v=Object.hasOwn(draft,k)?draft[k]:trackValue(k,row)??'',q=['sleepQuality','restQuality'].includes(k);
  const ctrl=q?'<select id="track-field-'+k+'" name="'+k+'" oninput="trackDraftInput(this)"><option value="">'+t('Not logged','ثبت نشده')+'</option>'+[1,2,3,4].map(n=>'<option value="'+n+'" '+(Number(v)===n?'selected':'')+'>'+checkQuality(n)+'</option>').join('')+'</select>':'<span class="track-input"><input type="number" inputmode="decimal" min="'+min+'" '+(max==null?'':'max="'+max+'"')+' step="any" id="track-field-'+k+'" name="'+k+'" value="'+esc(v)+'" oninput="trackDraftInput(this)"><small>'+trackVisibleUnit(u)+'</small></span>';
  return '<div class="routine-entry"><label for="track-field-'+k+'">'+t(en,fa)+ctrl+'</label>'+(g==='body'?routineMeasurementDetail(k):'')+'</div>';
 }).join('');
 app.innerHTML='<section class="tracking" dir="'+dir+'"><div class="track-top"><div><small>'+t('DASHBOARD','داشبورد')+'</small><h2>'+t('Log & track','ثبت و پیگیری')+'</h2></div><button type="button" onclick="fitnessReturn(\'Dashboard\')">'+(workoutReportReturnDate()?t('Back to workout report','بازگشت به گزارش تمرین'):t('Back to dashboard','بازگشت به داشبورد'))+'</button></div><div class="track-tabs" role="group" aria-label="'+t('Log category','دستهٔ ثبت')+'">'+tabs+mealTab+'</div><article class="track-card"><div class="track-heading"><div><h3>'+labels[g][1]+'</h3><small>'+note+'</small></div><label>'+t('Date of entry','تاریخ داده')+'<input type="date" id="track-date" value="'+d+'" max="'+today+'" onchange="trackSelectDate(this.value)"><small>'+trackDateLabel(d)+'</small></label></div><form onsubmit="event.preventDefault();trackSubmit(this)"><div class="track-fields">'+inputs+'</div><div class="track-save-row"><button class="primary" type="submit" id="track-save">'+t('Save entry','ذخیرهٔ ثبت')+'</button><span aria-live="polite" role="status" id="track-msg">'+(Object.keys(draft).length?t('Unsaved changes','تغییرات ذخیره نشده'):'')+'</span></div></form></article><small class="track-local">'+t('Saved in this browser.','در همین مرورگر ذخیره می‌شه.')+'</small></section>';
 routineRefreshBell();
}
