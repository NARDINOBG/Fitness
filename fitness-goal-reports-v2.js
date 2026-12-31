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
/* References: Veterans Affairs Canada active joint ROM, Charts 2, 4, 5;
   https://www.veterans.gc.ca/en/mental-and-physical-health/physical-health-and-wellness/compensation-illness-or-injury/disability-benefits/table-disabilities/chapter-17-musculoskeletal-impairment
   CDC age/sex variation: https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html
   Ref = reference angle, max = UI recording limit, not a training target. */
const mobilityRegions=[
 ['trunk','Trunk','تنه'],['neck','Neck','گردن'],['shoulder','Shoulders','شانه‌ها'],['arm','Elbows, forearms and wrists','آرنج، ساعد و مچ دست'],['hip','Hips and knees','لگن و زانوها'],['ankle','Ankles and feet','مچ پا و کف پا'],['hand','Hands and fingers','دست و انگشتان']
];
const mobilityParts={trunk:['Neck','Upper back','Mid back','Lower back','Hips / pelvis','Abdomen'],neck:['Neck','Upper back'],shoulder:['Neck','Shoulders','Chest','Upper arms','Elbows','Upper back','Mid back'],arm:['Upper arms','Elbows','Wrists','Hands / fingers'],hip:['Hips / pelvis','Thighs','Knees','Lower back'],ankle:['Knees','Ankles','Feet'],hand:['Wrists','Hands / fingers']};
const mobilityTests=[
 ['trunkForward','trunk','Forward bend','خم شدن به جلو',90,120,'C','trunkF','Stand with feet together and arms relaxed alongside the body. Bend forward comfortably; do not force.','با دو پای کنار هم و دست‌های کنار بدن بایست؛ آرام و فقط تا دامنهٔ راحت به جلو خم شو.'],
 ['trunkBack','trunk','Backward bend','خم شدن به عقب',30,45,'C','trunkB','Stand steadily near support, feet together. Lean back gently without forcing.','کنار تکیه‌گاه با دو پای کنار هم بایست؛ آرام و بدون فشار کمی به عقب خم شو.'],
 ['side','trunk','Side bend','خم شدن به پهلو',35,45,'LR','side','Feet together, arms at sides, pelvis steady. Bend to either side without twisting.','دو پا کنار هم، دست‌ها کنار بدن و لگن ثابت؛ بدون چرخاندن تنه به چپ و راست خم شو.'],
 ['trunkRotate','trunk','Trunk rotation','چرخش تنه',35,60,'LR','rotate','Sit upright and keep the pelvis fixed; gently turn the trunk.','صاف بنشین، لگن را ثابت نگه دار و تنه را آرام بچرخان.'],
 ['neckForward','neck','Neck flexion','خم کردن گردن به جلو',60,75,'C','neckF','Sit upright and gently lower the chin, stopping before discomfort.','صاف بنشین و چانه را بدون فشار پایین بیاور.'],
 ['neckBack','neck','Neck extension','خم کردن گردن به عقب',60,75,'C','neckB','Sit upright and gently look upward only if comfortable. Skip if dizzy.','صاف بنشین و فقط تا دامنهٔ راحت به بالا نگاه کن؛ در صورت سرگیجه انجام نده.'],
 ['neckSide','neck','Neck side bend','خم کردن گردن به پهلو',45,60,'LR','neckSide','Keep shoulders level and gently tilt the head.','شانه‌ها ثابت؛ سر را آرام به هر طرف متمایل کن.'],
 ['neckRotate','neck','Neck rotation','چرخش گردن',70,90,'LR','rotate','Keep shoulders fixed; slowly turn the head to each side.','شانه‌ها ثابت؛ سر را آرام به هر طرف بچرخان.'],
 ['shoulder','shoulder','Arm raise forward','بالا آوردن دست از جلو',170,180,'LR','shoulderF','Arm straight down is 0°. Raise it forward with elbow comfortably straight; 90° is level, 180° above the head.','دست کنار بدن و رو به پایین صفر درجه است؛ دست را آرام از جلو بالا بیاور. افقی ۹۰ و بالای سر ۱۸۰ درجه است.'],
 ['shoulderAbd','shoulder','Arm raise to the side','بالا آوردن دست از پهلو',180,180,'LR','shoulderF','Raise the arm sideways from the body, without leaning or forcing.','دست را از کنار بدن، بدون کج کردن تنه و فشار، بالا بیاور.'],
 ['shoulderExt','shoulder','Arm raise backward','بردن دست به عقب',30,45,'LR','shoulderB','Keep the torso still and gently move the straight arm backward.','تنه را ثابت نگه دار و دست را آرام به عقب ببر.'],
 ['shoulderAdd','shoulder','Arm toward the body','نزدیک کردن دست به بدن',45,60,'LR','limb','Move the arm gently across the body without twisting.','دست را آرام از کنار بدن به سمت خط وسط حرکت بده؛ تنه ثابت بماند.'],
 ['shoulderER','shoulder','Shoulder outward rotation','چرخش خارجی شانه',90,100,'LR','rotate','Keep the upper arm supported and elbow bent; rotate outward without forcing.','بازو تکیه‌دار و آرنج خم؛ شانه را آرام به بیرون بچرخان.'],
 ['shoulderIR','shoulder','Shoulder inward rotation','چرخش داخلی شانه',90,100,'LR','rotate','Keep the upper arm supported and elbow bent; rotate inward gently.','بازو تکیه‌دار و آرنج خم؛ شانه را آرام به داخل بچرخان.'],
 ['elbowFlex','arm','Elbow flexion','خم کردن آرنج',140,160,'LR','elbow','Keep the upper arm still and gently bend the elbow.','بازو ثابت؛ آرنج را آرام خم کن.'],
 ['elbowExtend','arm','Straighten bent elbow','صاف کردن آرنج خم‌شده',90,90,'LR','elbow','Start at a right angle and straighten comfortably. This measures the movement from bent to straight, not hyperextension.','از آرنج ۹۰ درجه شروع کن و فقط تا حالت صاف باز کن؛ بیش از صاف شدن فشار وارد نکن.'],
 ['forearmPro','arm','Forearm pronation','چرخاندن کف دست به پایین',80,90,'LR','rotate','Keep elbow beside the body, bent 90°, and turn palm downward.','آرنج کنار بدن و ۹۰ درجه خم؛ کف دست را از حالت خنثی به پایین بچرخان.'],
 ['forearmSup','arm','Forearm supination','چرخاندن کف دست به بالا',80,100,'LR','rotate','Keep elbow beside the body, bent 90°, and turn palm upward.','آرنج کنار بدن و ۹۰ درجه خم؛ کف دست را از حالت خنثی به بالا بچرخان.'],
 ['wristFlex','arm','Wrist flexion','خم کردن مچ دست',70,90,'LR','wrist','Support the forearm and bend the wrist gently downward.','ساعد را تکیه بده و مچ را آرام به پایین خم کن.'],
 ['wristExtend','arm','Wrist extension','باز کردن مچ دست',60,80,'LR','wrist','Support the forearm and move the wrist gently upward.','ساعد را تکیه بده و مچ را آرام به بالا ببر.'],
 ['wristRadial','arm','Wrist thumb-side movement','حرکت مچ به سمت شست',20,30,'LR','wrist','Keep the forearm supported; move the hand toward the thumb.','ساعد ثابت؛ دست را به سمت شست حرکت بده.'],
 ['wristUlnar','arm','Wrist little-finger-side movement','حرکت مچ به سمت انگشت کوچک',30,45,'LR','wrist','Keep the forearm supported; move the hand toward the little finger.','ساعد ثابت؛ دست را به سمت انگشت کوچک حرکت بده.'],
 ['hipFlex','hip','Hip flexion','خم کردن مفصل ران',120,150,'LR','hip','Lie on the back, raise a bent knee only within a comfortable range.','طاق‌باز، زانوی خم را فقط تا دامنهٔ راحت به سمت تنه بالا بیاور.'],
 ['hipExtend','hip','Hip extension','بردن ران به عقب',30,40,'LR','limb','Stand with support; move the leg backward without arching the back.','کنار تکیه‌گاه بایست و پا را بدون قوس دادن کمر آرام به عقب ببر.'],
 ['hipAbd','hip','Hip abduction','باز کردن ران به پهلو',40,60,'LR','limb','Stand steadily with support and move the leg sideways.','با تکیه‌گاه ثابت بایست و پا را آرام به پهلو باز کن.'],
 ['hipAdd','hip','Hip adduction','نزدیک کردن ران به داخل',20,35,'LR','limb','Lie comfortably and move the leg toward the midline without forcing.','راحت دراز بکش و پا را آرام به سمت خط وسط بیاور.'],
 ['hipIR','hip','Hip inward rotation','چرخش داخلی ران',30,45,'LR','rotate','Sit with thigh supported. Gently rotate the lower leg outward, keeping thigh still.','نشسته، ران ثابت؛ ساق را آرام به بیرون حرکت بده تا ران به داخل بچرخد.'],
 ['hipER','hip','Hip outward rotation','چرخش خارجی ران',45,60,'LR','rotate','Sit with thigh supported. Gently rotate the lower leg inward, keeping thigh still.','نشسته، ران ثابت؛ ساق را آرام به داخل حرکت بده تا ران به بیرون بچرخد.'],
 ['kneeFlex','hip','Knee flexion','خم کردن زانو',130,150,'LR','knee','Sit or lie with support and bend the knee comfortably.','نشسته یا درازکش با تکیه‌گاه، زانو را آرام خم کن.'],
 ['leg','hip','Straighten seated knee','صاف کردن زانو در حالت نشسته',90,90,'LR','kneeExtend','Sitting, start with knee bent 90° and straighten only as comfortable. This measures excursion to straight.','روی صندلی ثابت، از زانوی خم ۹۰ درجه شروع کن و تا حالت صاف باز کن؛ نه بیش از آن.'],
 ['ankleDorsi','ankle','Ankle upward bend','بالا آوردن پنجه پا',25,35,'LR','ankle','Seated with leg supported, lift toes toward shin gently.','نشسته با پای تکیه‌دار، پنجه را آرام به سمت ساق بالا بیاور.'],
 ['anklePlantar','ankle','Ankle downward bend','پایین بردن پنجه پا',40,60,'LR','ankle','Seated, point toes gently down from neutral.','نشسته، پنجه را از حالت خنثی آرام پایین ببر.'],
 ['ankleIn','ankle','Foot inward tilt','چرخش کف پا به داخل',30,45,'LR','rotate','Seated, gently tilt sole inward without weight on foot.','نشسته و بدون فشار وزن، کف پا را آرام به داخل بچرخان.'],
 ['ankleOut','ankle','Foot outward tilt','چرخش کف پا به بیرون',20,30,'LR','rotate','Seated, gently tilt sole outward without weight on foot.','نشسته و بدون فشار وزن، کف پا را آرام به بیرون بچرخان.'],
 ['fingerFlex','hand','Middle finger joint flexion','خم کردن بند میانی انگشت دست',100,120,'LR','wrist','Support the hand and gently bend the middle joint of the middle finger.','دست را تکیه بده و بند میانی انگشت وسط را آرام خم کن.'],
 ['thumbFlex','hand','Thumb end joint flexion','خم کردن بند انتهایی شست',90,100,'LR','wrist','Gently bend the end joint of the thumb, without pulling it.','بند انتهایی شست را آرام خم کن، بدون کشیدن با دست دیگر.']
].map(([id,region,en,fa,ref,max,sides,art,instructionEn,instructionFa])=>({id,region,en,fa,ref,max,sides:[...sides],art,parts:mobilityParts[region],instruction:[instructionEn,instructionFa]}));
const mobilityLegacyMax={shoulder:180,leg:90,side:30};
function mobilityArt(test){
 const t=tr,head=(x,y,color='#b2d3c9')=>'<circle cx="'+x+'" cy="'+y+'" r="7" fill="'+color+'"/>',body=(p,color='#b2d3c9',opacity=1,width=6)=>'<path d="'+p+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="'+opacity+'"/>',rot=(x,y,a,svg)=>'<g transform="rotate('+a+' '+x+' '+y+')">'+svg+'</g>',lab=(x,y,n)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle">'+trackFormat(n)+'°</text>',arc=(p)=>'<path d="'+p+'" fill="none" stroke="#b6ef59" stroke-dasharray="3 4" stroke-width="1.3"/>';
 let art='',labels='';
 if(['trunkF','trunkB','side'].includes(test.art)){
  const hx=115,hy=76,lower=body('M112 76L112 121L105 126M118 76L118 121L125 126'),torso=(color,opacity=1)=>head(115,25,color)+body('M115 36L115 76M110 38L107 66M120 38L123 66',color,opacity,6),sign=test.art==='trunkB'?-1:1;
  art=lower+torso('#b2d3c9');
  if(test.art==='side'){art+=rot(hx,hy,-test.ref,torso('#b6ef59',.7))+rot(hx,hy,test.ref,torso('#b6ef59',.7));labels=lab(66,36,test.ref)+lab(115,14,0)+lab(165,36,test.ref);}
  else{const mid=test.art==='trunkF'?45:15;art+=rot(hx,hy,mid*sign,torso('#b6ef59',.50))+rot(hx,hy,test.ref*sign,torso('#b6ef59',1));labels=lab(115,15,0)+lab(115+sign*40,45,mid)+lab(115+sign*65,test.art==='trunkF'?72:31,test.ref);art+=arc('M115 29 A47 47 0 0 '+(sign===1?1:0)+' '+(115+sign*(test.art==='trunkF'?47:24))+' '+(test.art==='trunkF'?76:35));}
 }else if(['shoulderF','shoulderB'].includes(test.art)){
  const x=102,y=52,L=40,angles=test.art==='shoulderF'?[0,45,90,135,180]:[0,15,30],sgn=test.art==='shoulderB'?-1:1;
  art=head(94,22)+body('M94 33L94 83M91 83L91 123M97 83L97 123');
  for(let n of angles){let rad=n*Math.PI/180,ex=x+sgn*L*Math.sin(rad),ey=y+L*Math.cos(rad);art+=body('M'+x+' '+y+'L'+ex+' '+ey,n?'#b6ef59':'#b2d3c9',n===0||n===angles.at(-1)?1:.52,5);let rr=51,lx=x+sgn*rr*Math.sin(rad)+(n>0&&n<180?sgn*9:10),ly=y+rr*Math.cos(rad)+3;labels+=lab(lx,Math.max(9,Math.min(130,ly)),n)}
  if(test.art==='shoulderF')art+=arc('M'+x+' '+(y+L)+' A'+L+' '+L+' 0 0 0 '+x+' '+(y-L));
 }else if(['neckF','neckB','neckSide'].includes(test.art)){
  const hx=120,hy=70,part=head(120,34)+body('M120 44L120 69'),angle=test.art==='neckB'?-test.ref:test.ref;
  art=body('M90 72Q120 58 150 72M120 72L120 120')+part+rot(hx,hy,angle,head(120,34,'#b6ef59')+body('M120 44L120 69','#b6ef59',.8));if(test.art==='neckSide')art+=rot(hx,hy,-angle,head(120,34,'#b6ef59')+body('M120 44L120 69','#b6ef59',.5));labels=lab(120,17,0)+lab(angle<0?61:181,42,test.ref);
 }else if(test.art==='kneeExtend'||test.art==='knee'){
  const x=143,y=77;
  art='<path d="M69 51V91H145M82 91V125M132 91V125" stroke="#668b82" stroke-width="4" fill="none"/>'+head(91,25)+body('M91 36L91 77L143 77M91 43L121 71');
  if(test.art==='kneeExtend'){art+=body('M143 77L143 114')+body('M143 77L188 77','#b6ef59',.95,6)+body('M143 77L175 100','#b6ef59',.5,5)+arc('M143 113Q179 113 179 77');labels=lab(153,127,0)+lab(188,111,45)+lab(202,71,90)}
  else{art+=body('M143 77L190 77')+rot(x,y,65,body('M143 77L190 77','#b6ef59',.45,5))+rot(x,y,test.ref,body('M143 77L190 77','#b6ef59',1,6))+arc('M190 77A47 47 0 0 1 113 113');labels=lab(201,74,0)+lab(173,126,65)+lab(95,122,test.ref)}
 }else if(test.art==='hip'){
  const x=126,y=91,leg='M126 91L170 91L192 106';art=head(49,82)+body('M59 88L126 91M126 91L197 91M126 91L197 91')+body('M32 109H220','#668b82',1,2)+rot(x,y,-60,body(leg,'#b6ef59',.45,5))+rot(x,y,-test.ref,body(leg,'#b6ef59',1,6))+arc('M170 91A44 44 0 0 0 104 53');labels=lab(206,88,0)+lab(154,40,60)+lab(93,40,test.ref);
 }else if(test.art==='limb'){
  const x=120,y=76,sign=test.id==='hipExtend'||test.id==='hipAdd'?-1:1;art=head(120,23)+body('M120 34L120 76M110 37L108 70M130 37L132 70M117 76L117 119M123 76L123 119')+rot(x,y,-sign*test.ref,body('M120 76L120 119','#b6ef59'));labels=lab(120,130,0)+lab(120+sign*50,115,test.ref);
 }else if(test.art==='elbow'){
  const x=120,y=66;art=body('M120 18L120 66');
  if(test.id==='elbowExtend'){art+=body('M120 66H164')+rot(x,y,45,body('M120 66H164','#b6ef59',.5))+rot(x,y,90,body('M120 66H164','#b6ef59'));labels=lab(178,65,0)+lab(127,123,90)}
  else{art+=body('M120 66L120 110')+rot(x,y,-70,body('M120 66L120 110','#b6ef59',.5))+rot(x,y,-test.ref,body('M120 66L120 110','#b6ef59'));labels=lab(120,124,0)+lab(166,91,70)+lab(170,29,test.ref)}
 }else if(test.art==='ankle'||test.art==='wrist'){
  const foot=test.art==='ankle',x=115,y=67,ang=['anklePlantar','wristFlex','wristUlnar','fingerFlex','thumbFlex'].includes(test.id)?test.ref:-test.ref,segment='M115 67H167';
  art=(foot?body('M115 19V67'):body('M60 67H115'))+body(segment)+rot(x,y,ang/2,body(segment,'#b6ef59',.45,5))+rot(x,y,ang,body(segment,'#b6ef59',1,6));labels=lab(184,69,0)+lab(170,ang<0?23:124,test.ref);
 }else if(test.art==='rotate'){
  art='<circle cx="127" cy="68" r="34" fill="#183b34" stroke="#769e93"/>'+body('M127 68L127 34')+rot(127,68,test.ref,body('M127 68L127 34','#b6ef59'))+arc('M127 25A43 43 0 0 1 170 68');labels=lab(127,17,0)+lab(191,72,test.ref);
 }else{
  const x=120,y=67,ang=Math.min(150,test.ref),len=44;
  art=body('M120 20L120 67M120 67L120 110')+rot(x,y,-ang,body('M120 67L120 110','#b6ef59'))+rot(x,y,-ang/2,body('M120 67L120 110','#b6ef59',.45,5))+arc('M120 111A44 44 0 0 0 '+(x+len*Math.sin(ang*Math.PI/180))+' '+(y+len*Math.cos(ang*Math.PI/180)));labels=lab(127,128,0)+lab(184,55,test.ref);
 }
 return '<svg class="mobility-art" viewBox="0 0 254 139" role="img" aria-label="'+esc(t(test.en,test.fa))+'"><rect x="1" y="1" width="252" height="137" rx="12" fill="#102d2c" stroke="#345c51"/><g>'+art+'</g><g font-size="10" fill="#e4f8dd" font-family="sans-serif">'+labels+'</g></svg>';
}
function mobilityBlocked(test){
 const limits=[...areaValues('limitations'),...areaValues('dailyPain')];return limits.includes('Full body')||test.parts.some(p=>limits.includes(p));
}
function mobilityDegreeValue(check,test,side){
 const k=test.id+'_'+side,v=check?.mobilityDegrees?.[k];if(Number.isFinite(v))return v;
 const old=check?.mobilityAssessment?.[k],legacy=mobilityLegacyMax[test.id];return Number.isFinite(old)&&legacy?Math.round(old*legacy/100):null;
}
function mobilityHasEntry(gc){return !!gc&&[gc.mobilityDegrees,gc.mobilityAssessment].some(x=>x&&Object.values(x).some(v=>Number.isFinite(v)))}
function mobilityDates(before=todayISO()){return Object.keys(db.daily).filter(d=>d<=before&&journeyDate(d)&&mobilityHasEntry(db.daily[d]?.goalCheck)).sort()}
function mobilityDue(date=todayISO()){
 const prev=mobilityDates(roadmapISO(journeyAdd(journeyDate(date),-1))).at(-1);
 return prev?roadmapISO(journeyAdd(journeyDate(prev),7)):(goalStartDate()||date);
}
function mobilityProgress(date=todayISO()){
 const dates=mobilityDates(date),latestDate=dates.at(-1);if(!latestDate)return {score:null,change:null};
 const latest=db.daily[latestDate].goalCheck,values=[],changes=[];
 for(const test of mobilityTests)if(!mobilityBlocked(test))for(const side of test.sides){
 const v=mobilityDegreeValue(latest,test,side);if(!Number.isFinite(v))continue;
 const ratio=x=>Math.min(100,x/test.ref*100);values.push(ratio(v));
 const first=dates.find(d=>Number.isFinite(mobilityDegreeValue(db.daily[d].goalCheck,test,side)));if(first&&first<latestDate)changes.push(ratio(v)-ratio(mobilityDegreeValue(db.daily[first].goalCheck,test,side)));
 }
 return {score:values.length?Math.round(values.reduce((a,b)=>a+b,0)/values.length):null,change:changes.length?Math.round(changes.reduce((a,b)=>a+b,0)/changes.length):null,date:latestDate};
}
function mobilityChoices(test,current){const step=test.max>=120?15:test.max>=60?10:5,vals=new Set([0,test.max,test.ref]);for(let n=step;n<test.max;n+=step)vals.add(n);for(let n of [45,90,135,180])if(n<=test.max)vals.add(n);if(Number.isFinite(current)&&current>=0&&current<=test.max)vals.add(current);return [...vals].sort((a,b)=>a-b)}
function mobilitySection(row,date,standalone=false){
 if(!standalone&&!goalValues().includes('Mobility'))return '';
 const t=tr,due=mobilityDue(date),saved=row.goalCheck||{},already=mobilityHasEntry(saved),enabled=date===todayISO()&&(date>=due||already),progress=mobilityProgress(date);
 const cards=reg=>mobilityTests.filter(x=>x.region===reg).map(test=>{
 const blocked=mobilityBlocked(test);
 const field=side=>{const v=mobilityDegreeValue(saved,test,side),label=side==='C'?t('Angle','زاویه'):t(side==='L'?'Left':'Right',side==='L'?'چپ':'راست'),name='mobility_deg_'+test.id+'_'+side;
 return '<fieldset class="mobility-angle-field" '+(!enabled||blocked?'disabled':'')+'><legend>'+label+'</legend><div class="mobility-angle-options">'+[null,...mobilityChoices(test,v)].map(n=>'<label><input type="radio" name="'+name+'" value="'+(n===null?'':n)+'" '+(v===n?'checked':'')+'><span>'+(n===null?'—':trackFormat(n)+'°')+'</span></label>').join('')+'</div></fieldset>'};
 return '<article class="mobility-test"><div><h4>'+t(test.en,test.fa)+'</h4>'+mobilityArt(test)+'<small>'+t('Reference','مرجع')+' '+trackFormat(test.ref)+'°</small></div><div><small>'+t(...test.instruction)+'</small>'+(blocked?'<small class="goal-lock-label">'+t('Skip due to a recorded limitation.','به دلیل محدودیت ثبت‌شده، انجام نشود.')+'</small>':'<div class="mobility-side-fields">'+test.sides.map(field).join('')+'</div>')+'</div></article>'
 }).join('');
 return '<article class="track-card mobility-review"><h3>'+t('Weekly mobility review','ارزیابی هفتگی انعطاف و تحرک')+'</h3><div class="goal-measurement-meta"><div><small>'+t(already?'Next review':'Review date',already?'ارزیابی بعدی':'تاریخ ارزیابی')+'</small><b>'+trackDateLabel(already?roadmapISO(journeyAdd(journeyDate(date),7)):due)+'</b></div><div><small>'+t('Recorded range','دامنهٔ ثبت‌شده')+'</small><b>'+goalPercent(progress.score)+(progress.change===null?'':' · '+(progress.change>=0?'+':'')+trackFormat(progress.change))+'</b></div></div><small>'+t('Select your comfortable approximate angle; never force a movement. Skip pain or dizziness. Reference angles are not mandatory targets.','زاویهٔ راحت خودت را انتخاب کن؛ فشار نیاور و با درد یا سرگیجه انجام نده. زاویهٔ مرجع، هدف اجباری نیست.')+'</small>'+(!enabled?'<small class="goal-lock-label">'+t('Available on the weekly review date.','در موعد هفتگی فعال می‌شود.')+'</small>':'')+mobilityRegions.map(([id,en,fa],n)=>'<details class="mobility-region" '+(n===0?'open':'')+'><summary>'+t(en,fa)+'</summary>'+cards(id)+'</details>').join('')+'<small><a href="https://www.veterans.gc.ca/en/mental-and-physical-health/physical-health-and-wellness/compensation-illness-or-injury/disability-benefits/table-disabilities/chapter-17-musculoskeletal-impairment" target="_blank" rel="noopener">'+t('Joint range references: Canada, charts 2, 4 and 5','منبع زوایای مرجع: کانادا، جدول‌های ۲، ۴ و ۵')+'</a> · <a href="https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html" target="_blank" rel="noopener">'+t('Age differences: CDC','تفاوت بر اساس سن: CDC')+'</a></small></article>';
}
function mobilitySubmit(form,row,date,standalone=false){
 if((!standalone&&!goalValues().includes('Mobility'))||date!==todayISO()||(date<mobilityDue(date)&&!mobilityHasEntry(row.goalCheck)))return;
 const gc={...(row.goalCheck||{})},degrees={...(gc.mobilityDegrees||{})},legacy={...(gc.mobilityAssessment||{})};
 for(const test of mobilityTests)if(!mobilityBlocked(test))for(const side of test.sides){const k=test.id+'_'+side,el=form.elements['mobility_deg_'+k];if(!el||el.disabled)continue;const v=dashNum(el.value);if(v!==null&&v>=0&&v<=test.max){degrees[k]=v;legacy[k]=Math.round(Math.min(100,v/test.ref*100));}else{delete degrees[k];delete legacy[k];}}
 if(Object.keys(degrees).length)gc.mobilityDegrees=degrees;else delete gc.mobilityDegrees;if(Object.keys(legacy).length)gc.mobilityAssessment=legacy;else delete gc.mobilityAssessment;gc.mobilityReference='VAC-active-ROM-charts-2-4-5';if(Object.keys(gc).length)row.goalCheck=gc;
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

