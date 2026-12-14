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
function journeyDashboard(){
  const m=journeyModel(),{p,now,start,event,available,deadline,forecast,early,late,check,end,per,planDays,planCount}=m,l=tr;
  const fa=db.language==='fa',locale=fa?'fa-IR':'en-AU',date=new Intl.DateTimeFormat(locale,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}),num=new Intl.NumberFormat(locale,{maximumFractionDigits:1});
  const dt=d=>d?date.format(d):l('Not set','تعیین نشده'), days=(a,b)=>Math.round((b-a)/journeyDay), iso=d=>d.toISOString().slice(0,10);
  const goals=goalValues(),tabs=[['body','◎',l('Body journey','مسیر بدن')],...goals.map((g,i)=>['goal'+i,'',goalLabel(g),g])];
  const selected=tabs.find(t=>t[0]===journeyTab)||tabs[0];
  const logs=db.logs.filter(x=>journeyDate(x.date)&&x.date<=iso(now));
  const monday=journeyAdd(now,-((now.getUTCDay()+6)%7));
  const logged=new Set(logs.filter(x=>x.date>=iso(monday)).map(x=>x.date)).size;
  const next=per?Array.from({length:8},(_,i)=>journeyAdd(now,i)).find(d=>d>=start&&planDays.includes(days(start,d)%7)&&!logs.some(x=>x.date===iso(d))):null;
  const row=(cls,label,value)=>'<div class="jy-meta '+cls+'"><small>'+label+'</small><strong>'+value+'</strong></div>';
  const register=(group,metric,txt)=>'<button type="button" onclick="openTracking(\''+group+'\',\''+metric+'\')">'+txt+'</button>';
  const goButton=(place,txt)=>'<button type="button" onclick="go(\''+place+'\')">'+txt+'</button>';
  const due=event?days(now,event):null,eventNote=due===null?'':due===0?l('Today','امروز'):due>0?num.format(due)+' '+l('days left','روز مانده'):l('Date passed','تاریخ گذشته');
  const windowNote=available?num.format(days(start,available))+' '+l('days','روز'):'';
  const estimateLabel=forecast?'<bdi dir="ltr">'+num.format(forecast.min)+(forecast.max===forecast.min?'':'–'+num.format(forecast.max))+'</bdi> '+l('weeks','هفته'):l('No estimate yet','هنوز برآوردی ثبت نشده');
  const finish=m.savedStart||m.terminal[1]==='event'?m.terminal[0]:null,finishKind=finish?m.terminal[1]:'unset';
  const time=(d,missing)=>d?'<time datetime="'+iso(d)+'">'+dt(d)+'</time>':missing;
  const endTitle=({estimate:l('Estimated end','پایان تخمینی'),window:l('End of your window','پایان بازهٔ شما'),event:l('Event date','تاریخ رویداد')})[finishKind]||l('End date','تاریخ پایان');
  const checkOnPath=!!m.savedStart&&check>=start&&check<=end;
  const dates='<div class="jy-route-dates"><div class="jy-route-start"><small>'+l('Training start','شروع تمرین')+'</small><strong>'+time(m.savedStart,l('Not set','تعیین نشده'))+'</strong></div>'+(checkOnPath?'<div class="jy-route-check"><small>'+l('Suggested check-in','بررسی پیشنهادی')+'</small><strong>'+time(check,'')+'</strong></div>':'')+'<div class="jy-route-end"><small>'+endTitle+'</small><strong>'+time(finish,l('Not set','تعیین نشده'))+'</strong></div></div>';
  const markers=m.savedStart?[[start,'start'],[check,'check'],[available,'time'],[event,'event'],[early,'goal'],[finish,'end']].filter(([d])=>d&&d>=start&&d<=end):[];
  const x=d=>14+292*(end>start?days(start,d)/days(start,end):0);
  const y=a=>95-63*((a-14)/292)**2;
  const colours={start:'#6cf4ce',end:'#f4fff8',check:'#8cdbff',goal:'#f4fff8'};
  const graph='<div class="jy-graph jy-curved">'+journeyPicture('current',p)+'<svg viewBox="0 0 320 124" preserveAspectRatio="none" role="img" aria-label="'+l('Timeline illustration. Curve height does not measure progress.','نمایش زمان مسیر؛ ارتفاع منحنی میزان پیشرفت نیست.')+'"><path d="M14 113H306" stroke="#355653" stroke-dasharray="2 5"/><path d="M14 95 Q160 95 306 32" stroke="#6cf4ce" stroke-width="3" fill="none" vector-effect="non-scaling-stroke"/><path d="M14 104 Q160 104 306 41" stroke="#ffcf80" stroke-width="2" stroke-dasharray="5 4" fill="none" vector-effect="non-scaling-stroke"/>'+markers.map(([d,k])=>{const a=x(d),b=y(a);return k==='event'?'<path d="M'+a+' 18V113" stroke="#d0abff" stroke-width="1.7" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/><path d="M'+a+' 8l5 5-5 5-5-5Z" fill="#d0abff"/>':k==='time'?'<rect x="'+(a-3)+'" y="'+(b+6)+'" width="6" height="6" rx="1" fill="#ffcf80"/>':'<circle data-road-marker="'+k+'" cx="'+a+'" cy="'+b+'" r="'+(k==='check'?5:3.5)+'" fill="'+colours[k]+'" stroke="#103731" vector-effect="non-scaling-stroke"><title>'+dt(d)+'</title></circle>'}).join('')+'</svg>'+journeyPicture('target',p)+'</div>'+dates;
  const comparison=!deadline||!forecast?'':deadline<early?l('Your deadline is before the earliest estimate. Use it as a checkpoint, not the finish line.','مهلت شما از زودترین زمان برآوردشده کوتاه‌تره. این تاریخ رو نقطهٔ بررسی بگیر، نه خط پایان.'):deadline<late?l('Your deadline is inside the estimated range. Allow for the later date too.','مهلتت داخل بازهٔ برآوردیه. برای تاریخ دیرتر هم جا بذار.'):l('Your deadline covers the estimated range. Review progress at check-ins.','مهلتت کل بازهٔ برآورد رو پوشش می‌ده. در هر بررسی می‌تونی مسیر رو به‌روز کنی.');
  const checkpoint=check;
  const note=(forecast?.milestone&&deadline?esc(forecast.milestone):l('Review session consistency and repeat your measurements.','تداوم جلسات رو بررسی کن و اندازه‌گیری‌ها رو دوباره ثبت کن.'));
  const phase='<div class="jy-phases"><h4>'+l('Milestones','مرحله‌های مسیر')+'</h4><div><span class="jy-step">1</span><section><b>'+l('Start','شروع')+' · '+dt(m.savedStart)+'</b><small>'+l('Use your saved Current Body and starting measurements.','از بدن فعلیِ انتخاب‌شده و اندازه‌های اولیه شروع کن.')+'</small></section></div><div><span class="jy-step">2</span><section><b>'+l('Next check-in','بررسی بعدی')+' · '+dt(checkpoint)+'</b><small>'+l('Check training logs and update your measurements.','ثبت تمرین و اندازه‌های بدنت رو مرور کن.')+'</small>'+register('body','',l('Log measurements','ثبت اندازه‌ها'))+'</section></div>'+(deadline&&deadline>=now?'<div><span class="jy-step">3</span><section><b>'+l('Deadline milestone','مرحلهٔ قابل بررسی تا مهلت')+' · '+dt(deadline)+'</b><small>'+note+'</small></section></div>':'')+'</div>';
  const settings=p.currentBody&&p.targetBody?'<details class="jy-settings"><summary id="journey-settings">'+l('Enter a coach’s estimate','ثبت برآورد مربی')+'</summary><form onsubmit="event.preventDefault();journeySetEstimate(this)"><p>'+l('If your coach has provided a range, enter it here. Weeks are counted from the start date above.','اگر مربی بازه‌ای داده، اینجا واردش کن. هفته‌ها از تاریخ شروع بالا حساب می‌شن.')+'</p><div class="jy-fields"><label>'+l('Minimum weeks','حداقل هفته')+'<input required type="number" name="minWeeks" oninput="this.form.elements.maxWeeks.setCustomValidity(\'\')" min="1" max="520" step="1" value="'+(forecast?.min??'')+'"></label><label>'+l('Maximum weeks','حداکثر هفته')+'<input required type="number" name="maxWeeks" min="1" max="520" step="1" oninput="this.setCustomValidity(\'\')" value="'+(forecast?.max??'')+'"></label></div><label>'+l('Milestone by your deadline (optional)','مرحلهٔ قابل دستیابی تا مهلت (اختیاری)')+'<input maxlength="160" name="milestone" value="'+esc(forecast?.milestone||'')+'"></label><button type="submit" class="primary">'+l('Save estimate','ذخیرهٔ برآورد')+'</button>'+(forecast?'<button type="button" onclick="journeyClearEstimate()">'+l('Remove estimate','حذف برآورد')+'</button>':'')+'</form></details>':'';
  const planBy=deadline&&deadline>=now?planCount(deadline):null;
  const shortfall=deadline&&late&&deadline<late?num.format(days(deadline,late))+' '+l('days from your deadline to the later estimate','روز از مهلت تا انتهای بازهٔ برآورد'):'';
  const body=graph+'<div class="jy-legend"><span><i>●</i> '+l('Training','تمرین')+'</span><span><i>■</i> '+l('Nutrition','تغذیه')+'</span><span><i>◆</i> '+l('Event date','تاریخ رویداد')+'</span>'+(checkOnPath?'<span class="jy-review-legend"><i>●</i> '+l('Check-in','نقطهٔ بررسی')+'</span>':'')+'<small>'+l('Read dates from left to right. Curve height does not show progress.','تاریخ‌ها از چپ به راست‌اند؛ ارتفاع منحنی میزان پیشرفت نیست.')+'</small></div><div class="jy-facts">'+row('jy-time',l('Your time window','زمانی که در نظر گرفتی'),available?dt(available)+' · '+windowNote:l('Not set','تعیین نشده'))+row('jy-event',l('Event date','تاریخ رویداد'),event?dt(event)+' · '+eventNote:l('No date set','بدون تاریخ'))+row('jy-estimate',l('Time needed · estimate','زمان لازم · برآورد'),estimateLabel+(early?' · '+dt(early)+(days(early,late)>0?' – '+dt(late):''):''))+row('jy-sessions',l('Sessions by deadline · schedule','جلسات تا مهلت · طبق زمان‌بندی'),planBy===null?'—':num.format(planBy))+'</div><div class="jy-advice">'+(comparison?'<b>'+comparison+'</b>':'')+(shortfall?'<small>'+shortfall+'</small>':'')+(!forecast?'<small>'+l('Body images do not predict a date. Add a coach’s estimate when you have one.','از روی عکس بدن زمان رسیدن مشخص نمی‌شه. اگر برآورد مربی رو داری، ثبتش کن.')+'</small>':'<small>'+l('Estimate only, not a guaranteed outcome.','برآورد است، نه تضمین رسیدن به هدف.')+'</small>')+'<button type="button" onclick="journeyEdit(8)">'+l('Edit dates','ویرایش تاریخ‌ها')+'</button></div>'+phase+'<div class="jy-tracks"><div><b>● '+l('Training','تمرین')+'</b><small>'+(per?num.format(per)+' '+l('days per week · calendar','روز در هفته · طبق تقویم'):l('Set your available training days.','روزهای در دسترس برای تمرین رو مشخص کن.'))+'</small>'+goButton('Workout',l('View schedule','دیدن برنامهٔ تمرین'))+'</div><div><b>■ '+l('Nutrition','تغذیه')+'</b><small>'+l('Log meals and review what you actually recorded.','تغذیه رو ثبت کن و گزارش ثبت‌شده رو مرور کن.')+'</small>'+goButton('Nutrition',l('Open nutrition','ورود به تغذیه'))+'</div></div>'+settings;
  let details='';
  if(selected[3]==='Strength'||selected[3]==='Muscle gain'){
    const records=new Map();
    for(const entry of logs)for(const s of entry.sets||[])if(!s.skipped&&typeof s.weight==='number'&&s.weight>0&&Number(s.reps)>0&&typeof s.exercise==='string'){
      const old=records.get(s.exercise);
      if(!old||s.weight>old.weight||s.weight===old.weight&&Number(s.reps)>old.reps)records.set(s.exercise,{weight:s.weight,reps:Number(s.reps)});
    }
    details=records.size?'<div class="jy-records">'+[...records].slice(0,6).map(([name,s])=>row('',esc(name),num.format(s.weight)+' kg × '+num.format(s.reps))).join('')+'</div>':'<p>'+l('No weighted sets logged yet.','هنوز ست وزنه‌دار ثبت نشده.')+'</p>';
  }else if(selected[3]===modellingGoal){
    details=modellingPanel();
  }else if(selected[3]==='General fitness'){
    details='<p>'+num.format(logged)+' '+l('training days logged this week','روز تمرین ثبت‌شده در این هفته')+(per?' · '+num.format(per)+' '+l('planned','روز برنامه‌ریزی‌شده'):'')+'</p>';
  }else if(selected[3]==='Endurance'){
    const minutes=dashNum(db.daily[iso(now)]?.activeMinutes);
    details=minutes!==null?'<p>'+l('Active minutes logged today: ','دقیقهٔ فعالیت ثبت‌شدهٔ امروز: ')+num.format(minutes)+'</p>':'<p>'+l('No active minutes logged today.','برای امروز دقیقهٔ فعالیت ثبت نشده.')+'</p>';
    details+='<p>'+l('Distance and pace are not tracked yet.','مسافت و سرعت هنوز ثبت نمی‌شن.')+'</p>';
  }else if(selected[3]==='Fat loss'){
    const last=trackEntries('waist')[0];
    details='<p>'+(last?l('Latest waist measurement: ','آخرین دور کمر ثبت‌شده: ')+num.format(last[1])+' cm · '+dt(journeyDate(last[0])):l('No waist measurement yet.','هنوز دور کمر ثبت نشده.'))+'</p>';
  }else if(selected[3]==='Event'){details='<p>'+dt(event)+' · '+eventNote+'</p>'}
  else{details='<p>'+l('Review completed sessions and add a check-in. No separate measurement is tracked for this goal yet.','جلسات انجام‌شده رو مرور کن و یک بررسی ثبت کن. برای این هدف هنوز سنجهٔ جداگانه‌ای ثبت نمی‌شه.')+'</p>'}
  return '<article class="dash-card jy" dir="'+(fa?'rtl':'ltr')+'"><div class="jy-head"><div><small>'+l('GOALS','هدف‌ها')+'</small><h3>'+l('Your roadmap to your goal','نقشهٔ راه شما تا هدف')+'</h3></div><button type="button" onclick="journeyEdit(7)">'+l('Edit goals','ویرایش هدف‌ها')+'</button></div><div class="jy-tabs" role="group" aria-label="'+l('Your goals','هدف‌های شما')+'">'+tabs.map(([k,icon,txt,g],i)=>'<button type="button" id="journey-tab-'+k+'" aria-pressed="'+(k===selected[0])+'" style="--jy-tab:'+['#6cf4ce','#d0abff','#ffcf80','#91d6ff'][i%4]+'" onclick="journeyChoose(\''+k+'\')">'+(g?goalIcon(g):'<i aria-hidden="true">'+icon+'</i>')+esc(txt)+'</button>').join('')+'</div><div class="jy-next"><div><small>'+l('NEXT STEP','قدم بعدی')+'</small><b>'+(next?l('Check your training schedule','برنامهٔ تمرین رو ببین')+' · '+dt(next):l('Review your plan','برنامه‌ات رو مرور کن'))+'</b><small>'+num.format(logged)+' '+l('training days logged this week','روز تمرین ثبت‌شده در این هفته')+(per?' · '+num.format(per)+' '+l('planned','روز برنامه‌ریزی‌شده'):'')+'</small></div>'+goButton('Workout',l('Open workout','تمرین‌ها'))+'</div>'+(selected[0]==='body'?body:'<div class="jy-goal-panel"><h4>'+esc(selected[2])+'</h4>'+details+(selected[3]==='Fat loss'?register('body','waist',l('Log waist','ثبت دور کمر')):['Endurance','General fitness'].includes(selected[3])?goButton('Workout',l('View workouts','دیدن تمرین‌ها')):selected[3]===modellingGoal?'':selected[3]==='Event'?'<button type="button" onclick="journeyEdit(8)">'+l('Edit event date','ویرایش تاریخ رویداد')+'</button>':goButton('History',l('Training history','تاریخچهٔ تمرین')))+'</div>')+'</article>';
}
