/* Keep the original body artwork and carousel; only layer the selected adult age portrait. */
(function(){
  const bases=['female','male'], cache=new Map(), fitted=new Map();
  const sizes={female:[163,166,170,174,179,184],male:[152,154,158,162,166,170]};
  const ageKey=age=>Number.isInteger(age)&&age>=18&&age<=80?(age<25?20:age<35?30:age<45?40:age<55?50:age<65?60:70):null;
  const asset=(sex,key)=>`age-heads/${sex}-${key}.webp`;
  const valid=(sex,shape)=>bases.includes(sex)&&Number.isInteger(shape)&&shape>=0&&shape<6;
  function request(src,notify){
    let item=cache.get(src);
    if(item){
      if(item.state==='pending'&&notify)item.listeners.add(notify);
      return item.state;
    }
    item={state:'pending',listeners:new Set(notify?[notify]:[]),image:null};
    cache.set(src,item);
    const img=new Image();item.image=img;
    const settle=state=>{
      item.state=state;
      for(const run of item.listeners)run();
      item.listeners.clear();
    };
    img.onload=()=>img.decode?img.decode().then(()=>settle('ready'),()=>settle('ready')):settle('ready');
    img.onerror=()=>settle('error');
    img.src=src;
    return item.state;
  }
  function prepare(age,sex,center=2){
    const key=ageKey(age);
    if(key===null)return;
    // Either athlete may be chosen on the next screen; warm both age faces.
    for(const kind of bases)request(asset(kind,key));
    if(valid(sex,center))for(let i=Math.max(0,center-1);i<=Math.min(5,center+1);i++){
      request(`current-${sex}-${i+1}.png`);
    }
  }
  // Keep eyes/forehead proportions steady. Shape the lower cheeks, jaw and
  // under-chin area together, with a smooth transition into the existing neck.
  // The original body, arms, hands and legs are never redrawn or rescaled separately.
  const smooth=(lo,hi,x)=>{const t=Math.min(1,Math.max(0,(x-lo)/(hi-lo)));return t*t*(3-2*t);};
  const fullness=[-.105,-.058,0,.048,.118,.176];
  function fitHead(filename,shape){
    const original=cache.get(filename)?.image;
    const key=filename+':'+shape;
    if(fitted.has(key))return fitted.get(key);
    if(!original?.naturalWidth)return {src:filename,pad:0};
    const strength=fullness[shape], c=document.createElement('canvas');
    const width=256,padding=37,height=360,slices=120;
    c.width=width+2*padding;c.height=height;
    const ctx=c.getContext('2d');
    if(!ctx)return {src:filename,pad:0};
    ctx.imageSmoothingQuality='high';
    const warp=t=>t+Math.max(0,strength)*.15*smooth(.47,.67,t)*(1-smooth(.72,.98,t));
    for(let i=0;i<slices;i++){
      const t=i/slices, next=(i+1)/slices, middle=(t+next)/2;
      const cheeks=smooth(.40,.60,middle)*(1-smooth(.78,.98,middle));
      const jaw=smooth(.57,.71,middle)*(1-smooth(.82,1,middle));
      const neck=smooth(.74,.96,middle);
      const w=width*(1+strength*(.68*cheeks+.44*jaw+.31*neck));
      ctx.drawImage(original,0,t*original.naturalHeight,original.naturalWidth,(next-t)*original.naturalHeight,
        (c.width-w)/2,warp(t)*height,w,(warp(next)-warp(t))*height+.23);
    }
    let src;try{src=c.toDataURL('image/webp',.94);}catch{return {src:filename,pad:0};}
    const out={src,pad:padding/width};
    if(fitted.size>=24)fitted.delete(fitted.keys().next().value);
    fitted.set(key,out);return out;
  }
  function card(sex,shape,key,ready){
    if(!valid(sex,shape))return '';
    const body=`current-${sex}-${shape+1}.png`,base=`<img draggable="false" src="${body}" alt="">`;
    if(![20,30,40,50,60,70].includes(key))return base;
    const filename=asset(sex,key);
    const headState=request(filename,ready),bodyState=request(body,ready);
    if(headState==='error'||bodyState==='error')return base;
    if(headState!=='ready'||bodyState!=='ready')return `<span class="cb-awaiting" data-cb-shape="${shape}" aria-hidden="true"></span>`;
    const female=sex==='female', w=sizes[sex][shape], x=515-w/2;
    const top=female?67:87, h=female?287:242, fadeFrom=female?318:286,fadeTo=female?348:321;
    const head=fitHead(filename,shape);
    const uid=`cb-layer-${sex}-${shape}`;
    const cut=female?'M 0 348 L 370 348 L 432 339 Q 466 332 468 319 Q 514 311 558 319 Q 560 332 595 339 L 654 348 L 1024 348 V1536 H0 Z':
       'M0 293H1024V1536H0Z';
    return `<svg class="cb-age-art" aria-hidden="true" viewBox="0 0 1024 1536" data-age-band="${key}" data-form="${shape+1}" preserveAspectRatio="xMidYMid meet"><defs>
    <clipPath id="${uid}-body" clipPathUnits="userSpaceOnUse"><path d="${cut}"/></clipPath>
    <linearGradient id="${uid}-blend" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${fadeFrom}" y2="${fadeTo}"><stop offset="0" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient>
    <mask id="${uid}-head" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1536"><rect width="1024" height="1536" fill="url(#${uid}-blend)"/></mask>
    </defs><image href="${body}" width="1024" height="1536" clip-path="url(#${uid}-body)"/>
    <image href="${head.src}" x="${x-w*head.pad}" y="${top}" width="${w*(1+2*head.pad)}" height="${h}" preserveAspectRatio="none" mask="url(#${uid}-head)"/>
    </svg>`;
  }
  window.fitnessAgeBody={ageKey,prepare,card};
})();
