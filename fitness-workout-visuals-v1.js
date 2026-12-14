/* Original schematic muscle masks. Session content, not profile targets, drives highlights. */
const workoutVisualMeta={
 'Barbell Bench Press':['پرس سینه با هالتر','Barbell & flat bench','هالتر و نیمکت تخت',['chest'],['front-shoulder','triceps']],
 'Cable Row':['قایقی با سیم‌کش','Cable row machine','دستگاه قایقی سیم‌کش',['upper-back'],['biceps']],
 'Dumbbell Curl':['جلو بازو با دمبل','Dumbbells','دمبل',['biceps'],['forearms']],
 'Wall Push-up':['شنا روی دیوار','Wall · bodyweight','دیوار · وزن بدن',['chest'],['triceps','front-shoulder']],
 'Bird Dog':['برد داگ','Mat · bodyweight','مت · وزن بدن',['core','low-back'],['glutes']],
 'Bodyweight Squat':['اسکوات با وزن بدن','Bodyweight','وزن بدن',['quads','glutes'],[]],
 'Dumbbell Floor Press':['پرس سینه دمبل روی زمین','Dumbbells & mat','دمبل و مت',['chest'],['triceps','front-shoulder']],
 'Dumbbell Row':['زیربغل دمبل','Dumbbell','دمبل',['upper-back'],['biceps']],
 'Band Chest Press':['پرس سینه با کش','Resistance band','کش تمرینی',['chest'],['triceps']],
 'Band Row':['قایقی با کش','Resistance band','کش تمرینی',['upper-back'],['biceps']],
 'Band Curl':['جلو بازو با کش','Resistance band','کش تمرینی',['biceps'],['forearms']]
};
const workoutRegion={
 'chest':['Chest','سینه','Chest','front','M25 36Q38 29 49 35V50Q38 53 27 47ZM51 35Q62 29 75 36L73 47Q62 53 51 50Z'],
 'front-shoulder':['Front shoulders','سرشانهٔ جلو','Shoulders','front','M21 30Q25 27 34 33L29 43 20 41ZM79 30Q75 27 66 33L71 43 80 41Z'],
 'biceps':['Biceps','جلو بازو','Arms','front','M20 44L28 46 24 64 17 62ZM80 44L72 46 76 64 83 62Z'],
 'forearms':['Forearms','ساعد','Arms','front','M16 65L23 67 17 81 12 79ZM84 65L77 67 83 81 88 79Z'],
 'core':['Abdominals','شکم','Abs','front','M42 53H58L60 69 55 77H45L40 69Z'],
 'quads':['Quadriceps','جلوی ران','Legs','front','M32 85Q41 80 48 83L44 108 36 114 32 108ZM68 85Q59 80 52 83L56 108 64 114 68 108Z'],
 'upper-back':['Upper back','بالای پشت','Back','back','M31 32L46 29 50 41 54 29 69 32 72 45 62 60 55 66 50 55 45 66 38 60 28 45Z'],
 'low-back':['Lower back','پایین کمر','Back','back','M40 61L47 55 49 75 39 76ZM60 61L53 55 51 75 61 76Z'],
 'triceps':['Triceps','پشت بازو','Arms','back','M20 43L28 46 24 62 17 63ZM80 43L72 46 76 62 83 63Z'],
 'glutes':['Glutes','باسن','Glutes','back','M35 74Q44 69 48 77L47 88Q40 95 33 86ZM65 74Q56 69 52 77L53 88Q60 95 67 86Z']
};
function workoutExerciseName(item){
 const name=Array.isArray(item)?item[0]:item?.exercise??item;
 return workoutVisualMeta[name]?tr(name,workoutVisualMeta[name][0]):String(name??'');
}
function workoutVisualRegions(plan,assists=false){
 const primary=new Set(),secondary=new Set();
 (plan||[]).forEach(item=>{const name=Array.isArray(item)?item[0]:item?.exercise??item,m=workoutVisualMeta[name];if(m){m[3].forEach(k=>primary.add(k));if(assists)m[4].forEach(k=>secondary.add(k));}});
 return {primary,secondary};
}
function workoutMusclePills(items){
 const {primary}=workoutVisualRegions(items);
 if(!primary.size)return '';
 return '<div class="tm-muscle-pills">'+[...primary].map(k=>{
  const [en,fa,asset]=workoutRegion[k];
  return '<span>'+(targetMuscleAssets[asset]?'<img width="29" height="29" src="'+targetMuscleAssets[asset]+'" alt="">':'')+'<b>'+tr(en,fa)+'</b></span>';
 }).join('')+'</div>';
}
function workoutAnatomySVG(view,primary,secondary){
 const rear=view==='back',key='tm-'+view, label=rear?tr('Back view','نمای پشت'):tr('Front view','نمای جلو');
 const torso='M44 20L43 28C37 31 29 27 22 31Q17 34 17 45L13 62 8 82Q6 86 10 90L15 88 23 71 28 52Q31 67 33 73L29 89 32 108 36 120 32 143 28 151 40 153 44 143 46 120 50 101 54 120 56 143 60 153 72 151 68 143 64 120 68 108 71 89 67 73Q69 63 72 52L77 71 85 88 90 90Q94 86 92 82L87 62 83 45Q83 34 78 31C71 27 63 31 57 28L56 20Z';
 const neutral=Object.entries(workoutRegion).filter(([,r])=>r[3]===view).map(([,r])=>'<path d="'+r[4]+'" fill="#425f6e" stroke="#607b85" stroke-width=".45"/>').join('');
 const masks=Object.entries(workoutRegion).filter(([k,r])=>r[3]===view&&(primary.has(k)||secondary.has(k))).map(([k,r])=>'<path d="'+r[4]+'" data-muscle="'+k+'" fill="'+(primary.has(k)?'url(#'+key+'-glow)':'#378d87')+'" stroke="'+(primary.has(k)?'#98fff5':'#8acfc7')+'" stroke-width=".7"/>').join('');
 return '<figure class="tm-figure"><svg viewBox="0 0 100 160" role="img" aria-label="'+label+'"><defs><linearGradient id="'+key+'-base" x2="1" y2="1"><stop stop-color="#607b8a"/><stop offset="1" stop-color="#223e4a"/></linearGradient><linearGradient id="'+key+'-glow" x2="1" y2="1"><stop stop-color="#91ffee"/><stop offset="1" stop-color="#19b8b4"/></linearGradient></defs><g fill="url(#'+key+'-base)" stroke="#6f8d94" stroke-width=".6"><ellipse cx="50" cy="14" rx="8" ry="10"/><path d="'+torso+'"/></g>'+neutral+'<path d="'+(rear?'M50 34V75M33 94L43 107M67 94L57 107':'M50 35V75M38 91L44 109M62 91L56 109')+'" fill="none" stroke="#73919a" stroke-width=".75"/>'+masks+'</svg><figcaption>'+label+'</figcaption></figure>';
}
function workoutMuscleOverview(plan,assists=false){
 const {primary,secondary}=workoutVisualRegions(plan,assists);
 if(!primary.size)return '';
 const visible=[...new Set([...primary,...secondary])],views=['front','back'].filter(view=>visible.some(k=>workoutRegion[k][3]===view));
 return '<div class="tm-muscle-overview"><div class="tm-figures">'+views.map(v=>workoutAnatomySVG(v,primary,secondary)).join('')+'</div>'+workoutMusclePills(plan)+(assists&&secondary.size?'<small>'+tr('Bright: main muscles · muted teal: assisting muscles','روشن: عضلهٔ اصلی · فیروزه‌ای کم‌رنگ: عضلات کمکی')+'</small>':'')+'</div>';
}
function workoutBenchDiagram(){
 const t=tr;
 const frame=(low)=>{
  const arm=low?'M99 71L107 87 109 56':'M99 71L105 47 110 28',bar=low?56:28;
  return '<figure><svg viewBox="0 0 218 104" role="img" aria-label="'+(low?t('Lower position','وضعیت پایین'):t('Upper position','وضعیت بالا'))+'"><path d="M17 96h183" stroke="#486464" stroke-width="2"/><path d="M57 82h110M66 83v13m88-13v13M46 96V29h19" fill="none" stroke="#739290" stroke-width="4" stroke-linecap="round"/><path d="M80 72Q104 65 147 75L169 84 176 97h10" fill="none" stroke="#627b87" stroke-width="12" stroke-linejoin="round"/><circle cx="69" cy="71" r="9" fill="#78919b"/><path d="M92 70q12-5 24 0" fill="none" stroke="#55eadb" stroke-width="9" stroke-linecap="round"/><path d="'+arm+'" fill="none" stroke="#839eab" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M99 '+bar+'h22" stroke="#dfbb78" stroke-width="3"/><circle cx="110" cy="'+bar+'" r="7" fill="none" stroke="#dfbb78" stroke-width="2"/></svg><figcaption>'+(low?t('Bar lowered','میله پایین'):t('Bar raised','میله بالا'))+'</figcaption></figure>';
 };
 return '<div class="tm-bench-diagram">'+frame(false)+frame(true)+'</div><small>'+t('Two-position schematic · not a form assessment','طرح شماتیکِ دو وضعیت · نه ارزیابی فرم اجرا')+'</small>';
}
function workoutExerciseGraphic(ex){
 const meta=workoutVisualMeta[ex?.[0]];
 if(!meta)return '';
 return '<div class="tm-exercise-visual"><p><strong>'+tr(meta[1],meta[2])+'</strong></p>'+workoutMuscleOverview([ex],true)+(ex[0]==='Barbell Bench Press'?workoutBenchDiagram():'<small>'+tr('Muscle map · execution image not yet available','نقشهٔ عضلات · تصویر اجرا هنوز آماده نیست')+'</small>')+'<p class="tm-breath">'+tr('Breathing: breathe out during the effort, in on the easier return. Keep breathing naturally.','تنفس: در بخش پرفشار بازدم، در برگشت آسان‌تر دم. نفس رو حبس نکن.')+'</p></div>';
}
function startWorkoutSandbox(){
 if(session)return;
 session={date:todayISO(),location:'full',equipment:'Full gym',stage:0,exercise:0,sets:[],warm:{},start:Date.now(),weight:null,plan:gym.map((x,i)=>[...x,{sets:i===1?3:2,reps:8,restSeconds:[15,20,30][i]}]),previewOnly:true};
 workout();window.scrollTo(0,0);
}
function finishWorkoutSandbox(){
 session=null;
 if(typeof workoutPlayerForget==='function')workoutPlayerForget();
 go('Workout');window.scrollTo(0,0);
 document.getElementById('tm-sandbox-status')?.replaceChildren(tr('Test finished. Nothing was added to your history.','تست تمام شد. چیزی به سابقهٔ تمرین اضافه نشد.'));
}
