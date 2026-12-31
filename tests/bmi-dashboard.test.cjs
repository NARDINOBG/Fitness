const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),report=fs.readFileSync(path.join(__dirname,'..','fitness-goal-reports-v2.js'),'utf8');
const code=html.slice(html.indexOf('function fitnessBmiCategory('),html.indexOf('function measurementPage()'));
const db={profile:{height:180,weight:97.524,age:40}};
const make=(tr)=>new Function('db','tr',code+'\nreturn {fitnessBmiCategory,fitnessSummary}')(db,tr);
test('Australian standard adult BMI category boundaries, including obesity classes',()=>{
 const {fitnessBmiCategory:c}=make((a,b)=>b);
 for(const [x,label] of [[18.4,'محدوده کمبود وزن'],[18.5,'محدوده وزن سالم'],[24.9,'محدوده وزن سالم'],[25,'محدوده اضافه‌وزن'],[29.9,'محدوده اضافه‌وزن'],[30,'محدوده چاقی درجه ۱'],[34.9,'محدوده چاقی درجه ۱'],[35,'محدوده چاقی درجه ۲'],[39.9,'محدوده چاقی درجه ۲'],[40,'محدوده چاقی درجه ۳']])assert.equal(c(x).fa,label);
});
test('dashboard shows category and gentle pulse, unchanged profile layout and reduced-motion support',()=>{
 const fa=make((a,b)=>b),en=make((a,b)=>a);
 const text=fa.fitnessSummary(97.524,180,true);assert.match(text,/30\.1/);assert.match(text,/محدوده چاقی درجه ۱/);assert.match(text,/bmi-current-marker/);
 assert.match(en.fitnessSummary(97.524,180,true),/Class I obesity range/);
 assert.doesNotMatch(fa.fitnessSummary(97.524,180),/bmi-current-marker/);assert.match(html,/prefers-reduced-motion:reduce\)\{\.bmi-track i\.bmi-current-marker/);
 assert.ok(report.includes("fitnessSummary(weight,trackEntries('height')[0]?.[1]??db.profile.height,true)"));
 db.profile.age=17;assert.equal(fa.fitnessSummary(97.524,180,true),'');db.profile.age=40;
});
