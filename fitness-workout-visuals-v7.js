/* Original schematic muscle masks. Session content, not profile targets, drives highlights. */
const workoutVisualMeta={
 'Barbell Bench Press':['پرس سینه با هالتر · نیمکت تخت','Barbell & flat bench','هالتر و نیمکت تخت',['chest'],['front-shoulder','triceps']],
 'Cable Row':['قایقی با سیم‌کش','Cable row machine','دستگاه قایقی سیم‌کش',['upper-back'],['biceps']],
 'Dumbbell Curl':['جلو بازو با دمبل','Dumbbells','دمبل',['biceps'],['forearms']],
 'Wall Push-up':['شنا روی دیوار','Wall · bodyweight','دیوار · وزن بدن',['chest'],['triceps','front-shoulder']],
 'Bird Dog':['برد داگ · پنجه روی زمین','Mat · bodyweight','مت · وزن بدن',['core','low-back'],['glutes']],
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
 'upper-back':['Upper back','بالای کمر','Back','back','M31 32L46 29 50 41 54 29 69 32 72 45 62 60 55 66 50 55 45 66 38 60 28 45Z'],
 'low-back':['Lower back','پایین کمر','Back','back','M40 61L47 55 49 75 39 76ZM60 61L53 55 51 75 61 76Z'],
 'triceps':['Triceps','پشت بازو','Arms','back','M20 43L28 46 24 62 17 63ZM80 43L72 46 76 62 83 63Z'],
 'glutes':['Glutes','باسن','Glutes','back','M35 74Q44 69 48 77L47 88Q40 95 33 86ZM65 74Q56 69 52 77L53 88Q60 95 67 86Z']
};
function workoutExerciseName(item){
 const name=Array.isArray(item)?item[0]:item?.exercise??item;
 return workoutVisualMeta[name]?tr(name==='Barbell Bench Press'?'Barbell Bench Press · Flat Bench':name==='Bird Dog'?'Bird Dog · Toe Supported':name,workoutVisualMeta[name][0]):String(name??'');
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
const workoutPhotoSet={
 'Barbell Bench Press':{file:'barbell-bench-press.webp',ratio:1,labels:[['Bar raised','میله بالا'],['Bar lowered','میله پایین']]},
 'Cable Row':{file:'seated-cable-row.webp',ratio:1,labels:[['Arms extended','دست‌ها جلو'],['Handle drawn in','دسته نزدیک بدن']]},
 'Dumbbell Curl':{file:'dumbbell-curl.webp',ratio:.75,labels:[['Arms lowered','دست‌ها پایین'],['Elbows bent','آرنج‌ها خم']]},
 'Wall Push-up':{file:'wall-push-up.webp'},
 'Bird Dog':{file:'bird-dog.webp'},
 'Bodyweight Squat':{file:'bodyweight-squat.webp'},
 'Dumbbell Floor Press':{file:'dumbbell-floor-press.webp'},
 'Dumbbell Row':{file:'dumbbell-row.webp'}
};
function workoutMuscleOverview(plan){
 const {primary}=workoutVisualRegions(plan);
 if(!primary.size)return '';
 const seen=new Set(),views={front:[],back:[]};
 for(const k of primary){
   const [en,fa,asset,side]=workoutRegion[k],src=targetMuscleAssets[asset];
   if(!src)continue;
   const id=side+'|'+asset;
   if(seen.has(id))continue;
   seen.add(id);views[side].push([tr(en,fa),src]);
 }
 const count=views.front.length+views.back.length;
 return '<div class="tm-muscle-overview tm-anatomy-overview tm-anatomy-large" style="--tm-columns:'+Math.min(3,count)+'">'+['front','back'].filter(side=>views[side].length).map(side=>'<section class="tm-anatomy-view" data-anatomy-view="'+side+'">'+views[side].map(([label,img])=>'<figure><img src="'+img+'" width="320" height="320" alt=""><figcaption><strong>'+label+'</strong><small>'+(side==='front'?tr('Front','نمای جلو'):tr('Back','نمای پشت'))+'</small></figcaption></figure>').join('')+'</section>').join('')+'</div>';
}
function workoutExerciseThumbnail(ex){
 const photo=workoutPhotoSet[ex?.[0]],asset=workoutRegion[workoutVisualMeta[ex?.[0]]?.[3]?.[0]]?.[2],fallback=targetMuscleAssets[asset];
 if(!photo&&!fallback)return '<span class="tm-tile-fallback" aria-hidden="true">◇</span>';
 return '<img class="'+(photo?.labels?'tm-tile-double':'')+'" src="'+(photo?'assets/workout-anatomy-v2/'+photo.file:fallback)+'" alt="" decoding="async">';
}
function workoutExerciseGraphic(ex){
 const meta=workoutVisualMeta[ex?.[0]],photo=workoutPhotoSet[ex?.[0]];
 if(!meta)return '';
 if(!photo)return '<div class="tm-exercise-visual">'+workoutMuscleOverview([ex])+'<small>'+tr('Muscle reference · exercise image not yet available','نمای عضله · تصویر اجرای این حرکت هنوز آماده نیست')+'</small>'+'</div>';
 const src='assets/workout-anatomy-v2/'+photo.file;
 const art=photo.labels?'<div class="tm-demo-frames" dir="ltr">'+photo.labels.map(([en,fa],i)=>'<figure><div class="tm-demo-frame '+(i?'tm-demo-right':'')+'" style="--tm-ratio:'+photo.ratio+'"><img src="'+src+'" alt="'+esc(tr(en,fa))+'" decoding="async"></div></figure>').join('')+'</div>':'<figure class="tm-demo-single"><img src="'+src+'" alt="'+esc(workoutExerciseName(ex))+'" decoding="async"></figure>';
 return '<div class="tm-exercise-visual">'+art+'</div>';
}
function startWorkoutSandbox(){
 if(session)return;
 const demoMethod=[
  {method:{kind:'last-rep-pause',seconds:2,position:'top'},tempo:{phases:[2,0,1,0]}},
  {method:'multiple-sets',tempo:{phases:[0,1,1,2]},prescribedSets:[{},{},{},{tempo:{phases:[2,0,1,0]},method:'drop-set'}]},
  {method:{kind:'one-and-a-half',half:'lower'},tempo:{phases:[2,0,1,0]}},
  {},
  {tempo:{holdSeconds:3}}
 ];
 session={date:todayISO(),location:'full',equipment:'Full gym',stage:0,exercise:0,sets:[],warm:{},start:Date.now(),weight:null,plan:[...gym,...alternatives['Bodyweight only'],...alternatives['Dumbbells only'].slice(0,2)].slice(0,5).map((x,i)=>[...x,{sets:i===1?4:i===2?8:i<3?2:1,reps:i===2?12:8,...(i<3?{load:[25,20,5][i],loadUnit:'kg'}:{}),restSeconds:60,bodyweight:i>=3&&i<=5,...demoMethod[i]}]),previewOnly:true};
 workout();window.scrollTo(0,0);
}
function finishWorkoutSandbox(){
 session=null;
 if(typeof workoutPlayerForget==='function')workoutPlayerForget();
 go('Workout');window.scrollTo(0,0);
 document.getElementById('tm-sandbox-status')?.replaceChildren(tr('Test finished. Nothing was added to your history.','تست تمام شد. چیزی به سابقهٔ تمرین اضافه نشد.'));
}
