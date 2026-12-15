(()=>{
 const host=document.querySelector('#catalog'),q=new URLSearchParams(location.search),move=q.get('move'),group=q.get('group'),section=q.get('section');
 function el(name,value,parent=host){const n=document.createElement(name);if(value)n.textContent=value;parent.append(n);return n;}
 function link(label,params,parent,cls=''){const a=el('a',label,parent);a.href='exercises.html'+(params?'?'+new URLSearchParams(params):'');if(cls)a.className=cls;return a;}
 function badge(state,parent){el('span',state==='approved'?'نمونهٔ تأییدشده':state==='review'?'آمادهٔ تست':state==='revision'?'نیاز به اصلاح':'در برنامهٔ ساخت',parent).className='badge '+(state||'planned');}
 const match=exerciseGroups.map(([id,label,rows])=>[id,label,rows.find(x=>x[0]===move)]).find(x=>x[2]);
 if(move){
  if(!match){el('h1','حرکت پیدا نشد');link('همهٔ حرکت‌ها',null);return;}
  const [id,label,[slug,title,kind,code,state]]=match;
  const nav=el('nav');link('همهٔ حرکت‌ها',null,nav,'chip');link(label,{group:id},nav,'chip');link(kind,{group:id,section:kind},nav,'chip');
  el('h1',title);badge(state,host);
  document.title=title+' | Fitness';
  if(state&&code&&typeof workoutMotionDemo==='function'){
   const preview=el('div');preview.innerHTML=workoutMotionDemo([code]);wallRigMount(preview);
  }
  if(slug==='bird-dog'){
   el('p','این نسخه فقط برای بررسی ایرادهای تصویر و حرکت نگه داشته شده و راهنمای آموزشی نیست.').className='note';
   el('p','از وضعیت چهار دست‌وپا، یک دست و پای مخالف را آرام دراز کن. لگن و تنه را ثابت نگه دار و بعد از برگشت، سمت دیگر را انجام بده. نمونه یک سمت را نشان می‌دهد.').className='note';
   const src=el('a','راهنمای فرم حرکت از ACE');src.href='https://www.acefitness.org/resources/everyone/exercise-library/14/bird-dog/';src.className='ref';
  }
  if(!state)el('p','این حرکت در فهرست نسخهٔ اول است. نمونهٔ قابل تست هنوز منتشر نشده.').className='note';
  return;
 }
 const category=exerciseGroups.find(x=>x[0]===group);
 el('h1',category?.[1]||'۳۰ حرکت اولویت‌دار فیتنس');
 el('p','این فهرست برای ساخت و تست نسخهٔ اول است. حرکت‌های «در برنامهٔ ساخت» هنوز نمونهٔ منتشرشده ندارند.').className='note';
 const nav=el('nav');link('همه',null,nav,'chip');
 exerciseGroups.forEach(([id,label])=>link(label,{group:id},nav,'chip'));
 for(const [id,label,rows] of category?[category]:exerciseGroups){
  const box=el('section');box.className='block';
  link(label,{group:id},el('h2','',box));
  const divisions=[...new Set(rows.map(x=>x[2]))];
  for(const k of divisions){
   if(category&&section&&section!==k)continue;
   link(k,{group:id,section:k},el('h3','',box));
   const list=el('ul','',box);
   rows.filter(x=>x[2]===k).forEach(([slug,title,unused,code,state])=>{const li=el('li','',list);link(title,{move:slug},li);badge(state,li);});
  }
 }
})();
