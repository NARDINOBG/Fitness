/* Report measured change, self-assessment, and practice as different things. */
const goalMobilityLevels=[[1,'Very hard','خیلی سخت'],[2,'Hard','سخت'],[3,'Moderate','متوسط'],[4,'Easy','آسان']];
const goalVisibleOrder=['General fitness','Muscle gain','Fat loss','Event','Mobility',modellingGoal];
function goalPercent(n){return n===null?'—':trackFormat(n)+(db.language==='fa'?'٪':'%')}
function goalScoreColour(n){return n===null?'#9ab8b0':n<30?'#ff797b':n<50?'#d6a9ff':n<70?'#72d2ff':'#b6ef59'}
function goalRing(n,label){
 const tone=goalScoreColour(n),v=n??0;
 return '<div class="goal-ring" style="--goal-ring:'+tone+'" role="img" aria-label="'+esc(label+' '+goalPercent(n))+'"><svg aria-hidden="true" viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" stroke="#365653"/><circle cx="22" cy="22" r="18" pathLength="100" stroke="'+tone+'" stroke-dasharray="'+v+' '+(100-v)+'" transform="rotate(-90 22 22)"/></svg><strong>'+goalPercent(n)+'</strong></div>';
}
function goalCheckScore(key,en,fa,p){
 const t=tr,raw=dashNum(p?.[key]),n=raw!==null&&raw>=0&&raw<=100?raw:null;
 return '<div class="check-meal goal-check-score"><label class="check-toggle"><input type="checkbox" name="use_'+key+'" '+(n!==null?'checked':'')+' onchange="checkAdjust(this)">'+t(en,fa)+'</label><input type="range" name="'+key+'" id="goal-input-'+key+'" aria-label="'+t(en,fa)+'" min="0" max="100" step="1" value="'+(n??50)+'" '+(n===null?'disabled':'')+' oninput="checkAdjust(this)"><output for="goal-input-'+key+'">'+goalPercent(n)+'</output></div>';
}
function goalCheckFields(row){
 const t=tr,g=goalValues(),p=row.goalCheck||{};
 let body='';
 if(g.includes('General fitness'))body+=goalCheckScore('fitness','How fit did you feel today?','آمادگی جسمانی امروز',p);
 if(g.includes('Event'))body+=goalCheckScore('event','How ready do you feel for your event?','آمادگی برای رویداد',p);
 if(g.includes('Mobility'))body+='<label class="goal-check-mobility">'+t('How hard was today’s mobility work?','تمرین انعطاف و تحرک امروز چقدر سخت بود؟')+'<select name="goal_mobility"><option value="">'+t('Not logged / not practised','ثبت نشده / تمرین نکردم')+'</option>'+[...goalMobilityLevels].reverse().map(([n,en,fa])=>'<option value="'+n+'" '+(Number(p.mobility)===n?'selected':'')+'>'+t(en,fa)+'</option>').join('')+'</select></label>';
 if(g.includes(modellingGoal))body+='<fieldset class="goal-check-model"><legend>'+goalLabel(modellingGoal)+'</legend>'+modellingTasks.map(([k,en,fa])=>'<label class="check-toggle"><input type="checkbox" name="model_'+k+'" '+(p.modelling?.includes(k)?'checked':'')+'>'+t(en,fa)+'</label>').join('')+'</fieldset>';
 return body?'<article class="track-card goal-check" id="check-goals"><h3>'+t('Your goals today','هدف‌های امروز')+'</h3><small>'+t('Optional. Percentages are your own ratings, not a fitness test.','اختیاریه. درصدها نظر خودتن، نه نتیجهٔ تست آمادگی.')+'</small>'+body+'</article>':'';
}
function goalReadCheck(form,row){
 const value={...(row.goalCheck||{})};
 for(const k of ['fitness','event']){
   const toggle=form.elements['use_'+k];
   if(!toggle)continue;
   const n=toggle.checked?dashNum(form.elements[k]?.value):null;
   if(n!==null&&n>=0&&n<=100)value[k]=n;else delete value[k];
 }
 if(form.elements.goal_mobility){
  const n=Number(form.elements.goal_mobility.value);
  if(goalMobilityLevels.some(([v])=>v===n))value.mobility=n;else delete value.mobility;
 }
 if(form.elements.model_posture){
  const done=modellingTasks.map(([k])=>k).filter(k=>form.elements['model_'+k]?.checked);
  if(done.length)value.modelling=done;else delete value.modelling;
 }
 if(Object.keys(value).length)row.goalCheck=value;else delete row.goalCheck;
 return Object.keys(value).length>0;
}
function goalStartDate(){const d=db.trainingStart;return journeyDate(d)&&d<=todayISO()?d:''}
function goalDays(key){
 const first=goalStartDate(),today=todayISO();
 return Object.keys(db.daily).filter(d=>d>=first&&d<=today&&journeyDate(d)).sort().flatMap(d=>{
  const item=db.daily[d]?.goalCheck?.[key];
  if(key==='modelling')return Array.isArray(item)&&item.length?[[d,item]]:[];
  const n=dashNum(item);const min=key==='mobility'?1:0,max=key==='mobility'?4:100;
  return n!==null&&n>=min&&n<=max?[[d,n]]:[];
 });
}
function goalSpark(values,label,min=0,max=100,daysBack=0,tone='#b6ef59'){
 const now=journeyDate(todayISO()),end=daysBack?now:journeyDate(values.at(-1)?.[0]),start=daysBack?journeyAdd(now,1-daysBack):journeyDate(values[0]?.[0]);
 if(!start||!end)return '';
 const p=values.filter(([d])=>journeyDate(d)>=start&&journeyDate(d)<=end);
 if(!p.length)return '';
 const dist=(end-start)/journeyDay;
 const y=v=>25-20*(v-min)/Math.max(1,max-min);
 const x=d=>dist?4+112*(journeyDate(d)-start)/(end-start):60;
 const points=p.map(([d,v])=>[x(d),y(v)]);
 let segments='';
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[c,d]=points[i];
  // A dashed bridge explicitly indicates unrecorded days.
  const gap=(journeyDate(p[i][0])-journeyDate(p[i-1][0]))/journeyDay>1;
  segments+='<path d="M'+a+' '+b+'L'+c+' '+d+'" '+(gap?'stroke-dasharray="2 3"':'')+'/>';
 }
 return '<svg class="goal-spark" viewBox="0 0 120 30" role="img" aria-label="'+esc(label)+'" style="--goal-trend:'+tone+'">'+segments+points.map(([a,b],i)=>'<circle cx="'+a+'" cy="'+b+'" r="'+(i===points.length-1?2.5:1.7)+'"/>').join('')+'</svg>';
}
function goalSigned(n){return (n>0?'+':n<0?'−':'')+trackFormat(Math.abs(n))}
function goalLength(k){
 const first=goalStartDate(),rows=trackEntries(k).filter(([d])=>!first||d>=first||d===legacyBodyBaseline()?.date);
 if(!rows.length)return {};
 const initial=rows.find(r=>r[2])||rows.at(-1),latest=rows[0];
 const values=rows.slice().reverse();
 return {initial,latest,values,change:rows.length>1?(latest[1]-initial[1])/initial[1]*100:null};
}
function goalUnitPct(n){return (n>0?'+':n<0?'−':'')+goalPercent(Math.abs(n))}
function goalMeasurement(key){
 const t=tr,r=goalLength(key),arm=key==='arm',label=arm?t('Upper-arm circumference','دور بازو'):t('Waist circumference','دور کمر');
 const action='<button type="button" onclick="openTracking(\'body\',\''+key+'\')">'+t('Log measurement','ثبت اندازه')+'</button>';
 if(!r.latest)return {copy:label+' · '+t('No measurements yet','هنوز اندازه‌ای ثبت نشده')+action,visual:''};
 const nums=r.values.map(x=>x[1]),lo=Math.min(...nums),hi=Math.max(...nums),pad=Math.max(.5,(hi-lo)*.15);
 const next=routineDue(key),due=next?(todayISO()>=next?t('Time to remeasure','وقت اندازه‌گیری دوباره'):t('Next suggested check: ','اندازه‌گیری پیشنهادی بعد: ')+trackDateLabel(next)):t('Reminder off','یادآوری خاموش');

 const secondary=trackEntries(arm?'waist':'chest')[0],fat=arm?null:trackEntries('fat')[0];
 const other=(secondary?'<small>'+(arm?t('Waist','دور کمر'):t('Chest','دور سینه'))+' · '+trackFormat(secondary[1])+' '+t('cm','سانتی‌متر')+'</small>':'')+(fat?'<small>'+t('Recorded body fat','چربی بدنِ ثبت‌شده')+' · '+goalPercent(fat[1])+'</small>':'');
 const copy='<small>'+label+' · '+trackFormat(r.latest[1])+' '+t('cm','سانتی‌متر')+'</small>'+(r.change===null?'':'<small>'+t('Change from first circumference, not ','تغییر دور از اندازهٔ اول، نه ')+(arm?t('muscle mass','مقدار عضله'):t('body fat percentage','درصد چربی بدن'))+'</small>')+other+'<small>'+due+'</small>'+action;
 return {copy,visual:goalSpark(r.values,label,lo-pad,hi+pad,0,arm?'#d4b0ff':'#79e2cb')+'<strong class="goal-change goal-delta-ring" dir="ltr" aria-label="'+t('Circumference change','تغییر اندازه')+'">'+(r.change===null?'—':goalUnitPct(r.change))+'</strong>'};
}
function goalEventText(){
 const t=tr,p=db.profile,e=journeyDate(p.event),now=journeyDate(todayISO());
 if(!e)return t('No event date in your profile','تاریخ رویداد در پروفایل ثبت نشده');
 const days=Math.round((e-now)/journeyDay);
 if(days<=0)return trackDateLabel(p.event)+' · '+(days===0?t('Today','امروز'):t('Date passed','گذشته'));
 let months=(e.getUTCFullYear()-now.getUTCFullYear())*12+e.getUTCMonth()-now.getUTCMonth();
 if(addMonthsClamped(now,months)>e)months--;
 const rem=Math.round((e-addMonthsClamped(now,months))/journeyDay);
 const parts=[[Math.floor(months/12),t('yr','سال')],[months%12,t('mo','ماه')],[rem,t('days','روز')]].filter(([n])=>n).map(([n,k])=>trackFormat(n)+' '+k);
 return trackDateLabel(p.event)+' · '+trackFormat(days)+' '+t('days left','روز مانده')+(months?'<small>'+parts.join(' · ')+'</small>':'');
}

const goalColors=['#b6ef59','#d4b0ff','#ff9d79','#ffd478','#8cdbff','#f2add4'];
function goalValid(n){return Number.isFinite(n)?Math.round(Math.max(0,Math.min(100,n))):null}
function goalWeek(d){const x=journeyDate(d);return roadmapISO(journeyAdd(x,-((x.getUTCDay()+6)%7)))}
function goalDone(first,last){return new Set(db.logs.filter(x=>wpSessionPerformed(x)&&x.date>=first&&x.date<=last).map(x=>x.date)).size}
function goalMeasured(k,target,d){
 const points=trackEntries(k).filter(([date])=>date<=d).slice().reverse(),a=points[0]?.[1],b=points.at(-1)?.[1];
 return Number.isFinite(a)&&Number.isFinite(b)&&Number.isFinite(target)&&target!==a?goalValid(100*(b-a)/(target-a)):null;
}
function goalReportValue(g,d=todayISO()){
 const p=db.profile,t=tr,first=goalWeek(d),per=dashNum(p.daysPerWeek)||selectedDays().length;
 if(g==='General fitness')return [per>0?goalValid(goalDone(first,d)/per*100):null,t('Weekly training schedule','اجرای برنامهٔ هفتگی')];
 if(g==='Muscle gain')return [goalMeasured('arm',dashNum(p.goalArmTarget),d),t('Arm size target, not muscle mass','هدف دور بازو، نه حجم عضله')];
 if(g==='Fat loss')return [goalMeasured('waist',dashNum(p.goalWaistTarget),d),t('Waist size target, not body fat','هدف دور کمر، نه درصد چربی بدن')];
 if(g==='Event'){const target=dashNum(p.goalEventSessions),start=goalStartDate();return [target>0&&start&&journeyDate(p.event)?goalValid(goalDone(start,p.event<d?p.event:d)/target*100):null,t('Planned sessions for event','جلسات برنامه‌ریزی‌شده تا رویداد')]}
 if(g==='Mobility'){const target=dashNum(p.goalMobilityDays),n=Object.keys(db.daily).filter(x=>x>=first&&x<=d&&db.daily[x]?.goalCheck?.mobilityPractice==='done').length;return [target>0?goalValid(n/target*100):null,t('Weekly mobility practice','تمرین هفتگی انعطاف و تحرک')];}
 const row=db.daily[d]?.goalCheck,done=Array.isArray(row?.modelling)?row.modelling.length:0;return [row?.modelRecorded||done?goalValid(done/modellingTasks.length*100):null,t('Recorded modelling practice','تمرین ثبت‌شدهٔ مدلینگ')];
}
function goalMiniReport(){
 const t=tr,goals=goalVisibleOrder.filter(g=>goalValues().includes(g));
 return '<article class="dash-card goal-overview-card" dir="'+t('ltr','rtl')+'"><button class="goal-overview-button" type="button" onclick="openGoalCheckin()"><span class="goal-overview-heading">'+t('Goals','هدف‌ها')+' <small>'+t('Daily record ›','ثبت روزانه ‹')+'</small></span>'+(goals.length?'<span class="goal-overview-grid">'+goals.map(g=>{let [v,desc]=goalReportValue(g),color=goalColors[goalVisibleOrder.indexOf(g)];return '<span class="goal-overview-cell" style="--goal-tone:'+color+'" title="'+esc(desc)+'"><span>'+goalLabel(g)+'</span><strong>'+goalPercent(v)+'</strong></span>'}).join('')+'</span>':'<small>'+t('Choose goals in your profile.','هدف‌ها را از پروفایل انتخاب کن.')+'</small>')+'<small class="goal-overview-caption">'+t('Recorded progress toward each target · — means more data is needed','پیشرفت ثبت‌شده نسبت به هر هدف · خط تیره یعنی دادهٔ کافی نیست')+'</small>'+goalDashboardStats()+'</button></article>';
}
function goalDashboardStats(){
 const t=tr,d=todayISO(),first=goalWeek(d),start=goalStartDate(),per=dashNum(db.profile.daysPerWeek)||selectedDays().length,logs=db.logs.filter(x=>x.date===d&&wpSessionPerformed(x)),sets=logs.flatMap(x=>x.sets||[]),daily=sets.length?goalValid(sets.filter(x=>!x.skipped).length/sets.length*100):null,weekly=per>0?goalValid(goalDone(first,d)/per*100):null;
 return '<span class="goal-dashboard-stats">'+[[t('Today · sets','امروز · ست‌ها'),goalPercent(daily)],[t('Week · sessions','هفته · جلسات'),goalPercent(weekly)],[t('Training days','روزهای تمرین'),start?trackFormat(goalDone(start,d)):'—']].map(([k,v])=>'<span><small>'+k+'</small><b>'+v+'</b></span>').join('')+'</span><small class="goal-overview-caption">'+t('Progress is calculated from the athlete’s recorded data and estimates.','پیشرفت بر اساس داده‌های ثبت‌شدهٔ ورزشکار و برآوردها محاسبه می‌شود.')+'</small>';
}
function openGoalCheckin(date=todayISO()){openCheckin(date,'goals')}
const goalCommonFieldsSpec=[
 ['protein','Protein','پروتئین','g',0,999],['carbs','Carbohydrates','کربوهیدرات','g',0,9999],['dietFat','Dietary fat','چربی غذایی','g',0,999],['fruitServes','Fruit','میوه','serves',0,99],['vegServes','Vegetables','سبزیجات','serves',0,99],['meatServes','Meat / fish','گوشت و ماهی','serves',0,99],
 ['weight','Weight','وزن','weight',.1,999],['waist','Waist','دور کمر','cm',.1,300],['arm','Upper arm','دور بازو','cm',.1,200],['chest','Chest','دور سینه','cm',.1,300],['hip','Hips','دور باسن','cm',.1,300],['thigh','Thigh','دور ران','cm',.1,300],['fat','Measured body fat','درصد چربی اندازه‌گیری‌شده','%',0,100]
];
const goalCommonTargetSpec=[['goalWaistTarget','Waist target','هدف دور کمر','cm',.1,300],['goalArmTarget','Arm target','هدف دور بازو','cm',.1,200],['goalEventSessions','Sessions planned for event','تعداد جلسات تا رویداد','',1,1000],['goalMobilityDays','Mobility days per week','روزهای تمرین انعطاف در هفته','',1,7],['proteinTarget','Protein target','هدف پروتئین','g',0,999],['carbsTarget','Carbohydrate target','هدف کربوهیدرات','g',0,9999],['dietFatTarget','Fat target','هدف چربی غذایی','g',0,999]];
function goalCommonInput([k,en,fa,u,min,max],row,isBody=false,prefix='common_'){
 const v=isBody?trackValue(k,row):row[k],label=tr(en,fa),unit=u==='serves'?tr('portions','وعده'):trackVisibleUnit(u);
 return '<label><span>'+label+'</span><span class="track-input"><input type="number" inputmode="decimal" name="'+prefix+k+'" min="'+min+'" max="'+max+'" step="'+(['goalEventSessions','goalMobilityDays'].includes(k)?'1':'any')+'" value="'+esc(v??'')+'" placeholder="—"><small>'+unit+'</small></span></label>';
}
function goalBodyMeasurementFields(row,date){
 const t=tr,fields=goalCommonFieldsSpec.slice(6),due=fields.map(([k])=>[k,routineDue(k)]).filter(([,d])=>d).sort((a,b)=>a[1].localeCompare(b[1])),first=due[0]?.[1],recorded=fields.some(([k])=>trackValue(k,row)!==null),show=recorded||!first||first<=date;
 return '<details class="track-card goal-measurement-date" '+(show?'open':'')+'><summary>'+t('Body measurements','اندازه‌های بدن')+'</summary><div class="goal-measurement-meta"><div><small>'+t('Entry date','تاریخ ثبت')+'</small><b>'+trackDateLabel(date)+'</b></div><div><small>'+t('Next measurement due','موعد اندازه‌گیری بعدی')+'</small><b>'+(first?trackDateLabel(first):t('First measurement not recorded','اندازه‌گیری اول ثبت نشده'))+'</b></div></div><small>'+t('Measure on the due date, or log a measurement you actually took on this selected date.','اندازه‌ها را در موعد ثبت کن، یا اگر در تاریخ انتخابی واقعاً اندازه گرفته‌ای، وارد کن.')+'</small><div class="track-fields">'+fields.map(x=>goalCommonInput(x,row,true)).join('')+'</div></details>';
}
function goalTargetSettings(){
 const t=tr,g=goalValues();
 return '<details class="track-card"><summary>'+t('Goal and nutrition targets','هدف‌های عددی و تغذیه')+'</summary><form onsubmit="event.preventDefault();goalSaveTargets(this)"><div class="track-fields">'+goalCommonTargetSpec.filter(([k])=>!k.startsWith('goal')||k==='goalArmTarget'&&g.includes('Muscle gain')||k==='goalWaistTarget'&&g.includes('Fat loss')||k==='goalEventSessions'&&g.includes('Event')||k==='goalMobilityDays'&&g.includes('Mobility')).map(x=>goalCommonInput(x,db.profile,false,'target_')).join('')+'</div><button type="submit" class="primary">'+t('Save targets','ذخیرهٔ هدف‌ها')+'</button></form></details>';
}
function goalSaveTargets(form){if(!form.reportValidity())return;const y=window.scrollY;for(const [k] of goalCommonTargetSpec){const el=form.elements['target_'+k];if(el)db.profile[k]=dashNum(el.value)??'';}if(save()){roadmapProfileEdited();wizard();requestAnimationFrame(()=>window.scrollTo(0,y));}}
function goalCommonFields(row,date){
 const t=tr,g=goalValues(),gc=row.goalCheck||{},water=trackValue('water',row);
 const card=(h,inner)=>'<article class="track-card"><h3>'+h+'</h3>'+inner+'</article>';
 return card(t('Today’s nutrition · estimates are optional','تغذیهٔ روزانه · تخمین اختیاری است'),'<small>'+t('Enter amounts only if you know or estimate them. Empty is unrecorded, not zero.','فقط مقداری که می‌دانی یا تخمین زده‌ای ثبت کن؛ خالی یعنی ثبت نشده، نه صفر.')+'</small><div class="track-fields">'+goalCommonFieldsSpec.slice(0,6).map(x=>goalCommonInput(x,row)).join('')+'<label>'+t('Vitamins / supplements taken (optional)','ویتامین‌ها یا مکمل مصرف‌شده (اختیاری)')+'<textarea maxlength="200" name="common_vitamins" rows="2">'+esc(row.vitamins||'')+'</textarea></label></div><small>'+t('Water is recorded once in Daily Water.','آب تنها در بخش مصرف آب روزانه ثبت می‌شود.')+' '+(water===null?'—':trackFormat(water)+' '+t('glasses','لیوان'))+'</small>')+
 goalBodyMeasurementFields(row,date)+
 (g.includes('Mobility')?card(t('Mobility practice','تمرین انعطاف و تحرک'),'<label><select name="common_mobility"><option value="">'+t('Not recorded','ثبت نشده')+'</option><option value="done" '+(gc.mobilityPractice==='done'?'selected':'')+'>'+t('Practised','انجام شد')+'</option><option value="skipped" '+(gc.mobilityPractice==='skipped'?'selected':'')+'>'+t('Not practised','انجام نشد')+'</option></select></label>'):'')+
 (g.includes(modellingGoal)?card(goalLabel(modellingGoal),'<label class="check-toggle"><input type="checkbox" name="common_modelRecorded" '+(gc.modelRecorded||gc.modelling?.length?'checked':'')+'>'+t('Record today’s practice','ثبت تمرین امروز')+'</label>'+modellingTasks.map(([k,en,fa])=>'<label class="check-toggle"><input type="checkbox" name="common_model_'+k+'" '+(gc.modelling?.includes(k)?'checked':'')+'>'+t(en,fa)+'</label>').join('')):'')+
 '';
}
function goalCommonSubmit(form,row){
 for(const [i,spec] of goalCommonFieldsSpec.entries()){
  const el=form.elements['common_'+spec[0]];if(!el||el.value===el.defaultValue)continue;const n=dashNum(el.value);
  if(i>=6)trackStore(row,spec[0],n);else row[spec[0]]=n??'';
 }
 if(form.elements.common_vitamins&&form.elements.common_vitamins.value!==form.elements.common_vitamins.defaultValue)row.vitamins=form.elements.common_vitamins.value.trim();
 for(const [k] of goalCommonTargetSpec){const el=form.elements['target_'+k];if(el&&el.value!==el.defaultValue)db.profile[k]=dashNum(el.value)??'';}
 const gc={...(row.goalCheck||{})};
 if(form.elements.common_mobility){const v=form.elements.common_mobility.value;if(v)gc.mobilityPractice=v;else delete gc.mobilityPractice;}
 if(form.elements.common_modelRecorded){const done=modellingTasks.map(([k])=>k).filter(k=>form.elements['common_model_'+k]?.checked);if(form.elements.common_modelRecorded.checked||done.length){gc.modelRecorded=true;gc.modelling=done;}else{delete gc.modelRecorded;delete gc.modelling;}}
 if(Object.keys(gc).length)row.goalCheck=gc;
}
function goalCommonTrends(date){
 const t=tr,goals=goalVisibleOrder.filter(g=>goalValues().includes(g)),first=goalWeek(date),start=goalStartDate()||first,per=dashNum(db.profile.daysPerWeek)||selectedDays().length;
 const logs=db.logs.filter(x=>x.date===date&&wpSessionPerformed(x)),sets=logs.flatMap(x=>x.sets||[]),daily=sets.length?goalValid(sets.filter(x=>!x.skipped).length/sets.length*100):null;
 const weekly=per>0?goalValid(goalDone(first,date)/per*100):null;
 let rows=goals.map(g=>{let [v,label]=goalReportValue(g,date),color=goalColors[goalVisibleOrder.indexOf(g)],days=Array.from({length:28},(_,i)=>roadmapISO(journeyAdd(journeyDate(date),i-27))).filter(d=>d>=start),dates=g==='Muscle gain'||g==='Fat loss'?trackEntries(g==='Muscle gain'?'arm':'waist').map(([d])=>d).filter(d=>days.includes(d)).sort():days,values=[...new Set(dates)].map(d=>[d,goalReportValue(g,d)[0]]).filter(([,n])=>n!==null);return '<div class="goal-detail-chart"><div><b style="color:'+color+'">'+goalLabel(g)+' · '+goalPercent(v)+'</b><small>'+label+'</small></div>'+goalSpark(values,label,0,100,28,color)+'</div>'}).join('');
 return '<article class="track-card"><h3>'+t('Progress overview','نمای کلی پیشرفت')+'</h3><div class="roadmap-stats"><div><small>'+t('Today · completed sets','امروز · ست‌های انجام‌شده')+'</small><b>'+goalPercent(daily)+'</b></div><div><small>'+t('This week · training plan','هفته · اجرای تمرین')+'</small><b>'+goalPercent(weekly)+'</b></div><div><small>'+t('Training days since start','روزهای تمرین از شروع')+'</small><b>'+trackFormat(goalDone(start,date))+'</b></div></div>'+rows+'<small>'+t('Progress is calculated from the athlete’s recorded data and estimates.','پیشرفت بر اساس داده‌های ثبت‌شدهٔ ورزشکار و برآوردها محاسبه می‌شود.')+'</small></article>';
}
function goalDashboardBMI(weight){
 return fitnessSummary(weight,trackEntries('height')[0]?.[1]??db.profile.height,true)||'<div class="metric bmi-preview"><h3>'+tr('BMI','شاخص وزن بدن (BMI)')+'</h3><small>'+tr('Available for adults with height, weight and age recorded.','برای بزرگسالان، با ثبت سن، قد و وزن نمایش داده می‌شه.')+'</small></div>';
}
function goalCoachCalories(){
 return '<div class="target-count" dir="'+tr('ltr','rtl')+'"><label>'+tr('Calorie target from your coach (optional)','هدف کالری تعیین‌شده توسط مربی (اختیاری)')+'<input type="number" min="1" step="1" inputmode="numeric" aria-label="'+tr('Calorie target from your coach','هدف کالری مربی')+'" value="'+esc(db.profile.calorieTarget??'')+'" onchange="if(this.checkValidity()){db.profile.calorieTarget=this.value===\'\'?\'\':Number(this.value);save()}"></label><small>'+tr('kcal per day · Enter only a number your coach gave you.','کیلوکالری در روز · فقط اگر مربی عددی داده وارد کن.')+'</small></div>';
}
