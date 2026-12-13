/* Keep the original body artwork and carousel; only layer the selected adult age portrait. */
(function(){
  const bases=['female','male'], cache=new Map();
  const sizes={female:[163,166,170,174,179,184],male:[152,154,158,162,166,170]};
  const ageKey=age=>Number.isInteger(age)&&age>=18&&age<=80?(age<25?20:age<35?30:age<45?40:age<55?50:age<65?60:70):null;
  const asset=(sex,key)=>`age-heads/${sex}-${key}.webp`;
  const valid=(sex,shape)=>bases.includes(sex)&&Number.isInteger(shape)&&shape>=0&&shape<6;
  function load(sex,key,ready){
    const src=asset(sex,key),existing=cache.get(src);
    if(existing)return;
    cache.set(src,'pending');
    const img=new Image();
    img.onload=()=>{cache.set(src,'ready');ready?.();};
    img.onerror=()=>cache.set(src,'error');
    img.src=src;
  }
  function card(sex,shape,key,ready){
    if(!valid(sex,shape))return '';
    const body=`current-${sex}-${shape+1}.png`,base=`<img draggable="false" src="${body}" alt="">`;
    if(![20,30,40,50,60,70].includes(key))return base;
    const filename=asset(sex,key);
    if(cache.get(filename)!=='ready'){load(sex,key,ready);return base;}
    const female=sex==='female', w=sizes[sex][shape], x=515-w/2;
    const top=female?67:87, h=female?287:242, fadeFrom=female?318:286,fadeTo=female?348:321;
    const uid=`cb-layer-${sex}-${shape}`;
    const cut=female?'M 0 348 L 370 348 L 432 339 Q 466 332 468 319 Q 514 311 558 319 Q 560 332 595 339 L 654 348 L 1024 348 V1536 H0 Z':
       'M0 293H1024V1536H0Z';
    return `<svg class="cb-age-art" aria-hidden="true" viewBox="0 0 1024 1536" data-age-band="${key}" data-form="${shape+1}" preserveAspectRatio="xMidYMid meet"><defs>
    <clipPath id="${uid}-body" clipPathUnits="userSpaceOnUse"><path d="${cut}"/></clipPath>
    <linearGradient id="${uid}-blend" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${fadeFrom}" y2="${fadeTo}"><stop offset="0" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient>
    <mask id="${uid}-head" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1536"><rect width="1024" height="1536" fill="url(#${uid}-blend)"/></mask>
    </defs><image href="${body}" width="1024" height="1536" clip-path="url(#${uid}-body)"/>
    <image href="${filename}" x="${x}" y="${top}" width="${w}" height="${h}" preserveAspectRatio="none" mask="url(#${uid}-head)"/>
    </svg>`;
  }
  window.fitnessAgeBody={ageKey,card};
})();
