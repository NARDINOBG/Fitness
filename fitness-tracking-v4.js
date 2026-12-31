/* Registration and reports read and write the same app-wide, date-keyed daily records. */
const trackGroups={
 body:[['weight','Weight','وزن','weight',0.1],['height','Height','قد','height',0.1],['waist','Waist','دور کمر','cm',0.1],['arm','Upper arm','دور بازو','cm',0.1],['hip','Hips','دور باسن','cm',0.1],['chest','Chest','دور سینه','cm',0.1],['thigh','Thigh','دور ران','cm',0.1],['calf','Calf','دور ساق پا','cm',0.1],['forearm','Forearm','دور ساعد','cm',0.1],['neck','Neck','دور گردن','cm',0.1],['fat','Body fat','درصد چربی بدن','%',0,100]],
 food:[['water','Full-day water','مجموع آب روز','glasses',0],['waterBefore','Before workout','آب قبل از تمرین','glasses',0],['waterDuring','During workout','آب حین تمرین','glasses',0]],
 activity:[['sleep','Last night’s sleep','مدت خواب دیشب','h',0,24],['sleepQuality','Sleep quality','کیفیت خواب','',1,4],['restHours','Time spent resting','مدت استراحت امروز','h',0,24],['restQuality','Rest quality','کیفیت استراحت','',1,4]]
};
const trackRangeOptions=[7,30,90,0];
const trackDefaults={body:'waist',food:'water',activity:'sleep'};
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
 const n=k==='mealAdherence'?checkMealAverage(row):dashNum(row?.[k]);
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
function openTracking(group,metric,date=todayISO()){
 const origin=fitnessView();
 if(group&&Object.hasOwn(trackGroups,group)){trackState.group=group;trackState.metric=metric||trackDefaults[group];trackState.date=journeyDate(date)&&date<=todayISO()?date:todayISO()}
 trackSnapshot();
 go('Tracking',origin);window.scrollTo(0,0);
 if(metric)requestAnimationFrame(()=>{const input=document.getElementById('track-field-'+metric);input?.scrollIntoView({block:'center'});input?.focus({preventScroll:true})})
}
function openWaterLog(date=todayISO()){openTracking('food','water',date)}
function trackSetGroup(g){
 if(!Object.hasOwn(trackGroups,g))return;
 trackState.group=g;trackState.metric=trackDefaults[g];trackSnapshot();trackingPage();document.getElementById('track-tab-'+g)?.focus({preventScroll:true});
}
function trackSelectDate(d){
 if(!journeyDate(d)||d>todayISO()){document.getElementById('track-date').value=trackState.date;return}
 trackState.date=d;trackSnapshot();trackingPage();document.getElementById('track-date')?.focus({preventScroll:true});
}
function trackNumericText(value){return String(value??'').trim().replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=1776?1776:1632))).replace(/[٫،,]/g,'.')}
function trackLocalizedValue(value){const n=trackNumericText(value);return db.language==='fa'?n.replace(/[0-9]/g,c=>'۰۱۲۳۴۵۶۷۸۹'[Number(c)]).replace(/\./g,'٫'):n}
function trackLocalizedNumberInput(el){
 const display=trackLocalizedValue(el.value),at=el.selectionStart;if(display!==el.value){el.value=display;if(at!==null)try{el.setSelectionRange(at,at)}catch{}}
 el.setCustomValidity('');
}
function trackValidatedNumber(el,min,max,required=false){
 const raw=trackNumericText(el.value),n=raw===''?null:Number(raw);
 const valid=raw===''?!required:/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)&&Number.isFinite(n)&&(min==null||n>=min)&&(max==null||n<=max);
 el.setCustomValidity(valid?'':tr('Enter a valid number in the allowed range.','عدد معتبر در محدودهٔ مجاز وارد کن.'));if(!valid)el.reportValidity();
 return {ok:valid,value:n};
}
function trackDraftInput(el){
 const k=trackState.date+'|'+trackState.group,obj=trackDrafts.get(k)||{};
 if(el.type==='text')trackLocalizedNumberInput(el);obj[el.name]=el.type==='text'?trackNumericText(el.value):el.value;trackDrafts.set(k,obj);
 const msg=document.getElementById('track-msg');if(msg)msg.textContent=tr('Unsaved changes','تغییرات ذخیره نشده');
}
function trackSubmit(form){
 if(!journeyDate(trackState.date)||trackState.date>todayISO())return;
 const d=trackState.date,g=trackState.group,id=d+'|'+g,changes=trackDrafts.get(id)||{},fields=trackGroups[g],row={...(db.daily[d]||{})};
 if(g==='body'&&!goalMeasurementEditable(d,row))return;
 if(!form.reportValidity())return;
 const values=[];for(const [key,en,fa,u,min,max] of fields){
  const el=form.elements[key];if(!el||el.disabled)continue;
  const raw=trackNumericText(el.value),old=trackNumericText(trackValue(key,row)??''),required=g==='body'&&goalSizeKeys.includes(key),v=trackValidatedNumber(el,min,max,required);
  if(!v.ok)return;
  if(Object.hasOwn(changes,key)||raw!==old)values.push([key,v.value]);
 }
 for(const [key,value] of values)trackStore(row,key,value);
 if(values.length){db.daily[d]=row;if(!save())return}
 trackDrafts.delete(id);if(fitnessBackStack.length||workoutReportReturnDate()){fitnessReturn('Dashboard');return}trackingPage();
 const msg=document.getElementById('track-msg');msg.textContent=values.length?tr('Saved for ','ذخیره شد برای ')+trackDateLabel(d):tr('No changes to save','تغییری برای ذخیره نیست');
 document.getElementById('track-save')?.focus({preventScroll:true});
}
function trackEditDate(date){
 if(!journeyDate(date)||date>todayISO())return;
 trackState.date=date;trackSnapshot();trackingPage();
 const input=document.getElementById('track-field-'+trackState.metric);input?.scrollIntoView({block:'center'});input?.focus({preventScroll:true});
}
