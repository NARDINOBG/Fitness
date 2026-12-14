/* Registration and reports read and write the same app-wide, date-keyed daily records. */
const trackGroups={
 body:[['weight','Weight','وزن','weight',0.1],['height','Height','قد','height',0.1],['waist','Waist','دور کمر','cm',0.1],['arm','Upper arm','دور بازو','cm',0.1],['hip','Hips','دور باسن','cm',0.1],['chest','Chest','دور سینه','cm',0.1],['thigh','Thigh','دور ران','cm',0.1],['calf','Calf','دور ساق پا','cm',0.1],['forearm','Forearm','دور ساعد','cm',0.1],['neck','Neck','دور گردن','cm',0.1],['fat','Body fat','درصد چربی بدن','%',0,100]],
 food:[['protein','Protein','پروتئین','g',0],['water','Water','آب','glasses',0],['cal','Energy','کالری','kcal',0],['carbs','Carbohydrates','کربوهیدرات','g',0],['dietFat','Dietary fat','چربی غذایی','g',0],['fiber','Fiber','فیبر','g',0]],
 activity:[['activeMinutes','Active minutes','دقایق فعالیت','min',0],['steps','Steps','قدم','steps',0],['sleep','Sleep','خواب','h',0,24],['restHR','Resting heart rate','ضربان استراحت','bpm',1],['hrv','Heart rate variability','تغییرپذیری ضربان','ms',0]]
};
const trackRangeOptions=[7,30,90,0];
const trackDefaults={body:'waist',food:'protein',activity:'activeMinutes'};
let trackState={group:'body',period:30,metric:'waist',date:''},trackDrafts=new Map();
try{const v=JSON.parse(sessionStorage.getItem('fitnessTrackingView'));if(v&&typeof v==='object')Object.assign(trackState,v)}catch{}
function trackSnapshot(){try{sessionStorage.setItem('fitnessTrackingView',JSON.stringify(trackState))}catch{}}
function trackUnit(key){
 if(key==='weight')return db.profile.weightUnit==='lb'?'lb':'kg';
 if(key==='height')return db.profile.heightUnit==='in'?'in':'cm';
 return key;
}
function trackVisibleUnit(key){
 const u=trackUnit(key);
 return ({kg:tr('kg','کیلوگرم'),lb:tr('lb','پوند'),cm:tr('cm','سانتی‌متر'),in:tr('in','اینچ'),g:tr('g','گرم'),glasses:tr('glasses','لیوان'),min:tr('min','دقیقه'),h:tr('h','ساعت'),steps:tr('steps','قدم'),kcal:tr('kcal','کیلوکالری')})[u]||u;
}
function trackValue(k,row){
 const n=dashNum(row?.[k]);
 if(n===null||!['weight','height'].includes(k))return n;
 if(n<=0)return null;
 const wanted=trackUnit(k),stored=row[k+'Unit'];
 if(wanted===stored)return n;
 let converted=n;
 if(k==='weight'&&['kg','lb'].includes(stored))converted=wanted==='lb'?n*2.20462262:n/2.20462262;
 if(k==='height'&&['cm','in'].includes(stored))converted=wanted==='in'?n/2.54:n*2.54;
 return Math.round(converted*100)/100;
}
function trackStore(row,key,val){
 row[key]=val??'';
 if(key==='weight'||key==='height'){if(val===null)delete row[key+'Unit'];else row[key+'Unit']=trackUnit(key)}
}
function trackTagLegacyWeight(old){
 // Existing untagged weight entries used the unit set in the profile.
 for(const row of Object.values(db.daily))if(row&&typeof row==='object'&&dashNum(row.weight)>0&&!['lb','kg'].includes(row.weightUnit))row.weightUnit=old==='lb'?'lb':'kg';
}
function trackEntries(key,period=0){
 const end=todayISO(),start=period?journeyAdd(journeyDate(end),1-period).toISOString().slice(0,10):'';
 const field=trackGroups.body.find(([k])=>k===key);
 const entries=Object.keys(db.daily).filter(d=>d<=end&&d>=start&&journeyDate(d)).map(d=>[d,trackValue(key,db.daily[d]),false]);
 const baseline=field?legacyBodyBaseline():null;
 if(baseline?.date>=start&&baseline.date<=end)entries.push([baseline.date,trackValue(key,baseline.values),true]);
 return entries.filter(([,v])=>v!==null&&v>=(field?.[4]??0)).sort((a,b)=>b[0].localeCompare(a[0])||Number(a[2])-Number(b[2]));
}
function trackDateLabel(date){return new Intl.DateTimeFormat(db.language==='fa'?'fa-IR':'en-AU',{dateStyle:'medium',timeZone:'UTC'}).format(journeyDate(date))}
function trackFormat(n){return new Intl.NumberFormat(db.language==='fa'?'fa-IR':'en-AU',{maximumFractionDigits:2}).format(n)}
function trackEntryHint(){return '<div class="track-entry" dir="'+tr('ltr','rtl')+'"><div><b>'+tr('Log & track','ثبت و پیگیری')+'</b><small>'+tr('Body measurements, nutrition and activity in one place','اندازه‌های بدن، تغذیه و فعالیت در یک‌جا')+'</small></div><button type="button" class="primary" onclick="openTracking()">'+tr('Open log','ورود به ثبت و پیگیری')+'</button></div>'}
function openTracking(group,metric){
 if(group&&Object.hasOwn(trackGroups,group)){trackState.group=group;trackState.metric=metric||trackDefaults[group];trackState.date=todayISO()}
 trackSnapshot();
 go('Tracking');window.scrollTo(0,0);
 if(metric)requestAnimationFrame(()=>{const input=document.getElementById('track-field-'+metric);input?.scrollIntoView({block:'center'});input?.focus({preventScroll:true})})
}
function trackSetGroup(g){
 if(!Object.hasOwn(trackGroups,g))return;
 trackState.group=g;trackState.metric=trackDefaults[g];trackSnapshot();trackingPage();document.getElementById('track-tab-'+g)?.focus({preventScroll:true});
}
function trackSelectDate(d){
 if(!journeyDate(d)||d>todayISO()){document.getElementById('track-date').value=trackState.date;return}
 trackState.date=d;trackSnapshot();trackingPage();document.getElementById('track-date')?.focus({preventScroll:true});
}
function trackDraftInput(el){
 const k=trackState.date+'|'+trackState.group,obj=trackDrafts.get(k)||{};
 obj[el.name]=el.value;trackDrafts.set(k,obj);
 const msg=document.getElementById('track-msg');if(msg)msg.textContent=tr('Unsaved changes','تغییرات ذخیره نشده');
}
function trackSubmit(form){
 if(!form.reportValidity()||!journeyDate(trackState.date)||trackState.date>todayISO())return;
 const d=trackState.date,g=trackState.group,id=d+'|'+g,changes=trackDrafts.get(id)||{};
 const fields=trackGroups[g], row={...(db.daily[d]||{})};
 let count=0;
 fields.forEach(([key])=>{
   const el=form.elements[key];
   if(!Object.hasOwn(changes,key)&&el.value===String(trackValue(key,row)??''))return;
   const n=dashNum(el.value);
   if(n===null&&el.value!=='')return;
   trackStore(row,key,n);count++;
 });
 if(count){db.daily[d]=row;save()}
 trackDrafts.delete(id);trackingPage();
 const msg=document.getElementById('track-msg');msg.textContent=count?tr('Saved for ','ذخیره شد برای ')+trackDateLabel(d):tr('No changes to save','تغییری برای ذخیره نیست');
 document.getElementById('track-save')?.focus({preventScroll:true});
}
function trackUpdateHistory(which,value){
 if(which==='period'&&trackRangeOptions.includes(Number(value)))trackState.period=Number(value);
 if(which==='metric'&&trackGroups[trackState.group].some(x=>x[0]===value))trackState.metric=value;
 trackSnapshot();
 const node=document.getElementById('track-report-table');if(node)node.innerHTML=trackHistory();
}
function trackHistory(){
 const field=trackGroups[trackState.group].find(x=>x[0]===trackState.metric),rows=trackEntries(field[0],trackState.period);
 if(!rows.length)return '<p class="track-empty">'+tr('Nothing recorded for this measure in this period.','در این بازه برای این مورد چیزی ثبت نشده.')+'</p>';
 return '<div class="track-table-scroll"><table><caption class="track-sr">'+tr(field[1],field[2])+'</caption><thead><tr><th scope="col">'+tr('Date','تاریخ')+'</th><th scope="col">'+tr(field[1],field[2])+' · '+trackVisibleUnit(field[3])+'</th><th scope="col">'+tr('Edit','ویرایش')+'</th></tr></thead><tbody>'+rows.map(([d,n,base])=>'<tr><th scope="row"><time datetime="'+d+'">'+trackDateLabel(d)+'</time>'+(base?'<small class="track-baseline-label">'+tr('Starting measurement','اندازهٔ اولیه')+'</small>':'')+'</th><td>'+trackFormat(n)+'</td><td>'+(base?'<button type="button" onclick="baselineFocus(\''+field[0]+'\')">'+tr('Profile','پروفایل')+'</button>':'<button type="button" aria-label="'+tr('Edit record for ','ویرایش ثبتِ ')+trackDateLabel(d)+'" onclick="trackEditDate(\''+d+'\')">'+tr('Edit','ویرایش')+'</button>')+'</td></tr>').join('')+'</tbody></table></div>';
}
function trackEditDate(date){
 if(!journeyDate(date)||date>todayISO())return;
 trackState.date=date;trackSnapshot();trackingPage();
 const input=document.getElementById('track-field-'+trackState.metric);input?.scrollIntoView({block:'center'});input?.focus({preventScroll:true});
}
function trackingPage(){
 const t=tr,today=todayISO();
 if(!Object.hasOwn(trackGroups,trackState.group))trackState.group='body';
 const g=trackState.group,fields=trackGroups[g];
 if(!fields.some(x=>x[0]===trackState.metric))trackState.metric=trackDefaults[g];
 if(!trackRangeOptions.includes(trackState.period))trackState.period=30;
 if(!journeyDate(trackState.date)||trackState.date>today)trackState.date=today;
 const d=trackState.date,row=db.daily[d]||{},draft=trackDrafts.get(d+'|'+g)||{};
 const labels={body:['◎',t('Body measurements','اندازه‌های بدن')],food:['■',t('Nutrition & water','تغذیه و آب')],activity:['●',t('Activity & recovery','فعالیت و ریکاوری')]};
 const dir=t('ltr','rtl');
 const note=g==='body'?t('Your starting measurements come from your profile. Log only follow-up measurements here.','اندازه‌های اولیه از پروفایل میان. اینجا فقط اندازه‌گیری‌های بعدی رو ثبت کن.'):g==='food'?t('These are daily totals. The nutrition page uses the same entries.','مجموع هر روز رو ثبت کن. صفحهٔ تغذیه از همین ثبت‌ها استفاده می‌کنه.'):t('Record what you measured. Leave other fields blank.','همون چیزهایی رو که اندازه گرفتی ثبت کن؛ بقیه می‌تونن خالی بمونن.');
 const tabs=Object.entries(labels).map(([k,[icon,label]])=>'<button type="button" id="track-tab-'+k+'" class="track-tab-'+k+'" aria-pressed="'+(k===g)+'" onclick="trackSetGroup(\''+k+'\')"><i aria-hidden="true">'+icon+'</i>'+label+'</button>').join('');
 const inputs=fields.map(([k,en,fa,u,min,max])=>'<label for="track-field-'+k+'"><span>'+t(en,fa)+'</span><span class="track-input"><input type="number" inputmode="decimal" min="'+min+'" '+(max==null?'':'max="'+max+'"')+' step="any" id="track-field-'+k+'" name="'+k+'" value="'+esc(Object.hasOwn(draft,k)?draft[k]:trackValue(k,row)??'')+'" oninput="trackDraftInput(this)"><small>'+trackVisibleUnit(u)+'</small></span></label>').join('');
 app.innerHTML='<section class="tracking" dir="'+dir+'"><div class="track-top"><div><small>'+t('DASHBOARD','داشبورد')+'</small><h2>'+t('Log & track','ثبت و پیگیری')+'</h2></div><button type="button" onclick="go(\'Dashboard\');window.scrollTo(0,0)">'+t('Back to dashboard','بازگشت به داشبورد')+'</button></div><div class="track-tabs" role="group" aria-label="'+t('Log category','دستهٔ ثبت')+'">'+tabs+'</div><article class="track-card"><div class="track-heading"><div><h3>'+labels[g][1]+'</h3><small>'+note+'</small></div><label for="track-date">'+t('Entry date','تاریخ ثبت')+'<input type="date" id="track-date" required value="'+d+'" max="'+today+'" onchange="trackSelectDate(this.value)"><small>'+trackDateLabel(d)+'</small></label></div><form onsubmit="event.preventDefault();trackSubmit(this)"><div class="track-fields">'+inputs+'</div><div class="track-save-row"><button type="submit" id="track-save" class="primary">'+t('Save entry','ذخیرهٔ ثبت')+'</button><span aria-live="polite" role="status" id="track-msg">'+(Object.keys(draft).length?t('Unsaved changes','تغییرات ذخیره نشده'):'')+'</span></div></form></article><article class="track-card"><div class="track-heading"><div><h3>'+t('Recorded values','جدول ثبت‌ها')+'</h3><small>'+t('Newest first. Empty days are not zero.','جدیدترین ثبت اول میاد. روزهای بدون ثبت، صفر نیستن.')+'</small></div></div><div class="track-filters"><label>'+t('Measure','مورد')+'<select id="track-metric" onchange="trackUpdateHistory(\'metric\',this.value)">'+fields.map(([k,en,fa])=>'<option value="'+k+'" '+(k===trackState.metric?'selected':'')+'>'+t(en,fa)+'</option>').join('')+'</select></label><label>'+t('Period','بازه')+'<select id="track-period" onchange="trackUpdateHistory(\'period\',this.value)">'+trackRangeOptions.map(n=>'<option value="'+n+'" '+(n===trackState.period?'selected':'')+'>'+(n?trackFormat(n)+' '+t('days','روز'):t('All dates','همهٔ تاریخ‌ها'))+'</option>').join('')+'</select></label></div><div id="track-report-table" aria-live="polite">'+trackHistory()+'</div></article><small class="track-local">'+t('Your entries are saved in this browser.','ثبت‌ها در همین مرورگر ذخیره می‌شن.')+'</small></section>';
}
