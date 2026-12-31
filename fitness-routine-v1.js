/* Local, non-blocking reminders and focused daily logs. */
let routineMode='all';
try{routineMode=sessionStorage.getItem('tanfitRoutineMode')||'all'}catch{}
const routineModes=['all','workout','water','nutrition','recovery','goals','mobility'];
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
  if(goalMeasurementsNeeded(now))items.push([t('Measurements & sizes','اندازه‌ها و سایزها'),trackDateLabel(goalMeasurementDue(now)),"openTracking('body',null,todayISO())"]);
  if(now>=mobilityDue(now)&&!mobilityDates(now).includes(now))items.push([t('Mobility range','دامنهٔ حرکتی'),trackDateLabel(mobilityDue(now)),"openCheckin(todayISO(),'mobility')"]);
  if(new Date().getHours()>=18||db.logs.some(l=>l.date===now&&wpSessionPerformed(l))){
   if(dashNum(day.water)===null||db.logs.some(l=>l.date===now&&wpSessionPerformed(l))&&['waterBefore','waterDuring'].some(k=>dashNum(day[k])===null))items.push([t('Daily water','مصرف آب روزانه'),t('Full-day number in glasses.','مجموع آب امروز به لیوان.'),"openWaterLog(todayISO())"]);
   if(nutritionAssigned(now)&&!day.nutritionLog)items.push([t('Meal plan adherence','رعایت برنامهٔ غذایی'),t('Tick the foods consumed from your assigned plan.','خوراکی‌های مصرف‌شده را از وعده‌های برنامه تیک بزن.'),"openCheckin(todayISO(),'nutrition')"]);
   if(['sleep','sleepQuality','restHours','restQuality'].some(k=>dashNum(day[k])===null))items.push([t('Sleep and rest','خواب و استراحت'),t('Record sleep and rest.','خواب و استراحت را ثبت کن.'),"openCheckin(todayISO(),'recovery')"]);
  }
 }
 return items;
}
function routineHomeTrackingCard(){
 const t=tr,n=routineReminders().length;
 return '<button type="button" class="home-tracking-card '+(n?'has-pending':'')+'" onclick="go(\'TrackingHub\')"><span><b>'+t('Log & track','ثبت و پیگیری')+'</b>'+(n?'<small>'+t('Pending records','ثبت‌های باقی‌مانده')+' · '+trackFormat(n)+'</small>':'')+'</span>'+(n?'<i class="home-pending-dot" aria-hidden="true"></i>':'<span aria-hidden="true">›</span>')+'</button>';
}
function routineTrackingPending(){
 const t=tr,items=routineReminders();if(!items.length)return '';
 return '<article class="track-card tracking-pending"><h3>'+t('Pending records','ثبت‌های باقی‌مانده')+'</h3>'+items.map(([title,note,action])=>'<div class="routine-notice"><div><b>'+title+'</b><small>'+note+'</small></div><button type="button" onclick="'+action+'">'+t('Open','ثبت')+'</button></div>').join('')+'</article>';
}

function trackingHubPage(){
 const t=tr,now=todayISO(),pending=routineReminders(),dueBody=goalMeasurementStatus(now).due,dueMob=mobilityDates(now).includes(now)?roadmapISO(journeyAdd(journeyDate(now),7)):mobilityDue(now),row=db.daily[now]||{};
 const daily=[
 [t('Daily water','مصرف آب روزانه'),"openWaterLog(todayISO())",pending.find(x=>x[2].includes('openWaterLog'))],
 ...((nutritionEntitled()||nutritionPreview())?[[t('Daily nutrition','تغذیه روزانه'),"openCheckin(todayISO(),'nutrition')",pending.find(x=>x[2].includes("'nutrition'"))]]:[]),
 [t('Sleep and rest','خواب و استراحت'),"openCheckin(todayISO(),'recovery')",pending.find(x=>x[2].includes("'recovery'"))],
 [t('Post-workout records','ثبت بعد از تمرین'),"openCheckin('"+(checkPending()[0]||now)+"','workout')",pending.find(x=>x[2].includes("'workout'"))]
 ];
 const scheduled=[
 [t('Measurements & sizes','اندازه‌های بدن'),"openTracking('body',null,todayISO())",goalMeasurementStatus(now),dueBody,goalMeasurementsNeeded(now)],
 [t('Mobility range','دامنهٔ حرکتی'),"openCheckin(todayISO(),'mobility')",null,dueMob,now>=dueMob&&!mobilityDates(now).includes(now)]
 ];
 const card=(title,action,isDue,note)=>'<button class="tracking-hub-row '+(isDue?'has-pending':'')+'" type="button" onclick="'+action+'"><span><b>'+title+'</b>'+(note?'<small>'+note+'</small>':'')+'</span>'+(isDue?'<i class="home-pending-dot" aria-hidden="true"></i>':'<span aria-hidden="true">›</span>')+'</button>';
 const group=(title,rows)=>'<article class="track-card tracking-hub-group"><h3>'+title+'</h3>'+rows.join('')+'</article>';
 const dailyRows=daily.map(([title,action,p])=>card(title,action,!!p,p?t('Pending','باقی‌مانده'):''));
 const scheduleRows=scheduled.map(([title,action,status,due,isDue])=>card(title,action,isDue,(isDue?(due<now?t('Overdue since ','عقب‌افتاده از '):t('Due today · ','موعد امروز · ')):t('Next measurement · ','موعد بعدی · '))+trackDateLabel(due)));
 app.innerHTML='<section class="tracking" dir="'+t('ltr','rtl')+'"><div class="track-top"><h2>'+t('Log & track','ثبت و پیگیری')+'</h2><button type="button" onclick="fitnessReturn(\'Home\')">'+t('Back','بازگشت')+'</button></div>'+(pending.length?'<p class="tracking-hub-count">'+t('Pending records','ثبت‌های باقی‌مانده')+' · '+trackFormat(pending.length)+'</p>':'')+group(t('Daily records','ثبت روزانه'),dailyRows)+group(t('Scheduled records','ثبت در تاریخ‌های مشخص'),scheduleRows)+'</section>';
 routineRefreshBell();
}

function routineDashboardNotice(){const n=routineReminders().length;if(!n)return '';return '<aside class="track-entry check-reminder" dir="'+tr('ltr','rtl')+'"><div><b>'+tr('Pending records','ثبت‌های باقی‌مانده')+' · '+trackFormat(n)+'</b><small>'+tr('Complete required records at their scheduled times.','برای نتیجه‌گیری بهتر، ثبت این موارد در موعد مشخص الزامی است.')+'</small></div><button type="button" onclick="go(\'Notifications\')">'+tr('View','مشاهده')+'</button></aside>';}
function routineRefreshBell(){
 const b=document.getElementById('routine-bell');if(!b)return;
 b.hidden=!['Home','Dashboard','Workout','Nutrition','Tracking','TrackingHub','CheckIn','Notifications'].includes(page);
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
 const t=tr,last=trackEntries(k)[0];return '<small>'+(last?t('Last recorded: ','آخرین ثبت: ')+trackDateLabel(last[0])+' · '+trackFormat(last[1]):t('Not recorded','هنوز ثبت نشده'))+'</small>';
}
function trackingPage(){
 const t=tr,today=todayISO();
 if(!Object.hasOwn(trackGroups,trackState.group))trackState.group='body';
 if(!journeyDate(trackState.date)||trackState.date>today)trackState.date=today;
 const g=trackState.group,d=trackState.date,fields=trackGroups[g],row=db.daily[d]||{},draft=trackDrafts.get(d+'|'+g)||{},dir=t('ltr','rtl'),bodyLocked=g==='body'&&!goalMeasurementEditable(d,row),measurementStatus=g==='body'?goalMeasurementStatus(today):null;
 const labels={body:['◎',t('Measurements & sizes','اندازه‌ها و سایزها')],food:['■',t('Daily water','مصرف آب روزانه')],activity:['●',t('Sleep and rest','خواب و استراحت')]};
 const tabs=Object.entries(labels).map(([k,[i,l]])=>'<button type="button" id="track-tab-'+k+'" class="track-tab-'+k+'" aria-pressed="'+(k===g)+'" onclick="trackSetGroup(\''+k+'\')"><i aria-hidden="true">'+i+'</i>'+l+'</button>').join('');
 const mobilityTab='<button type="button" onclick="openCheckin(trackState.date,\'mobility\')">'+t('Mobility range','دامنهٔ حرکتی')+'</button>';
 const mealTab=(nutritionEntitled()||nutritionPreview())?'<button type="button" onclick="openCheckin(trackState.date,\'nutrition\')">'+t('Nutrition','تغذیه روزانه')+'</button>':'';
 const note=g==='body'?(bodyLocked?(d!==today?t('Past records are read-only.','تاریخ‌های گذشته فقط برای مشاهده‌اند.'):t('Entry is enabled when measurements are due.','در موعد اندازه‌گیری فعال می‌شود.')):''):g==='food'?t('Use the same glass size. Full day includes water before and during the workout.','اندازهٔ لیوان ثابت باشد. مجموع روز شامل آب قبل و حین تمرین است؛ دوباره جمع نکن.'):t('Sleep and rest are optional and separate.','خواب و استراحت جدا و اختیاری‌ان.');
 const inputs=fields.map(([k,en,fa,u,min,max])=>{
  const v=!bodyLocked&&Object.hasOwn(draft,k)?draft[k]:trackValue(k,row)??'',q=['sleepQuality','restQuality'].includes(k),required=g==='body'&&goalSizeKeys.includes(k);
  const ctrl=q?'<select id="track-field-'+k+'" name="'+k+'" oninput="trackDraftInput(this)"><option value="">'+t('Not logged','ثبت نشده')+'</option>'+[1,2,3,4].map(n=>'<option value="'+n+'" '+(Number(v)===n?'selected':'')+'>'+checkQuality(n)+'</option>').join('')+'</select>':'<span class="track-input"><input type="text" inputmode="decimal" '+(required?'required ':'')+(bodyLocked?'disabled ':'')+'id="track-field-'+k+'" name="'+k+'" value="'+esc(trackLocalizedValue(v))+'" oninput="trackDraftInput(this)"><small>'+trackVisibleUnit(u)+'</small></span>';
  return '<div class="routine-entry"><label for="track-field-'+k+'">'+t(en,fa)+ctrl+'</label>'+(g==='body'?routineMeasurementDetail(k):'')+'</div>';
 }).join('');
 app.innerHTML='<section class="tracking" dir="'+dir+'"><div class="track-top"><div><small>'+t('LOG & TRACK','ثبت و پیگیری')+'</small><h2>'+t('Log & track','ثبت و پیگیری')+'</h2></div><button type="button" onclick="fitnessReturn(\'Dashboard\')">'+(workoutReportReturnDate()?t('Back to workout report','بازگشت به گزارش تمرین'):t('Back','بازگشت'))+'</button></div><div class="track-tabs" role="group" aria-label="'+t('Log category','دستهٔ ثبت')+'">'+tabs+mobilityTab+mealTab+'</div>'+'<article class="track-card"><div class="track-heading"><div><h3>'+labels[g][1]+'</h3><small>'+note+'</small></div><label>'+t('Date of entry','تاریخ داده')+'<input type="date" id="track-date" value="'+d+'" max="'+today+'" onchange="trackSelectDate(this.value)"><small>'+trackDateLabel(d)+'</small></label></div>'+(measurementStatus?'<div class="goal-measurement-meta" style="margin-bottom:12px"><div><small>'+measurementStatus.label+'</small><b>'+trackDateLabel(measurementStatus.due)+'</b></div></div>':'')+'<form onsubmit="event.preventDefault();trackSubmit(this)"><div class="track-fields">'+inputs+'</div><div class="track-save-row"><button class="primary" type="submit" id="track-save" '+(bodyLocked?'disabled aria-disabled="true"':'')+'>'+t('Save entry','ذخیرهٔ ثبت')+'</button><span aria-live="polite" role="status" id="track-msg">'+(Object.keys(draft).length?t('Unsaved changes','تغییرات ذخیره نشده'):'')+'</span></div></form></article><small class="track-local">'+t('Saved in this browser.','در همین مرورگر ذخیره می‌شه.')+'</small></section>';
 routineRefreshBell();
}
