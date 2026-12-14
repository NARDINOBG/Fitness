/* The existing artwork is the only character texture. Canvas places its original silhouette and limb pieces on a continuous rig, without rewriting the image asset. */
const wallFigureAsset='assets/workout-anatomy-v2/wall-push-up.webp';
const wallRigStates=new WeakMap();
const wallRigImages=new Map();
const wallRigPolys={
 body:[[223,950],[229,918],[283,848],[323,775],[350,715],[388,680],[476,634],[515,585],[550,539],[591,507],[629,482],[640,449],[675,425],[732,407],[755,380],[773,352],[795,283],[824,229],[837,222],[853,189],[889,165],[927,158],[953,146],[972,131],[981,105],[973,84],[975,66],[989,42],[1008,27],[1037,18],[1060,17],[1080,26],[1097,45],[1104,71],[1103,104],[1099,127],[1087,153],[1072,176],[1053,171],[1035,204],[1028,232],[1029,278],[1026,305],[1016,333],[999,355],[973,366],[954,395],[933,418],[909,454],[871,490],[831,519],[794,545],[762,584],[723,623],[668,655],[608,677],[571,690],[535,712],[498,723],[463,752],[430,791],[398,824],[364,868],[345,907],[339,935],[309,949],[285,971],[254,977]],
 feet:[[217,925],[261,923],[299,900],[326,878],[340,909],[351,931],[376,948],[405,963],[432,966],[439,980],[427,985],[393,983],[359,973],[332,961],[321,965],[343,984],[373,996],[388,1006],[385,1016],[360,1025],[323,1028],[290,1024],[260,1010],[237,996],[217,986],[201,974],[199,958],[204,943]],
 upper:[[890,173],[921,172],[950,185],[972,205],[986,227],[983,254],[966,274],[944,284],[928,307],[914,336],[894,354],[875,381],[866,404],[849,417],[827,412],[811,397],[805,371],[811,328],[822,287],[839,251],[852,217]],
 lower:[[811,375],[824,348],[855,339],[887,339],[923,347],[965,356],[1019,356],[1072,355],[1112,347],[1136,346],[1145,366],[1140,381],[1124,394],[1094,402],[1046,412],[995,417],[947,426],[901,427],[861,423],[833,415],[814,400]],
 hand:[[1102,351],[1120,318],[1132,286],[1141,245],[1152,224],[1160,219],[1168,195],[1177,192],[1182,200],[1181,217],[1186,226],[1187,255],[1183,294],[1180,329],[1175,351],[1162,375],[1143,387],[1113,396],[1103,390]],
 handFar:[[1041,331],[1061,324],[1073,314],[1084,279],[1088,249],[1097,223],[1109,199],[1116,198],[1118,204],[1115,225],[1118,244],[1113,275],[1109,305],[1104,328],[1093,341],[1069,354],[1043,357]],
 muscle:[[976,219],[992,228],[1009,243],[1023,259],[1027,282],[1022,309],[1011,331],[996,348],[979,353],[964,346],[950,332],[941,318],[939,294],[945,270],[959,251]]
};
const wallA=[270,943],wallS=[900,222],wallE=[846,376],wallW=[1115,376];
const wallL1=Math.hypot(wallE[0]-wallS[0],wallE[1]-wallS[1]),wallL2=Math.hypot(wallW[0]-wallE[0],wallW[1]-wallE[1]);
function wallRigPose(phase){
 const angle=-.155*(1+Math.cos(phase*2*Math.PI))/2,c=Math.cos(angle),s=Math.sin(angle);
 const x=wallS[0]-wallA[0],y=wallS[1]-wallA[1],shoulder=[wallA[0]+c*x-s*y,wallA[1]+s*x+c*y];
 const dx=wallW[0]-shoulder[0],dy=wallW[1]-shoulder[1],d=Math.hypot(dx,dy),a=(wallL1**2-wallL2**2+d*d)/(2*d),h=Math.sqrt(Math.max(0,wallL1**2-a*a));
 const elbow=[shoulder[0]+(a*dx-h*dy)/d,shoulder[1]+(a*dy+h*dx)/d];
 return {angle,shoulder,elbow,wrist:wallW};
}
function wallClip(ctx,poly){
 ctx.beginPath();poly.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.clip();
}
function wallDrawPiece(ctx,img,poly,from,to,angle,opacity=1,scale=1){
 ctx.save();ctx.translate(...to);ctx.rotate(angle);ctx.scale(scale,scale);ctx.translate(-from[0],-from[1]);wallClip(ctx,poly);
 ctx.globalAlpha=opacity;ctx.drawImage(img,0,0);ctx.restore();
}
const wallAxis=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
function wallSetupBackdrop(){
 const bg=document.createElement('canvas');bg.width=1152;bg.height=1170;
 const ctx=bg.getContext('2d');ctx.translate(-144,120);
 let g=ctx.createLinearGradient(140,0,1120,850);g.addColorStop(0,'#0c303b');g.addColorStop(1,'#051c24');ctx.fillStyle=g;ctx.fillRect(144,-120,1152,1170);
 g=ctx.createLinearGradient(0,830,0,1050);g.addColorStop(0,'#0d2f39');g.addColorStop(1,'#28505b');
 ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(140,832);ctx.lineTo(1082,832);ctx.lineTo(1240,1050);ctx.lineTo(140,1050);ctx.fill();
 g=ctx.createLinearGradient(1078,0,1280,0);g.addColorStop(0,'#133c48');g.addColorStop(.28,'#205362');g.addColorStop(1,'#255466');
 ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(1117,-120);ctx.lineTo(1296,-120);ctx.lineTo(1296,1050);ctx.lineTo(1240,1050);ctx.lineTo(1082,832);ctx.fill();
 ctx.strokeStyle='#41707d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(1117,-120);ctx.lineTo(1082,832);ctx.lineTo(1240,1050);ctx.stroke();
 ctx.save();ctx.translate(335,997);ctx.scale(2.7,.19);g=ctx.createRadialGradient(0,0,4,0,0,82);g.addColorStop(0,'#07161ac9');g.addColorStop(1,'#07161a00');ctx.fillStyle=g;ctx.fillRect(-82,-82,164,164);ctx.restore();
 return bg;
}
let wallBackdrop=null;
function wallRigDraw(s){
 if(!s.ready)return;
 if(s.kind==='curl'){curlRigDraw(s);return;}
 const c=s.canvas,ctx=s.ctx,q=wallRigPose(s.phase),img=s.image;
 ctx.setTransform(c.width/1152,0,0,c.height/1170,0,0);
 ctx.drawImage(wallBackdrop||(wallBackdrop=wallSetupBackdrop()),0,0);
 ctx.translate(-144,120);
 const from=wallS,upperTurn=wallAxis(q.shoulder,q.elbow)-wallAxis(wallS,wallE),lowerTurn=wallAxis(q.elbow,q.wrist)-wallAxis(wallE,wallW);
 const farS=[q.shoulder[0]-22,q.shoulder[1]-21],farE=[q.elbow[0]-23,q.elbow[1]-27],farW=[1069,344];
 wallDrawPiece(ctx,img,wallRigPolys.upper,from,farS,wallAxis(farS,farE)-wallAxis(wallS,wallE),.83,.88);
 wallDrawPiece(ctx,img,wallRigPolys.lower,wallW,farW,wallAxis(farE,farW)-wallAxis(wallE,wallW),.86,.88);
 wallDrawPiece(ctx,img,wallRigPolys.handFar,[0,0],[0,0],0);
 wallDrawPiece(ctx,img,wallRigPolys.body,wallA,wallA,q.angle);
 const force=s.phase>.51?Math.pow(Math.sin(Math.PI*(s.phase-.51)/.49),2):0;
 if(force>.004){
  ctx.save();ctx.translate(...wallA);ctx.rotate(q.angle);ctx.translate(-wallA[0],-wallA[1]);wallClip(ctx,wallRigPolys.muscle);ctx.globalCompositeOperation='screen';
  const shine=ctx.createRadialGradient(981,281,10,981,281,81);shine.addColorStop(0,'rgba(104,255,201,'+(.22*force)+')');shine.addColorStop(1,'rgba(104,255,201,0)');ctx.fillStyle=shine;ctx.fillRect(915,213,145,153);ctx.restore();
 }
 wallDrawPiece(ctx,img,wallRigPolys.upper,from,q.shoulder,upperTurn);
 wallDrawPiece(ctx,img,wallRigPolys.lower,wallW,q.wrist,lowerTurn);
 wallDrawPiece(ctx,img,wallRigPolys.hand,[0,0],[0,0],0);
 wallDrawPiece(ctx,img,wallRigPolys.feet,[0,0],[0,0],0);
 c.dataset.glow=force.toFixed(3);
 s.slider.value=Math.round(s.phase*1000);
}
function workoutMotionDemo(ex){
 const kind=ex?.[0]==='Dumbbell Curl'?'curl':ex?.[0]==='Wall Push-up'?'wall':null;
 if(!kind)return '';
 const curl=kind==='curl',asset=curl?curlFigureAsset:wallFigureAsset;
 const title=curl?tr('Anatomical dumbbell curl demonstration','نمایش حرکت جلو بازو با دمبل'):tr('Original anatomical wall push-up model in motion','آدمک اصلی شنا روی دیوار در حال حرکت');
 const note=curl?tr('The biceps glow gently as the dumbbells rise.','عضلات جلو بازو هنگام بالا بردن دمبل‌ها کمی روشن‌تر می‌شن.'):tr('The highlighted chest glows gently during the push back.','عضلهٔ مشخص‌شدهٔ سینه موقع هل دادن کمی روشن‌تر می‌شه.');
 const ref=curl?'':' <a href="https://www.nhs.uk/live-well/exercise/strength-exercises/" target="_blank" rel="noopener">'+tr('Form reference','راهنمای فرم')+'</a>';
 return '<figure class="wall-motion" data-motion-kind="'+kind+'"><div class="wall-motion-stage"><img class="wall-motion-poster" src="'+asset+'" alt="'+title+'"><canvas class="wall-motion-art" width="672" height="'+(curl?896:682)+'" role="img" aria-label="'+title+'" hidden></canvas></div><div class="wall-motion-controls"><button type="button" class="primary" data-wall-play onclick="wallRigToggle(this)">'+tr('Play','پخش')+'</button><input type="range" min="0" max="1000" value="0" dir="ltr" aria-label="'+tr('Move through the demonstration','جابه‌جایی در نمایش حرکت')+'" oninput="wallRigScrub(this)"><button type="button" data-wall-speed aria-pressed="false" onclick="wallRigSpeed(this)">'+tr('Slow','آهسته')+'</button></div><figcaption>'+note+ref+'</figcaption></figure>';
}
function wallRigSpin(s){
 if(s.frame||!s.ready||!s.playing||!s.visible||document.hidden)return;
 s.last=performance.now();
 const tick=now=>{
  s.frame=0;
  if(!s.box.isConnected||!s.playing||!s.visible||document.hidden)return;
  const dt=now-s.last;
  if(dt>=29){s.phase=(s.phase+Math.min(dt,80)*s.speed/4400)%1;s.last=now;wallRigDraw(s);}
  s.frame=requestAnimationFrame(tick);
 };
 s.frame=requestAnimationFrame(tick);
}
function wallRigSync(s){
 if(!s.playing||!s.visible||document.hidden){
  if(s.frame)cancelAnimationFrame(s.frame);s.frame=0;
 }else wallRigSpin(s);
 s.play.textContent=s.playing?tr('Pause','مکث'):tr('Play','پخش');
}
function wallRigMount(parent){
 const box=parent.querySelector('.wall-motion');
 if(!box||wallRigStates.has(box))return;
 const canvas=box.querySelector('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 const s={kind:box.dataset.motionKind,box,canvas,ctx,slider:box.querySelector('input'),play:box.querySelector('[data-wall-play]'),phase:Number(box.dataset.initialPhase)||0,speed:Number(box.dataset.initialSpeed)||1,frame:0,visible:false,playing:box.dataset.initialPlaying?box.dataset.initialPlaying==='true':!matchMedia('(prefers-reduced-motion: reduce)').matches,ready:false};
 if(s.speed===.5)box.querySelector('[data-wall-speed]').setAttribute('aria-pressed','true');
 wallRigStates.set(box,s);
 s.media=matchMedia('(prefers-reduced-motion: reduce)');
 s.onMotion=e=>{if(e.matches){s.playing=false;wallRigSync(s);}};s.media.addEventListener?.('change',s.onMotion);
 s.visibility=()=>wallRigSync(s);document.addEventListener('visibilitychange',s.visibility);
 if(typeof IntersectionObserver==='function'){s.io=new IntersectionObserver(entries=>{s.visible=!!entries[0]?.isIntersecting;wallRigSync(s);},{threshold:.02});s.io.observe(canvas.parentElement);}else s.visible=true;
 s.removal=new MutationObserver(()=>{if(!box.isConnected)wallRigDispose(s);});
 s.removal.observe(parent,{childList:true,subtree:true});
 const asset=s.kind==='curl'?curlFigureAsset:wallFigureAsset;
 if(!wallRigImages.has(asset)){const image=new Image();image.src=asset;wallRigImages.set(asset,image);}
 s.image=wallRigImages.get(asset);
 const ready=()=>{if(!box.isConnected||!s.image.naturalWidth)return;s.ready=true;wallRigDraw(s);canvas.hidden=false;box.querySelector('.wall-motion-poster').hidden=true;wallRigSync(s);};
 if(s.image.complete&&s.image.naturalWidth)ready();else s.image.addEventListener('load',ready,{once:true});
}
function wallRigUnmount(parent){
 const s=wallRigStates.get(parent.querySelector('.wall-motion'));
 if(!s)return null;
 wallRigDispose(s);
 return {kind:s.kind,phase:s.phase,speed:s.speed,playing:s.playing};
}
function wallRigDispose(s){
 if(s.frame)cancelAnimationFrame(s.frame);s.frame=0;s.io?.disconnect();s.removal.disconnect();document.removeEventListener('visibilitychange',s.visibility);s.media.removeEventListener?.('change',s.onMotion);wallRigStates.delete(s.box);
}
function wallRigToggle(el){const s=wallRigStates.get(el.closest('.wall-motion'));if(s){s.playing=!s.playing;wallRigSync(s);}}
function wallRigScrub(el){const s=wallRigStates.get(el.closest('.wall-motion'));if(s){s.phase=Number(el.value)/1000;s.playing=false;wallRigDraw(s);wallRigSync(s);}}
function wallRigSpeed(el){const s=wallRigStates.get(el.closest('.wall-motion'));if(s){s.speed=s.speed===1?.5:1;el.setAttribute('aria-pressed',s.speed===.5?'true':'false');}}
