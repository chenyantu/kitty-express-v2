'use strict';
// Animated SVG crew + standalone live outfit try-on preview + Clock-Out departure celebration.
function gingerOutfitSVG(id){
  if(id==='crown')return `<g>
    <path d="M-92-76L-104-168L-44-122L0-182L46-122L104-168L92-76Q0-56-92-76Z" fill="#ffd43b"/>
    <path d="M-86-82Q0-64 86-82" fill="none" stroke="#fff7c2" stroke-width="5"/>
    <circle cx="0" cy="-120" r="14" fill="#ff4d4d"/><circle cx="-55" cy="-102" r="9" fill="#32d6c5"/><circle cx="55" cy="-102" r="9" fill="#32d6c5"/>
  </g>`;
  if(id==='chef')return `<g>
    <path d="M-98-74C-145-128-92-192-45-168C-22-215 38-215 58-168C110-190 150-124 98-74Z" fill="#fffaf0"/>
    <path d="M-96-84H96V-58Q0-44-96-58Z" fill="#ff6640"/>
    <path d="M-38-156Q-28-120-34-94M38-156Q28-120 34-94" fill="none" stroke="#e4d2ba" stroke-width="5"/>
  </g>`;
  if(id==='shades')return `<g>
    <path d="M-134-68Q-86-152 0-154Q88-152 134-68Q0-88-134-68Z" fill="#ff7338"/>
    <path d="M-126-78Q0-98 126-78" fill="none" stroke="#22a5a0" stroke-width="18"/>
    <circle cx="0" cy="-164" r="22" fill="#ffe587"/>
    <path d="M-108-34H-4L-14 14Q-60 28-100 10ZM124-34H20L30 14Q76 28 116 10Z" fill="#231a26" stroke="#ffdf5d" stroke-width="5"/>
    <path d="M-4-22H20" stroke="#ffdf5d" stroke-width="6"/>
    <path d="M-88-20L-66 4M44-20L66 4" stroke="#8ff2ff" stroke-width="6" opacity=".65"/>
  </g>`;
  return `<g>
    <path d="M-144-66Q-62-130 48-115Q97-112 132-73L100-56Q1-89-144-66Z" fill="#229b9f"/>
    <path d="M-144-66Q-63-103 88-87C136-84 189-69 170-48Q152-62 108-56Q10-36-21-66Q-33-78-144-66" fill="#167e80"/>
    <path d="M-133-73Q-40-99 78-88" stroke-width="4" fill="none" stroke="#96e1cd"/>
    <path d="M-20-91L-19-108-6-103L9-104 20-112 19-93Q0-84-20-91" stroke="none" fill="#fff1ca"/>
  </g>`;
}

// Standalone portrait SVG for live Outfit Try-On Mirror (zero cost preview before buying!)
function gingerPreviewSVG(outfitId='classic'){
  return `<svg class="mirrorSvg" viewBox="-210 -225 420 360" stroke="#341b13" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
    <defs><linearGradient id="prevFur" x2=".2" y2="1"><stop stop-color="#ffc949"/><stop offset=".55" stop-color="#ff932c"/><stop offset="1" stop-color="#ee621c"/></linearGradient></defs>
    <path d="M-147-54Q-127-85-94-95C-26-121 44-123 106-87Q145-66 157-25L167-23 162-15 169 0 164 1C182 91 74 116-8 114Q-157 111-173 38L-169 34-174 16-168 17-171 1-163 1Q-161-33-147-54" fill="url(#prevFur)"/>
    <path d="M-143 74Q-91 29-40 18Q-7 12 14-15Q33-30 55-5Q97 17 127 26L157 39Q135 101 17 110Q-88 113-143 74" fill="#fff0d0" stroke="none"/>
    <path d="M-76 1Q-40-36-8 0M42 0Q76-38 106 0" fill="none" stroke-width="10"/>
    <path d="M10 12Q18 6 29 12L20 20Z" fill="#ed6446" stroke-width="4"/>
    <path d="M-10 34Q6 40 20 26Q34 40 48 34Q45 76 18 76Q-8 74-10 34Z" fill="#832923"/>
    <path d="M-2 54Q18 40 38 56Q20 88-2 54" fill="#ff897c" stroke="none"/>
    ${gingerOutfitSVG(outfitId)}
  </svg>`;
}

function createCrew(root){
  const ink='#341b13',cream='#fff0d0';
  const catFace=(boss)=>{
    const name=boss?'chief':'ginger', fur=boss?'url(#greyCoat)':'url(#gingerCoat)', stripe=boss?'#806258':'#d25111';
    const ears=[-1,1].map(side=>`<g transform="scale(${side} 1)">
      <g id="${name}Ear${side}">
      <path d="M59-92Q119-171 140-154Q165-137 147-36" fill="${fur}"/>
      <path d="M89-89Q116-129 135-134Q147-113 137-58" stroke="none" fill="#ff9476"/>
      <path d="M115-113l17-12 2 18M131-94l8-5" stroke-width="3" fill="none"/>
      </g></g>`).join('');
    const outfits = boss ? `<path d="M-114-71l7-17m-1 17-18 4m34 0 14-4m-14 7-5 15" fill="none" stroke="#cd422a" stroke-width="7"/>` : `
      <g id="hatLift">
        <g id="outfitClassic">${gingerOutfitSVG('classic')}</g>
        <g id="outfitCrown" style="display:none">${gingerOutfitSVG('crown')}</g>
        <g id="outfitChef" style="display:none">${gingerOutfitSVG('chef')}</g>
        <g id="outfitShades" style="display:none">${gingerOutfitSVG('shades')}</g>
      </g>`;
    return `<g id="${name}Face">
      ${ears}
      <path d="M-147-54Q-127-85-94-95C-26-121 44-123 106-87Q145-66 157-25L167-23 162-15 169 0 164 1C182 91 74 116-8 114Q-157 111-173 38L-169 34-174 16-168 17-171 1-163 1Q-161-33-147-54" fill="${fur}"/>
      <path d="M-143 74Q-91 29-40 18Q-7 12 14-15Q33-30 55-5Q97 17 127 26L157 39Q135 101 17 110Q-88 113-143 74" fill="${cream}" stroke="none"/>
      <path d="M-163-4Q-103 7-102-4Q-102-15-157-27ZM-169 21Q-85 18-109 32L-166 47M162-9Q110 0 154-30ZM164 6Q121 8 163 22ZM-32-106Q-16-17-4-110M6-111Q14-24 31-109M44-106Q37-30 69-100" fill="${stripe}" stroke="none"/>
      <path d="M-153-31Q-166 45-123 68Q-62 104-7 109C-126 107-191 65-153-31" fill="url(#dust)" stroke="none"/>
      <path d="M-100 30Q-151 14-202 19M-101 42Q-160 40-194 60M-95 55Q-134 65-159 89M131 31L190 22M136 45L194 55" stroke-width="3.5" fill="none"/>
      <path d="M-80 29l-11 12m26-11-10 13m25-11-10 12M115 26l-9 13m21-9-7 11" stroke-width="6" stroke="#ff8568"/>
      <g id="${name}Eyes">
       <g fill="#fffaed">
        <path d="M-74-39Q-111 14-40 18Q0 18-1-14Z"/>
        <path d="M37-14L106-39Q128 11 81 17Q39 21 37-14Z"/>
       </g>
       <g id="${name}Pupils" fill="${ink}" stroke="none">
        <ellipse cx="-36" cy="-3" rx="9" ry="12"/><ellipse cx="78" cy="-3" rx="9" ry="12"/>
        <path d="M-38-9v2M76-9v2" stroke="#fff" stroke-width="5"/>
       </g>
       <path d="M-81-43L-1-14M37-14L111-43" stroke-width="8"/>
      </g>
      <path id="${name}Blink" d="M-75-3Q-38 14-9-4M43-4Q83 14 102-9" fill="none" stroke-width="8"/>
      <path id="${name}Joy" d="M-76 1Q-40-36-8 0M42 0Q76-38 106 0" fill="none" stroke-width="9"/>
      <g id="${name}Shock" fill="white"><circle cx="-39" cy="-9" r="35"/><circle cx="76" cy="-9" r="34"/><path d="M-33-9v3M69-9v3" stroke-width="10"/></g>
      <g id="${name}Stars" fill="#ffdb22" stroke-width="5">
       <path d="M-38-45L-27-19 2-17-19 2-13 28-38 13-64 28-59 1-78-17-50-19Z"/>
       <path d="M75-45L86-19 115-17 94 2 100 28 75 13 49 28 54 1 35-17 63-19Z"/>
      </g>
      <path d="M10 12Q18 6 29 12L20 20Z" fill="#ed6446" stroke-width="3"/>
      <path id="${name}Frown" d="M20 21v8L6 40M20 29l14 10" fill="none"/>
      <g id="${name}Mouth">
        <path d="M-13 32Q4 37 20 24Q36 39 51 31Q49 83 17 83Q-10 79-13 32Z" fill="#832923"/>
        <path d="M-3 57Q19 40 41 59Q22 98-3 57" fill="#ff897c" stroke="none"/>
      </g>
      <path id="${name}Drop" d="M-115-48Q-145-9-128-1Q-102 9-115-48" stroke-width="4" fill="#9feef0"/>
      ${outfits}
    </g>`;
  };
  root.innerHTML=`<svg viewBox="0 0 1672 941" preserveAspectRatio="none" stroke="${ink}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    <defs>
      <linearGradient id="gingerCoat" x2="0.25" y2="1"><stop stop-color="#ffc949"/><stop offset=".5" stop-color="#ff932c"/><stop offset="1" stop-color="#ee621c"/></linearGradient>
      <linearGradient id="cap" x2=".6" y2="1"><stop stop-color="#81d9c7"/><stop offset=".7" stop-color="#229b9f"/><stop offset="1" stop-color="#116367"/></linearGradient>
      <linearGradient id="greyCoat" x2=".25" y2="1"><stop stop-color="#e2c9ae"/><stop offset=".65" stop-color="#b5948d"/><stop offset="1" stop-color="#917075"/></linearGradient>
      <pattern id="dust" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".95" stroke="none" fill="#8a2211" opacity=".36"/></pattern>
    </defs>
    <g id="gingerBody">
      <ellipse cx="338" cy="442" rx="190" ry="10" fill="#772805" opacity=".23" stroke="none"/>
      <g id="tail">
        <path d="M227 409C95 405 46 265 145 234" fill="none" stroke-width="81"/>
        <path d="M227 409C95 405 46 265 145 234" fill="none" stroke="#ff9523" stroke-width="69"/>
        <path d="M227 409C95 405 46 265 145 234" fill="none" stroke="#da5818" stroke-width="68" stroke-linecap="butt" stroke-dasharray="0 40 25 48 25 44 23 200"/>
        <path d="M130 246L145 234" stroke="#ffdc81" stroke-width="68"/>
      </g>
      <path d="M162 455Q208 296 339 293Q471 283 489 450L333 451Z" fill="url(#cap)"/>
      <path d="M201 443Q212 349 313 334L309 451Z" fill="url(#dust)" stroke="none"/>
      <path d="M352 345L393 431 417 363M416 423l48-6 2 19-46 7Z" fill="#fff0d1" stroke-width="4"/>
      <path d="M399 371Q482 350 515 331" stroke-width="79" fill="none"/>
      <path d="M399 371Q482 350 515 331" stroke="#fa922e" stroke-width="67" fill="none"/>
      <g id="stampArm">
        <path d="M488 317Q549 312 585 266Q636 243 637 294Q558 394 495 366" fill="url(#gingerCoat)"/>
        <path d="M505 319L539 345 527 310M540 305L570 328 557 293" stroke="none" fill="#d35111"/>
        <g transform="translate(604 267) rotate(12)">
          <path d="M-17 67L-18 42Q-58-2-2-13Q56 4 18 42V72Z" fill="#e54222"/>
          <path d="M-44 97V72Q-8 54 43 70V97Q1 115-44 97Z" fill="#fa4522"/>
          <path d="M-38 80V73L-22 70M-22 24L-13 37" stroke="#ffba70"/>
          <ellipse cx="0" cy="97" rx="43" ry="11" fill="#754255" stroke-width="4"/>
          <path d="M-47 4C-51-35-9-61 21-47C62-31 56 19 30 16Q10 26-3 8Q-25 24-38 9Z" fill="${cream}"/>
          <path d="M30 16Q15 12 11-3M-3 8Q-12-2-8-14" fill="none" stroke-width="4"/>
        </g>
      </g>
      <g id="lean">${catFace(false)}</g>
      <g id="brace">
       <path d="M220 358Q246 303 293 344L333 391 276 443Q200 411 220 358" fill="#ffebc7"/>
       <path d="M253 358Q305 341 369 407L343 455Q218 444 242 379Z" fill="url(#gingerCoat)"/>
       <path d="M279 356Q248 381 262 411Q267 388 303 365M308 371Q282 397 296 415L329 384" stroke="none" fill="#da590d"/>
       <path d="M320 454C303 436 319 391 358 393C421 383 447 444 403 450Q389 469 365 458Q337 479 320 454" fill="${cream}"/>
       <path d="M365 458Q376 451 370 432M403 450Q410 433 399 425" fill="none" stroke-width="4"/>
      </g>
      <g id="stampBurst" fill="#ffd62c" stroke-width="4"><path d="M554 413L521 390 545 386 538 362 573 399M647 415L689 369 690 390 711 397Z"/></g>
      <g id="moodMarks" fill="#ffd238" stroke-width="4"><path d="M526 181L531 129 555 134 540 184ZM547 188L569 157 585 174 557 198Z"/></g>
      <g id="feverAura" fill="#ffe645" stroke-width="4" style="display:none">
        <path d="M126 120L138 92 150 120 178 132 150 144 138 172 126 144 98 132Z"/>
        <path d="M542 110L551 88 560 110 582 119 560 128 551 150 542 128 520 119Z"/>
      </g>
    </g>
    <g id="supervisor">
      <path d="M1100 401Q1104 273 1204 272Q1325 269 1331 411L1110 411Z" fill="#4c6271"/>
      <path d="M1168 291L1207 383 1253 285M1203 316L1187 360 1207 387 1221 356 1211 316" fill="#fae8d4"/>
      <g id="chiefPose">${catFace(true)}</g>
      <g id="clipboard">
        <path d="M1169 317L1319 298 1318 423 1168 428Z" fill="#b46532"/>
        <path d="M1176 323L1312 307" stroke="#ffe4ab" stroke-width="4"/>
        <path d="M1229 317V301Q1241 279 1253 300L1254 313" fill="#ffda95"/>
        <path d="M1311 378C1281 382 1285 345 1313 348Q1346 336 1348 370Q1334 393 1311 378Z" fill="${cream}"/>
      </g>
      <g id="pencil">
       <path d="M1137 389L1103 302 1119 296 1156 381 1154 401Z" fill="#ffd22f" stroke-width="4"/>
       <path d="M1105 301l-4-9q2-10 14-7l4 11Z" fill="#f48173" stroke-width="4"/>
       <path d="M1125 375C1085 377 1079 326 1120 327Q1152 327 1150 351Q1145 382 1125 375Z" fill="${cream}"/>
       <path d="M1125 375l-3-12" stroke-width="3"/>
      </g>
    </g>
    <path d="M1079 413L1088 369 1197 372 1205 346 1360 351 1362 425 1111 425Z" fill="#eda85a"/>
    <path d="M1204 425V349L1234 336H1337L1359 351M1088 369L1188 369" stroke-width="4" fill="#ffd490"/>
    <path d="M1255 339L1249 354V381L1260 377 1272 382V352L1277 339M1115 371V395L1136 392V371" stroke="none" fill="#fff2c8"/>
    <path d="M1210 400H1357V423H1210Z" fill="url(#dust)" stroke="none"/>
    <g id="puff" fill="#fff5da" stroke-width="4"><path d="M1311 157L1324 125Q1304 96 1332 98Q1343 69 1363 99Q1387 115 1360 128L1340 129Z"/></g>
    <g id="powerSparks" fill="#ffdf25" stroke-width="5"><path d="M169 140L97 214 139 207 113 256 206 174 158 179Z"/><path d="M498 175L558 97 548 143 583 136 520 207 533 170Z"/></g>
    <g id="snacks" stroke-width="4">
      ${[0,1,2].map(i=>`<g id="fish${i}"><path d="M-31 0L-51-16V16Z" fill="#ef8a39"/><path d="M-33 0Q-7-36 35 0Q-7 36-33 0Z" fill="#a6dfef"/><path d="M6-11Q0 0 6 11M-17-7L-11 4" fill="none"/><circle cx="17" cy="-2" r="2"/></g>`).join('')}
    </g>
    <g id="napZ" fill="#fff9da" stroke-width="5" paint-order="stroke fill" font-size="44" font-style="italic"><text x="1301" y="176">z</text><text x="1330" y="144">Z</text></g>
  </svg>`;
  const nodes=Object.fromEntries([...root.querySelectorAll('[id]')].map(el=>[el.id,el]));
  const pose=(key,t)=>nodes[key].setAttribute('transform',t);
  const show=(key,on)=>nodes[key].style.display=on?'':'none';
  const move=(x,y,angle=0)=>'translate('+x+' '+y+') rotate('+angle+')';
  const pivot=(angle,x,y)=>'rotate('+angle+' '+x+' '+y+')';
  let action='',since=-10,prevTime=-1,clockOutProgress=0;
  function reset(){since=-10;action='';prevTime=-1;clockOutProgress=0;pose('gingerBody','');pose('hatLift','')}
  function cue(type,time){action=type;since=time}
  function setClockOut(p){clockOutProgress=Math.max(0,Math.min(1,p))}
  function setOutfit(id){
    show('outfitClassic',id==='classic'||!id);
    show('outfitCrown',id==='crown');
    show('outfitChef',id==='chef');
    show('outfitShades',id==='shades');
  }
  function render(g,quiet){
    if(g.time<prevTime){action='';since=-10}
    prevTime=g.time;
    const t=quiet?0:g.time,sin=Math.sin,age=g.time-since;
    const hit=action==='hit'||action==='perfect'||action==='crack', upset=action==='wrong'||action==='misstep';
    const won=g.boss?.won || clockOutProgress>0;
    const nap=g.event?.type==='nap',check=g.event?.type==='check';
    const chase=!quiet&&(g.mission?.task==='cover'||g.mission?.task==='vip');
    const gold=g.event?.type==='gold', food=g.event?.type==='fish', fever=!!g.fever;
    const pet=action==='pet'&&age<.9, prod=action==='prod'&&age<.9;
    const reaction=age<.56,party=won||pet||reaction&&(action==='perfect'||action==='skill'||action==='bonus');
    const shock=reaction&&upset, pulse=quiet?0:Math.max(0,1-age/.5);
    const knock=upset?pulse*sin(age*44):0;
    const scan=quiet?0:Math.min(1,(g.front?.age||0)/2);
    const beat=quiet?0:sin(t*(nap?2.4:fever||g.lastTruck?6.4:4.6));
    const reach=quiet?0:hit&&age<.38?Math.sin(Math.PI*Math.min(1,age/.38))**2:0;
    const raise=quiet?0:hit&&age<.13?Math.sin(age*24):0;

    // Clock-Out departure celebration: Ginger tosses cap & hops off-shift!
    if(clockOutProgress>0 && !quiet){
      const hop=Math.abs(Math.sin(clockOutProgress*Math.PI*3))*36;
      pose('gingerBody',move(-clockOutProgress*360,-hop,-clockOutProgress*8));
      pose('hatLift',move(clockOutProgress*45,-Math.sin(Math.min(1,clockOutProgress*2)*Math.PI)*95,-clockOutProgress*38));
    }else{
      pose('gingerBody','');
      pose('hatLift','');
    }

    pose('tail',pivot(quiet?0:sin(t*(fever?6.5:3.8))*(fever?16:11)+sin(t*6)*3+knock*15,235,422));
    pose('lean',move(367+beat*4+reach*18+knock*20,263+beat*(fever?10:7)+scan*11+reach*16-(party?pulse*46:0),-9+beat*2+scan*7+knock*13+reach*12));
    pose('stampArm',move(34*reach,-8*raise+4*beat)+pivot(29*reach-18*raise+beat*4+knock*14,490,330));
    pose('brace',pivot(1.5*beat-8*pulse,231,379));
    show('stampBurst',reach>.82);show('moodMarks',!nap&&(shock||party||g.lives===1));
    pose('moodMarks',move(0,beat*6));
    show('feverAura',(fever||clockOutProgress>0)&&!g.boss);
    pose('feverAura',move(0,beat*14));
    pose('chiefPose',move(1215-18*Number(check)-12*knock+(chase?54*sin(t*7):0),235+7*beat-29*pulse+Number(nap)*30+(chase?18*sin(t*9):0),chase?14*sin(t*7):check?-12:sin(t*3)*5+knock*9+(prod&&!quiet?13*sin(age*19):0))+' scale(.74)');
    pose('pencil',pivot((nap?0:check?27:12)*sin(t*(check?15:6))-pulse*34,1123,351));
    pose('clipboard',pivot(-6*sin(t*3)-10*pulse,1250,391));
    show('powerSparks',g.event?.type==='boost');
    pose('powerSparks',move(0,beat*12));
    show('snacks',food);
    if(food)for(let i=0;i<3;i++){
      const collected=g.event.catch>i;
      const bob=quiet?0:sin(t*6+i*2);
      pose('fish'+i,move(1458+i*71,317+bob*9,bob*8)+' scale(.78)');
      nodes['fish'+i].style.opacity=collected?1:.36;
    }
    show('puff',prod||shock||check||(g.boss&&!won)||clockOutProgress>0);
    pose('puff',move(beat*6,beat*8));show('napZ',nap);pose('napZ',move(0,beat*9));
    for(const cat of ['ginger','chief']){
      const boss=cat==='chief';
      const blink=!quiet && (t+(boss?1.3:0))%3.1<.135 || boss&&nap;
      const grin=boss?reaction&&hit&&check:party;
      const wide=boss?(shock||won||prod||chase):shock;
      const stars=(gold||fever)&&!boss&&!wide&&!grin;
      show(cat+'Stars',stars);
      show(cat+'Eyes',!blink&&!grin&&!wide&&!stars);show(cat+'Blink',blink&&!grin&&!wide&&!stars);
      show(cat+'Joy',grin&&!wide);show(cat+'Shock',wide);
      show(cat+'Drop',boss?won||shock:!party&&(g.lives===1||reaction||g.phase>0));
      const open=boss?wide||(!nap&&check&&sin(t*12)>.25):party||shock||reach>.4||scan>.8||stars;
      show(cat+'Mouth',open);show(cat+'Frown',!open);
      pose(cat+'Drop',move(0,beat*6));
      pose(cat+'Pupils',move(boss?-13:12+scan*3,-1+scan*7));
      for(const side of [-1,1])pose(cat+'Ear'+side,pivot(quiet?0:sin(t*5+side)*3+pulse*side*17,110,-72));
    }
  }
  return {cue,render,reset,setOutfit,setClockOut};
}
