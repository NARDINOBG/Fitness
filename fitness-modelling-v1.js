const modellingGoal='Photoshoot & modelling';
const modellingKinds=[['personal','Personal photoshoot','عکاسی شخصی'],['campaign','Sports campaign','کمپین ورزشی'],['content','Content creation','تولید محتوا']];
const modellingTasks=[
 ['posture','Practised posture','تمرین حالت بدن'],
 ['movement','Practised controlled movement','تمرین حرکت کنترل‌شده'],
 ['posing','Practised posing','تمرین ژست جلوی دوربین']
];
function modellingPrefs(){return db.profile.modellingPrep||{}}
function modellingSet(key,value,el){
 if(key==='kind'&&value&&!modellingKinds.some(([id])=>id===value))return;
 if(key==='date'&&value&&!journeyDate(value)){el.setCustomValidity(tr('Enter a valid date','تاریخ معتبر وارد کن'));el.reportValidity();el.value=modellingPrefs().date||'';el.setCustomValidity('');return;}
 db.profile.modellingPrep={...modellingPrefs(),[key]:value};save();
}
function modellingFields(){
 const t=tr,p=modellingPrefs();
 return '<div id="modelling-fields" '+(goalValues().includes(modellingGoal)?'':'hidden')+' style="border:1px solid #416660;border-radius:12px;padding:12px;margin-top:12px"><strong>'+t(modellingGoal,'آمادگی برای عکاسی و مدلینگ')+'</strong><div class="target-date-grid"><label>'+t('Type of project (optional)','نوع پروژه (اختیاری)')+'<select id="modelling-kind" onchange="modellingSet(\'kind\',this.value,this)"><option value="">'+t('Not set','انتخاب نشده')+'</option>'+modellingKinds.map(([k,en,fa])=>'<option value="'+k+'" '+(p.kind===k?'selected':'')+'>'+t(en,fa)+'</option>').join('')+'</select></label><label>'+t('Photoshoot date (optional)','تاریخ عکاسی (اختیاری)')+'<input type="date" id="modelling-date" value="'+esc(p.date||'')+'" onchange="modellingSet(\'date\',this.value,this)"></label></div><small>'+t('Separate from your main event date.','این تاریخ از تاریخ رویداد اصلی جداست.')+'</small></div>';
}
function modellingVisibility(){
 const el=document.getElementById('modelling-fields');if(el)el.hidden=!goalValues().includes(modellingGoal);
}
function modellingSetTask(k,on){
 if(!goalValues().includes(modellingGoal)||!modellingTasks.some(([id])=>id===k))return;
 const p=modellingPrefs();
 db.profile.modellingPrep={...p,tasks:{...p.tasks,[k]:!!on}};save();
}
function modellingPanel(){
 const t=tr,p=modellingPrefs(),kind=modellingKinds.find(([k])=>k===p.kind),date=journeyDate(p.date);
 const days=date?Math.round((date-journeyDate(todayISO()))/journeyDay):null;
 const dateText=date?trackDateLabel(p.date)+' · '+(days===0?t('Today','امروز'):days<0?t('Date passed','تاریخ گذشته'):trackFormat(days)+' '+t('days left','روز مانده')):t('No photoshoot date set','تاریخ عکاسی ثبت نشده');
 return '<div style="margin:8px 0"><b>'+(kind?t(kind[1],kind[2]):t('Project type not set','نوع پروژه انتخاب نشده'))+'</b><small>'+dateText+'</small></div><p>'+t('Mark each skill after you practise it. This is a checklist, not a body target or a training plan.','هر مهارتی رو که تمرین کردی علامت بزن. این چک‌لیست آمادگیه، نه فرم بدن هدف یا برنامهٔ تمرینی.')+'</p><div class="area-options">'+modellingTasks.map(([k,en,fa])=>'<label><input type="checkbox" '+(p.tasks?.[k]?'checked':'')+' onchange="modellingSetTask(\''+k+'\',this.checked)">'+t(en,fa)+'</label>').join('')+'</div>';
}
