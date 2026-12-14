/* Initial body measurements are a distinct snapshot, not a daily log. */
function baselineFields(){return trackGroups.body}
function baselineData(){
 const p=db.profile, row={};
 for(const [k,,,,min,max] of baselineFields()){
  const n=dashNum(p[k]);
  if(n===null||n<min||(max!=null&&n>max))continue;
  row[k]=n;
  if(k==='height'||k==='weight')row[k+'Unit']=trackUnit(k);
 }
 return row;
}
function baselineSnapshot(){
 const old=db.bodyBaseline, now=todayISO();
 const prior=journeyDate(old?.date)&&old.date<=now?old.date:null;
 db.bodyBaseline={date:prior||now,values:baselineData()};
}
function legacyBodyBaseline(){
 if(Object.hasOwn(db,'bodyBaseline'))return db.bodyBaseline;
 const values=baselineData(),now=todayISO();
 if(!Object.keys(values).length)return null;
 const date=journeyDate(db.trainingStart)&&db.trainingStart<=now?db.trainingStart:now;
 db.bodyBaseline={date,values,fromProfile:true};
 save();return db.bodyBaseline;
}
function baselineForDate(key,date){
 if(!baselineFields().some(([k])=>k===key))return null;
 const b=legacyBodyBaseline();
 return b?.date===date?trackValue(key,b.values):null;
}
function baselineFocus(key){
 go('Profile');editStep(6);
 if(!key)return;
 requestAnimationFrame(()=>{const el=document.getElementById('base-meter-'+key);el?.scrollIntoView({block:'center'});el?.focus({preventScroll:true})})
}
function baselineChange(el){
 if(!el.checkValidity())return;
 const k=el.dataset.baseValue,n=dashNum(el.value);
 db.profile[k]=n??'';
 save();
 // Keep the drag rulers and typed values in step with one another.
 if(['height','weight','goalWeight'].includes(k)&&n!==null){
   const card=el.closest('.compact-measure');
   const fields=card?.querySelectorAll('.ruler input');
   if(fields?.length===1){fields[0].value=String(Math.round(n));fields[0].dispatchEvent(new Event('change'));}
   if(fields?.length===2){
    const before=db.profile[k],v=Math.round(n*10);
    fields[0].value=String(Math.floor(v/10));fields[0].dispatchEvent(new Event('change'));
    fields[1].value=String(v%10);fields[1].dispatchEvent(new Event('change'));
    db.profile[k]=before;save();
   }
   db.profile[k]=n;save();
   el.value=String(n);
 }
}
function baselineMirror(k){
 const el=document.querySelector('[data-base-value="'+k+'"]');
 if(el&&el!==document.activeElement)el.value=db.profile[k]??'';
}
function baselineNumeric(k,label,unit,min=.1,max=null){
 return '<label class="baseline-entry"><span>'+label+'</span><span class="track-input"><input id="base-meter-'+k+'" data-base-value="'+k+'" aria-label="'+label+'" type="number" inputmode="decimal" min="'+min+'" '+(max!==null?'max="'+max+'"':'')+' step="any" placeholder="—" value="'+esc(db.profile[k]??'')+'" onchange="baselineChange(this)"><small>'+trackVisibleUnit(unit)+'</small></span></label>';
}
function baselineExtraFields(){
 const extra=baselineFields().filter(([k])=>!['height','weight'].includes(k));
 return '<div class="baseline-addons" dir="'+tr('ltr','rtl')+'"><h3>'+tr('Body measurements · optional','اندازه‌های بدن · اختیاری')+'</h3><p>'+tr('Enter only what you have measured. These values are your starting point. Log later measurements in the dashboard.','فقط اندازه‌هایی رو که گرفتی وارد کن. این‌ها نقطهٔ شروع تو هستن؛ اندازه‌های بعدی رو از داشبورد ثبت کن.')+'</p><div class="track-fields">'+extra.map(([k,en,fa,u,min,max])=>baselineNumeric(k,tr(en,fa),u,min,max??null)).join('')+'</div></div>';
}
function baselineFinalize(){
 for(const el of document.querySelectorAll('[data-base-value]')){
  if(!el.reportValidity())return false;
 }
 // Use the typed values, including an intentionally blank field.
 for(const el of document.querySelectorAll('[data-base-value]'))db.profile[el.dataset.baseValue]=dashNum(el.value)??'';
 baselineSnapshot();return true;
}
