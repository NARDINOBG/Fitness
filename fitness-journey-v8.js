/* TANFIT dashboard: planning dates and logged progress are deliberately separate. */
const journeyDay = 86400000;
function journeyDate(s) {
  if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;
  const d=dateParts(s);return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s?d:null;
}
function journeyAdd(d,n){return new Date(+d+n*journeyDay)}
function journeyModel(){
  const p=db.profile,now=journeyDate(todayISO()),savedStart=journeyDate(db.trainingStart),start=savedStart||now,event=journeyDate(p.event);
  const legacy=/^(\d+) (days?|weeks?|months?|years?)$/i.exec(p.duration||'');
  const amount=Number(p.flexNumber??legacy?.[1]),unit=String(p.flexUnit??legacy?.[2]??'').toLowerCase().replace(/s$/,'');
  const valid=Number.isInteger(amount)&&amount>0&&amount<=3650;
  const delta=unit==='day'?amount:unit==='week'?amount*7:0, months=unit==='month'?amount:unit==='year'?amount*12:0;
  const available=valid&&(delta>0&&delta<=3650||months>0&&months<=120)?months?addMonthsClamped(start,months):journeyAdd(start,delta):null;
  const key=JSON.stringify([p.gender,p.currentBody,p.targetBody,p.birthDate,start.toISOString().slice(0,10)]);
  const v=db.journeyEstimate;
  const forecast=v?.key===key&&Number.isInteger(v.min)&&Number.isInteger(v.max)&&v.min>=1&&v.max>=v.min&&v.max<=520?v:null;
  const early=forecast?journeyAdd(start,forecast.min*7):null,late=forecast?journeyAdd(start,forecast.max*7):null;
  const checkpoints=[available,event].filter(Boolean).sort((a,b)=>a-b),deadline=checkpoints[0]||null;
  const from=now>start?now:start, review=journeyAdd(from,14), check=deadline&&deadline>=from&&deadline<review?deadline:review;
  const terminal=[[late,'estimate'],[available,'window'],[event,'event']].find(([date])=>date&&date>=start)||[null,'unset'];
  const end=terminal[0]||check;
  const raw=Number(p.daysPerWeek)||selectedDays().length;
  const per=raw>0?trainingDayCount():0;
  const planDays=per?Array.from({length:per},(_,i)=>Math.floor(i*7/per)):[];
  const planCount=to=>{
    if(!to||!per||to<start)return null;
    const d=Math.round((to-start)/journeyDay)+1;
    return Math.floor(d/7)*per+planDays.filter(x=>x<d%7).length;
  };
  return {p,now,start,savedStart,event,available,forecast,early,late,deadline,check,end,terminal,key,per,planDays,planCount};
}
function journeySetEstimate(form){
  const m=journeyModel(),min=Number(form.elements.minWeeks.value),max=Number(form.elements.maxWeeks.value);
  form.elements.maxWeeks.setCustomValidity('');
  if(max<min){form.elements.maxWeeks.setCustomValidity(tr('Maximum must be at least the minimum.','حداکثر نباید از حداقل کمتر باشد.'));form.elements.maxWeeks.reportValidity();return}
  if(!form.reportValidity()||!m.p.targetBody||!m.p.currentBody||!Number.isInteger(min)||!Number.isInteger(max)||min<1||max>520)return;
  db.journeyEstimate={key:m.key,min,max,milestone:form.elements.milestone.value.trim().slice(0,160)};
  save();journeyRefresh('journey-settings');
}
function journeyClearEstimate(){delete db.journeyEstimate;save();journeyRefresh('journey-settings')}
function journeyRefresh(focus){dashboard();document.getElementById(focus)?.focus({preventScroll:true})}
function journeyChoose(k){journeyTab=k;journeyRefresh('journey-tab-'+k)}
function journeyEdit(i){fitnessOpenEdit(i)}
let journeyTab='body';
function journeyPicture(kind,p){
  const current=kind==='current';
  const i=(current?availableCurrentBodyTypes():targetBodyStyles).findIndex(x=>x[0]===p[current?'currentBody':'targetBody']);
  const src=i>=0&&['Male','Female'].includes(p.gender)?current?currentBodySrc(i):'assets/target-body-v4/'+(p.gender==='Female'?'women':'men')+'-0'+(i+1)+'.webp':'';
  const title=current?tr('Current Body','بدن فعلی'):tr('Target Body','بدن هدف');
  const label=bodyLabel(current?'currentBody':'targetBody');
  return '<button type="button" class="jy-person jy-'+kind+'" onclick="journeyEdit('+(current?2:3)+')">'+(src?'<img width="64" height="95" src="'+src+'" alt="">':'<span class="jy-person-icon" aria-hidden="true">◎</span>')+'<span><b>'+title+'</b><small>'+esc(label||tr('Choose a body','انتخاب فرم بدن'))+'</small></span></button>';
}
function journeyDashboard(onlyNext=false){
  const m=journeyModel(),{p,now,start,event,available,deadline,forecast,early,late,check,end,per,planDays,planCount}=m,l=tr;
  const fa=db.language==='fa',locale=fa?'fa-IR':'en-AU',date=new Intl.DateTimeFormat(locale,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}),num=new Intl.NumberFormat(locale,{maximumFractionDigits:1});
  const dt=d=>d?date.format(d):l('Not set','تعیین نشده'), days=(a,b)=>Math.round((b-a)/journeyDay), iso=d=>d.toISOString().slice(0,10);
  const logs=db.logs.filter(x=>wpSessionPerformed(x)&&journeyDate(x.date)&&x.date<=iso(now));
  const monday=journeyAdd(now,-((now.getUTCDay()+6)%7));
  const logged=new Set(logs.filter(x=>x.date>=iso(monday)).map(x=>x.date)).size;
  const next=per?Array.from({length:8},(_,i)=>journeyAdd(now,i)).find(d=>d>=start&&planDays.includes(days(start,d)%7)&&!logs.some(x=>x.date===iso(d))):null;
  const row=(cls,label,value)=>'<div class="jy-meta '+cls+'"><small>'+label+'</small><strong>'+value+'</strong></div>';
  const register=(group,metric,txt)=>'<button type="button" onclick="openTracking(\''+group+'\',\''+metric+'\')">'+txt+'</button>';
  const goButton=(place,txt)=>'<button type="button" onclick="go(\''+place+'\')">'+txt+'</button>';
  if(onlyNext)return '<article class="dash-card jy" dir="'+(fa?'rtl':'ltr')+'"><div class="jy-next"><div><small>'+l('NEXT STEP','قدم بعدی')+'</small><b>'+(next?l('Check your training schedule','برنامهٔ تمرین رو ببین')+' · '+dt(next):l('Review your plan','برنامه‌ات رو مرور کن'))+'</b><small>'+num.format(logged)+' '+l('training days logged this week','روز تمرین ثبت‌شده در این هفته')+(per?' · '+num.format(per)+' '+l('planned','روز برنامه‌ریزی‌شده'):'')+'</small></div>'+goButton('Workout',l('Open workout','تمرین‌ها'))+'</div></article>';
  const due=event?days(now,event):null,eventNote=due===null?'':due===0?l('Today','امروز'):due>0?num.format(due)+' '+l('days left','روز مانده'):l('Date passed','تاریخ گذشته');
  const windowNote=available?num.format(days(start,available))+' '+l('days','روز'):'';
  const estimateLabel=forecast?'<bdi dir="ltr">'+num.format(forecast.min)+(forecast.max===forecast.min?'':'–'+num.format(forecast.max))+'</bdi> '+l('weeks','هفته'):l('No estimate yet','هنوز برآوردی ثبت نشده');
  const finish=m.savedStart||m.terminal[1]==='event'?m.terminal[0]:null,finishKind=finish?m.terminal[1]:'unset';
  const time=(d,missing)=>d?'<time datetime="'+iso(d)+'">'+dt(d)+'</time>':missing;
  const endTitle=({estimate:l('Estimated end','پایان تخمینی'),window:l('End of your window','پایان بازهٔ شما'),event:l('Event date','تاریخ رویداد')})[finishKind]||l('End date','تاریخ پایان');
  const checkOnPath=!!m.savedStart&&check>=start&&check<=end;
  const dates='<div class="jy-route-dates"><div class="jy-route-start"><small>'+l('Training start','شروع تمرین')+'</small><strong>'+time(m.savedStart,l('Not set','تعیین نشده'))+'</strong></div>'+(checkOnPath?'<div class="jy-route-check"><small>'+l('Suggested check-in','بررسی پیشنهادی')+'</small><strong>'+time(check,'')+'</strong></div>':'')+'<div class="jy-route-end"><small>'+endTitle+'</small><strong>'+time(finish,l('Not set','تعیین نشده'))+'</strong></div></div>';
  const comparison=!deadline||!forecast?'':deadline<early?l('Your deadline is before the earliest estimate. Use it as a checkpoint, not the finish line.','مهلت شما از زودترین زمان برآوردشده کوتاه‌تره. این تاریخ رو نقطهٔ بررسی بگیر، نه خط پایان.'):deadline<late?l('Your deadline is inside the estimated range. Allow for the later date too.','مهلتت داخل بازهٔ برآوردیه. برای تاریخ دیرتر هم جا بذار.'):l('Your deadline covers the estimated range. Review progress at check-ins.','مهلتت کل بازهٔ برآورد رو پوشش می‌ده. در هر بررسی می‌تونی مسیر رو به‌روز کنی.');
  const checkpoint=check;
  const note=(forecast?.milestone&&deadline?esc(forecast.milestone):l('Review session consistency and repeat your measurements.','تداوم جلسات رو بررسی کن و اندازه‌گیری‌ها رو دوباره ثبت کن.'));
  const phase='<div class="jy-phases"><h4>'+l('Milestones','مرحله‌های مسیر')+'</h4><div><span class="jy-step">1</span><section><b>'+l('Start','شروع')+' · '+dt(m.savedStart)+'</b><small>'+l('Use your saved Current Body and starting measurements.','از بدن فعلیِ انتخاب‌شده و اندازه‌های اولیه شروع کن.')+'</small></section></div><div><span class="jy-step">2</span><section><b>'+l('Next check-in','بررسی بعدی')+' · '+dt(checkpoint)+'</b><small>'+l('Check training logs and update your measurements.','ثبت تمرین و اندازه‌های بدنت رو مرور کن.')+'</small>'+register('body','',l('Log measurements','ثبت اندازه‌ها'))+'</section></div>'+(deadline&&deadline>=now?'<div><span class="jy-step">3</span><section><b>'+l('Deadline milestone','مرحلهٔ قابل بررسی تا مهلت')+' · '+dt(deadline)+'</b><small>'+note+'</small></section></div>':'')+'</div>';
  const settings=p.currentBody&&p.targetBody?'<details class="jy-settings"><summary id="journey-settings">'+l('Enter a coach’s estimate','ثبت برآورد مربی')+'</summary><form onsubmit="event.preventDefault();journeySetEstimate(this)"><p>'+l('If your coach has provided a range, enter it here. Weeks are counted from the start date above.','اگر مربی بازه‌ای داده، اینجا واردش کن. هفته‌ها از تاریخ شروع بالا حساب می‌شن.')+'</p><div class="jy-fields"><label>'+l('Minimum weeks','حداقل هفته')+'<input required type="number" name="minWeeks" oninput="this.form.elements.maxWeeks.setCustomValidity(\'\')" min="1" max="520" step="1" value="'+(forecast?.min??'')+'"></label><label>'+l('Maximum weeks','حداکثر هفته')+'<input required type="number" name="maxWeeks" min="1" max="520" step="1" oninput="this.setCustomValidity(\'\')" value="'+(forecast?.max??'')+'"></label></div><label>'+l('Milestone by your deadline (optional)','مرحلهٔ قابل دستیابی تا مهلت (اختیاری)')+'<input maxlength="160" name="milestone" value="'+esc(forecast?.milestone||'')+'"></label><button type="submit" class="primary">'+l('Save estimate','ذخیرهٔ برآورد')+'</button>'+(forecast?'<button type="button" onclick="journeyClearEstimate()">'+l('Remove estimate','حذف برآورد')+'</button>':'')+'</form></details>':'';
  const planBy=deadline&&deadline>=now?planCount(deadline):null;
  const shortfall=deadline&&late&&deadline<late?num.format(days(deadline,late))+' '+l('days from your deadline to the later estimate','روز از مهلت تا انتهای بازهٔ برآورد'):'';
  const body='<div class="roadmap-bodies">'+journeyPicture('current',p)+journeyPicture('target',p)+'</div>'+roadmapPanel(m)+'<div class="jy-facts">'+row('jy-time',l('Your time window','زمانی که در نظر گرفتی'),available?dt(available)+' · '+windowNote:l('Not set','تعیین نشده'))+row('jy-event',l('Event date','تاریخ رویداد'),event?dt(event)+' · '+eventNote:l('No date set','بدون تاریخ'))+row('jy-estimate',l('Time needed · estimate','زمان لازم · برآورد'),estimateLabel+(early?' · '+dt(early)+(days(early,late)>0?' – '+dt(late):''):''))+row('jy-sessions',l('Sessions by deadline · schedule','جلسات تا مهلت · طبق زمان‌بندی'),planBy===null?'—':num.format(planBy))+'</div><div class="jy-advice">'+(comparison?'<b>'+comparison+'</b>':'')+(shortfall?'<small>'+shortfall+'</small>':'')+(!forecast?'<small>'+l('Body images do not predict a date. Add a coach’s estimate when you have one.','از روی عکس بدن زمان رسیدن مشخص نمی‌شه. اگر برآورد مربی رو داری، ثبتش کن.')+'</small>':'<small>'+l('Estimate only, not a guaranteed outcome.','برآورد است، نه تضمین رسیدن به هدف.')+'</small>')+'<button type="button" onclick="journeyEdit(8)">'+l('Edit dates','ویرایش تاریخ‌ها')+'</button></div>'+phase+'<div class="jy-tracks"><div><b>● '+l('Training','تمرین')+'</b><small>'+(per?num.format(per)+' '+l('days per week · calendar','روز در هفته · طبق تقویم'):l('Set your available training days.','روزهای در دسترس برای تمرین رو مشخص کن.'))+'</small>'+goButton('Workout',l('View schedule','دیدن برنامهٔ تمرین'))+'</div><div><b>■ '+l('Nutrition','تغذیه')+'</b><small>'+l('Log meals and review what you actually recorded.','تغذیه رو ثبت کن و گزارش ثبت‌شده رو مرور کن.')+'</small>'+goButton('Nutrition',l('Open nutrition','ورود به تغذیه'))+'</div></div>'+settings;
  return '<article class="dash-card jy roadmap-view" dir="'+(fa?'rtl':'ltr')+'"><div class="jy-head"><h3>'+l('Roadmap','نقشهٔ راه')+'</h3></div>'+body+'</article>';
}


/* Professional roadmap: an immutable plan, separate observations, conditional date projection. */
const roadmapMetrics=[['weight','Weight','وزن','kg'],['waist','Waist circumference','دور کمر','cm'],['arm','Upper-arm circumference','دور بازو','cm'],['fat','Measured body fat','درصد چربی اندازه‌گیری‌شده','pp']];
function roadmapISO(d){return d.toISOString().slice(0,10)}
function roadmapDays(a,b){return Math.round((journeyDate(b)-journeyDate(a))/journeyDay)}
function roadmapDateLabel(date){return new Intl.DateTimeFormat(db.language==='fa'?'fa-IR':'en-AU',{dateStyle:'medium',calendar:'gregory',timeZone:'UTC'}).format(journeyDate(date))}
function roadmapDate(plan,i){return roadmapISO(journeyAdd(journeyDate(plan.start),i))}
function roadmapMetricLabel(k){let r=roadmapMetrics.find(x=>x[0]===k);return r?tr(r[1],r[2]):tr('Scheduled training days','روزهای تمرین برنامه‌ریزی‌شده')}
function roadmapCanonical(k,v,unit){return k==='weight'&&unit==='lb'?v/2.20462262:v}
function roadmapReadings(k){
 if(!roadmapMetrics.some(x=>x[0]===k))return [];
 const vals=new Map();for(const [date,v] of trackEntries(k).slice().reverse())if(Number.isFinite(v))vals.set(date,roadmapCanonical(k,v,trackUnit(k)));
 return [...vals].sort((a,b)=>a[0].localeCompare(b[0]));
}
function roadmapContext(p,m,span){
 const experience=['Beginner','Intermediate','Advanced'].includes(p.experience)?p.experience:'Unknown',per=m.per||0;
 // Review timing is a planning interval derived from experience and weekly frequency, not
 // a clinical prediction that physiology will remain unchanged during that interval.
 const review=Math.max(1,Math.min(span-1,21,Math.max(7,Math.ceil((experience==='Beginner'||experience==='Unknown'?6:4)*7/Math.max(1,per)))));
 return {experience,per,review,goals:Array.isArray(p.goal)?p.goal.slice():p.goal?[p.goal]:[],limitations:Array.isArray(p.limitations)?p.limitations.length>0:!!p.limitations};
}
function roadmapSavedPoints(plan){
 return (Array.isArray(plan.checkpoints)?plan.checkpoints:Array.isArray(plan.checkpoint)?[plan.checkpoint]:[]).filter(x=>Array.isArray(x)&&journeyDate(x[0])&&x[0]>plan.start&&x[0]<plan.end&&Number.isFinite(x[1])&&x[1]>=0&&x[1]<=100).sort((a,b)=>a[0].localeCompare(b[0]));
}
function roadmapInitial(m){
 const prior=db.roadmapPlan;
 if(prior&&journeyDate(prior.start)&&journeyDate(prior.end)&&roadmapDays(prior.start,prior.end)>0&&roadmapDays(prior.start,prior.end)<=3650){
  if(!prior.context){prior.context=roadmapContext(m.p,{per:prior.per},roadmapDays(prior.start,prior.end));save();}
  return prior;
 }
 if(!m.savedStart&&!m.available&&!m.event&&!m.forecast)return null;
 const start=roadmapISO(m.start),finish=m.late||m.available||m.event;
 if(!finish||finish<=m.start)return null;
 const end=roadmapISO(finish),span=roadmapDays(start,end);if(span>3650)return null;
 const plan={start,end,source:m.forecast?'coach':'window',per:m.per,days:m.planDays.slice(),metric:'sessions',context:roadmapContext(m.p,m,span)};
 const choices=[['weight',m.p.goalWeight,m.p.goalWeightUnit||m.p.weightUnit],['waist',m.p.goalWaistTarget,'cm'],['arm',m.p.goalArmTarget,'cm']];
 for(const [metric,raw,unit] of choices){
  const base=roadmapReadings(metric).filter(([d])=>d<=start).at(-1),v=dashNum(raw),target=v===null?null:roadmapCanonical(metric,v,unit);
  if(base&&base[1]>0&&target>0&&Math.abs(target-base[1])>.001){Object.assign(plan,{metric,baseline:base[1],target});break;}
 }
 if(plan.metric==='sessions'&&!plan.per)return null;
 db.roadmapPlan=plan;save();return plan;
}
function roadmapSetPlan(form){
 if(!form.reportValidity())return;
 const m=journeyModel(),k=form.elements.metric.value,end=form.elements.end.value;
 if(!journeyDate(end))return;
 const read=roadmapReadings(k),start=roadmapISO(m.savedStart||m.now),base=read.filter(([d])=>d<=start).at(-1)||read[0],metric=k==='sessions'?'sessions':roadmapMetrics.some(x=>x[0]===k)?k:null;
 if(!metric)return;
 const date=base&&base[0]>start?base[0]:start,span=roadmapDays(date,end),target=dashNum(form.elements.target.value);
 if(span<=0||span>3650){alert(tr('Choose a target date after the start, within ten years.','تاریخ هدف باید بعد از شروع و حداکثر ده سال باشد.'));return;}
 if(metric!=='sessions'&&(!base||target===null||target<=0||metric==='fat'&&target>100||Math.abs(base[1]-roadmapCanonical(metric,target,trackUnit(metric)))<.001)){alert(tr('Record a starting measurement and a different target.','اندازهٔ شروع و یک عدد هدف متفاوت لازم است.'));return;}
 if(metric==='sessions'&&!m.per){alert(tr('Set your training frequency first.','اول تعداد روزهای تمرین هفتگی را مشخص کن.'));return;}
 const plan={start:date,end,source:'window',per:m.per,days:m.planDays.slice(),metric,context:roadmapContext(m.p,m,span)};
 if(metric!=='sessions'){
  Object.assign(plan,{baseline:base[1],target:roadmapCanonical(metric,target,trackUnit(metric))});
  const checkpoints=[];
  for(let i=0;i<3;i++){
   const d=form.elements['phaseDate'+i]?.value||'',v=dashNum(form.elements['phaseProgress'+i]?.value),name=(form.elements['phaseName'+i]?.value||'').trim().slice(0,60);
   if(d||v!==null||name){if(!journeyDate(d)||d<=date||d>=end||v===null||v<0||v>100){alert(tr('Each milestone needs a valid date within the plan and a value from 0 to 100%.','هر مرحله به تاریخ درون بازه و درصد صفر تا صد نیاز دارد.'));return;}checkpoints.push([d,v,name]);}
  }
  checkpoints.sort((a,b)=>a[0].localeCompare(b[0]));if(checkpoints.some((p,i)=>i&&p[0]===checkpoints[i-1][0])){alert(tr('Use separate dates for each milestone.','برای هر مرحله تاریخ جدا ثبت کن.'));return;}
  plan.checkpoints=checkpoints;
 }
 if(db.roadmapPlan&&!confirm(tr('Start a new roadmap? The original is retained in history.','نقشهٔ جدید شروع شود؟ نقشهٔ اولیه در سابقه می‌ماند.')))return;
 if(db.roadmapPlan)db.roadmapHistory=[...(Array.isArray(db.roadmapHistory)?db.roadmapHistory:[]),db.roadmapPlan];
 db.roadmapPlan=plan;if(save())journeyRefresh('roadmap-settings');
}
function roadmapCalendar(plan,today,logs){
 const span=roadmapDays(plan.start,plan.end),elapsed=Math.max(0,roadmapDays(plan.start,today)),days=[...new Set((Array.isArray(plan.days)?plan.days:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<7))],scheduled=i=>days.includes(i%7),date=i=>roadmapDate(plan,i);
 const total=Array.from({length:span+1},(_,i)=>i).filter(scheduled).length;
 const performed=new Set(logs.filter(d=>journeyDate(d)&&d>=plan.start&&d<=today)),logged=[...performed].sort();
 let due=0,missed=0,extra=0;const past=[],missedDays=[];
 for(let i=0;i<=Math.min(elapsed,3650);i++){
  const did=performed.has(date(i)),expected=i<=span&&scheduled(i),overdue=expected&&!did&&i<elapsed;
  if(expected&&(i<elapsed||did))due++;
  if(overdue){missed++;missedDays.push(i);}
  if(did&&!expected)extra++;
  past.push({i,did,expected,missed:overdue});
 }
 const count=logged.length,backlog=Math.max(0,due-count),remaining=Math.max(0,total-count);
 let projected=null,future=[];
 if(total&&days.length){
  if(!remaining)projected=roadmapDays(plan.start,logged[total-1]);
  else{
   let n=count;future.push([elapsed,n]);
   for(let i=elapsed;i<=3650&&n<total;i++)if(scheduled(i)&&!performed.has(date(i))){n++;future.push([i,n]);if(n===total)projected=i;}
   // If today's uncompleted slot can still be used, it is not called missed.
   if(projected!==null&&projected<=span&&backlog===0&&count===due)projected=span;
   if(projected!==null&&future.at(-1)[0]!==projected)future.push([projected,total]);
  }
 }
 return {span,elapsed,scheduled,days,total,due,missed,extra,backlog,remaining,count,logged,performed,past,missedDays,projected,future};
}
function roadmapData(plan,today,logs,readings){
 const c=roadmapCalendar(plan,today,logs),{span,elapsed,total}=c,sessions=plan.metric==='sessions';
 let initial=[],actual=[],projected=null,latest=null,rate=null,future=[],target=sessions?total:Math.abs(plan.target-plan.baseline);
 if(sessions&&total){
  let n=0;initial=[[0,0]];for(let i=0;i<=span;i++)if(c.scheduled(i)){n++;initial.push([i,n]);}initial.push([span,total]);
  n=0;actual=[[0,0]];for(const d of c.logged){n++;actual.push([roadmapDays(plan.start,d),n]);}actual.push([elapsed,n]);latest=actual.at(-1);
  projected=c.projected;future=c.future;
 }else if(!sessions&&Number.isFinite(target)&&target>0.001){
  const checkpoints=roadmapSavedPoints(plan),review=Math.min(span-1,Math.max(1,plan.context?.review||Math.min(21,Math.max(1,Math.floor(span/4)))));
  initial=[[0,0],...(checkpoints.length?checkpoints.map(([d,p])=>[roadmapDays(plan.start,d),target*p/100]):review>0?[[review,0]]:[]),[span,target]];
  const sign=Math.sign(plan.target-plan.baseline);
  actual=[[0,0],...readings.filter(([d])=>d>=plan.start&&d<=today).map(([d,v])=>[roadmapDays(plan.start,d),(v-plan.baseline)*sign])];
  actual=[...new Map(actual.map(x=>[x[0],x])).values()].sort((a,b)=>a[0]-b[0]);latest=actual.at(-1);
  if(latest[1]>=target)projected=actual.find(x=>x[1]>=target)[0];
  else if(actual.length>=3&&latest[0]-actual[0][0]>=14&&elapsed-latest[0]<=21){
   const recent=actual.slice(-5),first=recent[0],last=recent.at(-1);
   if(last[0]-first[0]>=14){rate=(last[1]-first[1])/(last[0]-first[0]);if(rate>0)projected=Math.ceil(last[0]+(target-last[1])/rate);}
  }
  if(projected!==null&&(projected>3650||projected<0||latest[1]<target&&projected<=elapsed))projected=null;
  if(projected!==null&&latest[1]<target)future=[[latest[0],latest[1]],[projected,target]];
 }
 return {initial,actual,projected,latest,span,elapsed,sessions,rate,future,target:Number.isFinite(target)?target:0,calendar:c};
}
function roadmapUnit(plan){
 if(plan.metric==='sessions')return tr('sessions','جلسه');
 if(plan.metric==='weight')return trackUnit('weight')==='lb'?tr('lb','پوند'):tr('kg','کیلوگرم');
 return plan.metric==='fat'?tr('percentage points','واحد درصد'):tr('cm','سانتی‌متر');
}
function roadmapValue(plan,v){return v==null||!Number.isFinite(v)?'—':trackFormat(Math.round((plan.metric==='weight'&&trackUnit('weight')==='lb'?v*2.20462262:v)*10)/10);}
function roadmapAt(points,day,step,exact=false){
 if(!points.length||day<points[0][0]||day>points.at(-1)[0])return null;
 const a=[...points].reverse().find(p=>p[0]<=day);if(exact)return a[0]===day?a[1]:null;
 if(step||a[0]===day)return a[1];const b=points.find(p=>p[0]>day);return b?a[1]+(b[1]-a[1])*(day-a[0])/(b[0]-a[0]):a[1];
}
function roadmapPhases(plan,data){
 const t=tr,span=data.span,review=Math.min(span-1,Math.max(1,plan.context?.review||Math.min(21,Math.max(1,Math.floor(span/4))))),mid=Math.max(review,Math.round(review+(span-review)*.62)),loss=!data.sessions&&plan.target<plan.baseline;
 return [{from:0,to:review,title:t('Foundation & adaptation','پایه و سازگاری'),note:t('Learn movements, establish routine and recovery. No measurable change is required yet.','یادگیری حرکت، نظم و ریکاوری؛ هنوز تغییر عددی الزامی نیست.')},
 {from:review,to:mid,title:loss?t('Nutrition & progressive training','تغذیه و تمرین پیوسته'):t('Progressive training & review','تمرین تدریجی و ارزیابی'),note:loss?t('Review food, activity and repeated measurements. The planned slope is a pacing estimate.','تغذیه، فعالیت و اندازه‌گیری‌های تکراری را بررسی کن؛ شیب، برآورد زمان‌بندی است.'):t('Review technique, actual sessions and consistent measurements.','تکنیک، جلسات واقعی و اندازه‌گیری‌های هم‌شرایط را بررسی کن.')},
 {from:mid,to:span,title:t('Consolidate & evaluate','تثبیت و ارزیابی هدف'),note:t('Compare measured progress with the goal; do not force a deadline.','پیشرفت اندازه‌گیری‌شده را با هدف مقایسه کن؛ به بدن برای تاریخ هدف فشار نیاور.') }].filter(p=>p.to>p.from);
}
let roadmapZoomMode='month',roadmapZoomLeft=0,roadmapCursor=null;
function roadmapZoomWindow(data){
 const total=Math.max(1,data.span,data.elapsed,data.projected||0,data.science?.finish||0),width=roadmapZoomMode==='day'?7:roadmapZoomMode==='week'?56:total;
 const start=roadmapZoomMode==='month'?0:Math.max(0,Math.min(Math.max(0,total-width),roadmapZoomLeft));
 return {total,start,stop:Math.max(start+1,Math.min(total,start+width)),width};
}
function roadmapZoomSet(mode){
 if(!['month','week','day'].includes(mode)||!roadmapInspector)return;
 const {data}=roadmapInspector,center=roadmapCursor??data.elapsed;
 roadmapZoomMode=mode;roadmapZoomLeft=Math.max(0,Math.floor(center-(mode==='day'?3:mode==='week'?28:0)));
 roadmapZoomRefresh();
}
function roadmapZoomMove(direction){
 if(!roadmapInspector||roadmapZoomMode==='month')return;
 const window=roadmapZoomWindow(roadmapInspector.data);roadmapZoomLeft=window.start+Math.sign(direction)*window.width;
 const next=roadmapZoomWindow(roadmapInspector.data);roadmapCursor=Math.max(next.start,Math.min(next.stop,roadmapCursor??next.start));
 roadmapZoomRefresh();
}
function roadmapZoomRefresh(){
 if(!roadmapInspector)return;const {plan,data}=roadmapInspector,win=roadmapZoomWindow(data);
 for(const mode of ['initial','actual','forecast']){const node=document.querySelector('[data-road-chart="'+mode+'"]');if(node)node.outerHTML=roadmapChart(plan,data,mode);}
 const label=document.getElementById('roadmap-zoom-label');if(label)label.textContent=roadmapDateLabel(roadmapDate(plan,win.start))+' – '+roadmapDateLabel(roadmapDate(plan,win.stop));
 for(const node of document.querySelectorAll('[data-road-zoom]'))node.setAttribute('aria-pressed',String(node.dataset.roadZoom===roadmapZoomMode));
 const prev=document.getElementById('roadmap-prev'),next=document.getElementById('roadmap-next');if(prev)prev.disabled=win.start===0;if(next)next.disabled=win.stop>=win.total;
 const slider=document.getElementById('roadmap-slider');if(slider){slider.min=win.start;slider.max=win.stop;slider.value=Math.max(win.start,Math.min(win.stop,roadmapCursor??data.elapsed));roadmapScrub(slider);}
}
function roadmapZoomControls(plan,data){
 const win=roadmapZoomWindow(data),t=tr;
 return '<section class="roadmap-zoom-controls" aria-label="'+t('Chart detail','مقیاس نمودار')+'"><div class="roadmap-zoom-buttons">'+[['month',t('Monthly','ماهانه')],['week',t('Weekly','هفتگی')],['day',t('Daily','روزانه')]].map(([k,v])=>'<button type="button" data-road-zoom="'+k+'" aria-pressed="'+String(roadmapZoomMode===k)+'" onclick="roadmapZoomSet(\''+k+'\')">'+v+'</button>').join('')+'</div><div class="roadmap-zoom-nav"><button type="button" id="roadmap-prev" onclick="roadmapZoomMove(-1)" '+(win.start===0?'disabled':'')+' aria-label="'+t('Previous period','بازهٔ قبل')+'">‹</button><b id="roadmap-zoom-label"><bdi>'+roadmapDateLabel(roadmapDate(plan,win.start))+' – '+roadmapDateLabel(roadmapDate(plan,win.stop))+'</bdi></b><button id="roadmap-next" type="button" onclick="roadmapZoomMove(1)" '+(win.stop>=win.total?'disabled':'')+' aria-label="'+t('Next period','بازهٔ بعد')+'">›</button></div><small>'+t('All three charts use the same visible period.','بازهٔ زمانی هر سه نمودار با هم تغییر می‌کند.')+'</small></section>';
}
function roadmapChart(plan,data,mode){
 const t=tr,unit=roadmapUnit(plan),fmt=v=>roadmapValue(plan,v),win=roadmapZoomWindow(data),start=win.start,end=win.stop,target=data.target,all=[data.initial,data.actual,data.future];
 const clipped=all.flatMap(arr=>[...arr.filter(p=>p[0]>=start&&p[0]<=end),...[start,end].map(d=>[d,roadmapAt(arr,d,data.sessions)]).filter(p=>p[1]!==null)]);
 const values=clipped.map(p=>p[1]),lo=roadmapZoomMode==='month'?Math.min(0,...values):Math.min(...(values.length?values:[0])),hi=roadmapZoomMode==='month'?Math.max(1,target,...values):Math.max(...(values.length?values:[0]))+.00001;
 
 const raw=Math.max(data.sessions?1:.2,(hi-lo)/4),mag=10**Math.floor(Math.log10(Math.max(raw,.001))),nice=([1,2,2.5,5,10].find(v=>v*mag>=raw)||10)*mag,step=data.sessions?Math.max(1,Math.ceil(nice)):nice,min=Math.floor(lo/step)*step,max=Math.max(min+step,Math.ceil(hi/step)*step);
 const left=44,right=444,top=22,bottom=141,x=d=>left+(right-left)*(d-start)/(end-start),y=v=>bottom-(bottom-top)*(v-min)/(max-min||1);
 const color={initial:'#f9c575',actual:'#b6ef59',forecast:'#75d7fb'}[mode],grad='roadmap-pro-gradient-'+mode;
 const path=(arr,stairs=data.sessions)=>arr.map(([d,v],i)=>(i?stairs?'H'+x(d).toFixed(2)+'V'+y(v).toFixed(2):'L'+x(d).toFixed(2)+' '+y(v).toFixed(2):'M'+x(d).toFixed(2)+' '+y(v).toFixed(2))).join(' ');
 const line=(p,col,dash='',stairs=data.sessions,w=2.5)=>p.length?'<path d="'+path(p,stairs)+'" fill="none" stroke="'+col+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+(dash?'stroke-dasharray="'+dash+'"':'')+' vector-effect="non-scaling-stroke"/>':'';
 const fill=p=>p.length>1?'<path d="'+path(p)+'L'+x(p.at(-1)[0])+' '+bottom+'L'+x(p[0][0])+' '+bottom+'Z" fill="url(#'+grad+')"/>':'';
 const ticks=[];for(let v=min;v<=max+step/10&&ticks.length<10;v+=step)ticks.push(v);
 const dateFmt=new Intl.DateTimeFormat(db.language==='fa'?'fa-IR':'en-AU',{day:'numeric',month:'short',calendar:'gregory',timeZone:'UTC'}),date=n=>roadmapDate(plan,n),short=n=>dateFmt.format(journeyDate(date(n))),full=n=>roadmapDateLabel(date(n));
 const dates=[start],range=end-start,inc=roadmapZoomMode==='day'?1:roadmapZoomMode==='week'?7:range<=28?7:range<=70?14:range<=180?30:range<=365?60:Math.ceil(range/6);for(let i=start+inc;i<end-inc*.45;i+=inc)dates.push(i);dates.push(end);
 const marker=(n,c)=>n<start||n>end?'':'<line x1="'+x(n)+'" x2="'+x(n)+'" y1="12" y2="'+bottom+'" stroke="'+c+'" stroke-width="1.1" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>';
 const phases=mode==='initial'?roadmapPhases(plan,data).filter(p=>p.to>start&&p.from<end).map((p,i)=>'<rect x="'+x(Math.max(start,p.from))+'" y="'+top+'" width="'+(x(Math.min(end,p.to))-x(Math.max(start,p.from)))+'" height="'+(bottom-top)+'" fill="#f9c575" opacity="'+(i%2?.035:.075)+'"/>').join(''):'';
 const missed=mode==='actual'?data.calendar.missedDays.filter(n=>n>=start&&n<end).map(n=>'<rect x="'+x(n)+'" y="'+top+'" width="'+Math.max(.7,x(n+1)-x(n))+'" height="'+(bottom-top)+'" fill="#ff8977" opacity=".19"><title>'+full(n)+' · '+t('Scheduled workout not logged','تمرین برنامه‌ریزی‌شده ثبت نشده')+'</title></rect>').join(''):'';
 const targetLine=target<min||target>max?'':'<line x1="'+left+'" x2="'+right+'" y1="'+y(target)+'" y2="'+y(target)+'" stroke="#f9c575" stroke-opacity=".5" stroke-dasharray="3 4"/>';
 let curves=mode==='initial'?fill(data.initial)+line(data.initial,color,'6 4'):line(data.initial,'#bd955a','4 7',data.sessions,1);
 if(mode==='actual'){
  curves+=fill(data.actual)+line(data.actual,color,data.sessions?'':'3 3');
  if(!data.sessions){
   curves+=data.actual.map(([d,v])=>'<circle cx="'+x(d)+'" cy="'+y(v)+'" r="3.5" fill="'+color+'" stroke="#102726" stroke-width="1.3"><title>'+full(d)+' · '+fmt(v)+' '+unit+'</title></circle>').join('');
   if(data.latest&&data.elapsed>data.latest[0])curves+=line([[data.latest[0],data.latest[1]],[data.elapsed,data.latest[1]]],color,'2 5',false,1.2);
  }
 }else if(mode==='forecast')curves+=line(data.actual,'#b6ef59',data.sessions?'':'3 3',data.sessions,1.4)+fill(data.future)+line(data.future,color,'6 4');
 const p=mode==='initial'?data.initial.at(-1):mode==='actual'?data.latest:data.future.at(-1);
 const endpoint=p&&p[0]>=start&&p[0]<=end&&p[1]>=min&&p[1]<=max?'<g class="roadmap-endpoint" style="--endpoint:'+color+'"><line x1="'+x(p[0])+'" x2="'+x(p[0])+'" y1="'+y(p[1])+'" y2="'+bottom+'" stroke="'+color+'" stroke-opacity=".35" stroke-dasharray="3 5" vector-effect="non-scaling-stroke"/><circle class="roadmap-end-halo" cx="'+x(p[0])+'" cy="'+y(p[1])+'" r="11" fill="'+color+'" opacity=".18"/><circle cx="'+x(p[0])+'" cy="'+y(p[1])+'" r="7" fill="'+color+'" opacity=".36"/><circle cx="'+x(p[0])+'" cy="'+y(p[1])+'" r="4.5" fill="'+color+'" stroke="#ebfff3" stroke-width=".9"><title>'+full(p[0])+' · '+fmt(p[1])+' '+unit+'</title></circle></g>':'';
 const label=mode==='initial'?t('Original plan chart','نمودار برآورد اولیه'):mode==='actual'?t('Recorded progress chart','نمودار روند واقعی'):t('Updated forecast chart','نمودار پیش‌بینی جدید');
 return '<svg class="roadmap-pro-chart" data-road-chart="'+mode+'" viewBox="0 0 458 168" role="img" aria-label="'+label+'"><defs><linearGradient id="'+grad+'" x1="0" x2="0" y1="0" y2="1"><stop stop-color="'+color+'" stop-opacity=".24"/><stop offset="1" stop-color="'+color+'" stop-opacity=".01"/></linearGradient><clipPath id="roadmap-clip-'+mode+'"><rect x="'+left+'" y="'+top+'" width="'+(right-left)+'" height="'+(bottom-top)+'"/></clipPath></defs><rect x="'+left+'" y="'+top+'" width="'+(right-left)+'" height="'+(bottom-top)+'" rx="4" fill="#102826"/>'+phases+(mode!=='initial'&&data.elapsed<end?'<rect x="'+x(Math.max(start,data.elapsed))+'" y="'+top+'" width="'+(right-x(Math.max(start,data.elapsed)))+'" height="'+(bottom-top)+'" fill="#75d7fb" opacity=".04"/>':'')+missed+ticks.map(v=>'<line x1="'+left+'" y1="'+y(v)+'" x2="'+right+'" y2="'+y(v)+'" stroke="#36564f" stroke-opacity=".65" stroke-width=".7"/><text x="'+(left-5)+'" y="'+(y(v)+3)+'" text-anchor="end" fill="#b6cec4" font-size="10">'+fmt(v)+'</text>').join('')+dates.map(n=>'<line x1="'+x(n)+'" x2="'+x(n)+'" y1="'+top+'" y2="'+bottom+'" stroke="#36564f" stroke-opacity=".45"/><text x="'+x(n)+'" y="157" text-anchor="'+(n===start?'start':n===end?'end':'middle')+'" fill="#c4d6cc" font-size="10">'+esc(short(n))+'</text>').join('')+targetLine+marker(data.span,'#f9c575')+marker(data.elapsed,'#789a8e')+(data.projected!==null&&data.projected!==data.span?marker(data.projected,'#75d7fb'):'')+'<g clip-path="url(#roadmap-clip-'+mode+')">'+curves+'</g>'+endpoint+'<line data-road-cursor x1="'+x(Math.max(start,Math.min(end,roadmapCursor??data.elapsed)))+'" x2="'+x(Math.max(start,Math.min(end,roadmapCursor??data.elapsed)))+'" y1="'+top+'" y2="'+bottom+'" stroke="#e7ffee" opacity=".55" stroke-width="1"/></svg>';
}
let roadmapInspector=null;
function roadmapScrub(el){
 if(!roadmapInspector)return;const {plan,data}=roadmapInspector,win=roadmapZoomWindow(data),n=Math.max(win.start,Math.min(win.stop,Number(el.value)||0)),t=tr;roadmapCursor=n;
 for(const line of document.querySelectorAll('[data-road-cursor]')){const x=44+400*(n-win.start)/(win.stop-win.start);line.setAttribute('x1',x);line.setAttribute('x2',x);}
 const vals=[roadmapAt(data.initial,n,data.sessions),n<=data.elapsed?roadmapAt(data.actual,n,data.sessions,!data.sessions):null,roadmapAt(data.future,n,data.sessions)];
 const status=data.calendar.past[n],label=status?.did?t('Training logged','تمرین ثبت شده'):status?.missed?t('Scheduled workout unlogged','تمرین برنامه‌ریزی‌شده ثبت نشده'):status?.expected?t('Scheduled today','تمرین امروز'):status?t('Rest / no scheduled session','استراحت / بدون برنامه'):t('Future date','تاریخ آینده');
 const out=document.getElementById('roadmap-scrub-output');if(out)out.innerHTML='<b>'+roadmapDateLabel(roadmapDate(plan,n))+'</b><small>'+label+'</small>'+vals.map((v,i)=>'<span style="--series:'+['#f9c575','#b6ef59','#75d7fb'][i]+'">'+[t('Original','اولیه'),t('Actual','واقعی'),t('Updated','جدید')][i]+'<strong>'+(v===null?'—':roadmapValue(plan,v)+' '+roadmapUnit(plan))+'</strong></span>').join('');
}
function roadmapDashboardCharts(plan,data){
 const t=tr,c=data.calendar,fmt=trackFormat,unit=roadmapUnit(plan),d=n=>roadmapDateLabel(roadmapDate(plan,n)),date=v=>roadmapDateLabel(v),end=Math.max(1,data.span,data.elapsed,data.projected||0),diff=data.projected===null?null:data.projected-data.span,amount=v=>roadmapValue(plan,v)+' '+unit;
 roadmapInspector={plan,data,end};if(roadmapCursor===null)roadmapCursor=data.elapsed;const zoomWin=roadmapZoomWindow(data);
 const dates='<div class="roadmap-date-strip"><div><small>'+t('Start','شروع')+'</small><b>'+date(plan.start)+'</b></div><div class="roadmap-original-date"><small>'+t('Initial deadline · fixed','تاریخ هدف اولیه · ثابت')+'</small><b>'+date(plan.end)+'</b></div><div class="roadmap-new-date"><small>'+t('Updated finish','پایان پیش‌بینی جدید')+'</small><b>'+(data.projected===null?'—':d(data.projected))+'</b><small>'+(diff===null?t('More data needed','نیازمند دادهٔ بیشتر'):diff===0?t('On schedule','طبق برنامه'):fmt(Math.abs(diff))+' '+(diff>0?t('days later','روز دیرتر'):t('days earlier','روز زودتر')))+'</small></div></div>';
 const phases='<div class="roadmap-phase-strip">'+roadmapPhases(plan,data).map((p,i)=>'<article><span>0'+(i+1)+'</span><strong>'+p.title+'</strong><time>'+d(p.from)+' – '+d(p.to)+'</time><small>'+p.note+'</small></article>').join('')+'</div>';
 const milestones=roadmapSavedPoints(plan),coach=milestones.length?'<div class="roadmap-milestones">'+milestones.map(([date,p,label])=>'<div><time>'+roadmapDateLabel(date)+'</time><b>'+esc(label||t('Coach milestone','مرحلهٔ مربی'))+'</b><strong>'+amount(data.target*p/100)+'</strong></div>').join('')+'</div>':'';
 const profile=plan.context||{},experience={Beginner:t('Beginner','مبتدی'),Intermediate:t('Intermediate','متوسط'),Advanced:t('Advanced','پیشرفته')}[profile.experience]||t('Experience not set','تجربه ثبت نشده');
 const inputs='<div class="roadmap-profile-note"><span>'+experience+'</span><span>'+fmt(profile.per||plan.per||0)+' '+t('sessions / week','جلسه در هفته')+'</span>'+(!data.sessions?'<span>'+t('Baseline → target','شروع ← هدف')+' <bdi dir="ltr">'+roadmapValue(plan,plan.baseline)+' → '+roadmapValue(plan,plan.target)+'</bdi> '+unit+'</span>':'')+'</div>'+(profile.limitations?'<small class="roadmap-note">'+t('A limitation was recorded at plan creation; exercise choice and workload need review before increasing frequency.','در زمان ثبت برنامه محدودیت جسمی وارد شده؛ پیش از افزایش تعداد جلسات، نوع حرکت و فشار تمرین بررسی شود.')+'</small>':'');
 const metricLabel=data.sessions?t('Cumulative sessions','جلسات تجمعی'):plan.target<plan.baseline?t('Reduction vs starting measurement','کاهش اندازه نسبت به شروع'):t('Increase vs starting measurement','افزایش اندازه نسبت به شروع');
 const panel=(mode,no,title,sub,value,more)=>'<article class="roadmap-pro-panel roadmap-'+mode+'"><div class="roadmap-pro-head"><div><span class="roadmap-pro-badge">'+no+'</span><h4>'+title+'</h4><small>'+sub+'</small></div><div class="roadmap-pro-value">'+value+'</div></div><div class="roadmap-pro-unit">'+metricLabel+' · '+unit+'</div>'+roadmapChart(plan,data,mode)+more+'</article>';
 const recent=c.past.slice(-35),strip='<div class="roadmap-calendar-days">'+recent.map(p=>'<span class="'+(p.did?'done':p.missed?'missed':p.expected?'due':'rest')+'" title="'+esc(d(p.i)+' · '+(p.did?t('Logged','ثبت شده'):p.missed?t('Unlogged','ثبت نشده'):p.expected?t('Scheduled','برنامه'):t('Rest','استراحت')))+'">'+fmt(journeyDate(roadmapDate(plan,p.i)).getUTCDate())+'</span>').join('')+'</div>';
 const training='<div class="roadmap-training"><strong>'+t('Training log • green logged, red unlogged, grey rest','ثبت تمرین • سبز ثبت‌شده، قرمز ثبت‌نشده، خاکستری استراحت')+'</strong><div class="roadmap-training-stats">'+[[t('Logged','ثبت‌شده'),c.count],[t('Due','موعد رسیده'),c.due],[t('Unlogged','ثبت‌نشده'),c.missed],[t('Net backlog','عقب‌افتادگی خالص'),c.backlog]].map(([name,v])=>'<span>'+name+'<b>'+fmt(v)+'</b></span>').join('')+'</div>'+strip+'<small>'+t('A missed log is not evidence of body change.','تمرین ثبت‌نشده نشانهٔ تغییر قطعی بدن نیست.')+'</small></div>';
 const forecastNote=data.projected===null?t('More consistent measurements are needed to update the body target date.','برای تغییر تاریخ هدف بدن، اندازه‌گیری منظم بیشتری لازم است.'):data.sessions?t('Assuming the original weekly schedule continues. No additional sessions are automatically prescribed.','با فرض ادامهٔ برنامهٔ هفتگی اولیه؛ جلسهٔ اضافه خودکار تجویز نمی‌شود.'):t('Estimate assumes the observed trend continues.','برآورد با فرض ادامهٔ روند اندازه‌گیری‌شده.');
 const sessionForecast=!data.sessions&&c.projected!==null?'<div class="roadmap-session-eta"><small>'+t('Projected training-plan completion (separate from body goal)','پایان تخمینی برنامهٔ تمرین (جدا از هدف بدن)')+'</small><b>'+d(c.projected)+'</b></div>':'';
 const inspector='<div class="roadmap-inspector"><div id="roadmap-scrub-output" aria-live="polite"><b>'+d(data.elapsed)+'</b><small>'+t('Move across exact dates to compare the three curves.','برای مقایسهٔ سه مسیر، روی تاریخ‌ها حرکت کن.')+'</small></div><input type="range" id="roadmap-slider" min="'+zoomWin.start+'" max="'+zoomWin.stop+'" step="1" value="'+Math.max(zoomWin.start,Math.min(zoomWin.stop,roadmapCursor??data.elapsed))+'" aria-label="'+t('Inspect date','بررسی تاریخ')+'" oninput="roadmapScrub(this)" style="direction:ltr"></div>';
 const note=!data.sessions&&!milestones.length?'<p class="roadmap-note">'+t('The default orange curve is a calculated pacing scenario: time for first review, then the remaining target spread over the remaining dates. This is not a biological prediction. Coach milestones can set changing slopes and plateaus.','نارنجی پیش‌فرض، سناریوی محاسبه‌شدهٔ زمان‌بندی است: زمان بررسی اولیه، سپس مقدار هدف در بازهٔ باقی‌مانده. این پیش‌بینی قطعیِ واکنش بدن نیست؛ مربی می‌تواند شیب‌ها و بازه‌های ثابت را با مرحله‌های عددی مشخص کند.')+'</p>':'';
 return dates+inputs+roadmapZoomControls(plan,data)+panel('initial','01',t('Original plan','برآورد اولیه'),t('Fixed date • planned milestones','تاریخ ثابت • مراحل برنامه'),amount(data.target),phases+coach+note)+panel('actual','02',t('Recorded progress','روند واقعی'),data.sessions?t('Daily sessions • plateau when no new log','ثبت روزانه • خط صاف در روز بدون تمرین'):t('Measured points • dashed last-known value is not a new measurement','نقاط اندازه‌گیری • خط‌چین مقدار آخرین ثبت است، نه اندازهٔ جدید'),data.latest?amount(data.latest[1]):'—',training)+panel('forecast','03',t('Updated forecast','پیش‌بینی جدید'),t('Original deadline stays fixed','تاریخ اولیه جابه‌جا نمی‌شود'),data.projected===null?'—':d(data.projected),'<p class="roadmap-note">'+forecastNote+'</p>'+sessionForecast)+inspector+'<details class="roadmap-evidence"><summary>'+t('Evidence and interpretation','مبنای علمی و تفسیر')+'</summary><p>'+t('Early resistance-training measurements may reflect swelling and repair as well as growth. Body changes depend on training, nutrition, recovery and individual factors. The first review interval is not a claim that fat or weight cannot change.','اندازه‌گیری اولیهٔ تمرین مقاومتی ممکن است علاوه بر رشد، بازتاب تورم و ترمیم باشد. تغییر بدن به تمرین، تغذیه، ریکاوری و ویژگی‌های فرد بستگی دارد. بازهٔ بررسی اول به معنی عدم تغییر قطعی چربی یا وزن نیست.')+'</p><a href="https://pubmed.ncbi.nlm.nih.gov/26280652/" target="_blank" rel="noopener">'+t('Resistance training study','پژوهش تمرین مقاومتی')+'</a> · <a href="https://www.cdc.gov/healthy-weight-growth/losing-weight/index.html" target="_blank" rel="noopener">CDC</a> · <a href="https://www.health.gov.au/topics/physical-activity/24-hour-movement-guidelines-for-all-australians/recommendations-for-adults-18-to-64-years" target="_blank" rel="noopener">'+t('Australian activity recommendations','راهنمای فعالیت استرالیا')+'</a></details>';
}
function roadmapPanel(m){
 const t=tr,plan=roadmapInitial(m),defaultEnd=m.late||m.available||m.event;
 const options=[['sessions','Training plan','برنامهٔ تمرینی'],...roadmapMetrics].map(([k,en,fa])=>'<option value="'+k+'" '+(plan?.metric===k?'selected':'')+'>'+t(en,fa)+'</option>').join('');
 const target=plan?.metric==='weight'&&trackUnit('weight')==='lb'?plan.target*2.20462262:plan?.target,points=plan?roadmapSavedPoints(plan):[];
 const settings='<details class="jy-settings"><summary id="roadmap-settings">'+t('Measurable goal / new roadmap','هدف قابل اندازه‌گیری / نقشهٔ جدید')+'</summary><form onsubmit="event.preventDefault();roadmapSetPlan(this)"><small>'+t('Use an actual body measurement and your planned time window or a coach estimate.','اندازهٔ واقعی بدن و بازهٔ برنامه یا برآورد مربی را ثبت کن.')+'</small><label>'+t('Progress measure','معیار پیشرفت')+'<select name="metric">'+options+'</select></label><label>'+t('Target measurement, if applicable','عدد هدف در واحد اندازه‌گیری (در صورت نیاز)')+'<input type="number" name="target" min="0.01" step="any" value="'+esc(Number.isFinite(target)?Math.round(target*100)/100:'')+'"></label><label>'+t('Initial finish date','تاریخ پایان اولیه')+'<input required type="date" name="end" value="'+esc(plan?.end||(defaultEnd?roadmapISO(defaultEnd):''))+'"></label><div class="roadmap-checkpoint"><small>'+t('Optional coach milestones • up to three, can set flat intervals','مرحله‌های اختیاری مربی • تا سه نقطه، برای تعریف شیب یا بازهٔ ثابت')+'</small>'+Array.from({length:3},(_,i)=>{let p=points[i]||[];return '<div class="roadmap-phase-input"><label>'+t('Milestone name','عنوان مرحله')+'<input name="phaseName'+i+'" maxlength="60" value="'+esc(p[2]||'')+'"></label><label>'+t('Date','تاریخ')+'<input name="phaseDate'+i+'" type="date" value="'+esc(p[0]||'')+'"></label><label>'+t('Progress to target %','درصد مسیر تا هدف')+'<input name="phaseProgress'+i+'" type="number" min="0" max="100" step="any" value="'+esc(p[1]??'')+'"></label></div>'}).join('')+'</div><button class="primary" type="submit">'+t('Save initial roadmap','ثبت نقشهٔ اولیه')+'</button></form></details>';
 if(!plan)return '<section class="roadmap-data"><p>'+t('Set a time window and measurable target to create your initial roadmap.','برای ساخت نقشهٔ اولیه بازهٔ زمانی و هدف قابل اندازه‌گیری تعیین کن.')+'</p>'+settings+'</section>';
 const data=roadmapData(plan,todayISO(),db.logs.filter(wpSessionPerformed).map(x=>x.date),roadmapReadings(plan.metric));
 return '<section class="roadmap-data roadmap-pro"><h4>'+roadmapMetricLabel(plan.metric)+'</h4><small>'+t('Three comparable charts • shared dates and real units','سه نمودار قابل مقایسه • تاریخ و واحد واقعی مشترک')+'</small>'+roadmapDashboardCharts(plan,data)+settings+'</section>';
}
