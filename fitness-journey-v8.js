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
  const body='<div class="roadmap-bodies">'+journeyPicture('current',p)+journeyPicture('target',p)+'</div>'+roadmapPanel(m);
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
function roadmapProfileKey(p=db.profile){return JSON.stringify([p.goal,p.weightGoalMode,p.goalWeight,p.goalWeightUnit,p.goalWaistTarget,p.goalArmTarget,p.currentBody,p.targetBody,p.event,p.flexNumber,p.flexUnit,p.duration,p.daysPerWeek]);}
function roadmapProfileEdited(){const old=db.roadmapPlan;if(old?.profileKey&&old.profileKey!==roadmapProfileKey()){db.roadmapHistory=[...(Array.isArray(db.roadmapHistory)?db.roadmapHistory:[]),old];delete db.roadmapPlan;save();}}
function roadmapInitial(m){
 const prior=db.roadmapPlan;
 if(prior&&journeyDate(prior.start)&&journeyDate(prior.end)&&roadmapDays(prior.start,prior.end)>0&&roadmapDays(prior.start,prior.end)<=3650){
  if(!prior.context||!prior.profileKey){if(!prior.context)prior.context=roadmapContext(m.p,{per:prior.per},roadmapDays(prior.start,prior.end));if(!prior.profileKey)prior.profileKey=roadmapProfileKey(m.p);save();}
  return prior;
 }
 if(!m.savedStart&&!m.available&&!m.event&&!m.forecast)return null;
 const start=roadmapISO(m.start),finish=m.late||m.available||m.event;
 if(!finish||finish<=m.start)return null;
 const end=roadmapISO(finish),span=roadmapDays(start,end);if(span>3650)return null;
 const plan={start,end,source:m.forecast?'coach':'window',per:m.per,days:m.planDays.slice(),metric:'sessions',context:roadmapContext(m.p,m,span)};
 const choices=[...(weightGoalMode()!=='None'?[['weight',m.p.goalWeight,m.p.goalWeightUnit||m.p.weightUnit]]:[]),['waist',m.p.goalWaistTarget,'cm'],['arm',m.p.goalArmTarget,'cm']];
 for(const [metric,raw,unit] of choices){
  const base=roadmapReadings(metric).filter(([d])=>d<=start).at(-1),v=dashNum(raw),target=v===null?null:roadmapCanonical(metric,v,unit);
  if(base&&base[1]>0&&target>0&&Math.abs(target-base[1])>.001){Object.assign(plan,{metric,baseline:base[1],target});break;}
 }
 if(plan.metric==='sessions'&&!plan.per)return null;
 plan.profileKey=roadmapProfileKey(m.p);db.roadmapPlan=plan;save();return plan;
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
 plan.profileKey=roadmapProfileKey(m.p);db.roadmapPlan=plan;if(save()){if(page==='Onboarding'&&step===12){const y=window.scrollY;wizard();requestAnimationFrame(()=>{const d=document.getElementById('roadmap-settings');if(d?.parentElement)d.parentElement.open=true;window.scrollTo(0,y)})}else journeyRefresh('roadmap-settings');}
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

let roadmapZoomMode='month',roadmapZoomLeft=0,roadmapCursor=null,roadmapInspector=null,roadmapGesture=null;
function roadmapBlue(data){
 if(data.future.length)return {points:data.future,finish:data.projected,fallback:false};
 if(data.projected!==null)return {points:[],finish:data.projected,fallback:false};
 const last=data.latest,initial=data.initial;
 if(!last||!initial.length||last[0]>=data.span||data.target<=last[1])return {points:[],finish:null,fallback:true};
 const planned=roadmapAt(initial,last[0],data.sessions),remaining=data.target-(planned??0);
 if(remaining<=0)return {points:[[last[0],last[1]],[data.span,data.target]],finish:data.span,fallback:true};
 const points=[[last[0],last[1]],...initial.filter(p=>p[0]>last[0]).map(([d,v])=>[d,last[1]+(data.target-last[1])*(v-planned)/remaining])];
 return {points,finish:data.span,fallback:true};
}
function roadmapZoomWindow(data,detail=true){
 const p=roadmapBlue(data),total=Math.max(1,data.span,data.elapsed,p.finish||0),mode=detail?roadmapZoomMode:'month',width=mode==='day'?7:mode==='week'?56:total;
 const start=mode==='month'?0:Math.max(0,Math.min(Math.max(0,total-width),roadmapZoomLeft));
 return {total,start,stop:Math.max(start+1,Math.min(total,start+width)),width,mode};
}
function roadmapZoomSet(mode){
 if(!['month','week','day'].includes(mode)||!roadmapInspector)return;
 const {data}=roadmapInspector,center=roadmapCursor??data.elapsed;roadmapZoomMode=mode;roadmapZoomLeft=Math.max(0,Math.floor(center-(mode==='day'?3:mode==='week'?28:0)));roadmapZoomRefresh();
}
function roadmapZoomMove(direction){
 if(!roadmapInspector||roadmapZoomMode==='month')return;
 let win=roadmapZoomWindow(roadmapInspector.data);roadmapZoomLeft=win.start+Math.sign(direction)*win.width;win=roadmapZoomWindow(roadmapInspector.data);
 roadmapCursor=Math.max(win.start,Math.min(win.stop,roadmapCursor??win.start));roadmapZoomRefresh();
}
function roadmapZoomControls(plan,data){
 const win=roadmapZoomWindow(data),t=tr;
 return '<div class="roadmap-zoom-controls"><div class="roadmap-zoom-buttons">'+[['month',t('Monthly','ماهانه')],['week',t('Weekly','هفتگی')],['day',t('Daily','روزانه')]].map(([k,v])=>'<button type="button" data-road-zoom="'+k+'" aria-pressed="'+(roadmapZoomMode===k)+'" onclick="roadmapZoomSet(\''+k+'\')">'+v+'</button>').join('')+'</div><div class="roadmap-zoom-nav"><button type="button" id="roadmap-prev" onclick="roadmapZoomMove(-1)" '+(win.start===0?'disabled':'')+' aria-label="'+t('Previous period','بازهٔ قبل')+'">‹</button><b id="roadmap-zoom-label">'+roadmapDateLabel(roadmapDate(plan,win.start))+' – '+roadmapDateLabel(roadmapDate(plan,win.stop))+'</b><button type="button" id="roadmap-next" onclick="roadmapZoomMove(1)" '+(win.stop>=win.total?'disabled':'')+' aria-label="'+t('Next period','بازهٔ بعد')+'">›</button></div><small>'+t('Pinch to zoom or choose a period; swipe to move.','با دو انگشت بزرگ یا کوچک کن، یا بازه را انتخاب کن؛ برای جابه‌جایی بکش.')+'</small></div>';
}
function roadmapZoomRefresh(){
 if(!roadmapInspector)return;const {plan,data}=roadmapInspector,win=roadmapZoomWindow(data);
 const node=document.getElementById('roadmap-detail-chart');if(node)node.innerHTML=roadmapCombinedChart(plan,data,true);
 const label=document.getElementById('roadmap-zoom-label');if(label)label.textContent=roadmapDateLabel(roadmapDate(plan,win.start))+' – '+roadmapDateLabel(roadmapDate(plan,win.stop));
 for(const el of document.querySelectorAll('[data-road-zoom]'))el.setAttribute('aria-pressed',String(el.dataset.roadZoom===roadmapZoomMode));
 const prev=document.getElementById('roadmap-prev'),next=document.getElementById('roadmap-next');if(prev)prev.disabled=win.start===0;if(next)next.disabled=win.stop>=win.total;
 const slider=document.getElementById('roadmap-slider');if(slider){slider.min=win.start;slider.max=win.stop;slider.value=Math.max(win.start,Math.min(win.stop,roadmapCursor??data.elapsed));roadmapScrub(slider);}
}
function roadmapOpenDetails(){
 if(!roadmapInspector)return;const {plan,data}=roadmapInspector,dlg=document.getElementById('roadmap-dialog');if(!dlg)return;
 roadmapZoomMode='month';roadmapZoomLeft=0;roadmapCursor=data.elapsed;dlg.querySelector('.roadmap-dialog-body').innerHTML=roadmapDetailHTML(plan,data);
 if(typeof dlg.showModal==='function'){if(!dlg.open)dlg.showModal()}else dlg.setAttribute('open','');roadmapZoomRefresh();
}
function roadmapCloseDetails(){const dlg=document.getElementById('roadmap-dialog');if(!dlg)return;if(typeof dlg.close==='function')dlg.close();else dlg.removeAttribute('open');roadmapGesture=null;}
function roadmapTouchStart(e,overview=false){e.stopPropagation();const t=e.touches;if(t.length===2){roadmapGesture={pinch:Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY),changed:false,overview};}else if(t.length===1)roadmapGesture={x:t[0].clientX,y:t[0].clientY,overview};}
function roadmapTouchMove(e){e.stopPropagation();if(!roadmapGesture)return;const t=e.touches;if(t.length===2&&roadmapGesture.pinch){if(e.cancelable)e.preventDefault();if(roadmapGesture.changed)return;const ratio=Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)/roadmapGesture.pinch,levels=['month','week','day'],i=levels.indexOf(roadmapZoomMode);if(roadmapGesture.overview){if(ratio>1.23){roadmapGesture.changed=true;roadmapOpenDetails();roadmapZoomSet('week');}return;}if(ratio>1.28&&i<2||ratio<.78&&i>0){roadmapGesture.changed=true;roadmapZoomSet(levels[i+(ratio>1?1:-1)])}}else if(t.length===1&&roadmapGesture.x!=null&&Math.abs(t[0].clientX-roadmapGesture.x)>Math.abs(t[0].clientY-roadmapGesture.y)*1.4&&roadmapZoomMode!=='month'){if(e.cancelable)e.preventDefault();}}
function roadmapTouchEnd(e){e.stopPropagation();const g=roadmapGesture,point=e.changedTouches?.[0];if(g&&g.x!=null&&point&&!g.changed){const dx=point.clientX-g.x,dy=point.clientY-g.y;if(!g.overview&&Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.4)roadmapZoomMove(dx<0?1:-1);}if(!e.touches?.length)roadmapGesture=null;}
let roadmapLastWheel=0,roadmapWheelX=0,roadmapTrackpadGesture=null;
function roadmapWheel(e,overview=false){
 if(e.ctrlKey){if(e.cancelable)e.preventDefault();e.stopPropagation();if(Date.now()-roadmapLastWheel<300)return;roadmapLastWheel=Date.now();if(overview){if(e.deltaY<0){roadmapOpenDetails();roadmapZoomSet('week')}return;}const levels=['month','week','day'],pos=levels.indexOf(roadmapZoomMode),next=pos+(e.deltaY<0?1:-1);if(next>=0&&next<levels.length)roadmapZoomSet(levels[next]);return;}
 if(!overview&&roadmapZoomMode!=='month'&&Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.15){if(e.cancelable)e.preventDefault();e.stopPropagation();roadmapWheelX+=e.deltaX;if(Math.abs(roadmapWheelX)>65){roadmapZoomMove(roadmapWheelX>0?1:-1);roadmapWheelX=0;}}
}
if(typeof document!=='undefined'){
 document.addEventListener('gesturestart',e=>{const chart=e.target?.closest?.('.roadmap-overview-plot,.roadmap-detail-plot');if(!chart)return;if(e.cancelable)e.preventDefault();e.stopPropagation();roadmapTrackpadGesture={overview:chart.classList.contains('roadmap-overview-plot'),changed:false};},{passive:false});
 document.addEventListener('gesturechange',e=>{const g=roadmapTrackpadGesture;if(!g)return;if(e.cancelable)e.preventDefault();e.stopPropagation();if(g.changed)return;const scale=Number(e.scale);if(g.overview){if(scale>1.2){g.changed=true;roadmapOpenDetails();roadmapZoomSet('week');}return;}const modes=['month','week','day'],i=modes.indexOf(roadmapZoomMode);if(scale>1.24&&i<2||scale<.8&&i>0){g.changed=true;roadmapZoomSet(modes[i+(scale>1?1:-1)]);}},{passive:false});
 document.addEventListener('gestureend',e=>{if(roadmapTrackpadGesture){if(e.cancelable)e.preventDefault();e.stopPropagation();roadmapTrackpadGesture=null;}},{passive:false});
}
function roadmapAbsolute(plan,v){return v===null||v===undefined?null:plan.metric==='sessions'?v:plan.baseline+Math.sign(plan.target-plan.baseline)*v;}
function roadmapCombinedChart(plan,data,detail=false){
 const t=tr,unit=roadmapUnit(plan),fmt=v=>roadmapValue(plan,v),blue=roadmapBlue(data),win=roadmapZoomWindow(data,detail),start=win.start,end=win.stop,target=data.target,all=[data.initial,data.actual,blue.points];
 const absolute=v=>roadmapAbsolute(plan,v),values=all.flat().map(p=>p[1]).filter(Number.isFinite),lo=Math.min(0,...values),hi=Math.max(Number.isFinite(target)?target:0,...values);
 // Keep the measurement scale fixed across time zooms. Only the date axis changes.
 const raw=Math.max(data.sessions?1:.5,(hi-lo)/4),mag=10**Math.floor(Math.log10(raw)),nice=([1,2,2.5,5,10].find(v=>v*mag>=raw)||10)*mag,step=data.sessions?Math.max(1,Math.ceil(nice)):nice,min=lo,max=Math.max(lo+Math.max(.01,Math.min(step,hi-lo||step)),hi);
 const W=detail?Math.max(410,Math.min(900,typeof window==='undefined'?720:window.innerWidth-30)):458,H=detail?(W<520?258:300):220,left=detail?52:43,right=W-18,top=23,bottom=H-34,x=d=>left+(right-left)*(d-start)/(end-start),yAxis=v=>bottom-(bottom-top)*(v-min)/(max-min||1),y=v=>yAxis(v),id=detail?'road-detail':'road-overview';
 const colors=['#f9c575','#b6ef59','#75d7fb'],path=(arr,stairs=data.sessions)=>arr.map(([d,v],i)=>(i?stairs?'H'+x(d).toFixed(2)+'V'+y(v).toFixed(2):'L'+x(d).toFixed(2)+' '+y(v).toFixed(2):'M'+x(d).toFixed(2)+' '+y(v).toFixed(2))).join(' ');
 const line=(p,col,dash='',stairs=data.sessions,width=2.6,offset=0)=>p.length?'<path d="'+path(p,stairs)+'" fill="none" stroke="'+col+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" '+(dash?'stroke-dasharray="'+dash+'" stroke-dashoffset="'+offset+'"':'')+' vector-effect="non-scaling-stroke"/>':'';
 const fill=(p,col)=>p.length>1?'<path d="'+path(p)+'L'+x(p.at(-1)[0])+' '+bottom+'L'+x(p[0][0])+' '+bottom+'Z" fill="'+col+'" opacity=".065"/>':'';
 const ticks=[min];for(let v=Math.ceil(min/step)*step;v<hi;v+=step){if(v>min+step*.25&&v<hi-step*.25&&ticks.length<9)ticks.push(v);}if(hi>min)ticks.push(hi);if(!data.sessions&&target>min&&target<hi&&!ticks.some(v=>Math.abs(v-target)<step*.22)){ticks.push(target);ticks.sort((a,b)=>a-b);}
 const f=new Intl.DateTimeFormat(db.language==='fa'?'fa-IR':'en-AU',{day:'numeric',month:'short',calendar:'gregory',timeZone:'UTC'}),dates=[start],range=end-start,inc=win.mode==='day'?1:win.mode==='week'?7:range<=28?7:range<=70?14:range<=180?30:range<=365?60:Math.ceil(range/6);for(let j=start+inc;j<end-inc*.45;j+=inc)dates.push(j);dates.push(end);
 const date=n=>roadmapDateLabel(roadmapDate(plan,n)),short=n=>f.format(journeyDate(roadmapDate(plan,n)));
 const marker=(d,c)=>d<start||d>end?'':'<line x1="'+x(d)+'" x2="'+x(d)+'" y1="'+top+'" y2="'+bottom+'" stroke="'+c+'" stroke-opacity=".5" stroke-width="1" stroke-dasharray="4 6" vector-effect="non-scaling-stroke"/>';
 const grid=ticks.map(v=>'<line x1="'+left+'" x2="'+right+'" y1="'+yAxis(v)+'" y2="'+yAxis(v)+'" stroke="#355651" stroke-opacity=".75" stroke-width=".6"/><text x="'+(left-6)+'" y="'+(yAxis(v)+3)+'" text-anchor="end" font-size="'+(detail?12:10)+'" fill="#c2d9cc">'+fmt(absolute(v))+'</text>').join('')+dates.map(d=>'<line x1="'+x(d)+'" x2="'+x(d)+'" y1="'+top+'" y2="'+bottom+'" stroke="#355651" stroke-opacity=".45" stroke-width=".6"/><text x="'+x(d)+'" y="'+(bottom+20)+'" text-anchor="'+(d===start?'start':d===end?'end':'middle')+'" font-size="'+(detail?12:10)+'" fill="#bfd3c9">'+esc(short(d))+'</text>').join('');
 const missing=data.calendar.missedDays.filter(n=>n>=start&&n<end).map(n=>'<rect x="'+x(n)+'" y="'+top+'" width="'+Math.max(.7,x(n+1)-x(n))+'" height="'+(bottom-top)+'" fill="#ff8977" opacity=".15"><title>'+date(n)+' · '+t('Scheduled workout not logged','تمرین ثبت نشده')+'</title></rect>').join('');
 let paths=fill(data.initial,colors[0])+line(data.initial,colors[0],'7 5',data.sessions,2.5);
 paths+=fill(data.actual,colors[1])+line(data.actual,colors[1],data.sessions?'':'3 3',data.sessions,2.8);
 if(!data.sessions&&data.latest&&data.latest[0]<data.elapsed)paths+=line([[data.latest[0],data.latest[1]],[data.elapsed,data.latest[1]]],colors[1],'2 5',false,1.3);
 if(!data.sessions)paths+=data.actual.filter(p=>p[0]>=start&&p[0]<=end).map(p=>'<circle cx="'+x(p[0])+'" cy="'+y(p[1])+'" r="3" fill="'+colors[1]+'"><title>'+date(p[0])+' · '+fmt(absolute(p[1]))+' '+unit+'</title></circle>').join('');
 paths+=line(blue.points,colors[2],blue.fallback?'2 6':'7 4',data.sessions,blue.fallback?2:2.6,blue.fallback?4:0);
 const endpoint=(p,c,halo=11,core=true)=>!p||p[0]<start||p[0]>end||p[1]<min||p[1]>max?'':'<g style="--endpoint:'+c+'"><line x1="'+x(p[0])+'" x2="'+x(p[0])+'" y1="'+y(p[1])+'" y2="'+bottom+'" stroke="'+c+'" stroke-opacity=".32" stroke-dasharray="3 5" vector-effect="non-scaling-stroke"/><circle class="roadmap-end-halo" cx="'+x(p[0])+'" cy="'+y(p[1])+'" r="'+halo+'" fill="'+c+'" opacity=".17"/>'+(core?'<circle cx="'+x(p[0])+'" cy="'+y(p[1])+'" r="4.6" fill="'+c+'" stroke="#e7fff0" stroke-width=".8"><title>'+date(p[0])+' · '+fmt(absolute(p[1]))+' '+unit+'</title></circle>':'')+'</g>';
 const origEnd=data.initial.at(-1),blueEnd=blue.points.at(-1),same=origEnd&&blueEnd&&origEnd[0]===blueEnd[0]&&Math.abs(origEnd[1]-blueEnd[1])<.01;
 const last=data.latest,blueStart=blue.points[0],sameStart=last&&blueStart&&last[0]===blueStart[0]&&Math.abs(last[1]-blueStart[1])<.01;
 const dots=endpoint(origEnd,colors[0],same?14:10)+endpoint(blueEnd,colors[2],10,!same)+endpoint(blueStart,colors[2],14,!sameStart)+endpoint(last,colors[1],9,true);
 const cursor=Math.max(start,Math.min(end,roadmapCursor??data.elapsed)),cursorx=x(cursor);
 return '<svg class="roadmap-combined-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+t('Combined original, actual and forecast roadmap','نمودار یکپارچهٔ برآورد اولیه، روند واقعی و پیش‌بینی تازه')+'"><defs><clipPath id="'+id+'-clip"><rect x="'+left+'" y="'+top+'" width="'+(right-left)+'" height="'+(bottom-top)+'"/></clipPath></defs><rect x="'+left+'" y="'+top+'" width="'+(right-left)+'" height="'+(bottom-top)+'" rx="5" fill="#102826"/>'+missing+grid+marker(data.span,colors[0])+marker(data.elapsed,'#829e90')+(blue.finish!==null&&blue.finish!==data.span?marker(blue.finish,colors[2]):'')+'<g clip-path="url(#'+id+'-clip)">'+paths+'</g>'+dots+(detail?'<line data-road-cursor data-left="'+left+'" data-width="'+(right-left)+'" x1="'+cursorx+'" x2="'+cursorx+'" y1="'+top+'" y2="'+bottom+'" stroke="#effff7" stroke-opacity=".46" stroke-width="1"/>':'')+'</svg>';
}
function roadmapScrub(el){
 if(!roadmapInspector)return;const {plan,data}=roadmapInspector,win=roadmapZoomWindow(data),n=Math.max(win.start,Math.min(win.stop,Number(el.value)||0)),t=tr;roadmapCursor=n;
 const line=document.querySelector('[data-road-cursor]');if(line){let x=Number(line.dataset.left)+Number(line.dataset.width)*(n-win.start)/(win.stop-win.start);line.setAttribute('x1',x);line.setAttribute('x2',x);}
 const blue=roadmapBlue(data),vals=[roadmapAt(data.initial,n,data.sessions),n<=data.elapsed?roadmapAt(data.actual,n,data.sessions,!data.sessions):null,roadmapAt(blue.points,n,data.sessions)],status=data.calendar.past[n];
 const label=status?.did?t('Training logged','تمرین ثبت شده'):status?.missed?t('Scheduled workout unlogged','تمرین ثبت نشده'):status?.expected?t('Scheduled today','تمرین امروز'):status?t('No scheduled session','بدون تمرین برنامه‌ریزی‌شده'):t('Future date','تاریخ آینده');
 const out=document.getElementById('roadmap-scrub-output');if(out)out.innerHTML='<b>'+roadmapDateLabel(roadmapDate(plan,n))+'</b><small>'+label+'</small>'+vals.map((v,i)=>'<span style="--series:'+['#f9c575','#b6ef59','#75d7fb'][i]+'">'+[t('Original','اولیه'),t('Actual','واقعی'),t('Forecast','پیش‌بینی')][i]+'<strong>'+(v===null?'—':roadmapValue(plan,roadmapAbsolute(plan,v))+' '+roadmapUnit(plan))+'</strong></span>').join('');
}
function roadmapLegend(){const t=tr;return '<div class="roadmap-combined-legend"><span style="color:#f9c575">┄ '+t('Initial','برآورد اولیه')+'</span><span style="color:#b6ef59">● '+t('Actual','روند واقعی')+'</span><span style="color:#75d7fb">┄ '+t('Forecast','پیش‌بینی جدید')+'</span></div>';}
function roadmapDateStrip(plan,data){const t=tr,p=roadmapBlue(data),d=n=>roadmapDateLabel(roadmapDate(plan,n)),diff=p.finish===null?null:p.finish-data.span;return '<div class="roadmap-date-strip"><div><small>'+t('Start','شروع')+'</small><b>'+roadmapDateLabel(plan.start)+'</b></div><div class="roadmap-original-date"><small>'+t('Initial estimate','برآورد اولیه')+'</small><b>'+roadmapDateLabel(plan.end)+'</b></div><div class="roadmap-new-date"><small>'+t('Latest estimate','آخرین برآورد')+'</small><b>'+(p.finish===null?'—':d(p.finish))+'</b><small>'+(p.fallback?t('Initial plan until new data','طبق برنامهٔ اولیه'):diff===0?t('On schedule','طبق برنامه'):diff===null?'—':trackFormat(Math.abs(diff))+' '+(diff>0?t('days later','روز دیرتر'):t('days earlier','روز زودتر')))+'</small></div></div>';}
function roadmapDetailHTML(plan,data){
 const t=tr,c=data.calendar,fmt=trackFormat,win=roadmapZoomWindow(data),d=n=>roadmapDateLabel(roadmapDate(plan,n));
 const phases='<section class="roadmap-detail-fold"><h4>'+t('Planned phases','مرحله‌های برآورد اولیه')+'</h4><div class="roadmap-phase-strip">'+roadmapPhases(plan,data).map((p,i)=>'<article><span>0'+(i+1)+'</span><strong>'+p.title+'</strong><time>'+d(p.from)+' – '+d(p.to)+'</time><small>'+p.note+'</small></article>').join('')+'</div>'+roadmapSavedPoints(plan).map(([date,n,name])=>'<div><b>'+esc(name||t('Coach milestone','مرحلهٔ مربی'))+'</b> · '+roadmapDateLabel(date)+' · '+fmt(n)+'%</div>').join('')+'<small>'+t('The original is a planning estimate, not a guarantee of physiological change.','برآورد اولیه یک سناریوی برنامه‌ریزی است، نه تضمین تغییر بدن.')+'</small></section>';
 const recent=c.past.slice(-35),training='<section class="roadmap-detail-fold"><h4>'+t('Training days','روزهای تمرین')+'</h4><div class="roadmap-training-stats">'+[[t('Logged','ثبت‌شده'),c.count],[t('Unlogged','ثبت‌نشده'),c.missed],[t('Net backlog','عقب‌افتادگی'),c.backlog]].map(([n,v])=>'<span>'+n+'<b>'+fmt(v)+'</b></span>').join('')+'</div><div class="roadmap-calendar-days">'+recent.map(p=>'<span class="'+(p.did?'done':p.missed?'missed':p.expected?'due':'rest')+'" title="'+esc(d(p.i))+'">'+fmt(journeyDate(roadmapDate(plan,p.i)).getUTCDate())+'</span>').join('')+'</div><small>'+t('Green logged; red not logged; grey rest.','سبز ثبت شده، قرمز ثبت نشده، خاکستری استراحت.')+'</small></section>';
 return roadmapDateStrip(plan,data)+roadmapLegend()+roadmapZoomControls(plan,data)+'<div class="roadmap-axis-label">'+(data.sessions?t('Cumulative sessions','تعداد جلسات تجمعی'):roadmapMetricLabel(plan.metric))+' · '+roadmapUnit(plan)+'</div><div id="roadmap-detail-chart" class="roadmap-detail-plot" onwheel="roadmapWheel(event)" ontouchstart="roadmapTouchStart(event)" ontouchmove="roadmapTouchMove(event)" ontouchend="roadmapTouchEnd(event)" ontouchcancel="roadmapGesture=null">'+roadmapCombinedChart(plan,data,true)+'</div><div class="roadmap-inspector"><div id="roadmap-scrub-output"><b>'+d(data.elapsed)+'</b></div><input type="range" id="roadmap-slider" min="'+win.start+'" max="'+win.stop+'" step="1" value="'+Math.max(win.start,Math.min(win.stop,roadmapCursor??data.elapsed))+'" aria-label="'+t('Inspect date','بررسی تاریخ')+'" oninput="roadmapScrub(this)" style="direction:ltr"></div>'+phases+training;
}
function roadmapDashboardCharts(plan,data){
 const t=tr,blue=roadmapBlue(data);roadmapInspector={plan,data};roadmapCursor=data.elapsed;
 const headline=data.sessions?t('Cumulative sessions','جلسات تجمعی'):roadmapMetricLabel(plan.metric);
 return roadmapDateStrip(plan,data)+'<div class="roadmap-overview"><div class="roadmap-overview-head"><small>'+headline+' · '+roadmapUnit(plan)+'</small><button type="button" class="roadmap-open-btn" onclick="roadmapOpenDetails()" aria-haspopup="dialog" aria-label="'+t('Expand roadmap','بزرگ‌نمایی نقشهٔ راه')+'"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6"/></svg> '+t('Expand','بزرگ‌نمایی')+'</button></div>'+roadmapLegend()+'<div class="roadmap-overview-plot" onwheel="roadmapWheel(event,true)" ontouchstart="roadmapTouchStart(event,true)" ontouchmove="roadmapTouchMove(event)" ontouchend="roadmapTouchEnd(event)" ontouchcancel="roadmapGesture=null">'+roadmapCombinedChart(plan,data,false)+'</div><div class="roadmap-overview-foot"><span>'+t('Logged sessions','تمرین ثبت‌شده')+' <b>'+trackFormat(data.calendar.count)+' / '+trackFormat(data.calendar.due)+'</b></span><span>'+(blue.fallback?t('Forecast follows initial plan until more data','پیش‌بینی فعلاً مطابق برنامهٔ اولیه'):'')+'</span></div></div><dialog id="roadmap-dialog" class="roadmap-dialog" aria-label="'+t('Roadmap details','جزئیات نقشهٔ راه')+'"><div class="roadmap-dialog-header"><b>'+t('Roadmap','نقشهٔ راه')+'</b><button type="button" onclick="roadmapCloseDetails()" aria-label="'+t('Close','بستن')+'">×</button></div><div class="roadmap-dialog-body"></div></dialog>';
}
function roadmapProfileSettings(){const m=journeyModel();
 const t=tr,plan=roadmapInitial(m),defaultEnd=m.late||m.available||m.event;
 const options=[['sessions','Training plan','برنامهٔ تمرینی'],...roadmapMetrics].map(([k,en,fa])=>'<option value="'+k+'" '+(plan?.metric===k?'selected':'')+'>'+t(en,fa)+'</option>').join('');
 const target=plan?.metric==='weight'&&trackUnit('weight')==='lb'?plan.target*2.20462262:plan?.target,points=plan?roadmapSavedPoints(plan):[];
 const settings='<details class="jy-settings"><summary id="roadmap-settings">'+t('Measurable goal / new roadmap','هدف قابل اندازه‌گیری / نقشهٔ جدید')+'</summary><form onsubmit="event.preventDefault();roadmapSetPlan(this)"><small>'+t('Use an actual body measurement and your planned time window or a coach estimate.','اندازهٔ واقعی بدن و بازهٔ برنامه یا برآورد مربی را ثبت کن.')+'</small><label>'+t('Progress measure','معیار پیشرفت')+'<select name="metric">'+options+'</select></label><label>'+t('Target measurement, if applicable','عدد هدف در واحد اندازه‌گیری (در صورت نیاز)')+'<input type="number" name="target" min="0.01" step="any" value="'+esc(Number.isFinite(target)?Math.round(target*100)/100:'')+'"></label><label>'+t('Initial finish date','تاریخ پایان اولیه')+'<input required type="date" name="end" value="'+esc(plan?.end||(defaultEnd?roadmapISO(defaultEnd):''))+'"></label><div class="roadmap-checkpoint"><small>'+t('Optional coach milestones • up to three, can set flat intervals','مرحله‌های اختیاری مربی • تا سه نقطه، برای تعریف شیب یا بازهٔ ثابت')+'</small>'+Array.from({length:3},(_,i)=>{let p=points[i]||[];return '<div class="roadmap-phase-input"><label>'+t('Milestone name','عنوان مرحله')+'<input name="phaseName'+i+'" maxlength="60" value="'+esc(p[2]||'')+'"></label><label>'+t('Date','تاریخ')+'<input name="phaseDate'+i+'" type="date" value="'+esc(p[0]||'')+'"></label><label>'+t('Progress to target %','درصد مسیر تا هدف')+'<input name="phaseProgress'+i+'" type="number" min="0" max="100" step="any" value="'+esc(p[1]??'')+'"></label></div>'}).join('')+'</div><button class="primary" type="submit">'+t('Save initial roadmap','ثبت نقشهٔ اولیه')+'</button></form></details>';
 return settings;
}
function roadmapPanel(m){const t=tr,plan=roadmapInitial(m);if(!plan)return '<section class="roadmap-data"><small>'+t('Set your target and training dates in Profile.','هدف و تاریخ تمرین را در پروفایل تعیین کن.')+'</small></section>';const data=roadmapData(plan,todayISO(),db.logs.filter(wpSessionPerformed).map(x=>x.date),roadmapReadings(plan.metric));return '<section class="roadmap-data roadmap-pro">'+roadmapDashboardCharts(plan,data)+'</section>';}

