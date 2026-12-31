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
function goalMiniReport(){
 const t=tr,goals=goalVisibleOrder.filter(g=>goalValues().includes(g));
 const ratingAction='<button type="button" onclick="openGoalCheckin()">'+t('Open daily check-in','ثبت روزانه')+'</button>';
 const empty=t('Not logged yet','هنوز ثبت نشده');
 const cards=goals.map(g=>{
  let copy='',visual='';
  if(g==='General fitness'||g==='Event'){
   const key=g==='Event'?'event':'fitness',vals=goalDays(key),last=vals.at(-1),n=last?.[1]??null;
   copy=g==='Event'?'<small>'+goalEventText()+'</small>':'<small>'+t('Last 7 days · self-rating','۷ روز اخیر · ارزیابی شخصی')+'</small>';
   copy+='<small>'+(last?t('Last entry: ','آخرین ثبت: ')+trackDateLabel(last[0]):empty)+'</small>';
   if(g==='General fitness'&&vals.length>1)copy+='<small>'+t('Change from first rating: ','تغییر از اولین ثبت: ')+'<bdi dir="ltr">'+goalSigned(n-vals[0][1])+'</bdi> '+t('pp','واحد درصد')+'</small>';
   copy+=ratingAction;
   if(g==='General fitness')copy+=goalSpark(vals,t('Seven day trend','روند ۷ روزه'),0,100,7);
   visual=goalRing(n,goalLabel(g));
  }else if(g==='Muscle gain'||g==='Fat loss'){
   ({copy,visual}=goalMeasurement(g==='Muscle gain'?'arm':'waist'));
  }else if(g==='Mobility'){
   const vals=goalDays('mobility'),last=vals.at(-1),level=goalMobilityLevels.find(([n])=>n===last?.[1]);
   copy='<small>'+t('How the mobility practice felt, not a flexibility score','سختی تمرین از نظر خودت، نه امتیاز انعطاف')+'</small>'+(last?'<small>'+trackDateLabel(last[0])+'</small>':'')+ratingAction;
   visual=goalSpark(vals,t('Mobility effort trend','روند سختی تمرین تحرک'),1,4,7,'#8cdbff')+'<strong class="goal-change">'+(level?t(level[1],level[2]):empty)+'</strong>';
  }else{
   const vals=goalDays('modelling');
   copy=(vals.length?'<small>'+t('Practice days since start: ','روزهای تمرین از شروع: ')+trackFormat(vals.length)+'</small>':'<small>'+empty+'</small>')+'<div class="goal-practice-list">'+modellingTasks.map(([k,en,fa])=>'<small>'+t(en,fa)+' · '+trackFormat(vals.filter(([,v])=>v.includes(k)).length)+'</small>').join('')+'</div>'+ratingAction;
   visual=goalSpark(vals.map(([d,v])=>[d,v.length]),t('Activities practised each day','تعداد موارد تمرین‌شده در هر روز'),0,3,7,'#d4b0ff');
  }
  return '<article class="goal-mini" data-goal="'+esc(g)+'"><div class="goal-mini-copy" dir="'+t('ltr','rtl')+'"><h4>'+goalLabel(g)+'</h4>'+copy+'</div><div class="goal-mini-info">'+visual+'</div></article>';
 }).join('');
 return '<article class="dash-card goal-reports" dir="'+t('ltr','rtl')+'"><div class="goal-reports-head"><h3>'+t('Goals','هدف‌ها')+'</h3><button type="button" onclick="journeyEdit(7)">'+t('Edit goals','ویرایش هدف‌ها')+'</button></div>'+(cards||'<p>'+t('Choose your goals in your profile.','هدف‌هات رو از پروفایل انتخاب کن.')+'</p>')+'</article>';
}
function openGoalCheckin(){openCheckin(todayISO());requestAnimationFrame(()=>document.getElementById('check-goals')?.scrollIntoView({block:'start'}))}
function goalDashboardBMI(weight){
 return fitnessSummary(weight,trackEntries('height')[0]?.[1]??db.profile.height,true)||'<div class="metric bmi-preview"><h3>'+tr('BMI','شاخص وزن بدن (BMI)')+'</h3><small>'+tr('Available for adults with height, weight and age recorded.','برای بزرگسالان، با ثبت سن، قد و وزن نمایش داده می‌شه.')+'</small></div>';
}
function goalCoachCalories(){
 return '<div class="target-count" dir="'+tr('ltr','rtl')+'"><label>'+tr('Calorie target from your coach (optional)','هدف کالری تعیین‌شده توسط مربی (اختیاری)')+'<input type="number" min="1" step="1" inputmode="numeric" aria-label="'+tr('Calorie target from your coach','هدف کالری مربی')+'" value="'+esc(db.profile.calorieTarget??'')+'" onchange="if(this.checkValidity()){db.profile.calorieTarget=this.value===\'\'?\'\':Number(this.value);save()}"></label><small>'+tr('kcal per day · Enter only a number your coach gave you.','کیلوکالری در روز · فقط اگر مربی عددی داده وارد کن.')+'</small></div>';
}
