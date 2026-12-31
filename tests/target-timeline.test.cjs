const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const code=html.slice(html.indexOf('function dateParts('),html.indexOf('\nfunction updateTargetDate('));
const remaining=new Function('db',code+'\nreturn remaining;')({language:'fa'});
test('Persian durations are explicit, right-to-left, number precedes unit and Persian commas separate parts',()=>{
 assert.equal(remaining('2026-05-19','2026-01-01','fa').label,'۴ ماه، ۲ هفته، ۴ روز');
 assert.equal(remaining('2026-05-19','2026-01-01','fa').detail,'در مجموع ۱۳۸ روز باقی‌مانده');
 assert.ok(html.includes("id=\"eventRemaining\" dir=\"\u0024{db.language==='fa'?'rtl':'ltr'}\""));
});
test('English format, past dates, same day and month-clamping remain correct',()=>{
 assert.equal(remaining('2026-05-19','2026-01-01','en').label,'4 months · 2 weeks · 4 days');
 assert.equal(remaining('2026-02-28','2026-01-31','fa').label,'۱ ماه');
 assert.equal(remaining('2026-01-01','2026-01-01','fa').label,'امروز');
 assert.equal(remaining('2025-12-31','2026-01-01','fa').detail,'۱ روز پیش');
});
