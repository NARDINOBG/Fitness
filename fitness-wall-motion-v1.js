/* Side-view teaching diagram: fixed support contacts, fixed segment lengths, continuous joint motion. */
const wallMotionState=new WeakMap();
function wallMotionPose(phase){
 const bend=(1-Math.cos(2*Math.PI*phase))/2, angle=.232+.438*bend;
 const sx=186+140*Math.sin(angle), sy=234-140*Math.cos(angle), wx=321,wy=107;
 const dx=wx-sx,dy=wy-sy,d=Math.hypot(dx,dy),u=52,v=53;
 const a=(u*u-v*v+d*d)/(2*d),h=Math.sqrt(Math.max(0,u*u-a*a));
 const ex=sx+(a*dx-h*dy)/d,ey=sy+(a*dy+h*dx)/d;
 return {angle,sx,sy,wx,wy,ex,ey};
}
function wallMotionArt(){
 const p=wallMotionPose(0),deg=x=>x*180/Math.PI, transform=(x,y,dx,dy)=>'translate('+x+' '+y+') rotate('+deg(Math.atan2(dy,dx))+')';
 return `<svg class="wall-motion-art" viewBox="138 42 219 222" role="img" aria-label="${tr('Faceless side-view diagram of a wall push-up','نمای آموزشی شنا روی دیوار از پهلو')}">
 <defs>
  <radialGradient id="wall-mat" cx="55%" cy="43%" r="68%"><stop stop-color="#174951"/><stop offset="1" stop-color="#09272f"/></radialGradient>
  <linearGradient id="wall-side"><stop stop-color="#4b6d78"/><stop offset="1" stop-color="#223b47"/></linearGradient>
  <linearGradient id="wall-body"><stop stop-color="#39596d"/><stop offset=".46" stop-color="#82a2b4"/><stop offset="1" stop-color="#405e73"/></linearGradient>
  <linearGradient id="wall-arm" x2="0" y2="1"><stop stop-color="#85a9ba"/><stop offset=".6" stop-color="#607f94"/><stop offset="1" stop-color="#37566c"/></linearGradient>
  <linearGradient id="wall-teal"><stop stop-color="#256e79"/><stop offset=".7" stop-color="#55dbcf"/><stop offset="1" stop-color="#2da598"/></linearGradient>
 </defs>
 <path d="M138 42H357V264H138Z" fill="url(#wall-mat)"/>
 <path d="M327 42H357V251H327Z" fill="url(#wall-side)"/><path d="M327 42V247M143 248H357" fill="none" stroke="#85a5a9" stroke-opacity=".56" stroke-width="1.5"/>
 <path d="M334 58V238M342 58V238M350 58V238M148 255H350" stroke="#82a5a9" opacity=".14"/>
 <ellipse cx="199" cy="249" rx="40" ry="3" fill="#061820" opacity=".8"/>
 <path d="M179 230q7-7 14-1l4 8q5 2 14 4 3 2 0 5h-29q-10 1-7-6Z" fill="#496a7b"/>
 <path d="M181 231q8-3 12 3l4 5 10 2q8 3 3 6h-28q-7-1-5-6Z" fill="url(#wall-body)" stroke="#9ebbc9" stroke-opacity=".48"/>
 <g data-wall-part="body" transform="translate(186 234) rotate(${deg(p.angle)})">
  <path d="M-5 3C-8-5-9-21-10-35c0-7 2-13 1-19-3-11-7-22-7-33 0-10 4-16 4-24l-3-16q-3-12 4-18l5-4 1-9 12 1 1 10q12 4 14 13 3 12-5 18-2 5-4 12l-1 16q0 8-5 24L4-53q5 7 4 19L5-7 5 1Z" fill="url(#wall-body)" stroke="#afcbd1" stroke-opacity=".5" stroke-width=".8"/>
  <path d="M-13-89q7-10 18-1-3 17-6 37l-5 4q-5-14-7-40Z" fill="#597e94"/>
  <path d="M-8-48q7 1 12 7Q1-26 0-9l-4-2q-1-20-4-37Z" fill="#688fa0"/>
  <path d="M-12-125q2 1 6 5l5 18-4 14q-5-2-8-5 3-14 1-32Z" fill="#46677d"/>
  <path d="M0-142q13-7 20 7 3 10-6 14-8 3-16-1-1-13 2-20Z" fill="url(#wall-teal)"/>
  <path d="M-10-139q8-7 19-4M-1-130q10 4 19 1M-8-85q5 6 5 18M-6-38q5 9 4 21" fill="none" stroke="#b7d4d5" stroke-opacity=".40"/>
  <path d="M-8-154q-7-8-7-18c0-11 7-19 16-19 10 0 16 6 17 15l3 6-3 3q0 10-7 12H2l-4 3Z" fill="url(#wall-body)" stroke="#a5c0cc" stroke-opacity=".58"/>
 </g>
 <g data-wall-part="upper" transform="${transform(p.sx,p.sy,p.ex-p.sx,p.ey-p.sy)}">
  <path d="M-7-8q12-7 27-2l16 3 16-1q7 1 8 6 1 6-7 8l-15 0Q20 11 9 10-3 9-9 3Z" fill="url(#wall-arm)" stroke="#91b0bf" stroke-opacity=".55"/>
  <path d="M2-6q10-5 25-1l17 4q-13 1-26 5-9 2-15-1Z" fill="url(#wall-teal)"/>
  <path d="M8-4q16-2 25 1M10 7q9 2 24-1" fill="none" stroke="#a9c7ce" opacity=".45"/>
 </g>
 <g data-wall-part="lower" transform="${transform(p.ex,p.ey,p.wx-p.ex,p.wy-p.ey)}">
  <path d="M-6-5q10-8 25-4l27 4 7 1 2 6-10 3-24 1Q6 9-3 5Z" fill="url(#wall-arm)" stroke="#9bb7c0" stroke-opacity=".52"/>
  <path d="M5-2q14-5 31-1-13 1-26 6Z" fill="#91bcc3" opacity=".65"/>
 </g>
 <path d="M318 112q-1-7 2-11l2-2 1-11q0-3 3-3l1 1v19q-1 8-9 7Z" fill="url(#wall-body)" stroke="#aac8cb" stroke-opacity=".7"/>
 <path d="M327 93v15M178 248h35" stroke="#6ce6c0" stroke-width="2" stroke-linecap="round"/>
 </svg>`;
}
function workoutMotionDemo(ex){
 if(ex?.[0]!=='Wall Push-up')return '';
 return '<figure class="wall-motion">'+wallMotionArt()+'<div class="wall-motion-controls"><button type="button" class="primary" data-wall-play onclick="wallMotionToggle(this)">'+tr('Play','پخش')+'</button><input type="range" min="0" max="1000" value="0" dir="ltr" aria-label="'+tr('Move through the demonstration','جابه‌جایی در نمایش حرکت')+'" oninput="wallMotionScrub(this)"><button type="button" data-wall-speed aria-pressed="false" onclick="wallMotionSpeed(this)">'+tr('Slow','آهسته')+'</button></div><figcaption>'+tr('Hands stay on the wall. Bend the elbows without bending at the hips, then push back.','کف دست‌ها روی دیوار ثابت می‌مونه. آرنج‌ها رو خم کن، بدون اینکه از لگن خم بشی؛ بعد به حالت اول برگرد.')+' <a href="https://www.nhs.uk/live-well/exercise/strength-exercises/" target="_blank" rel="noopener">'+tr('Form reference','راهنمای فرم')+'</a></figcaption></figure>';
}
function wallMotionGet(el){
 const box=el.closest('.wall-motion');
 if(!wallMotionState.has(box))wallMotionState.set(box,{box,slider:box.querySelector('input'),play:box.querySelector('[data-wall-play]'),body:box.querySelector('[data-wall-part=body]'),upper:box.querySelector('[data-wall-part=upper]'),lower:box.querySelector('[data-wall-part=lower]'),phase:0,speed:1,frame:0,running:false});
 return wallMotionState.get(box);
}
function wallMotionRender(s){
 const p=wallMotionPose(s.phase),angle=(x,y)=>Math.atan2(y,x)*180/Math.PI;
 const t=(x,y,deg)=>'translate('+x+' '+y+') rotate('+deg+')';
 s.body.setAttribute('transform',t(186,234,p.angle*180/Math.PI));
 s.upper.setAttribute('transform',t(p.sx,p.sy,angle(p.ex-p.sx,p.ey-p.sy)));
 s.lower.setAttribute('transform',t(p.ex,p.ey,angle(p.wx-p.ex,p.wy-p.ey)));
 s.slider.value=Math.round(s.phase*1000);
}
function wallMotionStop(s){
 cancelAnimationFrame(s.frame);s.running=false;s.play.textContent=tr('Play','پخش');
}
function wallMotionToggle(btn){
 const s=wallMotionGet(btn);
 if(s.running){wallMotionStop(s);return;}
 if(s.phase>=1)s.phase=0;
 s.running=true;s.last=performance.now();s.play.textContent=tr('Pause','مکث');
 function step(now){
  if(!s.box.isConnected||document.hidden){wallMotionStop(s);return;}
  s.phase=Math.min(1,s.phase+Math.max(0,now-s.last)*s.speed/4400);
  s.last=now;wallMotionRender(s);
  if(s.phase>=1){wallMotionStop(s);return;}
  s.frame=requestAnimationFrame(step);
 }
 s.frame=requestAnimationFrame(step);
}
function wallMotionScrub(range){
 const s=wallMotionGet(range),phase=Number(range.value)/1000;
 if(s.running)wallMotionStop(s);
 s.phase=phase;wallMotionRender(s);
}
function wallMotionSpeed(btn){
 const s=wallMotionGet(btn);s.speed=s.speed===1?.5:1;
 btn.setAttribute('aria-pressed',s.speed===.5?'true':'false');
}
