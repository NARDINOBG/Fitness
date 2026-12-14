/* Trends show recorded values, never substitute zero for a missing day. */
const checkReportFields={
  food:[['waterBefore','Water before workouts','آب قبل از تمرین','glasses',0],['waterDuring','Water during workouts','آب حین تمرین','glasses',0],['mealAdherence','Adherence · average of logged meals','میانگین رعایت وعده‌های ثبت‌شده','%',0,100]],
  activity:[['sleepQuality','Sleep quality','کیفیت خواب','',1,4]]
};
function trackReportFields(g){return [...trackGroups[g],...(checkReportFields[g]||[])]}
function trackMetricText(key,n){return key==='sleepQuality'?checkQuality(n):trackFormat(n)}
function trackPointText(field,n){return trackMetricText(field[0],n)+(field[3]?' '+trackVisibleUnit(field[3]):'')}
function trackTrendRows(){
 const field=trackReportFields(trackState.group).find(x=>x[0]===trackState.metric);
 return {field,rows:trackEntries(field[0],trackState.period)};
}
function trackChartPick(i){
 const {field,rows}=trackTrendRows(),index=Number(i),r=rows[index],out=document.getElementById('track-point-out');
 if(!r||!out)return;
 const [d,v,base]=r,key=field[0],special=Object.values(checkReportFields).flat().some(([k])=>k===key);
 const action=base?"baselineFocus('"+key+"')":(special?'openCheckin':'trackEditDate')+"('"+d+"')";
 out.innerHTML='<strong>'+trackPointText(field,v)+'</strong><small>'+trackDateLabel(d)+(base?' · '+tr('Starting measurement','اندازهٔ اولیه'):'')+'</small><button type="button" onclick="'+action+'">'+tr('Edit','ویرایش')+'</button>';
 const sel=document.getElementById('track-point-date');if(sel)sel.value=String(index);
 document.querySelectorAll('.track-trend [data-point]').forEach(x=>x.classList.toggle('picked',Number(x.dataset.point)===index));
}
function trackTrend(){
 const {field,rows}=trackTrendRows();
 const [key,en,fa,unit]=field,t=tr;
 if(!rows.length)return '<p class="track-empty">'+t('No entries in this period.','در این بازه برای این مورد چیزی ثبت نشده.')+'</p>';
 const number=rows.map(x=>x[1]),lastIdx=rows.length-1;
 const start=journeyDate(rows[lastIdx][0]),end=journeyDate(rows[0][0]),elapsed=Math.round((end-start)/journeyDay);
 const low=Math.min(...number),high=Math.max(...number),pad=high===low?Math.max(.5,Math.abs(high)*.05):Math.max(.1,(high-low)*.14);
 const min=key==='sleepQuality'?1:key==='mealAdherence'?0:Math.max(0,low-pad);
 const max=key==='sleepQuality'?4:key==='mealAdherence'?100:high+pad;
 const sorted=rows.map(([d,v,base],i)=>{
  const delta=(journeyDate(d)-start)/journeyDay;
  const center=elapsed?22+276*delta/elapsed:160;
  const paired=rows[i-1]?.[0]===d||rows[i+1]?.[0]===d;
  return {i,x:center+(paired?(base?-4:4):0),y:102-84*(v-min)/(max-min),base};
 }).reverse();
 const svg='<svg viewBox="0 0 320 120" role="img" aria-label="'+t(en,fa)+'"><path d="M18 18H302 M18 46H302 M18 74H302 M18 102H302" class="track-chart-grid"/><polyline points="'+sorted.map(p=>p.x+','+p.y).join(' ')+'"/>'+sorted.map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="5" data-point="'+p.i+'" class="'+(p.base?'baseline ':'')+(p.i===0?'picked':'')+'" onclick="trackChartPick('+p.i+')"/>').join('')+'</svg>';
 const [d,v,base]=rows[0];
 const special=Object.values(checkReportFields).flat().some(([k])=>k===key);
 const edit=base?"baselineFocus('"+key+"')":(special?'openCheckin':'trackEditDate')+"('"+d+"')";
 const info='<div class="track-trend-dates" dir="ltr"><small>'+trackDateLabel(rows[lastIdx][0])+'</small>'+(elapsed?'<small>'+trackDateLabel(rows[0][0])+'</small>':'')+'</div>';
 const values='<div class="track-trend-values"><label>'+t('Recorded date','تاریخ ثبت‌شده')+'<select id="track-point-date" onchange="trackChartPick(this.value)">'+rows.map(([d,_,base],i)=>'<option value="'+i+'">'+trackDateLabel(d)+(base?' · '+t('Starting measurement','اندازهٔ اولیه'):'')+'</option>').join('')+'</select></label><div id="track-point-out" aria-live="polite"><strong>'+trackPointText(field,v)+'</strong><small>'+trackDateLabel(d)+(base?' · '+t('Starting measurement','اندازهٔ اولیه'):'')+'</small><button type="button" onclick="'+edit+'">'+t('Edit','ویرایش')+'</button></div></div>';
 return '<div class="track-trend">'+svg+info+values+'</div>';
}
