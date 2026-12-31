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
function journeyEdit(i){go('Profile');editStep(i)}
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

/* Data-backed roadmap: immutable initial plan, observed history and conditional projection. */
const roadmapMetrics=[['weight','Weight','وزن','kg'],['waist','Waist circumference','دور کمر','cm'],['arm','Upper-arm circumference','دور بازو','cm'],['fat','Measured body fat','درصد چربی اندازه‌گیری‌شده','%']];
function roadmapISO(d){return d.toISOString().slice(0,10)}
function roadmapDays(a,b){return Math.round((journeyDate(b)-journeyDate(a))/journeyDay)}
function roadmapMetricLabel(k){let r=roadmapMetrics.find(x=>x[0]===k);return r?tr(r[1],r[2]):tr('Scheduled training days','روزهای تمرین برنامه‌ریزی‌شده')}
function roadmapCanonical(k,v,unit){return k==='weight'&&unit==='lb'?v/2.20462262:v}
function roadmapReadings(k){
 if(!roadmapMetrics.some(x=>x[0]===k))return [];
 const vals=new Map();for(const [date,v,baseline] of trackEntries(k).slice().reverse()){
  if(v!==null&&Number.isFinite(v))vals.set(date,roadmapCanonical(k,v,trackUnit(k)));
 }
 return [...vals].sort((a,b)=>a[0].localeCompare(b[0]));
}
function roadmapInitial(m){
 const prior=db.roadmapPlan;
 if(prior&&journeyDate(prior.start)&&journeyDate(prior.end)&&roadmapDays(prior.start,prior.end)>0)return prior;
 if(!m.savedStart&&!m.available&&!m.event&&!m.forecast)return null;
 const start=roadmapISO(m.start),end=m.late||m.available||m.event;
 if(!end||end<=m.start)return null;
 let base=roadmapReadings('weight').filter(([d])=>d<=start).at(-1),target=dashNum(m.p.goalWeight);
 if(target!==null&&target>0)target=roadmapCanonical('weight',target,m.p.goalWeightUnit||m.p.weightUnit);
 let plan={start,end:roadmapISO(end),source:m.forecast?'coach':'window',per:m.per,days:m.planDays.slice(),metric:'sessions'};
 if(base&&base[1]>0&&target>0&&Math.abs(target-base[1])>0.001)Object.assign(plan,{metric:'weight',baseline:base[1],target});
 if(plan.metric==='sessions'&&!plan.per)return null;
 db.roadmapPlan=plan;save();return plan;
}
function roadmapSetPlan(form){
 if(!form.reportValidity())return;
 const m=journeyModel(),k=form.elements.metric.value,end=form.elements.end.value;
 if(!journeyDate(end))return;
 const read=roadmapReadings(k),start=roadmapISO(m.savedStart||m.now);
 let base=read.filter(([d])=>d<=start).at(-1)||read[0];
 const metric=k==='sessions'?'sessions':roadmapMetrics.some(x=>x[0]===k)?k:null;
 if(!metric)return;
 const date=base&&base[0]>start?base[0]:start;
 const target=dashNum(form.elements.target.value);
 if(roadmapDays(date,end)<=0||roadmapDays(date,end)>3650){alert(tr('Choose a date after the start, within ten years.','تاریخ هدف باید بعد از شروع و حداکثر ده سال باشد.'));return;}
 if(metric!=='sessions'&&(!base||target===null||target<=0||metric==='fat'&&target>100||Math.abs(base[1]-roadmapCanonical(metric,target,trackUnit(metric)))<.001)){alert(tr('Record a starting measurement and a different target.','اندازهٔ شروع و یک مقدار هدف متفاوت را ثبت کن.'));return;}
 if(metric==='sessions'&&!m.per){alert(tr('Set your weekly training days first.','اول تعداد روزهای تمرین هفتگی را مشخص کن.'));return;}
 let plan={start:date,end,source:'window',per:m.per,days:m.planDays.slice(),metric};
 if(metric!=='sessions'){
 Object.assign(plan,{baseline:base[1],target:roadmapCanonical(metric,target,trackUnit(metric))});
 const cd=form.elements.checkpointDate.value,cp=dashNum(form.elements.checkpointProgress.value);
 if(cd||cp!==null){if(!journeyDate(cd)||cd<=date||cd>=end||cp===null||cp<0||cp>100){alert(tr('The optional milestone needs a date inside the period and 0–100% progress.','مرحلهٔ اختیاری به تاریخ داخل بازه و درصد صفر تا صد نیاز دارد.'));return;}plan.checkpoint=[cd,cp];}
 }
 if(db.roadmapPlan&&!confirm(tr('Start a new roadmap? Your original roadmap will be kept in history.','نقشهٔ راه جدید شروع شود؟ نقشهٔ اولیه در سابقه نگه داشته می‌شود.')))return;
 if(db.roadmapPlan)db.roadmapHistory=[...(Array.isArray(db.roadmapHistory)?db.roadmapHistory:[]),db.roadmapPlan];
 db.roadmapPlan=plan;if(save())journeyRefresh('roadmap-settings');
}
function roadmapData(plan,today,logs,readings){
 const span=roadmapDays(plan.start,plan.end),elapsed=Math.max(0,roadmapDays(plan.start,today)),sessions=plan.metric==='sessions';
 const days=Array.isArray(plan.days)?plan.days.filter(n=>Number.isInteger(n)&&n>=0&&n<7):[];
 const planned=n=>{let count=0; for(let i=0;i<Math.min(Math.max(0,n+1),span+1);i++)if(days.includes(i%7))count++;return count};
 const total=planned(span),schedule=planned(elapsed);
 const performed=new Set(logs.filter(d=>d>=plan.start&&d<=today)),actualCount=[...performed].length;
 const missed=Math.max(0,Array.from({length:Math.min(elapsed,span+1)},(_,i)=>i).filter(i=>days.includes(i%7)&&!performed.has(roadmapISO(journeyAdd(journeyDate(plan.start),i)))).length);
 let initial=[],actual=[],projected=null,latest=null,rate=null;
 if(sessions){
  if(!total)return {initial,actual,projected,actualCount,schedule,missed,total};
  initial=[[0,0]];for(let i=0;i<=span;i++){let p=planned(i);if(i===0||p!==planned(i-1))initial.push([i,100*p/total]);}initial.push([span,100]);
  actual=[[0,0]];let n=0;for(const d of [...performed].sort()){n++;actual.push([roadmapDays(plan.start,d),100*n/total])}actual.push([elapsed,100*n/total]);
  latest=actual.at(-1);
  if(actualCount>=total)projected=roadmapDays(plan.start,[...performed].sort()[total-1]);
  else if(elapsed>=14&&actualCount>0)projected=Math.ceil(elapsed*total/actualCount);
 }else{
  const diff=plan.target-plan.baseline;
  if(!Number.isFinite(diff)||Math.abs(diff)<.001)return {initial,actual,projected,actualCount,schedule,missed,total};
  initial=[[0,0],...(Array.isArray(plan.checkpoint)&&plan.checkpoint[0]>plan.start&&plan.checkpoint[0]<plan.end&&Number.isFinite(plan.checkpoint[1])?[[roadmapDays(plan.start,plan.checkpoint[0]),plan.checkpoint[1]]]:[]),[span,100]];
  actual=[[0,0],...readings.filter(([d])=>d>=plan.start&&d<=today).map(([d,v])=>[roadmapDays(plan.start,d),100*(v-plan.baseline)/diff])];
  actual=[...new Map(actual.map(x=>[x[0],x])).values()].sort((a,b)=>a[0]-b[0]);latest=actual.at(-1);
  if(latest[1]>=100)projected=actual.find(x=>x[1]>=100)[0];
  else if(actual.length>=3&&latest[0]-actual[0][0]>=14&&elapsed-latest[0]<=21){
    const recent=actual.slice(-5),first=recent[0],last=recent.at(-1);
    if(last[0]-first[0]>=14){rate=(last[1]-first[1])/(last[0]-first[0]);if(rate>0)projected=Math.ceil(last[0]+(100-last[1])/rate);}
  }
 }
 if(projected!==null&&(projected>3650||projected<0||latest&&latest[1]<100&&projected<=elapsed))projected=null;
 return {initial,actual,projected,latest,actualCount,schedule,missed,total,span,elapsed,sessions,rate};
}
function roadmapGraph(plan,data){
 const t=tr,fmt=trackFormat,points=[...data.initial,...data.actual],min=Math.min(0,...points.map(x=>x[1])),max=Math.max(100,...points.map(x=>x[1])),end=Math.max(1,data.span,data.elapsed,data.projected||0);
 const x=n=>44+298*n/end,y=n=>168-135*(n-min)/Math.max(1,max-min);
 const path=(a,step=false)=>a.map(([d,v],i)=>(i?step?'H'+x(d).toFixed(1)+'V'+y(v).toFixed(1):'L'+x(d).toFixed(1)+' '+y(v).toFixed(1):'M'+x(d).toFixed(1)+' '+y(v).toFixed(1))).join(' ');
 const latest=data.latest,future=data.projected!==null&&latest&&latest[1]<100?[[latest[0],latest[1]],[data.projected,100]]:[];
 const make=(color,a,dash='',step=false)=>a.length?'<path d="'+path(a,step)+'" stroke="'+color+'" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round" '+(dash?'stroke-dasharray="'+dash+'"':'')+' vector-effect="non-scaling-stroke"/>':'';
 const dates=[[0,t('Start','شروع')],[data.span,t('Initial','اولیه')],[data.elapsed,t('Today','امروز')]].filter(([n],i,a)=>a.findIndex(([v])=>v===n)===i);
 return '<svg class="roadmap-chart" viewBox="0 0 360 196" role="img" aria-label="'+t('Initial target path, recorded progress and projected finish','برآورد اولیه، پیشرفت ثبت‌شده و پیش‌بینی پایان')+'">'+[0,25,50,75,100].map(v=>'<line x1="44" y1="'+y(v)+'" x2="342" y2="'+y(v)+'" stroke="#3b5d56" stroke-width=".6"/><text x="38" y="'+(y(v)+3)+'" text-anchor="end" fill="#b4cbc4" font-size="9">'+fmt(v)+'%</text>').join('')+'<line x1="'+x(data.elapsed)+'" x2="'+x(data.elapsed)+'" y1="24" y2="168" stroke="#809e94" stroke-dasharray="2 4"/>'+make('#ffce80',data.initial,'5 4',data.sessions)+make('#b6ef59',data.actual,data.sessions?'':'3 2',data.sessions)+make('#8cdbff',future,'5 4')+(!data.sessions?data.actual.map(([d,v])=>'<circle cx="'+x(d)+'" cy="'+y(v)+'" r="3" fill="#b6ef59"/>').join(''):'')+dates.map(([d,label])=>'<text x="'+Math.max(48,Math.min(330,x(d)))+'" y="'+(label===t('Today','امروز')?191:182)+'" font-size="9" text-anchor="middle" fill="#b4cbc4">'+label+'</text>').join('')+'</svg>';
}
function roadmapPanel(m){
 const t=tr,fmt=trackFormat,plan=roadmapInitial(m),defaultEnd=m.late||m.available||m.event;
 const options=[['sessions','Training plan','برنامهٔ تمرینی'],...roadmapMetrics].map(([k,en,fa])=>'<option value="'+k+'" '+(plan?.metric===k?'selected':'')+'>'+t(en,fa)+'</option>').join('');
 const target=plan?.metric==='weight'&&trackUnit('weight')==='lb'?plan.target*2.20462262:plan?.target;
 const settings='<details class="jy-settings"><summary id="roadmap-settings">'+t('Set measurable target / start a new roadmap','تعیین هدف قابل اندازه‌گیری / شروع نقشهٔ جدید')+'</summary><form onsubmit="event.preventDefault();roadmapSetPlan(this)"><small>'+t('Choose a measurement you actually record (weight, waist, arm or measured body fat). Use your planned date or a coach’s estimate; body pictures alone cannot predict a finish date.','معیاری را انتخاب کن که واقعاً اندازه می‌گیری. تاریخ برنامه یا برآورد مربی را مشخص کن؛ از روی عکس بدن به‌تنهایی زمان رسیدن معلوم نمی‌شود.')+'</small><label>'+t('Progress measure','معیار پیشرفت')+'<select name="metric">'+options+'</select></label><label>'+t('Target measurement (if applicable)','عدد هدف، در واحد ثبت اندازه (در صورت نیاز)')+'<input type="number" name="target" min="0.01" step="any" value="'+esc(Number.isFinite(target)?Math.round(target*100)/100:'')+'"></label><label>'+t('Initial finish date','تاریخ پایان اولیه')+'<input required type="date" name="end" value="'+esc(plan?.end||(defaultEnd?roadmapISO(defaultEnd):''))+'"></label><div class="roadmap-checkpoint"><small>'+t('Optional intermediate coach milestone (for an uneven initial curve)','مرحلهٔ میانی اختیاری مربی (برای شیب متفاوت برآورد اولیه)')+'</small><label>'+t('Milestone date','تاریخ مرحله')+'<input type="date" name="checkpointDate" value="'+esc(plan?.checkpoint?.[0]||'')+'"></label><label>'+t('Expected target progress %','درصد پیشرفت برآوردی')+'<input type="number" name="checkpointProgress" min="0" max="100" step="any" value="'+esc(plan?.checkpoint?.[1]??'')+'"></label></div><button class="primary" type="submit">'+t('Save initial roadmap','ثبت نقشهٔ اولیه')+'</button></form></details>';
 if(!plan)return '<section class="roadmap-data"><p>'+t('Set a time window and a measurable target to create your initial roadmap.','برای ساخت نقشهٔ اولیه بازهٔ زمانی و هدف قابل اندازه‌گیری تعیین کن.')+'</p>'+settings+'</section>';
 const data=roadmapData(plan,todayISO(),db.logs.filter(wpSessionPerformed).map(x=>x.date),roadmapReadings(plan.metric)),date=d=>trackDateLabel(d),end=data.projected===null?null:roadmapISO(journeyAdd(journeyDate(plan.start),data.projected)),diff=data.projected===null?null:data.projected-data.span;
 const progress=data.latest?fmt(Math.max(0,Math.min(100,data.latest[1])))+'%':'—';
 const legend='<div class="roadmap-legend"><span style="color:#ffce80">┄ '+t('Initial plan','برآورد اولیه')+'</span><span style="color:#b6ef59">● '+t('Recorded','روند واقعی')+'</span><span style="color:#8cdbff">┄ '+t('Updated estimate','پیش‌بینی جدید')+'</span></div>';
 const stat=(label,value,color)=>'<div><small>'+label+'</small><b style="color:'+color+'">'+value+'</b></div>';
 return '<section class="roadmap-data"><h4>'+roadmapMetricLabel(plan.metric)+'</h4><small>'+t('Progress towards the selected target, not a fitness or health score.','پیشرفت نسبت به هدف انتخاب‌شده، نه امتیاز آمادگی یا سلامتی.')+'</small><div class="roadmap-stats">'+stat(t('Initial date','تاریخ اولیه'),date(plan.end),'#ffce80')+stat(t('Recorded progress','پیشرفت ثبت‌شده'),progress,'#b6ef59')+stat(t('Updated date','تاریخ جدید'),end?date(end):'—','#8cdbff')+'</div>'+legend+roadmapGraph(plan,data)+'<div class="roadmap-stats">'+stat(t('Start','شروع'),date(plan.start),'#ffffff')+stat(t('Training logged / planned','تمرین ثبت‌شده / برنامه'),fmt(data.actualCount)+' / '+fmt(data.schedule),'#b6ef59')+stat(t('Unlogged scheduled days','روزهای تمرین ثبت‌نشده'),fmt(data.missed),'#ffce80')+'</div><p class="roadmap-note">'+(diff===null?t('More consistent measurements or sessions are needed to estimate a new date.','برای تخمین تاریخ جدید ثبت‌های منظم بیشتری لازم است.'):diff===0?t('On the initial timeline.','طبق زمان‌بندی اولیه.'):fmt(Math.abs(diff))+' '+(diff>0?t('days later than initial plan','روز دیرتر از برآورد اولیه'):t('days earlier than initial plan','روز زودتر از برآورد اولیه')))+'. '+(data.sessions?t('This forecasts completion of planned sessions, not a body transformation.','این تخمین زمان تکمیل جلسات است، نه زمان تغییر فرم بدن.'):t('Projection assumes the recent measured trend continues; no measurements are fabricated.','پیش‌بینی بر اساس ادامهٔ روند اندازه‌گیری‌های اخیر است؛ مقدار ثبت‌نشده ساخته نمی‌شود.'))+'</p>'+settings+'</section>';
}
