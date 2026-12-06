const main=document.querySelector('main'),menu=document.querySelector('dialog')
const pages=['انتخاب جنسیت','ثبت‌نام آزمایشی','مشخصات بدنی','هدف تمرین','تجربهٔ ورزشی','محدودیت‌های حرکتی','عضلات موردنظر','محل و وسایل تمرین','زمان‌بندی','مرور اطلاعات','برنامهٔ تمرین','تغذیه','خانه و پیگیری روزانه','منابع علمی']
const questions={
 0:['جنسیتت رو انتخاب کن','این انتخاب یکی از عوامل تنظیم برنامهٔ تمرینی توئه.',['مرد','زن']],
 3:['هدفت از تمرین چیه؟','هدف اصلی‌ات رو انتخاب کن.',['کاهش چربی','عضله‌سازی','افزایش قدرت','تناسب اندام عمومی']],
 4:['چقدر تجربه داری؟','سابقهٔ تمرین منظم با وزنه یا وزن بدن',['تازه شروع می‌کنم','کمتر از یک سال','یک تا سه سال','بیشتر از سه سال']],
 5:['محدودیت حرکتی داری؟','هر موردی که روی تمرینت اثر می‌ذاره انتخاب کن.',['ندارم','زانو','کمر','گردن','شانه','مچ یا آرنج','سایر موارد']],
 6:['روی کدوم عضلات تمرکز کنیم؟','می‌تونی چند گزینه انتخاب کنی.',['کل بدن','سینه','پشت','سرشانه','بازو','شکم و میان‌تنه','پا و باسن']],
 7:['چه امکاناتی داری؟','محل یا وسایل تمرینت رو انتخاب کن.',['باشگاه مجهز','خانه با دمبل','کش تمرینی','فقط وزن بدن']],
 8:['چه روزهایی وقت داری؟','روزهای تمرینت رو انتخاب کن.',['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه']]
}
const values={},fa=n=>n.toLocaleString('fa-IR')
let page=0,duration=30
function go(n){
 menu.close()
 if(location.hash!==("#"+routes[n]))history.pushState(null,"","#"+routes[n])
 page=n
 render()
 window.scrollTo(0,0)
}
document.querySelector('#pages').onclick=()=>menu.showModal()
document.querySelector('#links').innerHTML=pages.map((name,i)=>'<button onclick="go('+i+')">'+fa(i+1)+' · '+name+'</button>').join('')
function choose(j){
 let picks=values[page]||[]
 if([5,6,8].includes(page)){
  if(page!==8&&j===0)picks=[0]
  else{
   if(page!==8)picks=picks.filter(x=>x!==0)
   picks=picks.includes(j)?picks.filter(x=>x!==j):[...picks,j]
  }
 }else picks=[j]
 values[page]=picks
 main.querySelectorAll('[data-choice]').forEach((b,i)=>b.setAttribute('aria-pressed',picks.includes(i)))
 main.querySelector('.primary').disabled=!picks.length
}
function next(text='ادامه'){return '<button class="primary" onclick="go('+(page+1)+')">'+text+'</button>'}
function summary(i){return values[i]?.map(x=>questions[i][2][x]).join('، ')||'انتخاب نشده'}
function render(){
 let out=page?'<div class="row"><button onclick="go('+(page-1)+')">→ بازگشت</button>'+(page<=9?'<small>مرحلهٔ '+fa(page+1)+' از ۱۰</small>':'')+'</div>':''
 if(page>0&&page<=9)out+='<progress max="10" value="'+(page+1)+'"></progress>'
 if(questions[page]){
  const [title,hint,items]=questions[page]
  out+='<div class="'+(page?'':'center')+'"><h1>'+title+'</h1><p>'+hint+'</p><div class="'+(page?'':'duo')+'">'
  out+=items.map((x,j)=>'<button data-choice class="'+(page?'option':'portrait')+'" aria-pressed="'+!!values[page]?.includes(j)+'" onclick="choose('+j+')"><span>'+x+'</span></button>').join('')+'</div>'
  if(page===8)out+='<label>مدت هر جلسه<select onchange="duration=Number(this.value)">'+[15,30,45,60,75,90].map(n=>'<option value="'+n+'" '+(duration===n?'selected':'')+'>'+fa(n)+' دقیقه</option>').join('')+'</select></label>'
  out+=next(page?'ادامه':'ادامه برای ثبت‌نام')+'</div>'
 }else if(page===1){
  out+='<h1>ساخت حساب</h1><p>پیش‌نمایش ثبت‌نام · ایمیلی ارسال نمی‌شه.</p><form><label>نام نمایشی<input name="nickname" maxlength="30" required dir="auto" style="direction:rtl"></label><label>ایمیل<input name="email" type="email" required placeholder="name@example.com"></label><button class="primary">ادامه</button></form><button onclick="go(2)">بررسی بدون ثبت‌نام ←</button>'
 }else if(page===2){
  out+='<h1>مشخصات بدنی</h1><p>این پیش‌نمایش برای بزرگسالان طراحی شده.</p><form>'+[['age','سن (سال)',18,120,1],['height','قد (سانتی‌متر)',50,270,0.1],['weight','وزن (کیلوگرم)',20,500,0.1]].map(([k,t,min,max,step])=>'<label>'+t+'<input name="'+k+'" type="number" inputmode="decimal" required min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'<button class="primary">ادامه</button></form>'
 }else if(page===9){
  out+='<h1>مرور اطلاعات</h1><p>برای تغییر هر مورد روی همون ردیف بزن.</p>'
  for(let j=0;j<9;j++){
   out+='<button class="box" onclick="go('+j+')"><small>'+pages[j]+' ‹</small><br><b id="item'+j+'"></b></button>'
  }
  out+=next('مشاهدهٔ برنامهٔ نمونه')
 }else if(page===10){
  out+='<h1>برنامهٔ تمرینی نمونه</h1><p>چیدمان آزمایشی برای مرور صفحه‌هاست. شدت و حرکات هنوز با وضعیت بدنی تو تنظیم نشده‌اند.</p>'
  if(values[5]?.some(j=>j>0))out+='<div class="box">محدودیت ثبت‌شده · '+summary(5)+'<br>انتخاب حرکات به بررسی تخصصی نیاز داره.</div>'
  const days=values[8]?.length?values[8]:[0,2,4]
  const sessions=['پشت و جلو بازو','سینه و پشت بازو','سرشانه و بازو','پایین‌تنه']
  out+='<p>'+summary(3)+' · '+summary(7)+'</p>'+days.slice().sort((a,b)=>a-b).map((d,i)=>'<div class="box row"><b>'+questions[8][2][d]+'</b>'+sessions[i%4]+'<small>'+fa(duration)+' دقیقه</small></div>').join('')+next('بررسی تغذیه')
 }else if(page===11){
  out+='<h1>تغذیهٔ روزانه</h1><p>نمونهٔ نمایش وعده‌ها · مقادیر و کالری شخصی بعداً تنظیم می‌شن.</p>'+[['صبحانه','نان سنگک، تخم‌مرغ و خیار'],['ناهار','مرغ، برنج و سالاد'],['میان‌وعده','میوه و ماست'],['شام','عدسی و سبزیجات']].map(([meal,food])=>'<div class="box"><b>'+meal+'</b><br>'+food+'</div>').join('')+next('رفتن به خانه')
 }else if(page===12){
  out='<iframe title="خانهٔ آزمایشی" src="home.html"></iframe>'
 }else{
  out+='<h1>منابع علمی</h1><p>منابع پیشنهادی برای طراحی برنامه‌های آینده</p>'+[['ACSM ۲۰۲۶ · اصول تمرین مقاومتی','https://pubmed.ncbi.nlm.nih.gov/41843416/'],['مطالعهٔ مروری رشد عضلات زنان و مردان','https://pmc.ncbi.nlm.nih.gov/articles/PMC11869894/'],['ACE · راهنمای اجرای حرکات','https://www.acefitness.org/resources/everyone/exercise-library/equipment/']].map(([t,url])=>'<div class="box"><a target="_blank" rel="noopener" href="'+url+'">'+t+' ↗</a></div>').join('')+'<button class="primary" onclick="go(0)">برگشت به شروع</button>'
 }
 main.innerHTML=out
 if(questions[page])main.querySelector('.primary').disabled=!values[page]?.length
 if(page===9)for(let i=0;i<9;i++){
  let text=i===1?values[1]?.nickname||'مهمان':i===2?(values[2]?values[2].age+' سال، '+values[2].height+' سانتی‌متر، '+values[2].weight+' کیلوگرم':'وارد نشده'):summary(i)
  document.querySelector('#item'+i).textContent=text+(i===8?' · '+fa(duration)+' دقیقه':'')
 }
 const form=main.querySelector('form')
 if(form){
  for(const input of form.querySelectorAll('input'))input.value=values[page]?.[input.name]||''
  form.onsubmit=e=>{e.preventDefault();values[page]=Object.fromEntries(new FormData(form));go(page+1)}
 }
}
window.addEventListener('message',e=>{
 if(!e.source||e.source!==main.querySelector('iframe')?.contentWindow)return
 if(e.data==='menu')menu.showModal()
 if(e.data==='ready')e.source.postMessage({name:values[1]?.nickname||'مهمان',days:values[8]?.length?values[8]:[0,2,4],duration},'*')
})

const routes='start signup body goal experience limits muscles equipment schedule review workout nutrition home sources'.split(' ')
function route(){
 menu.close()
 page=Math.max(0,routes.indexOf(location.hash.slice(1)))
 render()
 window.scrollTo(0,0)
 if(location.hash==='#pages')menu.showModal()
}
window.addEventListener('hashchange',route)
route()
