const modellingGoal='Photoshoot & modelling';
const modellingTasks=[
 ['posture','Practised posture','تمرین حالت بدن'],
 ['movement','Practised controlled movement','تمرین حرکت کنترل‌شده'],
 ['posing','Practised posing','تمرین ژست جلوی دوربین']
];
function modellingPrefs(){return db.profile.modellingPrep||{}}
function modellingSetTask(k,on){
 if(!goalValues().includes(modellingGoal)||!modellingTasks.some(([id])=>id===k))return;
 const p=modellingPrefs();
 db.profile.modellingPrep={...p,tasks:{...p.tasks,[k]:!!on}};save();
}
function modellingPanel(){
 const t=tr,p=modellingPrefs();
 return '<p>'+t('Mark each skill after you practise it. This is a checklist, not a body target or a training plan.','هر مهارتی رو که تمرین کردی علامت بزن. این چک‌لیست آمادگیه، نه فرم بدن هدف یا برنامهٔ تمرینی.')+'</p><div class="area-options">'+modellingTasks.map(([k,en,fa])=>'<label><input type="checkbox" '+(p.tasks?.[k]?'checked':'')+' onchange="modellingSetTask(\''+k+'\',this.checked)">'+t(en,fa)+'</label>').join('')+'</div>';
}
