/* Report measured change, self-assessment, and practice as different things. */
const goalMobilityLevels=[[1,'Very hard','خیلی سخت'],[2,'Hard','سخت'],[3,'Moderate','متوسط'],[4,'Easy','آسان']];
const goalVisibleOrder=['General fitness','Mobility','Fat loss','Muscle gain','Strength','Weight loss','Weight gain'];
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

const goalColors=['#b6ef59','#8cdbff','#ff9d79','#d4b0ff','#76e0bc','#f6cf75','#ef98bc'];
function goalValid(n){return Number.isFinite(n)?Math.round(Math.max(0,Math.min(100,n))):null}
function goalWeek(d){const x=journeyDate(d);return roadmapISO(journeyAdd(x,-((x.getUTCDay()+6)%7)))}
function goalDone(first,last){return new Set(db.logs.filter(x=>wpSessionPerformed(x)&&x.date>=first&&x.date<=last).map(x=>x.date)).size}
function goalMeasured(k,target,d){
 const points=trackEntries(k).filter(([date])=>date<=d).slice().reverse(),a=points[0]?.[1],b=points.at(-1)?.[1];
 return Number.isFinite(a)&&Number.isFinite(b)&&Number.isFinite(target)&&target!==a?goalValid(100*(b-a)/(target-a)):null;
}

function goalBodyChange(k,d,direction){
 const rows=trackEntries(k).filter(([date])=>date<=d).slice().reverse(),base=rows[0]?.[1],last=rows.at(-1)?.[1];
 return rows.length>1&&base>0&&Number.isFinite(last)?Math.round(direction*(last-base)/base*1000)/10:null;
}
function goalStrengthChange(date=todayISO()){
 const byKey=new Map();
 for(const log of db.logs.filter(l=>journeyDate(l.date)&&l.date<=date&&wpSessionPerformed(l)).slice().sort((a,b)=>a.date.localeCompare(b.date)))for(const x of log.sets||[]){
  if(x.skipped||x.repsSource==='prescribed'||!Number.isFinite(x.weight)||x.weight<=0||!Number.isFinite(Number(x.reps))||Number(x.reps)<=0||typeof x.exercise!=='string')continue;
  const key=x.exercise+'|'+Number(x.reps),days=byKey.get(key)||new Map();days.set(log.date,Math.max(days.get(log.date)||0,x.weight));byKey.set(key,days);
 }
 const changes=[...byKey.values()].filter(m=>m.size>=2).map(m=>{const v=[...m.values()];return 100*(v.at(-1)-v[0])/v[0];}).sort((a,b)=>a-b);
 if(!changes.length)return null;return Math.round((changes.length%2?changes[(changes.length-1)/2]:(changes[changes.length/2-1]+changes[changes.length/2])/2)*10)/10;
}
function goalReportValue(g,d=todayISO()){
 const p=db.profile,t=tr,first=goalWeek(d),per=dashNum(p.daysPerWeek)||selectedDays().length;
 if(g==='General fitness')return [per>0?goalValid(goalDone(first,d)/per*100):null,t('Weekly training schedule','اجرای برنامهٔ هفتگی')];
 if(g==='Muscle gain')return [goalBodyChange('arm',d,1),t('Arm circumference change from baseline (not direct muscle mass)','تغییر دور بازو نسبت به شروع؛ برآورد، نه جرم عضله')];
 if(g==='Fat loss')return [goalBodyChange('waist',d,-1),t('Waist circumference reduction from baseline (not direct body-fat mass)','کاهش دور کمر نسبت به شروع؛ برآورد، نه میزان چربی بدن')];
 if(g==='Weight loss'||g==='Weight gain'){const direction=g==='Weight loss'?-1:1,raw=dashNum(p.goalWeight),current=trackEntries('weight').filter(([date])=>date<=d).at(-1)?.[1];let target=raw;if(raw>0&&p.goalWeightUnit&&p.goalWeightUnit!==trackUnit('weight'))target=trackUnit('weight')==='lb'?raw*2.20462262:raw/2.20462262;return target>0&&Number.isFinite(current)&&direction*(target-current)>0?[goalMeasured('weight',target,d),t('Weight toward target','وزن نسبت به هدف')]:[goalBodyChange('weight',d,direction),t('Weight change from baseline','تغییر وزن نسبت به شروع')];}
 if(g==='Strength')return [goalStrengthChange(d),t('Change in comparable recorded weights','تغییر وزنهٔ ثبت‌شده در تکرار مشابه')];
 if(g==='Mobility'){const v=mobilityProgress(d);return [v.score,t('Estimated recorded movement range','دامنهٔ حرکتی ثبت‌شدهٔ تقریبی')+(v.change===null?'': ' · '+(v.change>=0?'+':'')+trackFormat(v.change)+' '+t('points from first test','واحد درصد از آزمون اول'))];}
 return [null,''];
}
function goalCardIcon(g){
 const scale='<path d="M8 4H5Q2 4 2 7V19Q2 22 5 22H19Q22 22 22 19V7Q22 4 19 4H16"/><circle cx="12" cy="5.2" r="3.7"/><path d="M12 5.2l1.3-1.9M5.4 11.7Q5.4 9.7 7.1 10.2Q12 13 16.9 10.2Q18.6 9.7 18.6 11.7V17.6Q18.6 19.5 16.8 19.5H7.2Q5.4 19.5 5.4 17.6Z"/>';
 const shapes={
 'General fitness':'<path d="M2.4 11.9C.9 7.5 3.2 3.5 7 3.1C9.5 2.8 11 4.4 12 6.5C13 4.4 14.5 2.8 17 3.1C20.8 3.5 23.1 7.5 21.6 11.9Q21 13.5 18.9 13.5H15.2L13.7 11.5L12.5 17L11.1 9.8L9.8 14.3L8.9 13.5H3.9Q1.7 13.5 3.4 16Q6.7 19.8 12 22Q17.2 19.7 20.3 16.1"/>',
 'Mobility':'<g stroke-width="1.15"><circle cx="8.3" cy="6.5" r="1.65"/><path d="M6.4 8.3L5.9 2.1Q5.9 0.9 6.8 0.9Q7.5 1 7.5 2.3L7.8 4.4M8.8 8.3Q10 8.2 11.4 9L18.4 8.1L19.6 7.1Q20.6 6.8 20.7 7.7L19.6 9.5L18.7 13.2Q18.3 15.1 16.5 15.1L11.9 14.6L11.8 18.5L11.2 22L8.5 22Q8 21.6 9.3 21L9.4 17.6L8.7 14.3Q6.7 12.9 6.6 10.7L6.4 8.3Z M9.7 10L16.6 10.2L18.5 9.5L16.8 12.8L12.1 12.4"/></g>',
 'Fat loss':'<path d="M12 2c2 6 7 8 7 13a7 7 0 0 1-14 0c0-3 2-6 4-8 0 4 3 5 3-5Z"/>',
 'Weight goal':scale,'Weight loss':scale+'<path d="M12 13.6V17.3M10.2 15.7L12 17.5L13.8 15.7"/>','Weight gain':scale+'<path d="M12 17.5V13.8M10.2 15.4L12 13.6L13.8 15.4"/>',
 'Muscle gain':'<path d="M2.4 17.8C2.5 14.7 5.9 7 8.7 4.1Q10 2.4 12 2.4H14.3Q16 2.6 16.4 5.2Q16.6 7.2 14.8 7.6H12.7Q11.6 7.6 11.8 6.4Q11.4 6.8 11.1 8.2L10.6 12.2C12.7 10.2 15.5 10.2 16.9 12.4C19.1 10 22.5 11.5 22.4 15Q22.3 20.7 13.5 21.3Q7.4 21.7 2.4 17.8Z M10.6 12.2L8.3 15.2 M10.5 15.4Q13.7 17.6 17 15.7 M11.8 6.4L13.6 5.8"/>',
 'Strength':'<rect x="4.2" y="4.8" width="4.8" height="14.4" rx="1.65"/><rect x="15" y="4.8" width="4.8" height="14.4" rx="1.65"/><path d="M4.2 7.5H2.8Q1.7 7.5 1.7 9V15Q1.7 16.5 2.8 16.5H4.2M19.8 7.5H21.2Q22.3 7.5 22.3 9V15Q22.3 16.5 21.2 16.5H19.8M9 10.8H15M9 13.2H15M1.7 11.2H.8V12.8H1.7M22.3 11.2H23.2V12.8H22.3M6.1 6.7V9M16.9 6.7V9"/>'};
 return '<svg class="goal-card-icon" viewBox="0 0 24 24" fill="none" stroke="#e0bd78" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(shapes[g]||'')+'</svg>';
}
function goalMiniReport(){
 const t=tr,selected=goalValues(),weight=selected.includes('Weight gain')?'Weight gain':selected.includes('Weight loss')?'Weight loss':'Weight goal',rows=[['General fitness','Mobility'],['Fat loss',weight],['Muscle gain','Strength']];
 const html=rows.map(row=>'<span class="goal-overview-row">'+row.map(g=>{let active=selected.includes(g),[v,desc]=active?goalReportValue(g):[null,t('Not selected in profile','در پروفایل انتخاب نشده')],icon=g,color=goalColors[goalVisibleOrder.indexOf(g==='Weight goal'?'Weight loss':g)],label=g==='Weight goal'?t('Weight goal','هدف وزن'):goalLabel(g);return '<span class="goal-overview-cell'+(active?'':' goal-not-selected')+'" style="--goal-tone:'+color+';'+(active?'':'opacity:.58')+'" title="'+esc(desc)+'">'+goalCardIcon(icon)+'<span>'+label+'</span><strong>'+goalPercent(v)+'</strong></span>'}).join('')+'</span>').join('');
 return '<article class="dash-card goal-overview-card" dir="'+t('ltr','rtl')+'"><button class="goal-overview-button" type="button" onclick="openGoalCheckin()"><span class="goal-overview-heading">'+t('Goals','هدف‌ها')+' <small>'+t('Daily record ›','ثبت روزانه ‹')+'</small></span><span class="goal-overview-grid">'+html+'</span><small class="goal-overview-caption">'+t('Recorded progress · — means not selected or more data needed','پیشرفت ثبت‌شده · خط تیره یعنی هدف انتخاب نشده یا داده کافی نیست')+'</small>'+goalDashboardStats()+'</button></article>';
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
 return '<label><span>'+label+'</span><span class="track-input"><input type="'+(isBody?'text':'number')+'" inputmode="decimal" name="'+prefix+k+'" min="'+min+'" max="'+max+'" step="'+(['goalEventSessions','goalMobilityDays'].includes(k)?'1':'any')+'" value="'+esc(isBody?trackLocalizedValue(v??''):v??'')+'" placeholder="—" '+(isBody?'required oninput="trackLocalizedNumberInput(this)"':'')+'><small>'+unit+'</small></span></label>';
}

const goalSizeKeys=['weight','waist','hip','chest','arm','thigh'];
function goalSizeComplete(row){return !!row&&goalSizeKeys.every(k=>dashNum(trackValue(k,row))>0)}
function goalSizeDates(before=todayISO()){
 const dates=Object.keys(db.daily).filter(d=>d<=before&&journeyDate(d)&&goalSizeComplete(db.daily[d]));
 const base=typeof legacyBodyBaseline==='function'?legacyBodyBaseline():null;
 if(base?.date<=before&&goalSizeComplete(base.values||base))dates.push(base.date);
 return [...new Set(dates)].sort();
}
function goalMeasurementDue(date=todayISO()){
 const latest=goalSizeDates(roadmapISO(journeyAdd(journeyDate(date),-1))).at(-1);
 return latest?roadmapISO(journeyAdd(journeyDate(latest),7)):(goalStartDate()||date);
}
function goalMeasurementEditable(date,row=db.daily[date]||{}){return date===todayISO()&&(goalSizeComplete(row)||(!goalSizeDates(date).includes(date)&&date>=goalMeasurementDue(date)))}
function goalMeasurementStatus(today=todayISO()){
 const completed=goalSizeDates(today).includes(today),due=completed?roadmapISO(journeyAdd(journeyDate(today),7)):goalMeasurementDue(today);
 return {due,label:due<today?tr('Overdue since','معوق از تاریخ'):due===today?tr('Measurement due today','موعد اندازه‌گیری امروز'):tr('Next measurement','اندازه‌گیری بعدی')};
}
function goalMeasurementsNeeded(date=todayISO()){return date===todayISO()&&!goalSizeDates(date).includes(date)&&date>=goalMeasurementDue(date)}
function goalBodyMeasurementFields(row,date){
 const t=tr,fields=goalSizeKeys.map(k=>goalCommonFieldsSpec.find(x=>x[0]===k)),enabled=goalMeasurementEditable(date,row),status=goalMeasurementStatus(),label=t('Measurements & sizes','اندازه‌ها و سایزها');
 return '<article class="track-card goal-measurement-date"><h3>'+label+'</h3><div class="goal-measurement-meta"><div><small>'+t('Entry date','تاریخ ثبت')+'</small><b>'+trackDateLabel(date)+'</b></div><div><small>'+status.label+'</small><b>'+trackDateLabel(status.due)+'</b></div></div>'+(enabled?'':'<small class="goal-lock-label">'+(date!==todayISO()?t('Past records are read-only.','تاریخ‌های گذشته فقط برای مشاهده‌اند.'):t('Available on the measurement date.','در موعد اندازه‌گیری فعال می‌شود.'))+'</small>')+'<fieldset class="track-fields goal-size-fields" '+(enabled?'':'disabled')+'>'+fields.map(x=>goalCommonInput(x,row,true)).join('')+'</fieldset></article>';
}
// Original schematic figures: reference positions illustrate the scale; they are not clinical norms.
const mobilityTests=[
 {id:'shoulder',en:'Arm raise forward',fa:'بالا آوردن دست از جلو',max:180,parts:['Neck','Shoulders','Chest','Upper arms','Elbows','Upper back','Mid back'],instruction:['Standing or seated, raise the relaxed arm forward only within a comfortable range.','نشسته یا ایستاده، دست را از جلو فقط تا دامنهٔ راحت بالا بیاور.'],art:'shoulder'},
 {id:'leg',en:'Seated knee extension',fa:'بالا آوردن پا در حالت نشسته',max:90,parts:['Hips / pelvis','Thighs','Knees','Ankles','Feet','Lower back'],instruction:['Sit securely, gently straighten one knee as far as comfortable, then lower it.','روی صندلی ثابت بنشین؛ یک زانو را فقط تا دامنهٔ راحت صاف کن و آرام پایین بیاور.'],art:'leg'},
 {id:'side',en:'Side bend',fa:'خم شدن آرام به پهلو',max:30,parts:['Neck','Upper back','Mid back','Lower back','Hips / pelvis','Abdomen'],instruction:['Stand steadily near support; gently bend to each side without twisting.','کنار تکیه‌گاه بایست؛ بدون پیچاندن تنه، آرام به هر سمت و فقط تا دامنهٔ راحت خم شو.'],art:'side'}
];
function mobilityArt(test){
 const common='<rect x="1" y="1" width="252" height="137" rx="12" fill="#102d2c" stroke="#345c51"/>';
 const head=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="9" fill="#b2d3c9"/>';
 const body=(p,opacity=1,color='#b2d3c9',width=8)=>'<path d="'+p+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="'+opacity+'"/>';
 const arc=(p)=>'<path d="'+p+'" fill="none" stroke="#b6ef59" stroke-dasharray="3 4" stroke-width="1.8"/>';
 let art='',labels='';
 if(test.art==='shoulder'){
  art=head(108,23)+body('M108 36L108 82M108 82L90 118M108 82L125 118M108 39L86 72')+body('M108 42L132 83',.30,'#b6ef59',7)+body('M108 42L172 42',.60,'#b6ef59',7)+body('M108 42L108 6',1,'#b6ef59',7)+arc('M135 82Q189 45 124 8');
  labels='<text x="140" y="100">0°</text><text x="178" y="39">90°</text><text x="120" y="12">180°</text>';
 }else if(test.art==='leg'){
  art='<path d="M70 52V89H130M82 89V124M119 89V124" stroke="#668b82" stroke-width="5" fill="none"/>'+head(100,26)+body('M100 38L100 77L150 78M100 46L124 72')+body('M150 78L150 118',.4,'#b6ef59',7)+body('M150 78L179 103',.65,'#b6ef59',7)+body('M150 78L210 78',1,'#b6ef59',7)+arc('M150 112Q192 110 195 78');
  labels='<text x="158" y="127">0°</text><text x="198" y="69">90°</text>';
 }else{
  art=head(105,22)+body('M105 35L105 76M105 76L88 119M105 76L122 119M105 40L81 76M105 40L129 76')+body('M105 76Q134 53 142 37M142 37L158 73',.95,'#b6ef59',7)+head(145,24)+arc('M105 23Q127 9 145 21');
  labels='<text x="87" y="14">0°</text><text x="162" y="25">30°</text>';
 }
 return '<svg class="mobility-art" viewBox="0 0 254 139" role="img" aria-label="'+esc(tr(test.en,test.fa))+'"><g>'+common+art+'</g><g font-size="10" fill="#e4f8dd" font-family="sans-serif">'+labels+'</g></svg>';
}
function mobilityBlocked(test){
 const limits=[...areaValues('limitations'),...areaValues('dailyPain')];return limits.includes('Full body')||test.parts.some(p=>limits.includes(p));
}
function mobilityDates(before=todayISO()){return Object.keys(db.daily).filter(d=>d<=before&&journeyDate(d)&&db.daily[d]?.goalCheck?.mobilityAssessment&&Object.values(db.daily[d].goalCheck.mobilityAssessment).some(v=>Number.isFinite(v))).sort()}
function mobilityDue(date=todayISO()){
 const prev=mobilityDates(roadmapISO(journeyAdd(journeyDate(date),-1))).at(-1);
 return prev?roadmapISO(journeyAdd(journeyDate(prev),7)):(goalStartDate()||date);
}
function mobilityProgress(date=todayISO()){
 const dates=mobilityDates(date),latestDate=dates.at(-1);if(!latestDate)return {score:null,change:null};
 const latest=db.daily[latestDate].goalCheck.mobilityAssessment,validKeys=mobilityTests.filter(t=>!mobilityBlocked(t)).flatMap(t=>['L','R'].map(side=>t.id+'_'+side));
 const nums=validKeys.filter(k=>Number.isFinite(latest[k])).map(k=>latest[k]),compare=validKeys.flatMap(k=>{const first=dates.find(d=>Number.isFinite(db.daily[d].goalCheck.mobilityAssessment[k]));return first&&first<latestDate&&Number.isFinite(latest[k])?[latest[k]-db.daily[first].goalCheck.mobilityAssessment[k]]:[]});
 return {score:nums.length?Math.round(nums.reduce((a,b)=>a+b,0)/nums.length):null,change:compare.length?Math.round(compare.reduce((a,b)=>a+b,0)/compare.length):null,date:latestDate};
}
function mobilitySection(row,date){
 if(!goalValues().includes('Mobility'))return '';
 const t=tr,due=mobilityDue(date),saved=row.goalCheck?.mobilityAssessment||{},already=Object.values(saved).some(v=>Number.isFinite(v)),enabled=date>=due||already,progress=mobilityProgress(date);
 const cards=mobilityTests.map(test=>{
  const blocked=mobilityBlocked(test);
  const field=side=>'<label>'+t(side==='L'?'Left':'Right',side==='L'?'چپ':'راست')+'<select name="mobility_'+test.id+'_'+side+'" '+(!enabled||blocked?'disabled':'')+'><option value="">'+t('Not assessed','ارزیابی نشده')+'</option>'+[0,10,20,30,40,50,60,70,80,90,100].map(n=>'<option value="'+n+'" '+(saved[test.id+'_'+side]===n?'selected':'')+'>'+trackFormat(Math.round(test.max*n/100))+'° · '+trackFormat(n)+'%</option>').join('')+'</select></label>';
  return '<article class="mobility-test"><div><h4>'+t(test.en,test.fa)+'</h4>'+mobilityArt(test)+'</div><div><small>'+t(...test.instruction)+'</small>'+(blocked?'<small class="goal-lock-label">'+t('Skip this assessment because a related limitation was recorded.','به دلیل محدودیت ثبت‌شده، این ارزیابی انجام نشود.')+'</small>':'<div class="mobility-side-fields">'+field('L')+field('R')+'</div>')+'</div></article>';
 }).join('');
 return '<article class="track-card mobility-review"><h3>'+t('Weekly mobility review','ارزیابی هفتگی انعطاف و تحرک')+'</h3><div class="goal-measurement-meta"><div><small>'+t(already?'Next review':'Review date',already?'ارزیابی بعدی':'تاریخ ارزیابی')+'</small><b>'+trackDateLabel(already?roadmapISO(journeyAdd(journeyDate(date),7)):due)+'</b></div><div><small>'+t('Recorded range','دامنهٔ ثبت‌شده')+'</small><b>'+goalPercent(progress.score)+(progress.change===null?'':' · '+(progress.change>=0?'+':'')+trackFormat(progress.change))+'</b></div></div><small>'+t('Choose the closest approximate comfortable position. Do not force a position; skip any painful movement. The illustrated range is a reference, not a required target.','نزدیک‌ترین دامنهٔ راحت را انتخاب کن. به هیچ حرکتی فشار نیاور؛ اگر درد داری ردش کن. تصویر فقط مقیاس تقریبی است، نه هدف اجباری.')+'</small>'+(!enabled?'<small class="goal-lock-label">'+t('Available on the weekly review date.','در موعد هفتگی فعال می‌شود.')+'</small>':'')+cards+'</article>';
}
function mobilitySubmit(form,row,date){
 if(!goalValues().includes('Mobility')||date<mobilityDue(date)&&!row.goalCheck?.mobilityAssessment)return;
 const gc={...(row.goalCheck||{})},assessment={...(gc.mobilityAssessment||{})};
 for(const test of mobilityTests)for(const side of ['L','R']){const k=test.id+'_'+side,el=form.elements['mobility_'+k];if(!el||el.disabled||mobilityBlocked(test))continue;const v=dashNum(el.value);if(v!==null&&v>=0&&v<=100)assessment[k]=v;else delete assessment[k];}
 if(Object.keys(assessment).length)gc.mobilityAssessment=assessment;else delete gc.mobilityAssessment;
 if(Object.keys(gc).length)row.goalCheck=gc;
}
function goalTargetSettings(){
 const t=tr,g=goalValues();
 return '<details class="track-card"><summary>'+t('Measurable targets','هدف‌های عددی')+'</summary><form onsubmit="event.preventDefault();goalSaveTargets(this)"><div class="track-fields">'+goalCommonTargetSpec.filter(([k])=>k==='goalArmTarget'&&g.includes('Muscle gain')||k==='goalWaistTarget'&&g.includes('Fat loss')).map(x=>goalCommonInput(x,db.profile,false,'target_')).join('')+'</div><button type="submit" class="primary">'+t('Save targets','ذخیرهٔ هدف‌ها')+'</button></form></details>';
}
function goalSaveTargets(form){if(!form.reportValidity())return;const y=window.scrollY;for(const [k] of goalCommonTargetSpec){const el=form.elements['target_'+k];if(el)db.profile[k]=dashNum(el.value)??'';}if(save()){roadmapProfileEdited();wizard();requestAnimationFrame(()=>window.scrollTo(0,y));}}
function goalCommonFields(row,date){return goalBodyMeasurementFields(row,date)+mobilitySection(row,date);}
function goalCommonSubmit(form,row,date=todayISO()){
 if(goalMeasurementEditable(date,row)){
  const values=[];for(const k of goalSizeKeys){const el=form.elements['common_'+k],spec=goalCommonFieldsSpec.find(x=>x[0]===k);if(!el||el.disabled)return false;const v=trackValidatedNumber(el,spec[4],spec[5],true);if(!v.ok)return false;values.push([k,v.value]);}
  for(const [k,v] of values)trackStore(row,k,v);
 }
 mobilitySubmit(form,row,date);return true;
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

