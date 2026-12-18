'use strict';
// Unified tri-coded SVG marks (used identically on parcels, bins, touch buttons, and mistake explanations).
const marks={
  left:'<path d="M-26-13 0-26 26-13 26 13 0 27-26 13ZM0 27V0L-26-13M0 0L26-13M-13-20 13-7" stroke="#693b20" stroke-width="5" fill="#ffda93"/>',
  right:[0,60,120,180,240,300].map(r=>'<path transform="rotate('+r+')" d="M0 0V-27M-9-20 0-13 9-20" fill="none" stroke="#fffceb" stroke-width="6"/>').join(''),
  down:'<path fill="#fff5db" d="M-21-25H21L20-11Q19 5 3 9V21H16V26H-16V21H-3V9Q-18 5-20-11Z"/><path d="M3-25-4-14 4-14-4-4" fill="none" stroke="#dc4937" stroke-width="3"/>',
  up:'<path d="M0-30L9-10L31-7L14 8L19 29L0 18L-19 29L-14 8L-31-7L-9-10Z" stroke="#2c1914" stroke-width="4.2" fill="#ffd93b"/>',
  mystery:'<path d="M-12-16Q0-30 14-18Q22-9 8 2Q0 8 0 14M0 24v2" fill="none" stroke="#fff6d4" stroke-width="8"/>'
};

function dirMarkSVG(dir){
  return `<svg class="triMark" viewBox="-36 -36 72 72" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${marks[dir]||marks.left}</svg>`;
}

function catMarkSVG(breedId){
  const list=typeof CATS!=='undefined'?CATS:[];
  const c=list.find(x=>x.id===breedId)||{fur:'#bfb7ae',ear:'#ff9f95',patch:'#8d827a',eye:'#351b12'};
  return `<path d="M-29 2-29-26-12-17Q0-21 12-17L29-26 29 1C33 34-34 34-29 2" fill="${c.fur}" stroke="#482b24" stroke-width="4"/>
    <path d="M-23-18-13-13-22-5ZM23-18 13-13 22-5Z" fill="${c.ear}" stroke="none"/>
    <path d="M-14-14Q-4-2 6-14" fill="${c.patch}" stroke="none" opacity=".65"/>
    <circle cx="-13" cy="-3" r="4" fill="${c.eye}" stroke="none"/><circle cx="13" cy="-3" r="4" fill="${c.eye}" stroke="none"/>
    <path d="M-7 9q4 4 7 0 4 4 7 0" fill="none" stroke="#351b12" stroke-width="3.6"/>`;
}

function catSilhouetteSVG(breedId){
  const idx=typeof CATS!=='undefined'?Math.max(0,CATS.findIndex(x=>x.id===breedId)):0;
  const tilt=(idx%3-1)*6;
  return `<g transform="rotate(${tilt})">
    <path d="M-28 4-28-24-11-16Q0-20 11-16L28-24 28 3C32 32-32 32-28 4" fill="#5e4337" stroke="#3e1c10" stroke-width="3.8"/>
    <circle cx="-11" cy="-2" r="3.6" fill="#ffdf74"/><circle cx="11" cy="-2" r="3.6" fill="#ffdf74"/>
    <path d="M-19 10L-34 8M19 10L34 8" stroke="#3e1c10" stroke-width="2.6"/>
  </g>`;
}

function parcelSVG(item) {
  const disguised = item.mod==='flip' && !item.flipped;
  const shownType = disguised ? (item.decoy || 'left') : item.type;
  const [main,dark,light] = disguised ? ['#9d89a8','#6a5878','#cbb8d8'] : TYPES[shownType].paint;
  const mark = disguised ? marks.mystery : item.mod==='cat' ? catMarkSVG(item.catBreed) : marks[shownType];

  const silhouette = shownType==='right' && !disguised ? `
    <rect x="8" y="10" width="184" height="124" rx="28" stroke="#372118" stroke-width="6" fill="${light}"/>
    <path d="M10 46H190V108Q190 132 166 132H34Q10 132 10 108Z" fill="${main}" stroke="#43281c" stroke-width="3"/>
    <path d="M22 46H178" stroke="#fffbe8" stroke-width="5"/>
    <path d="M24 26Q40 16 58 26M142 26Q158 16 174 26" stroke="#fffbe8" stroke-width="4" fill="none"/>`
    : shownType==='down' && !disguised ? `
    <path d="M16 42L30 7H170L184 42L190 128Q190 134 182 134H18Q10 134 10 128Z" stroke="#372118" stroke-width="6" fill="${light}"/>
    <path d="M15 43H185L188 128Q188 133 181 133H19Q12 133 12 128Z" fill="${main}" stroke="#43281c" stroke-width="3"/>
    <path d="M18 52L34 52 18 68ZM182 52L166 52 182 68ZM18 124L34 124 18 108ZM182 124L166 124 182 108Z" fill="#fff4c4" stroke="none" opacity=".85"/>`
    : shownType==='up' && !disguised ? `
    <path d="M18 40L36 8H164L182 40L192 124Q192 134 180 134H20Q8 134 8 124Z" stroke="#372118" stroke-width="6" fill="${light}"/>
    <path d="M16 42H184L190 124Q190 132 180 132H20Q10 132 10 124Z" fill="${main}" stroke="#43281c" stroke-width="3"/>
    <path d="M16 42H184V56H16Z" fill="#ffcf32" stroke="#372118" stroke-width="2.5"/>
    <path d="M26 42l12 14m18-14 12 14m18-14 12 14m18-14 12 14m18-14 12 14m18-14 12 14" stroke="#2c1d18" stroke-width="6"/>`
    : `
    <path d="M6 43L23 11Q25 7 32 7H169Q178 7 180 12L195 42L191 126Q191 134 184 134H16Q8 134 8 127Z" stroke="#372118" stroke-width="6" fill="${light}"/>
    <path d="M6 44Q48 41 194 43L191 126Q191 134 184 134H16Q8 134 8 127Z" fill="${main}" stroke="#43281c" stroke-width="3"/>`;

  const heavyStraps = item.mod==='heavy' ? (item.hp===2
    ? `<g stroke="#2a1b16" stroke-width="3"><path d="M44 9H62V133H44ZM138 9H156V133H138Z" fill="#7c8796"/><rect x="82" y="38" width="36" height="18" rx="5" fill="#ffd94a"/></g>`
    : `<g stroke="#2a1b16" stroke-width="3"><path d="M44 9H62V52L44 64ZM138 9H156V54L138 44ZM44 96L62 84V133H44ZM138 90L156 102V133H138Z" fill="#9ca8b8"/></g>`) : '';

  const expressStreaks = item.mod==='express'
    ? `<g><path d="M18 16L38 16 25 38 44 38 13 76 24 47 7 47Z" fill="#ffe135" stroke="#42190c" stroke-width="3"/>
        <path d="M162 22L188 12M168 38L194 28" stroke="#ffef78" stroke-width="5"/></g>` : '';

  const catEars = item.mod==='cat'
    ? `<path d="M44 12L58-2L74 12M126 12L142-2L156 12" fill="${(typeof CATS!=='undefined'&&CATS.find(x=>x.id===item.catBreed)?.fur)||'#bfb7ae'}" stroke="#372118" stroke-width="5"/>` : '';

  return `<svg viewBox="0 0 200 142" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round">
   <defs><pattern id="dot${item.id}" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="#5d2912" opacity=".28"/></pattern></defs>
   ${catEars}
   ${silhouette}
   <path d="M11 111L189 80 188 129H12Z" fill="url(#dot${item.id})"/>
   <path d="M10 46L22 52 22 122 177 126 182 58 193 44 189 127Q189 132 181 132H15Q10 132 10 125Z" fill="${dark}" opacity=".52"/>
   <path d="M88 7L84 43 85 62 90 60 98 63 106 60 115 62 115 43 112 7" fill="#fff3d3" opacity=".72" stroke="#64391c" stroke-width="1.6"/>
   ${heavyStraps}
   <g transform="translate(100,94)">${mark}</g>
   ${expressStreaks}
   ${item.mod==='heart'?'<use href="#life" x="143" y="36" width="51" height="49" color="#ff4047" stroke="#fff2ce" stroke-width="3"/>':''}
  </svg>`;
}

function parcelTag(item, lang='zh'){
  const zh = lang==='zh';
  if (item.order) {
    const isBoss = item.order.key==='boxed';
    return TYPES[item.type].arrow + (isBoss ? (zh?' 老板':' BOSS') : (zh?' 午饭':' LUNCH'));
  }
  if (item.mod==='group') return zh ? '三连 ×3' : 'Bulk ×3';
  if (item.mod==='cat') return zh ? '↑ 救小猫' : '↑ Rescue';
  if (item.mod==='food') return zh ? '← 猫粮' : '← Kibble';
  if (item.mod==='heavy') return item.hp===2 ? (zh?'加固 ×2':'Heavy ×2') : (zh?'再拍一次!':'1 MORE!');
  if (item.mod==='express') return zh ? '⚡ 加急超车' : '⚡ EXPRESS';
  if (item.mod==='flip') return item.flipped ? (TYPES[item.type].arrow + (zh?' 翻面!':' FLIP!')) : '? ? ?';
  return '';
}

function drawBox(item, lang='zh') {
  const box=document.createElement('div');
  box.className='box';
  if (item.mod) box.classList.add('mod-'+item.mod);
  box.innerHTML=parcelSVG(item)+'<i class="frontPin" aria-hidden="true">▼</i>';
  const tag=parcelTag(item, lang);
  if (item.order) {
    box.classList.add('priority');
    if (item.order.key==='boxed') box.insertAdjacentHTML('beforeend','<svg class="inBox" viewBox="0 0 190 172"><use href="#mailCat"/></svg>');
  }
  if (tag) box.insertAdjacentHTML('beforeend','<em>'+tag+'</em>');
  box.setAttribute('aria-label',TYPES[item.type].label);
  return box;
}

function refreshBox(node, item, lang='zh'){
  const oldSvg = node.querySelector('svg:not(.bundle):not(.inBox)');
  if (oldSvg) {
    const tmp = document.createElement('div');
    tmp.innerHTML = parcelSVG(item);
    oldSvg.replaceWith(tmp.firstElementChild);
  }
  const em = node.querySelector('em');
  const tag = parcelTag(item, lang);
  if (em && tag) em.textContent = tag;
}
