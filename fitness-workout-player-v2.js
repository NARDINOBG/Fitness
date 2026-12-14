const wpStorage='tanfitActiveWorkoutPreview-v1';
let wpTimer=null,wpAudio=null,wpSound=false;
function wpPainReported(){
 return ['limitations','dailyPain'].some(key=>areaValues(key).some(v=>v&&!['none','no pain','no limitations'].includes(v.trim().toLowerCase())));
}
function wpBack(){
 wpSave();document.body.classList.remove('wp-in-session');dailyWorkoutPage();window.scrollTo(0,0);
}
function wpEndRest(){
 if(wpTimer!==null)clearInterval(wpTimer);wpTimer=null;
 if(!session?.rest)return;
 delete session.rest;wpSave();
 document.getElementById('wp-clock')?.remove();
}
function wpTodayGuide(cool=false){
 if(wpPainReported())return '<p>'+tr('Pain or a limitation is on your profile. Follow the movements and settings your coach cleared; this sample does not select corrective moves.','در پروفایل درد یا محدودیت ثبت شده. فقط حرکت‌ها و تنظیماتی رو انجام بده که مربی برایت تأیید کرده؛ نمونه حرکت اصلاحی تعیین نمی‌کنه.')+'</p>';
 const gymSite=session?.location==='full';
 const move=cool?(gymSite?tr('Ease down with a flat walk or light stationary cycling.','با پیاده‌روی روی سطح صاف یا رکاب سبک کم‌کم سرد کن.') : tr('Slow down with easy walking.','با پیاده‌روی آرام کم‌کم سرد کن.')):(gymSite?tr('Start with a comfortable flat walk or light stationary cycling.','با راه‌رفتن راحت روی سطح صاف یا دوچرخهٔ ثابت با مقاومت کم شروع کن.'):tr('Start with easy walking or marching in place.','با راه‌رفتن آرام یا درجا قدم‌زدن شروع کن.'));
 return '<ol><li>'+move+' '+(cool?tr('About five minutes in this example.','در این نمونه حدود پنج دقیقه.'):tr('About five to ten minutes in this example.','در این نمونه حدود پنج تا ده دقیقه.'))+'</li><li>'+(cool?tr('If comfortable, finish with gentle stretches. Do not stretch into pain.','اگر راحت بودی، با کشش ملایم تموم کن؛ کشش دردناک انجام نده.'):tr('Then use a few comfortable mobility movements for today’s training. Follow your coach for exact settings and any corrective work.','بعد چند حرکت تحرکِ راحت متناسب با تمرین امروز انجام بده. عددهای دستگاه و حرکات اصلاحی طبق برنامهٔ مربی‌اند.'))+'</li></ol>';
}
function wpGuideDetails(daily){
 const title=daily?tr('Warm-up before today’s workout','گرم‌کردن قبل از تمرین امروز'):tr('Warm-up for this exercise','گرم‌کردن این حرکت');
 const note=daily?wpTodayGuide():('<p>'+ (wpPainReported()?tr('Follow your coach’s instructions if you want to rehearse this movement.','برای مرور این حرکت از راهنمای مربی پیروی کن.'):tr('Optional: rehearse the movement slowly without load or with a light load if appropriate. It does not count as a working set.','اختیاری: اگر مناسبته، حرکت رو آرام بدون وزنه یا با وزنهٔ سبک مرور کن. این تمرین جزو ست‌های اصلی نیست.'))+'</p>');
 return '<details class="wp-guide '+(daily?'wp-daily-guide':'wp-move-guide')+'"><summary>'+title+'</summary>'+note+'<button type="button" onclick="const el=this.closest(\'details\');el.open=false;el.querySelector(\'summary\').focus()">'+tr('Close','بستن')+'</button></details>';
}
function wpCoolDone(){if(session?.stage!==3)return;session.warm.coolDone=true;session.stage=4;wpSave();workout();}
function wpID(){return globalThis.crypto?.randomUUID?.()||'session-'+Date.now()+'-'+Math.random().toString(36).slice(2)}
function wpSave(){if(session?.previewOnly)return;try{sessionStorage.setItem(wpStorage,JSON.stringify(session))}catch{}}
function wpClear(){try{sessionStorage.removeItem(wpStorage)}catch{}}
function wpRestore(){
 if(session)return;
 try{
  const v=JSON.parse(sessionStorage.getItem(wpStorage));
  if(!v?.playerId||v.date!==today()||!Array.isArray(v.plan)||!Array.isArray(v.sets)||db.logs.some(x=>x.playerId===v.playerId||x.date===v.date)){wpClear();return}
  session=v;wpClock();
 }catch{wpClear()}
}
function wpName(x){return typeof workoutExerciseName==='function'?workoutExerciseName(x):x?.[0]||''}
function wpSetCount(x){const n=x?.[4]?.sets;return Number.isInteger(n)&&n>=1&&n<=12?n:3}
function wpTarget(x){const n=x?.[4]?.reps;return Number.isInteger(n)&&n>0?String(n):'8–10'}
function wpRestSeconds(x){const n=x?.[4]?.restSeconds;return Number.isInteger(n)&&n>=10&&n<=600?n:90}
function wpSets(i){return session.sets.filter(x=>x.exerciseIndex===i)}
function wpRemaining(i){return Math.max(0,wpSetCount(session.plan[i])-wpSets(i).length)}
function wpUnfinished(){return session.plan.map((_,i)=>i).filter(wpRemaining)}
function wpSoundToggle(on){
 wpSound=on;
 if(!on)return;
 try{const A=window.AudioContext||window.webkitAudioContext;if(A){wpAudio=wpAudio||new A();wpAudio.resume().catch(()=>{})}}catch{}
}
function wpBeep(){
 if(!wpSound||document.visibilityState!=='visible'||page!=='Workout'||wpAudio?.state!=='running')return;
 try{
  const o=wpAudio.createOscillator(),g=wpAudio.createGain(),t=wpAudio.currentTime;
  o.frequency.setValueAtTime(570,t);g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);
  o.connect(g);g.connect(wpAudio.destination);o.start(t);o.stop(t+.14);
 }catch{}
}
function wpRestRemaining(){return session?.rest?.until?Math.max(0,Math.ceil((session.rest.until-Date.now())/1000)):0}
function wpClock(){
 if(wpTimer!==null)clearInterval(wpTimer);
 wpTimer=null;
 if(!session?.rest?.until)return;
 function tick(){
  if(!session?.rest?.until){clearInterval(wpTimer);wpTimer=null;return}
  const n=wpRestRemaining(),box=document.getElementById('wp-clock');
  if(n>0){
   if(box){box.querySelector('strong').textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0');box.classList.toggle('ending',n<=5);box.querySelector('.wp-warning').hidden=n>5;}
   return;
  }
  wpEndRest();wpBeep();
 }
 wpTimer=setInterval(tick,240);tick();
}
function wpSelect(i){
 if(session?.stage!==2||!Number.isInteger(i)||!session.plan[i])return;
 session.exercise=i;wpSave();workout();
}
function wpTapGo(){if(session?.stage===0){session.stage=2;session.exercise=wpUnfinished()[0]??0;wpSave();workout();window.scrollTo(0,0)}}
function wpSetFields(i){
 const s=session,k=wpSets(i).length,id=i+':'+k,d=s.drafts?.[id]||{},body=s.equipment==='Bodyweight only';
 const field=(name,txt,min,max,step,example='')=>'<label>'+txt+'<input type="number" inputmode="'+(step==='any'?'decimal':'numeric')+'" name="'+name+'" min="'+min+'" '+(max?'max="'+max+'"':'')+' step="'+step+'" placeholder="'+example+'" value="'+esc(d[name]??(name==='extra'?0:''))+'" oninput="wpDraft(this)" '+(name==='reps'?'required':'')+'></label>';
 const unsupported=body?'<p>'+tr('Working load: not applicable (bodyweight)','وزنه: کاربرد ندارد (وزن بدن)')+'</p>':field('load',tr('Actual working load (kg)','وزنهٔ واقعی (کیلوگرم)'),0,null,'any','—');
 return unsupported+'<div class="wp-inputs">'+field('reps',tr('Actual reps','تکرار واقعی'),1,999,1)+field('extra',tr('Extra reps (optional)','تکرار اضافه (اختیاری)'),0,999,1)+'</div>';
}
function wpDraft(el){
 if(session?.stage!==2)return;
 const i=session.exercise,k=wpSets(i).length,id=i+':'+k,s=session;
 s.drafts=s.drafts||{};
 (s.drafts[id]||(s.drafts[id]={}))[el.name]=el.value;
 wpSave();
}
function wpAfterSet(i){
 const still=wpUnfinished();
 if(!still.length){session.stage=3;delete session.rest;}
 else if(!wpRemaining(i)){session.exercise=still.find(x=>x>i)??still[0];}
 wpSave();workout();
}
function wpRecord(form){
 const s=session;if(s?.stage!==2||!wpRemaining(s.exercise)||!form.reportValidity())return;
 const i=s.exercise,x=s.plan[i],n=wpSets(i).length,base=Number(form.elements.reps.value),extra=Number(form.elements.extra.value||0);
 if(!Number.isInteger(base)||base<1||base>999||!Number.isInteger(extra)||extra<0||extra>999)return;
 const raw=form.elements.load?.value,weight=s.equipment==='Bodyweight only'?'Bodyweight':raw==null||raw===''?null:Number(raw);
 if(typeof weight==='number'&&(!Number.isFinite(weight)||weight<0))return;
 s.sets.push({exercise:x[0],exerciseIndex:i,setNumber:n+1,reps:base+extra,actualReps:base,extraReps:extra,weight,skipped:false});
 if(s.drafts)delete s.drafts[i+':'+n];
 if(wpRemaining(i)>0)s.rest={until:Date.now()+wpRestSeconds(x)*1000};else wpEndRest();
 wpAfterSet(i);wpClock();
}
function wpSkip(mode){
 const s=session;if(s?.stage!==2)return;
 const i=s.exercise,x=s.plan[i],left=wpRemaining(i);if(!left)return;
 const reason=prompt(tr(mode==='movement'?'Reason for skipping remaining sets (required)':'Reason for skipping this set (required)',mode==='movement'?'دلیل رد کردن ست‌های باقی‌مانده (لازم)':'دلیل رد کردن این ست (لازم)'));
 if(!reason?.trim())return;
 const start=wpSets(i).length,limit=mode==='movement'?left:1;
 for(let j=0;j<limit;j++){s.sets.push({exercise:x[0],exerciseIndex:i,setNumber:start+j+1,reps:0,weight:null,skipped:true,reason:reason.trim().slice(0,160)});if(s.drafts)delete s.drafts[i+':'+(start+j)]}
 wpAfterSet(i);
}
function wpSetOutline(i,count){
 const saved=wpSets(i);
 return '<ol class="tm-set-outline" aria-label="'+tr('Set list','فهرست ست‌ها')+'">'+Array.from({length:count},(_,k)=>{
  const row=saved[k],st=row?row.skipped?tr('Skipped','رد شد'):tr('Done','انجام شد'):k===saved.length?tr('Current','ست فعلی'):tr('Waiting','در انتظار');
  return '<li class="'+(row?'logged':k===saved.length?'current':'')+'"><small>'+tr('Set','ست')+' '+(k+1)+'</small><strong>'+st+'</strong></li>';
 }).join('')+'</ol>';
}
function wpMain(){
 const s=session,i=s.exercise,x=s.plan[i],done=wpSets(i).length,count=wpSetCount(x),remain=count-done;
 const list=s.plan.map((move,j)=>{
  const sets=wpSets(j),complete=sets.length===wpSetCount(move),skipped=sets.filter(y=>y.skipped).length;
  const state=complete?skipped===sets.length?tr('Skipped','رد شد'):skipped?tr('Finished · some skipped','پایان · بعضی رد شدند'):tr('Done','انجام شد'):j===i?tr('Active','فعال'):tr('Open','در انتظار');
  return '<button type="button" class="wp-move '+(j===i?'active':complete?'completed':'')+'" aria-pressed="'+(j===i)+'" onclick="wpSelect('+j+')"><span>'+ (j+1) +' · '+esc(wpName(move))+'</span><small>'+state+'</small></button>';
 }).join('');
 const timer=wpRestRemaining()>0?'<div id="wp-clock" class="wp-rest"><small>'+tr('Rest before the next set','استراحت پیش از ست بعدی')+'</small><strong>…</strong><small class="wp-warning" hidden>'+tr('Five seconds or less','پنج ثانیه یا کمتر')+'</small><button type="button" onclick="wpEndRest()">'+tr('End rest','پایان استراحت')+'</button></div>':'';
 const visual=typeof workoutExerciseGraphic==='function'?workoutExerciseGraphic(x)||'':'';
 const target=x?.[4]?.extraReps;
 return '<nav class="wp-moves" aria-label="'+tr('Exercises','حرکت‌ها')+'">'+list+'</nav>'+timer+'<section class="wp-card"><h3>'+esc(wpName(x))+'</h3>'+visual+wpGuideDetails(false)+wpSetOutline(i,count)+'<p>'+tr('Target','هدف')+': '+count+' '+tr('sets','ست')+' × '+wpTarget(x)+' '+tr('reps','تکرار')+'</p>'+(Number.isInteger(target)&&target>0?'<p>'+tr('Coach-assigned extra reps','تکرار اضافهٔ تعیین‌شده توسط مربی')+': '+target+'</p>':'')+(remain?'<form onsubmit="event.preventDefault();wpRecord(this)"><h4>'+tr('Set','ست')+' '+(done+1)+' / '+count+'</h4>'+wpSetFields(i)+'<div class="wp-actions"><button class="primary" type="submit">'+(remain===1?tr('Done','انجام شد'):tr('Done / Rest','تمام / استراحت'))+'</button><button type="button" onclick="wpSkip(\'set\')">'+tr('Skip set','رد کردن ست')+'</button><button type="button" onclick="wpSkip(\'movement\')">'+tr('Skip remaining sets','رد کردن ست‌های باقی‌مانده')+'</button></div></form>':'<p>'+tr('All sets accounted for.','وضعیت همهٔ ست‌های این حرکت ثبت شده.')+'</p>')+'</section>';
}
function wpSummary(){
 const s=session,sets=s.sets,total=s.plan.reduce((n,x)=>n+wpSetCount(x),0),finished=sets.filter(x=>!x.skipped).length;
 return '<p>'+tr('Completed sets: ','ست‌های انجام‌شده: ')+finished+' / '+total+' · '+tr('Skipped: ','رد شد: ')+(sets.length-finished)+'</p><ul>'+sets.map(r=>'<li>'+esc(wpName(s.plan[r.exerciseIndex]||[r.exercise]))+' · '+tr('Set','ست')+' '+(r.setNumber||'—')+' · '+(r.skipped?tr('Skipped','رد شد')+(r.reason?' · '+esc(r.reason):''):r.reps+' '+tr('reps','تکرار')+(r.extraReps?' ('+tr('extra','اضافه')+': '+r.extraReps+')':'')+(workoutWeightText(r.weight)?' · '+workoutWeightText(r.weight):''))+'</li>').join('')+'</ul><button type="button" class="primary" onclick="wpFinish()">'+tr('Finish session','اتمام جلسهٔ تمرینی')+'</button>';
}
function wpFinish(){
 if(session?.stage!==4||wpUnfinished().length||!(session.warm.coolDone||session.warm.cool?.length===3))return;
 if(!session.previewOnly)wpClear();if(session.drafts)delete session.drafts;
 finishLoggedWorkout();
}
function wpExitPreview(){if(!session?.previewOnly)return;session=null;if(wpTimer!==null){clearInterval(wpTimer);wpTimer=null}dailyWorkoutPage()}
function workoutPlayer(){
 wpRestore();if(!session){dailyWorkoutPage();return;}
 document.body.classList.add('wp-in-session');
 const s=session;
 if(!s.playerId){s.playerId=wpID();s.warm=s.warm||{};wpSave();}
 if(s.stage===1){s.stage=0;wpSave();}
 const title=[null,null,tr('Main exercises','حرکت‌های اصلی'),tr('Cool-down','سردکردن'),tr('Session summary','خلاصهٔ جلسه')][s.stage];
 let inside='';
 if(s.stage===0)inside=(typeof workoutMuscleOverview==='function'?workoutMuscleOverview(s.plan)||'':'<p>'+s.plan.map(x=>esc(wpName(x))).join(' · ')+'</p>')+'<button type="button" class="primary wp-tap" onclick="wpTapGo()">'+tr('Tap to go','بزن بریم')+'</button>'+wpGuideDetails(true);
 else if(s.stage===2)inside=wpMain();
 else if(s.stage===3)inside='<div class="wp-card">'+wpTodayGuide(true)+'<button type="button" class="primary" onclick="wpCoolDone()">'+tr('Continue to summary','ادامه به خلاصه')+'</button></div>';
 else if(s.stage===4)inside=wpSummary();
 app.innerHTML='<section class="workout-player" dir="'+tr('ltr','rtl')+'"><div class="wp-head wp-head-compact"><button type="button" onclick="wpBack()">'+tr('Back','بازگشت')+'</button>'+(title?'<h2>'+title+'</h2>':'')+'</div>'+(s.previewOnly?'<div class="wp-preview"><strong>'+tr('Test only · shorter rests · nothing saved','فقط تست · استراحت کوتاه‌تر · چیزی ثبت نمی‌شود')+'</strong><button type="button" onclick="wpExitPreview()">'+tr('Exit test','خروج از تست')+'</button></div>':'')+inside+(s.stage===2?'<label class="wp-audio"><input type="checkbox" '+(wpSound?'checked':'')+' onchange="wpSoundToggle(this.checked)">'+tr('Quiet rest sound while on this screen','صدای آرام پایان استراحت فقط در این صفحه')+'</label>':'')+'<p class="warn">'+tr('Stop if you experience pain, dizziness, chest discomfort or unusual breathlessness.','در صورت درد، سرگیجه، ناراحتی در قفسهٔ سینه یا تنگی نفس غیرعادی تمرین را متوقف کن.')+'</p></section>';
 if(s.rest&&wpTimer===null)wpClock();
}
