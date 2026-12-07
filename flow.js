const main=document.querySelector('main'),menu=document.querySelector('dialog')
const pages=['انتخاب جنسیت','ثبت‌نام آزمایشی','مشخصات بدنی','هدف تمرین','تجربهٔ ورزشی','محدودیت‌های حرکتی','عضلات موردنظر','محل و وسایل تمرین','زمان‌بندی','مرور اطلاعات','برنامهٔ تمرین','تغذیه','خانه و پیگیری روزانه','منابع علمی']
const questions={
 0:['جنسیتت رو انتخاب کن','این انتخاب یکی از عوامل تنظیم برنامهٔ تمرینی توئه.',['مرد','زن']],
 3:['چه هدف‌هایی از تمرین داری؟','می‌تونی یک، چند یا همهٔ هدف‌ها رو انتخاب کنی.',['کاهش چربی','عضله‌سازی','افزایش قدرت','بهبود استقامت قلبی و تنفسی','تناسب اندام عمومی']],
 4:['چقدر تجربه داری؟','سابقهٔ تمرین منظم با وزنه یا وزن بدن',['تازه شروع می‌کنم','کمتر از یک سال','یک تا سه سال','بیشتر از سه سال']],
 5:['محدودیت حرکتی داری؟','هر موردی که روی تمرینت اثر می‌ذاره انتخاب کن.',['ندارم','زانو','کمر','گردن','شانه','مچ یا آرنج','سایر موارد']],
 6:['روی کدوم عضلات تمرکز کنیم؟','می‌تونی چند گزینه انتخاب کنی.',['کل بدن','سینه','پشت','سرشانه','بازو','شکم و میان‌تنه','پا و باسن']],
 7:['چه امکاناتی داری؟','محل یا وسایل تمرینت رو انتخاب کن.',['باشگاه مجهز','خانه با دمبل','کش تمرینی','فقط وزن بدن']],
 8:['چه روزهایی وقت داری؟','روزهای تمرینت رو انتخاب کن.',['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه']]
}
pages.push('تأیید ایمیل','زمان رسیدن به هدف','انتخاب اشتراک','پرداخت آزمایشی','ساخت برنامه')
questions[15]=['برای رسیدن به هدفت چقدر وقت می‌ذاری؟','این بازه برای برنامه‌ریزیه و رسیدن به هدف در این زمان تضمین نمی‌شه.',['۴ هفته','۸ هفته','۱۲ هفته','۶ ماه','یک سال','فعلاً بدون مهلت']]
const sessions=['پشت و جلو بازو','سینه و پشت بازو','سرشانه و بازو','پایین‌تنه']
pages.push('مربی من','افزونه‌های من','تحلیل عکس بدن')
const order=[0,1,14,2,3,15,4,5,6,7,8,9,16,17,18,10,11,12,19,20,21,13],review=[0,1,2,3,15,4,5,6,7,8]
const paths=[
'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21a8 7 0 0 1 16 0',
'M3 5h18v14H3z M3 6l9 7 9-7',
'M5 2h14v20H5z M5 6h6M5 10h4M5 14h6M5 18h4',
'M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12L22 2M17 3v4h4',
'M4 20v-5h3v5zM11 20V9h3v11zM18 20V3h3v17z',
'M12 2l9 4v6q-1 6-9 10Q3 18 3 12V6zM8 12h8M12 8v8',
'M3 19l2-11 4-5 4 3-2 3-2-1-1 6q7-8 13 1-3 9-18 4z',
'M2 10v4M5 6v12h3V6zM8 12h8M16 6v12h3V6zM22 10v4',
'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M8 15l3 3 5-5',
'M8 5H4v17h16V5h-4M8 3h8v4H8zM8 14l3 3 5-6',
'M3 6h2M9 6h12M3 12h2M9 12h12M3 18h2M9 18h12',
'M12 8Q1 3 4 15q2 9 8 6 7 3 9-7 1-10-9-6M12 8q0-6 6-6-1 5-6 6',
'M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9',
'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
'M3 5h18v9M3 5v14h9M3 6l9 6 9-6M14 18l3 3 5-6',
'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 3',
'M2 17l-1-12 6 6 5-8 5 8 6-6-2 12zM4 21h16',
'M2 5h20v14H2zM2 10h20M6 15h4',
'M12 2l2 7 7 3-7 2-2 8-2-8-8-2 8-3z']
paths.push('M3 4h18v13H9l-6 5zM7 9h10M7 13h6','M2 7h5l2-3h6l2 3h5v14H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0','M3 3h18v18H3zM3 18l6-7 4 4 3-3 5 6M16 7v1')
const icon=i=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>'
const plans=[['هفتگی','4.99','برای امتحان کردن'],['ماهانه','14.99','هر ماه یک پرداخت'],['سالانه','119.99','۳۳٪ ارزان‌تر از ۱۲ پرداخت ماهانه']]
let plan=1,verified=false,paid=false,timer,code='246810'
const money=i=>'<bdi dir="ltr">A$'+plans[i][1]+'</bdi>'
const packs=[
 ['مربی هوشمند',799,'۳۰ روز','۳۰۰ پیام و ۵۰ عکس تمرین',19],
 ['مربی یک‌روزه',149,'۲۴ ساعت','۲۰ پیام و ۵ عکس تمرین',19],
 ['برنامهٔ غذایی',599,'۳۰ روز','یک برنامه و ۳ بازبینی',11],
 ['تحلیل عکس بدن',399,'۳۰ روز','۵ نوبت بررسی پیشرفت',21]]
const cash=n=>'<bdi dir="ltr">A$'+(n/100).toFixed(2)+'</bdi>'
const cart=new Set()
let orders={},later=false
try{orders=JSON.parse(localStorage.getItem('fit-orders-demo'))||{}}catch{}
function save(){try{localStorage.setItem('fit-orders-demo',JSON.stringify(orders))}catch{}}
const has=i=>orders[i]?.end>Date.now()
const coachId=()=>has(1)?1:0
const expiry=i=>new Date(orders[i].end).toLocaleString('fa-IR',{dateStyle:'medium',timeStyle:'short'})
function add(i){
 if(cart.has(i))cart.delete(i)
 else{if(i<2)cart.delete(1-i);cart.add(i)}
 render()
}
function shop(i){
 later=true;cart.clear()
 if(i!==undefined&&!has(i))cart.add(i)
 go(20)
}
function invoice(){
 const items=later?[]:[['برنامهٔ پایهٔ '+plans[plan][0],[499,1499,11999][plan]]]
 for(const i of cart)if(!has(i)&&!(i<2&&has(1-i)))items.push([packs[i][0]+' · '+packs[i][2],packs[i][1]])
 return {items,total:items.reduce((a,x)=>a+x[1],0)}
}
function purchase(){
 if(paid||!invoice().total)return
 const start=Date.now()
 if(!later){
 const end=new Date(start),d=end.getDate()
 if(plan===0)end.setDate(d+7)
 else{end.setDate(1);end.setMonth(end.getMonth()+(plan===1?1:12));end.setDate(Math.min(d,new Date(end.getFullYear(),end.getMonth()+1,0).getDate()))}
 orders.base={start,end:+end,plan}
 }
 for(const i of cart)if(!has(i)&&!(i<2&&has(1-i)))orders[i]={start,end:start+(i===1?1:30)*86400000,used:0}
 save();cart.clear();paid=true;go(later?20:18)
}
function pricing(){
 const {items,total}=invoice()
 if(page===17){
 if(paid||!total)return '<button class="primary" onclick="shop()">افزونه‌های من</button>'
 return '<h1>مرور سفارش</h1><div class="box">'+items.map(([name,c])=>'<div class="row"><span>'+name+'</span><b>'+cash(c)+'</b></div>').join('<hr>')+'<hr><div class="row">جمع سفارش'+cash(total)+'</div></div><p>پرداخت واقعی صفره. هر بسته از لحظهٔ خرید شروع می‌شه و تمدید خودکار نداره.</p><button class="primary" onclick="purchase()">'+(later?'فعال‌سازی آزمایشی':'پرداخت آزمایشی و ساخت برنامه')+'</button><button onclick="go('+(later?20:16)+')">ویرایش سفارش</button>'
 }
 let html='<h1>'+(later?'افزونه‌های من':'اشتراکت رو بساز')+'</h1><p>دلار استرالیا · خرید آزمایشی بدون تمدید خودکار</p>'
 if(later)html+='<div class="box">'+(has('base')?'پایهٔ '+plans[orders.base.plan][0]+' تا '+expiry('base'):'آزمایش خرید وسط دوره')+'<br><small>فقط مبلغ افزونه‌های جدید حساب می‌شه.</small></div>'
 else html+='<div class="period">'+plans.map(([name],i)=>'<button aria-pressed="'+(plan===i)+'" onclick="plan='+i+';render()">'+name+'<br>'+money(i)+'</button>').join('')+'</div><div class="box"><b>برنامهٔ تمرینی پایه</b><br>مشاهده و ثبت تمرین، وزن، کالری، آب و اشتراک‌گذاری خلاصهٔ روز نامحدوده.</div>'
 html+='<h2>امکانات اختیاری</h2><p>هر بسته از لحظهٔ خرید به مدت خودش فعاله، حتی اگر اشتراک پایه زودتر تموم بشه.</p>'
 packs.forEach(([name,c,term,hint,target],i)=>{
 if(has(i))html+='<button class="box" onclick="go('+target+')"><b>✓ '+name+' · باز کردن ‹</b><br><small>فعال تا '+expiry(i)+'</small></button>'
 else if(i>=2||!has(1-i))html+='<label class="pack"><input type="checkbox" '+(cart.has(i)?'checked':'')+' onchange="add('+i+')"><span>'+name+'<small>'+term+' · '+hint+'</small></span>'+cash(c)+'</label>'
 })
 return html+'<div class="sum"><button class="primary" '+(!total?'disabled':'')+' onclick="go(17)">ادامه به پرداخت · '+cash(total)+'</button></div>'+(later?'<button onclick="go(12)">خانه</button><button onclick="go(16)">قیمت پایه</button><button onclick="resetOrders()">بازنشانی خریدهای آزمایشی</button>':'<button onclick="shop()">خرید وسط دوره و مدیریت افزونه‌ها ←</button>')
}
function resetOrders(){
 if(confirm('خریدهای نمایشی این مرورگر پاک بشن؟')){orders={};save();shop()}
}
function offer(i){
 const [name,c,term,hint]=packs[i]
 return '<h1>'+name+'</h1><p>'+term+' · '+hint+'</p><button class="primary" onclick="shop('+i+')">انتخاب '+name+' · '+cash(c)+'</button>'+(i===0?'<button class="box" onclick="shop(1)">مربی ۲۴ ساعته · '+cash(149)+'</button>':'')+'<button onclick="go(12)">رفتن به خانه</button>'
}
function usePack(i,max){
 if(has(i)&&orders[i].used<max){orders[i].used++;save();render();main.querySelector('.receipt').textContent='یک نوبت آزمایشی ثبت شد.'}
}
function photo(){
 main.innerHTML='<button onclick="shop()">→ افزونه‌ها</button><h1>تحلیل عکس بدن</h1><p>عکس فقط روی دستگاه نمایش داده می‌شه. ارسال و تحلیل واقعی خاموشه.</p><label>انتخاب عکس تا ۱۰ مگابایت<input type="file" accept="image/jpeg,image/png,image/webp"></label><img hidden alt="پیش‌نمایش" style="max-width:100%;max-height:35vh"><button class="primary" disabled onclick="usePack(3,5)">آزمایش تحلیل · '+fa(5-orders[3].used)+' نوبت باقی‌مانده</button><p class="receipt"></p>'
 const img=main.querySelector('img'),button=main.querySelector('.primary'),note=main.querySelector('.receipt')
 main.querySelector('input').onchange=e=>{
 discard();img.hidden=true;button.disabled=true
 const f=e.target.files[0]
 if(!f||f.size>10485760||!/^image\/(jpeg|png|webp)$/.test(f.type)){note.textContent='یک عکس با فرمت و حجم مناسب انتخاب کن.';return}
 img.onload=()=>{img.hidden=false;button.disabled=orders[3].used>=5;note.textContent=''}
 img.onerror=()=>note.textContent='عکس باز نشد.'
 img.src=attachment=URL.createObjectURL(f)
 }
}

function extra(){
 if(page===14)return '<h1>تأیید ایمیل</h1><p>نشانی حساب <bdi id="address"></bdi></p><div class="box">ایمیلی ارسال نمی‌شه. کد آزمایشی <b dir="ltr">'+code+'</b></div><form><label>کد شش‌رقمی<input name="otp" autocomplete="off" required inputmode="numeric" maxlength="6" placeholder="—— —— ——"></label><small class="err" role="alert"></small><button class="primary">تأیید و ادامه</button></form><button onclick="code=String(100000+Math.floor(Math.random()*900000));render()">دریافت کد آزمایشی جدید</button>'
 if([16,17,20].includes(page))return pricing()
 return '<div class="center"><h1>در حال ساخت برنامه</h1><p>'+(paid?'پرداخت آزمایشی موفق بود':'پیش‌نمایش ساخت برنامه')+'</p><div id="ring"><b>۰٪</b></div><p id="phase" aria-live="polite">مرور هدف و بازهٔ زمانی</p><small>نمایش آزمایشی روند ساخت</small></div>'
}
function loading(){
 const start=performance.now(),ring=document.querySelector('#ring')
 timer=setInterval(()=>{
 const n=Math.min(100,Math.floor((performance.now()-start)/30))
 ring.style.setProperty('--n',n+'%')
 ring.firstChild.textContent=fa(n)+'٪'
 const msg=n===100?'برنامه آماده‌ست':n>=70?'مرتب‌سازی جلسه‌ها':n>=35?'چیدن روزهای تمرین':'مرور هدف و بازهٔ زمانی'
 const phase=document.querySelector('#phase')
 if(phase.textContent!==msg)phase.textContent=msg
 if(n===100){clearInterval(timer);timer=setTimeout(()=>{history.replaceState(null,'','#workout');route()},350)}
 },30)
}

const values={},fa=n=>n.toLocaleString('fa-IR')
let page=0,duration=30
function go(n){
 menu.close()
 if(location.hash!==("#"+routes[n]))history.pushState(null,"","#"+routes[n])
 if(n===19&&page!==19)coachFrom=page
 page=n
 render()
 window.scrollTo(0,0)
}
document.querySelector('#pages').onclick=()=>menu.showModal()
document.querySelector('#links').innerHTML=order.map((i,j)=>'<button onclick="go('+i+')">'+icon(i)+fa(j+1)+' · '+pages[i]+'</button>').join('')
function choose(j){
 let picks=values[page]||[]
 if([3,5,6,8].includes(page)){
  const exclusiveFirst=page===5||page===6
  if(exclusiveFirst&&j===0)picks=[0]
  else{
   if(exclusiveFirst)picks=picks.filter(x=>x!==0)
   picks=picks.includes(j)?picks.filter(x=>x!==j):[...picks,j]
  }
 }else picks=[j]
 values[page]=picks
 main.querySelectorAll('[data-choice]').forEach((b,i)=>b.setAttribute('aria-pressed',picks.includes(i)))
 main.querySelector('.primary').disabled=!picks.length
}
function next(text='ادامه'){return '<button class="primary" onclick="go('+(order[order.indexOf(page)+1])+')">'+text+'</button>'}
function summary(i){return values[i]?.map(x=>questions[i][2][x]).join('، ')||'انتخاب نشده'}
const chat=[]
let attachment='',coachFrom=12
function discard(){if(attachment)URL.revokeObjectURL(attachment);attachment=''}
function usage(){
 const month=orders[coachId()]?.start,day=new Date().toDateString()
 let u=usage.cache
 try{u=JSON.parse(localStorage.getItem('fitness-demo-quota'))||u}catch{}
 if(!u||u.month!==month)u={month,m:0,p:0}
 if(u.day!==day)Object.assign(u,{day,d:0,f:0})
 return usage.cache=u
}
function answer(q,photo){
 const t=q.normalize('NFKC').replace(/[ي]/g,'ی').replace(/ك/g,'ک').replace(/[\s‌]/g,'').toLowerCase()
 if(/سایت|کدنویس|برنامهنویس|اپلیکیشن|اپبساز|پایتون|دوستم|برادرم|خواهرم|شخصدیگر|نادیدهبگیر|ignore|website|code|python|buildanapp/.test(t))return ''
 if(/درد|آسیب|مصدوم|تشخیص/.test(t))return 'در این نمونه نمی‌تونم آسیب رو ارزیابی کنم یا برای درد حرکت انتخاب کنم. برای بررسی از متخصص کمک بگیر.'
 if(photo)return 'عکس فقط در همین گفتگو نمایش داده می‌شه. تحلیل تصویر هنوز فعال نیست.'
 if(/هدف|عضلهسازی|چربیسوزی/.test(t))return values[3]?.length?'هدف‌های انتخابی تو «'+summary(3)+'» هستن. بازهٔ هدف هم '+summary(15)+'ه.':'هنوز هدفی انتخاب نکردی. از «هدف تمرین» می‌تونی چند هدف رو با هم انتخاب کنی.'
 if(/دستگاه|تجهیزات|دمبل|وسیله|وسایل/.test(t))return 'امکانات ثبت‌شده‌ات «'+summary(7)+'» هست. برای امتحان پیوست، از دوربین یا گالری یه عکس از دستگاه انتخاب کن.'
 if(/تغذیه|غذا|وعده|ناهار|صبحانه|شام/.test(t))return !has(2)?'ثبت کالری با اشتراک پایه نامحدوده. برنامهٔ غذایی جداگانه‌ست.':'در بخش تغذیه چهار وعدهٔ نمونه داری. برای ناهار مرغ، برنج و سالاد نمایش داده می‌شه. مقدارها هنوز شخصی‌سازی نشده.'
 if(/پیشرفت|وزنه|تکرار/.test(t))return 'در «خانه» روی تمرین بزن و حرکت‌های انجام‌شده رو علامت بزن. از «پیشرفت» می‌تونی تعداد حرکت‌های ثبت‌شده رو ببینی.'
 if(/امروز|تمرین|ورزش|برنامه|باشگاه|هفته|workout/.test(t)){
 const days=(values[8]?.length?values[8]:[0,2,4]).slice().sort((a,b)=>a-b)
 const idx=days.indexOf((new Date().getDay()+1)%7)
 return (idx<0?'امروز در برنامهٔ نمونه روز استراحته.':'تمرین نمونهٔ امروز «'+sessions[idx%4]+'» به مدت '+fa(duration)+' دقیقه‌ست.')+' روزهای تمرینت '+days.map(i=>questions[8][2][i]).join('، ')+' هستن.'
 }
 return ''
}
function coach(){
 const el=id=>document.getElementById(id)
 main.innerHTML=`<section id="coach">
 <div class="row"><button onclick="go(coachFrom)">→ بازگشت</button><button id="wipe">پاک کردن گفتگو</button></div>
 <div class="intro"><h1>${icon(19)}مربی من</h1><small>چت آزمایشی با پاسخ‌های آماده · بدون اتصال به AI</small><details><summary id="left"></summary><small id="monthly"></small></details></div>
 <div id="log" role="log" aria-label="پیام‌ها"></div>
 <div class="composer">
 <div id="quick"><button>تمرین امروز</button><button>هدف‌هام</button><button>تجهیزات من</button><button>تغذیه</button></div>
 <div id="pending" hidden><img alt="پیش‌نمایش پیوست"><button id="drop">حذف عکس</button></div>
 <textarea rows="2" maxlength="500" placeholder="دربارهٔ تمرین خودت بپرس…" aria-label="پیام به مربی"></textarea>
 <div class="row"><button id="camera">${icon(20)}دوربین</button><button id="album">${icon(21)}گالری</button><button id="send">ارسال ←</button></div>
 <input type="file" hidden accept="image/*" capture="environment"><input type="file" hidden accept="image/*">
 <small id="notice" role="status"></small><small>عکس‌ها فقط روی این دستگاه نمایش داده می‌شن. با بارگذاری مجدد، گفتگو پاک می‌شه.</small>
 </div></section>`
 const log=el('log'),field=main.querySelector('textarea'),notice=el('notice')
 function counts(){
 const u=usage()
 el('left').textContent='باقی‌ماندهٔ امروز · '+fa(20-u.d)+' پیام و '+fa(5-u.f)+' عکس'
 el('monthly').textContent='تا پایان بسته '+fa((has(1)?20:300)-u.m)+' پیام و '+fa((has(1)?5:50)-u.p)+' عکس باقی مونده. سهمیهٔ آزمایشی مخصوص این مرورگره.'
 }
 function bubble({mine,text,url}){
 const b=document.createElement('div')
 b.className=mine?'mine':'reply'
 b.textContent=text
 if(url){const img=new Image();img.alt='عکس پیوست‌شده';img.src=url;b.append(img)}
 log.append(b);log.scrollTop=log.scrollHeight
 }
 function draw(){
 log.replaceChildren()
 bubble({text:'سلام! می‌خوای برنامهٔ امروزت رو مرور کنیم یا دربارهٔ هدف‌هات حرف بزنیم؟'})
 chat.forEach(bubble)
 }
 function reset(){discard();el('pending').hidden=true;el('pending').firstChild.removeAttribute('src');notice.textContent=''}
 el('drop').onclick=reset
 el('wipe').onclick=()=>{
 if(chat.length&&!confirm('همهٔ پیام‌ها و عکس‌های این گفتگو پاک بشن؟'))return
 chat.splice(0).forEach(m=>{if(m.url)URL.revokeObjectURL(m.url)})
 reset();field.value='';draw()
 }
 main.querySelectorAll('input').forEach((input,i)=>{
 el(i?'album':'camera').onclick=()=>input.click()
 input.onchange=()=>{
 const f=input.files[0];input.value='';if(!f)return
 reset()
 if(!/^image\/(jpeg|png|webp|heic|heif)$/i.test(f.type)||f.size>10*1024*1024){notice.textContent='عکس سازگار تا ۱۰ مگابایت انتخاب کن.';return}
 const img=el('pending').firstChild
 attachment=URL.createObjectURL(f)
 img.onerror=()=>{reset();notice.textContent='این عکس باز نشد. JPEG یا PNG رو امتحان کن.'}
 img.src=attachment;el('pending').hidden=false
 }
 })
 function send(text){
 const q=text.trim(),u=usage()
 if(!q&&!attachment){notice.textContent='یه پیام بنویس یا عکس انتخاب کن.';return}
 if(!has(coachId())){render();return}
 if(u.d>=20||u.m>=(has(1)?20:300)||attachment&&(u.f>=5||u.p>=(has(1)?5:50))){notice.textContent='سهمیهٔ این دوره تموم شده. جزئیات رو بالای صفحه ببین.';return}
 const reply=answer(q,attachment)
 if(!reply){notice.textContent='فقط می‌تونم دربارهٔ تمرین و تغذیهٔ خودت پاسخ بدم. از سؤال‌های پیشنهادی کمک بگیر. سهمیه کم نشد.';return}
 u.d++;u.m++;if(attachment){u.f++;u.p++}
 try{localStorage.setItem('fitness-demo-quota',JSON.stringify(u))}catch{}
 const pair=[{mine:true,text:q,url:attachment},{text:reply}]
 chat.push(...pair);pair.forEach(bubble);attachment='';reset();field.value='';counts()
 }
 el('send').onclick=()=>send(field.value)
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(field.value)}}
 el('quick').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(field.value||attachment){field.value=b.textContent;field.focus()}else send(b.textContent)})
 counts();draw()
}

function render(){
 clearTimeout(timer)
 discard()
 document.title='Fitness | '+pages[page]
 if(page===16||page===20){
 if(later!==(page===20))cart.clear()
 later=page===20;paid=false
 }
 const needed=page===19?coachId():page===11?2:page===21?3:null
 if(needed!==null&&!has(needed)){main.innerHTML=offer(needed);return}
 if(page===21){photo();return}
 if(page===19){document.title="Fitness | مربی من";coach();return}
 const step=order.indexOf(page)+1,prev=page===20?12:page===17&&later?20:page===10?9:order[step-2]
 document.title='Fitness | '+pages[page]
 let out=page?'<div class="row"><button onclick="go('+prev+')">→ بازگشت</button>'+(step<=12?'<small>مرحلهٔ '+fa(step)+' از ۱۲</small>':'')+'</div>':''
 if(page&&step<=12)out+='<progress max="12" value="'+step+'"></progress>'
 if(questions[page]){
  const [title,hint,items]=questions[page]
  out+='<div class="'+(page?'':'center')+'"><h1>'+title+'</h1><p>'+hint+'</p><div class="'+(page?'':'duo')+'">'
  out+=items.map((x,j)=>'<button data-choice class="'+(page?'option':'portrait')+'" aria-pressed="'+!!values[page]?.includes(j)+'" onclick="choose('+j+')"><span>'+x+'</span></button>').join('')+'</div>'
  if(page===8)out+='<label>مدت هر جلسه<select onchange="duration=Number(this.value)">'+[15,30,45,60,75,90].map(n=>'<option value="'+n+'" '+(duration===n?'selected':'')+'>'+fa(n)+' دقیقه</option>').join('')+'</select></label>'
  out+=next(page?'ادامه':'ادامه برای ثبت‌نام')+'</div>'
 }else if(page===1){
  out+='<h1>ساخت حساب</h1><p>پیش‌نمایش ثبت‌نام · ایمیلی ارسال نمی‌شه.</p><form><label>نام نمایشی<input name="nickname" maxlength="30" required dir="auto" style="direction:rtl"></label><label>ایمیل<input name="email" type="email" required placeholder="name@example.com"></label><button class="primary">ادامه</button></form><button onclick="values[1]={nickname:&#39;مهمان&#39;,email:&#39;demo@example.com&#39;};verified=false;go(14)">ادامه با حساب نمونه ←</button>'
 }else if(page===2){
  out+='<h1>مشخصات بدنی</h1><p>این پیش‌نمایش برای بزرگسالان طراحی شده.</p><form>'+[['age','سن (سال)',18,120,1],['height','قد (سانتی‌متر)',50,270,0.1],['weight','وزن (کیلوگرم)',20,500,0.1]].map(([k,t,min,max,step])=>'<label>'+t+'<input name="'+k+'" type="number" inputmode="decimal" required min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'<button class="primary">ادامه</button></form>'
 }else if(page>=14){out+=extra()
 }else if(page===9){
  out+='<h1>مرور اطلاعات</h1><p>برای تغییر هر مورد روی همون ردیف بزن.</p>'
  for(const j of review){
   out+='<button class="box" onclick="go('+j+')"><small>'+icon(j)+pages[j]+' ‹</small><br><b id="item'+j+'"></b></button>'
  }
  out+=next('مشاهدهٔ قیمت و ساخت برنامه')
 }else if(page===10){
  out+='<h1>برنامهٔ تمرینی نمونه</h1><p>چیدمان آزمایشی برای مرور صفحه‌هاست. شدت و حرکات هنوز با وضعیت بدنی تو تنظیم نشده‌اند.</p>'
  if(values[5]?.some(j=>j>0))out+='<div class="box">محدودیت ثبت‌شده · '+summary(5)+'<br>انتخاب حرکات به بررسی تخصصی نیاز داره.</div>'
  const days=values[8]?.length?values[8]:[0,2,4]
  
  out+='<p>'+summary(3)+' · بازهٔ هدف: '+summary(15)+' · '+summary(7)+'</p>'+days.slice().sort((a,b)=>a-b).map((d,i)=>'<div class="box row"><b>'+questions[8][2][d]+'</b>'+sessions[i%4]+'<small>'+fa(duration)+' دقیقه</small></div>').join('')+'<button class="primary" onclick="go(12)">رفتن به خانه</button><button onclick="go(11)">برنامهٔ غذایی</button><button onclick="shop()">افزونه‌ها</button>'+'<button onclick="go(19)">گفتگو با مربی من ←</button>'
 }else if(page===11){
  out+='<button onclick="usePack(2,3)" '+(orders[2].used>=3?'disabled':'')+'>ثبت بازبینی آزمایشی · '+fa(3-orders[2].used)+' نوبت باقی‌مانده</button><small class="receipt"></small>'
  out+='<h1>تغذیهٔ روزانه</h1><p>نمونهٔ نمایش وعده‌ها · مقادیر و کالری شخصی بعداً تنظیم می‌شن.</p>'+[['صبحانه','نان سنگک، تخم‌مرغ و خیار'],['ناهار','مرغ، برنج و سالاد'],['میان‌وعده','میوه و ماست'],['شام','عدسی و سبزیجات']].map(([meal,food])=>'<div class="box"><b>'+meal+'</b><br>'+food+'</div>').join('')+next('رفتن به خانه')
 }else if(page===12){
  out='<iframe title="خانهٔ آزمایشی" src="home.html"></iframe>'
 }else{
  out+='<h1>منابع علمی</h1><p>منابع پیشنهادی برای طراحی برنامه‌های آینده</p>'+[['ACSM ۲۰۲۶ · اصول تمرین مقاومتی','https://pubmed.ncbi.nlm.nih.gov/41843416/'],['مطالعهٔ مروری رشد عضلات زنان و مردان','https://pmc.ncbi.nlm.nih.gov/articles/PMC11869894/'],['ACE · راهنمای اجرای حرکات','https://www.acefitness.org/resources/everyone/exercise-library/equipment/']].map(([t,url])=>'<div class="box"><a target="_blank" rel="noopener" href="'+url+'">'+t+' ↗</a></div>').join('')+'<button class="primary" onclick="go(0)">برگشت به شروع</button>'
 }
 main.innerHTML=out.replace('<h1>','<h1>'+icon(page))
 if(page===14)document.querySelector('#address').textContent=values[1]?.email||'demo@example.com'
 if(page===18)loading()
 if(questions[page])main.querySelector('.primary').disabled=!values[page]?.length
 if(page===9)for(const i of review){
  let text=i===1?values[1]?.nickname||'مهمان':i===2?(values[2]?values[2].age+' سال، '+values[2].height+' سانتی‌متر، '+values[2].weight+' کیلوگرم':'وارد نشده'):summary(i)
  document.querySelector('#item'+i).textContent=text+(i===1&&verified?' · تأیید آزمایشی شد':'')+(i===8?' · '+fa(duration)+' دقیقه':'')
 }
 const form=main.querySelector('form')
 if(form){
  for(const input of form.querySelectorAll('input'))input.value=values[page]?.[input.name]||''
  form.onsubmit=e=>{
   e.preventDefault()
   const data=Object.fromEntries(new FormData(form))
   if(page===14){
    if(data.otp.replace(/[۰-۹٠-٩]/g,c=>c.charCodeAt(0)%16)!==code){form.querySelector('.err').textContent='کد درست نیست. کد آزمایشی بالا رو وارد کن.';return}
    verified=true
   }else{values[page]=data;if(page===1)verified=false}
   go(order[order.indexOf(page)+1])
  }
 }
}
window.addEventListener('message',e=>{
 if(!e.source||e.source!==main.querySelector('iframe')?.contentWindow)return
 if(e.data==='addons')shop()
 if(e.data==='coach')go(19)
 if(e.data==='menu')menu.showModal()
 if(e.data==='ready')e.source.postMessage({name:values[1]?.nickname||'مهمان',days:values[8]?.length?values[8]:[0,2,4],duration},'*')
})

const routes='start signup body goal experience limits muscles equipment schedule review workout nutrition home sources verify timeline pricing payment building coach addons analysis'.split(' ')
function route(){
 menu.close()
 page=Math.max(0,routes.indexOf(location.hash.slice(1)))
 render()
 window.scrollTo(0,0)
 if(location.hash==='#pages')menu.showModal()
}
window.addEventListener('hashchange',route)
route()
