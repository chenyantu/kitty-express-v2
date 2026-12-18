'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const game=$('#game'), board=$('#board'), panel=$('#panel'), inbox=$('#mail'), draftModal=$('#draft'), mistakeModal=$('#mistakeModal');
const boxes=new Map();

const store=createStore();
const audio=createAudio(store);
const L=()=>I18N[store.data.lang]||I18N.en;
const crew=createCrew($('#crew'));

let shift=null, state='home', last=0, noticeUntil=0, tickSecond=-1, tip='', talkUntil=0;
let mode='story', hitstopUntil=0, renderedMaxLives=0, feedbackUntil=0;
let countdownTimer=null, toastTimer=null, toastQueue=[], prevBestBeforeRun=0;
let mistakeShownThisShift=false, clockOutStart=0, pendingEndData=null;
let currentLockerTab=0, currentGuideTab=0, previewOutfit=store.data.outfit;

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const portrait=matchMedia('(max-aspect-ratio: 1/1)');
const coarse=matchMedia('(pointer: coarse)');
const pad2=n=>String(n).padStart(2,'0');
function txt(el,value){if(el&&el.textContent!==String(value))el.textContent=value}

function highScore(k){
  if(k==='daily')return Math.max(0,Number(store.data.dailyBest[todayKey()])||0);
  return Math.max(0,Number(store.data.best[k])||0);
}
function setHighScore(k,val){
  if(k==='daily')store.data.dailyBest[todayKey()]=Math.max(highScore('daily'),val);
  else store.data.best[k]=Math.max(highScore(k),val);
  store.save();
}

function applyInputMode(){
  const pref=store.data.inputMode||'auto';
  const resolved=pref==='keyboard'?'keyboard':pref==='touch'?'touch':(coarse.matches||portrait.matches)?'touch':'keyboard';
  game.dataset.input=resolved;
  game.dataset.pad=store.data.largePad?'large':'normal';
}
portrait.addEventListener('change',applyInputMode);
coarse.addEventListener('change',applyInputMode);

function showToast(text){
  toastQueue.push(text);
  if(!toastTimer)drainToast();
}
function drainToast(){
  const next=toastQueue.shift();
  const el=$('#toast');
  if(!next){el.hidden=true;toastTimer=null;return}
  txt(el,next);el.hidden=false;
  toastTimer=setTimeout(drainToast,2200);
}

function awardBadge(id){
  const b=store.unlockBadge(id);
  if(!b)return null;
  const info=L().badges[id]||[id,''];
  audio.badge();
  showToast(`${b.icon} ${info[0]} (+${b.reward} 🐟)`);
  txt($('.coinsValue'),store.data.coins);
  return b;
}

function setFeedback(text,kind='',side=''){
  const bar=$('#feedbackBar');
  if(!bar)return;
  bar.className=kind||'';
  txt($('#fbMain'),text);
  const sEl=$('#fbSide');
  if(side){txt(sEl,side);sEl.hidden=false}
  else sEl.hidden=true;
  feedbackUntil=performance.now()+1100;
}

function syncSoundIcons(){
  const m=store.data.mute;
  for(const b of [$('#sound'),$('#hudSound')]){
    if(!b)continue;
    b.classList.toggle('muted',m);
    b.setAttribute('aria-label',m?L().soundOn:L().soundOff);
    b.title=b.getAttribute('aria-label');
  }
}
function toggleMute(){
  store.data.mute=!store.data.mute;
  store.save();
  syncSoundIcons();
  audio.ensure();
  audio.syncGain();
  if(!store.data.mute){
    audio.chime([587,880]);
    if(state==='playing')audio.setMusic({playing:true});
  }else audio.setMusic({playing:false});
}
$('#sound').onclick=$('#hudSound').onclick=toggleMute;

function maybeHint(key){
  if(store.data.seenHints[key] || mode==='tutorial')return;
  store.data.seenHints[key]=true;
  store.save();
  const msg=L().ui.hints[key];
  if(msg){notice(msg,2.4);setFeedback(msg,'')}
}

// Unified tri-coded directional buttons (immediate pointerdown on touch, zero double-trigger)
const controls={};
for(const dir of directions){
  const type=TYPES[dir];controls[dir]=[];
  for(const region of ['#targets','#pad']){
    const btn=document.createElement('button');
    btn.dataset.dir=dir;btn.dataset.arrow=type.arrow;
    btn.setAttribute('aria-label',type.arrow+' '+type.label);
    $(region).append(btn);controls[dir].push(btn);
    btn.addEventListener('pointerdown',e=>{
      e.preventDefault();
      sortParcel(dir);
    });
  }
}

function applyLocale(){
  const t=L(), zh=store.data.lang==='zh';
  document.documentElement.lang=zh?'zh-CN':'en';
  document.title=t.title;
  txt($('#langBtn'),zh?'EN':'中');
  $('#langBtn').setAttribute('aria-label',zh?'切换英文':'Switch language');
  $('#full').setAttribute('aria-label',zh?'切换全屏':'Toggle fullscreen');
  $('#choose').setAttribute('aria-label',t.chooseShift);
  $('#guide').setAttribute('aria-label',t.guideSettings);
  $('#pause').setAttribute('aria-label',t.onBreak);
  $('#pet').setAttribute('aria-label',zh?'摸摸姜姜':'Pet Ginger');
  $('#prod').setAttribute('aria-label',zh?'戳戳老板':'Poke the boss');
  $('#skill').setAttribute('aria-label',t.ui.pawStorm);
  $('#skipMail').setAttribute('aria-label',t.ui.skip);
  txt($('#bestLabel'),t.best);
  txt($('#lockerLabel'),t.locker);
  txt($('#guideLabel'),t.guideSettings);
  txt($('#skipOnboard'),t.skipToShifts);
  txt($('#sheetBrand'),t.brand);
  txt($('#mobileSkillText'),t.ui.pawStorm);
  $('#skill span').innerHTML=`${t.ui.pawStorm} <small>Space</small>`;
  txt($('#kbdBar'),t.ui.kbdBar);
  txt($('#petHint'),t.ui.petReady);
  txt($('#mailHeaderTitle'),t.ui.bossMail);
  txt($('#mailFrom'),t.ui.mailFrom);
  txt($('#mailFooter'),t.ui.mailPaused);
  $('#skipMail').title=t.ui.skip;
  txt($('#draftHeading'),t.ui.draftTitle);
  txt($('#feverTag'),t.ui.fever);
  txt($('#clockOutBanner'),t.ui.clockOutBanner);
  txt($('#mistakeTitle'),t.mistakeHelp.title);
  txt($('#mistakeOk'),t.mistakeHelp.gotIt);
  for(const dir of directions){
    const label=t.types[dir], arrow=TYPES[dir].arrow;
    for(const btn of controls[dir]){
      btn.setAttribute('aria-label',arrow+' '+label);
      if(btn.parentElement.id==='pad'){
        btn.innerHTML=`${dirMarkSVG(dir)}<span>${arrow} ${label}</span>`;
      }
    }
  }
  updateHomeMeta();
  syncSoundIcons();
  applyInputMode();
}

function toggleLang(){
  store.data.lang=store.data.lang==='en'?'zh':'en';
  store.save();
  applyLocale();
  if(state==='modes')chooseMode();
  else if(state==='guide')openGuideSettings(currentGuideTab);
  else if(state==='locker')openLocker(currentLockerTab,previewOutfit);
  else if(state==='pause')pause(true);
}
$('#langBtn').onclick=toggleLang;

if(!document.fullscreenEnabled)$('#full').hidden=true;
$('#full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{$('#full').hidden=true}
};

function dialog(title,html,actions){
  txt($('#heading'),title);
  $('#detail').innerHTML=html;
  $('#actions').replaceChildren();
  for(const row of actions){
    if(Array.isArray(row[0])){
      const wrap=document.createElement('div');
      wrap.className='actionRow';
      for(const [label,action,cls] of row){
        const btn=document.createElement('button');
        btn.className=cls||'minor';btn.textContent=label;btn.onclick=action;
        wrap.append(btn);
      }
      $('#actions').append(wrap);
    }else{
      const [label,action,cls]=row;
      const button=document.createElement('button');
      button.className=cls||($('#actions').children.length?'minor':'primary');
      button.textContent=label;button.onclick=action;
      $('#actions').append(button);
    }
  }
  if(!panel.open)panel.showModal();
  const firstBtn=$('#actions button');
  if(firstBtn)firstBtn.focus({preventScroll:true});
}

function renderHomeCats(){
  const wrap=$('#homeCats'), row=$('#homeCatRow'), bubble=$('#catBubble');
  const found=store.data.catsFound||[];
  if(!found.length || state!=='home'){wrap.hidden=true;return}
  wrap.hidden=false;
  bubble.hidden=true;
  const t=L();
  row.innerHTML=found.map(id=>`<button class="homeCatBtn" data-hcat="${id}" title="${t.cats[id]?.[0]||id}">
    <svg viewBox="-36 -32 72 66">${catMarkSVG(id)}</svg>
  </button>`).join('');
  for(const btn of all('.homeCatBtn')){
    btn.onclick=()=>{
      const id=btn.dataset.hcat;
      const info=t.cats[id];
      if(!info)return;
      audio.ensure();audio.purr();
      txt(bubble,`${info[0]}: ${info[4]}`);
      bubble.hidden=false;
    };
  }
}

function updateHomeMeta(){
  const t=L(), d=store.data;
  txt($('.bestValue'),highScore(mode));
  txt($('.coinsValue'),d.coins);

  if(!d.onboarded){
    // First-time player: single unmistakable primary CTA ("Start Orientation")!
    $('#homeStats').hidden=true;
    txt($('#startText'),t.startOrientation);
    $('#nextGoal').hidden=true;
    $('#choose').hidden=true;
    $('#lockerBtn').hidden=true;
    $('#skipOnboard').hidden=false;
    $('#activeLoadout').hidden=true;
  }else{
    $('#homeStats').hidden=false;
    $('#choose').hidden=false;
    $('#lockerBtn').hidden=false;
    $('#skipOnboard').hidden=true;
    const dayCfg=DAYS[d.selectedDay-1];
    const dayShort=t.days[dayCfg.key].short;
    if(mode==='story'){
      txt($('#startText'),t.continueShift.replace('{day}',dayShort));
      txt($('#choose span'),t.otherShifts);
      const goal=d.dayCleared[5]?t.modes.sprint.desc:t.days[dayCfg.key].nextGoal;
      txt($('#nextGoal'),t.nextGoalPrefix+goal);
      $('#nextGoal').hidden=false;
    }else{
      txt($('#startText'),`${t.clockIn} · ${t.modes[mode].title}`);
      txt($('#choose span'),t.otherShifts);
      $('#nextGoal').hidden=true;
    }
    const loadout=$('#activeLoadout');
    if(MODES[mode].fair){
      txt(loadout,t.fairBadge);
      loadout.hidden=false;
    }else if(d.equippedPerks.length){
      const icons=d.equippedPerks.map(id=>{
        const p=PERKS.find(x=>x.id===id);
        return `${p?.icon||''} ${t.perks[id]?.[0]||id}`;
      }).join(' · ');
      txt(loadout,`${t.growthBadge} · ${icons}`);
      loadout.hidden=false;
    }else{
      loadout.hidden=true;
    }
  }
  renderHomeCats();
}

function clearCountdown(){
  clearTimeout(countdownTimer);
  countdownTimer=null;
  $('#countdown').hidden=true;
}

function home(){
  clearCountdown();
  audio.setMusic({playing:false});
  for(const dlg of [panel,inbox,draftModal,mistakeModal])if(dlg.open)dlg.close();
  state='home';game.dataset.screen='home';
  $('#topHud').hidden=true;$('#cover').hidden=false;$('#menu').hidden=false;
  board.hidden=true;$('#mobile').hidden=true;$('#feedbackBar').hidden=true;$('#kbdBar').hidden=true;
  $('#clockOutOverlay').hidden=true;$('#lastTruckBar').hidden=true;
  shift=null;pendingEndData=null;
  crew.reset();crew.setOutfit(store.data.outfit);
  updateHomeMeta();
}

function chooseMode(){
  state='modes';
  const t=L(), d=store.data;
  const dayStrip=`<div class="dayStrip">${DAYS.map(day=>{
    const locked=day.day>d.unlockedDay;
    const sel=mode==='story'&&d.selectedDay===day.day;
    const g=d.dayGrades[day.day];
    return `<button class="dayBtn ${sel?'selected':''} ${locked?'locked':''}" data-day="${day.day}" ${locked?'disabled':''}>
      <span>${t.days[day.key].short}</span>
      ${g?`<b class="gradeTag ${g}">${g}</b>`:locked?'🔒':'•'}
    </button>`;
  }).join('')}</div>`;
  const selDay=DAYS[d.selectedDay-1];
  const dayDesc=`<div class="dayInfo"><strong>${t.days[selDay.key].name}</strong> — ${t.days[selDay.key].desc}</div>`;

  const options=['story','sprint','daily','endless'].map(k=>{
    const m=t.modes[k];
    const fair=MODES[k].fair;
    const tag=k==='daily'?`${todayKey()} · ${t.fairBadge.split('·')[0].trim()}`:m.tag;
    const extra=k==='story'?dayStrip+dayDesc:'';
    return `<div><button class="modeOption" data-mode="${k}" aria-pressed="${mode===k}">
      <strong>${m.title}</strong><em class="${fair?'fairTag':''}">${tag}</em><b>${t.best} ${highScore(k)}</b><small>${m.desc}</small></button>${extra}</div>`;
  }).join('');

  dialog(t.chooseShift,options,[[t.clockIn,()=>start(mode),'primary'],[t.mainMenu,home,'minor']]);
  for(const btn of all('.modeOption'))btn.onclick=()=>{mode=btn.dataset.mode;updateHomeMeta();chooseMode()};
  for(const btn of all('.dayBtn:not([disabled])'))btn.onclick=()=>{
    mode='story';d.selectedDay=Number(btn.dataset.day);store.save();updateHomeMeta();chooseMode();
  };
}

function openGuideSettings(tab=0){
  state='guide';
  currentGuideTab=tab;
  const t=L(), d=store.data;
  const tabs=`<div class="tabBar two">${t.ui.guideTabs.map((lbl,i)=>
    `<button class="${i===tab?'active':''}" data-gtab="${i}">${lbl}</button>`).join('')}</div>`;
  let body='';
  if(tab===0){
    const keys=`<div class="keygrid">${directions.map(k=>`<span>${dirMarkSVG(k)} ${TYPES[k].arrow} ${t.types[k]} (${TYPES[k].key})</span>`).join('')}</div>`;
    body=keys+t.ui.helpHtml;
  }else{
    body=`
      <div class="sliderRow"><span>🎵 ${t.bgmVol}</span><input id="bgmRange" type="range" min="0" max="100" value="${Math.round(d.bgmVol*100)}"></div>
      <div class="sliderRow"><span>🔊 ${t.sfxVol}</span><input id="sfxRange" type="range" min="0" max="100" value="${Math.round(d.sfxVol*100)}"></div>
      <div class="sliderRow"><span>🎮 ${t.inputMode}</span>
        <div class="segRow">${['auto','keyboard','touch'].map(im=>`<button data-im="${im}" class="${d.inputMode===im?'active':''}">${t.inputModes[im]}</button>`).join('')}</div>
      </div>
      <div class="sliderRow"><span>📐 ${t.largePad}</span>
        <div class="segRow"><button data-lp="1" class="${d.largePad?'active':''}">${d.lang==='zh'?'开启':'On'}</button><button data-lp="0" class="${!d.largePad?'active':''}">${d.lang==='zh'?'标准':'Normal'}</button></div>
      </div>
      <div class="sliderRow"><span>🌐 ${t.language}</span>
        <div class="segRow"><button data-lg="zh" class="${d.lang==='zh'?'active':''}">中文</button><button data-lg="en" class="${d.lang==='en'?'active':''}">English</button></div>
      </div>`;
  }
  const acts=tab===0?[[t.replayTutorial,()=>start('tutorial'),'primary'],[t.mainMenu,home,'minor']]:[[t.replayTutorial,()=>start('tutorial'),'minor'],[t.mainMenu,home,'primary']];
  dialog(t.guideSettings,tabs+body,acts);

  for(const b of all('[data-gtab]'))b.onclick=()=>openGuideSettings(Number(b.dataset.gtab));
  if(tab===1){
    $('#bgmRange').oninput=e=>{d.bgmVol=Number(e.target.value)/100;store.save();audio.syncGain()};
    $('#sfxRange').oninput=e=>{d.sfxVol=Number(e.target.value)/100;store.save();audio.syncGain()};
    $('#sfxRange').onchange=()=>audio.chime([659,880]);
    for(const b of all('[data-im]'))b.onclick=()=>{d.inputMode=b.dataset.im;store.save();applyInputMode();openGuideSettings(1)};
    for(const b of all('[data-lp]'))b.onclick=()=>{d.largePad=b.dataset.lp==='1';store.save();applyInputMode();openGuideSettings(1)};
    for(const b of all('[data-lg]'))b.onclick=()=>{d.lang=b.dataset.lg;store.save();applyLocale();openGuideSettings(1)};
  }
}

function openLocker(tab=0,prevId=null){
  state='locker';
  currentLockerTab=tab;
  const t=L(), d=store.data;
  previewOutfit=prevId||d.outfit||'classic';
  const tabs=`<div class="tabBar">${t.ui.tabs.map((label,i)=>
    `<button class="${i===tab?'active':''}" data-tab="${i}">${label}</button>`).join('')}</div>`;
  let body='';
  if(tab===0){
    body=`<div class="lockerMeta"><span>🐟 ${d.coins}</span><span>${t.ui.slots}: ${d.equippedPerks.length}/2 · ${t.growthBadge.split('·')[0].trim()}</span></div>
      <div class="cardGrid">${PERKS.map(p=>{
        const owned=d.perksOwned.includes(p.id), eq=d.equippedPerks.includes(p.id);
        const [name,desc,scope]=t.perks[p.id];
        const short=Math.max(0,p.cost-d.coins);
        const btnLabel=eq?t.ui.equipped:owned?t.ui.equip:short>0?t.ui.needMore.replace('{n}',short):`${t.ui.buy} · 🐟 ${p.cost}`;
        return `<div class="itemCard ${eq?'active':''}">
          <div class="itemTop"><span class="ico">${p.icon}</span><b>${name}</b></div>
          <small>${desc}</small>
          <span class="scopeNote">${scope}</span>
          <div class="itemBtns"><button class="mainBtn ${!owned&&short>0?'shortCoin':''}" data-perk="${p.id}">${btnLabel}</button></div>
        </div>`;
      }).join('')}</div>`;
  }else if(tab===1){
    const prevInfo=t.outfits[previewOutfit]||t.outfits.classic;
    body=`<div class="lockerMeta"><span>🐟 ${d.coins}</span><span>${t.ui.previewing}: ${prevInfo[0]}</span></div>
      <div class="mirrorBox">${gingerPreviewSVG(previewOutfit)}<div><strong>${prevInfo[0]}</strong><p style="margin:.2em 0;font-size:.86em">${prevInfo[1]}</p><span class="scopeNote">${prevInfo[2]}</span></div></div>
      <div class="cardGrid">${OUTFITS.map(o=>{
        const owned=d.outfitsOwned.includes(o.id), eq=d.outfit===o.id, isPrev=previewOutfit===o.id;
        const [name,desc,part]=t.outfits[o.id];
        const short=Math.max(0,o.cost-d.coins);
        const mainLbl=eq?t.ui.equipped:owned?t.ui.equip:short>0?t.ui.needMore.replace('{n}',short):`${t.ui.buy} · 🐟 ${o.cost}`;
        return `<div class="itemCard ${eq?'active':''}">
          <div class="itemTop"><span class="ico">${o.icon}</span><b>${name}</b></div>
          <small>${part}</small>
          <div class="itemBtns">
            <button class="previewBtn" data-try="${o.id}">${isPrev?t.ui.previewing:t.ui.tryOn}</button>
            <button class="mainBtn ${!owned&&short>0?'shortCoin':''}" data-outfit="${o.id}">${mainLbl}</button>
          </div>
        </div>`;
      }).join('')}</div>`;
  }else if(tab===2){
    body=`<div class="lockerMeta"><span>🐱 ${d.catsFound.length}/${CATS.length}</span><span>${t.ui.stats.cats}: ${d.totalCats||0}</span></div>
      <div class="cardGrid">${CATS.map(c=>{
        const found=d.catsFound.includes(c.id);
        const [name,bio,clue,where]=t.cats[c.id];
        const log=d.catLog[c.id];
        const dateNote=log?t.ui.foundOn.replace('{date}',log.date).replace('{where}',log.where||t.modes.story.title):'';
        return `<div class="itemCard ${found?'active':'locked'}">
          <div class="itemTop">
            <svg class="catChip" viewBox="-40 -36 80 72">${found?catMarkSVG(c.id):catSilhouetteSVG(c.id)}</svg>
            <b>${found?name:'???'}</b>
          </div>
          <small>${found?bio:clue}</small>
          <div class="catWhere">${found?dateNote:where}</div>
        </div>`;
      }).join('')}</div>`;
  }else{
    body=`<div class="lockerMeta"><span>🏆 ${d.badges.length}/${BADGES.length}</span><span>🐟 ${d.coins}</span></div>
      <div class="cardGrid">${BADGES.map(b=>{
        const got=d.badges.includes(b.id);
        const [name,desc]=t.badges[b.id];
        return `<div class="itemCard ${got?'active':'locked'}">
          <div class="itemTop"><span class="ico">${b.icon}</span><b>${name}</b></div>
          <small>${desc} (${got?'✓':'+'+b.reward+' 🐟'})</small>
        </div>`;
      }).join('')}</div>`;
  }
  dialog(t.locker,tabs+body,[[t.mainMenu,home,'minor']]);
  for(const btn of all('.tabBar button'))btn.onclick=()=>openLocker(Number(btn.dataset.tab));
  for(const btn of all('[data-perk]'))btn.onclick=()=>{
    const id=btn.dataset.perk, p=PERKS.find(x=>x.id===id);
    if(!d.perksOwned.includes(id)){
      if(d.coins<p.cost){audio.wrong();return}
      d.coins-=p.cost;d.perksOwned.push(id);
      if(d.equippedPerks.length<2)d.equippedPerks.push(id);
      audio.cardPick();
    }else if(d.equippedPerks.includes(id)){
      d.equippedPerks=d.equippedPerks.filter(x=>x!==id);audio.chime([440]);
    }else{
      if(d.equippedPerks.length>=2)d.equippedPerks.shift();
      d.equippedPerks.push(id);audio.chime([587,784]);
    }
    store.save();updateHomeMeta();openLocker(0);
  };
  for(const btn of all('[data-try]'))btn.onclick=()=>{
    audio.chime([587]);openLocker(1,btn.dataset.try);
  };
  for(const btn of all('[data-outfit]'))btn.onclick=()=>{
    const id=btn.dataset.outfit, o=OUTFITS.find(x=>x.id===id);
    if(!d.outfitsOwned.includes(id)){
      if(d.coins<o.cost){audio.wrong();return}
      d.coins-=o.cost;d.outfitsOwned.push(id);
      d.outfit=id;audio.cardPick();
    }else{d.outfit=id;audio.chime([587,784])}
    crew.setOutfit(d.outfit);store.save();updateHomeMeta();openLocker(1,id);
  };
}

function runCountdown(steps,onDone){
  clearCountdown();
  state='countdown';
  const box=$('#countdown'), label=$('#countdown b');
  box.hidden=false;
  let i=0;
  const next=()=>{
    if(state!=='countdown')return;
    const item=steps[i++];
    if(!item){
      box.hidden=true;state='playing';last=performance.now();onDone();return;
    }
    txt(label,item.text);
    audio.countdown(!!item.final);
    countdownTimer=setTimeout(next,item.ms);
  };
  next();
}

function start(overrideMode=null){
  clearCountdown();
  for(const dlg of [panel,inbox,draftModal,mistakeModal])if(dlg.open)dlg.close();
  document.activeElement?.blur();
  audio.ensure();
  const runMode=overrideMode||(!store.data.onboarded?'tutorial':mode);
  if(runMode!=='tutorial')mode=runMode;

  boxes.clear();$('#parcels').replaceChildren();$('#effects').replaceChildren();
  for(const id of ['#boss','#combo','#event','#notice','#feverTag','#lastTruckBar','#clockOutOverlay'])$(id).hidden=true;
  noticeUntil=0;tip='';board.className='';game.dataset.screen='play';
  $('#topHud').hidden=false;$('#menu').hidden=true;$('#cover').hidden=true;$('#homeCats').hidden=true;
  board.hidden=false;$('#mobile').hidden=false;$('#feedbackBar').hidden=false;$('#kbdBar').hidden=false;
  tickSecond=-1;talkUntil=0;$('#talk').hidden=true;renderedMaxLives=0;hitstopUntil=0;
  mistakeShownThisShift=false;pendingEndData=null;
  prevBestBeforeRun=runMode==='tutorial'?0:highScore(runMode);
  applyInputMode();

  crew.reset();crew.setOutfit(store.data.outfit);
  shift=new Shift(report,runMode,{
    day:store.data.selectedDay,
    perks:store.data.equippedPerks,
    seedDate:todayKey(),
    foundCats:store.data.catsFound
  });
  shift.tick(0);
  render();

  const t=L();
  if(runMode==='tutorial'){
    setFeedback(t.tutorial.stageA,'',t.tutorial.badge);
    state='playing';last=performance.now();
    audio.setMusic({playing:true,fever:false,slow:true,urgent:false});
    return;
  }
  const startMsg=runMode==='story'?t.days[DAYS[shift.day-1].key].name:
    runMode==='sprint'?`${t.modes.sprint.title} · ${t.fairBadge}`:
    runMode==='daily'?`${t.modes.daily.title} ${shift.seedDate} · ${t.fairBadge}`:t.modes.endless.title;
  notice(startMsg,1.9);
  setFeedback(startMsg,'');

  runCountdown([
    {text:'3',ms:300},{text:'2',ms:300},{text:'1',ms:300},{text:t.ui.go,ms:260,final:true}
  ],()=>audio.setMusic({playing:true,fever:false,slow:false,urgent:false}));
}

function showMistakeCoach(kind,item){
  if(mistakeShownThisShift || store.data.mistakeTaught[kind] || shift.mode==='tutorial')return false;
  mistakeShownThisShift=true;
  store.data.mistakeTaught[kind]=true;
  store.save();
  state='mistake';
  audio.setMusic({playing:false});
  const t=L();
  const vis=$('#mistakeVisual'), p=$('#mistakeText');
  if(kind==='WRONG' && item){
    vis.innerHTML=`${dirMarkSVG(item.type)} <span>➔</span> <b style="font-size:1.3em">${TYPES[item.type].arrow} ${t.types[item.type]}</b>`;
    txt(p,t.mistakeHelp.wrong.replace('{icon}',t.typeIcons[item.type]).replace('{type}',t.types[item.type]).replace('{arrow}',TYPES[item.type].arrow));
  }else if(kind==='MISSED'){
    vis.innerHTML=`<span>📦 ⬇ ❌</span>`;
    txt(p,t.mistakeHelp.missed);
  }else{
    vis.innerHTML=`<span>⏳ ➔ 🟨</span>`;
    txt(p,t.mistakeHelp.earlyWrong);
  }
  mistakeModal.showModal();
  $('#mistakeOk').focus({preventScroll:true});
  return true;
}
function closeMistakeCoach(){
  if(state!=='mistake')return;
  mistakeModal.close();document.activeElement?.blur();
  render();
  runCountdown([{text:L().ui.resuming,ms:560,final:true}],()=>audio.setMusic({playing:true}));
}
$('#mistakeOk').onclick=closeMistakeCoach;
mistakeModal.addEventListener('cancel',e=>{e.preventDefault();closeMistakeCoach()});

function readMail(memo){
  state='mail';
  audio.setMusic({playing:false});
  const m=L().memos[memo.key]||memo;
  txt($('#mailSubject'),m.subject||memo.subject);
  txt($('#mailBody'),m.text||memo.text);
  const btns=all('#mail [data-answer]');
  txt(btns[0].querySelector('span'),m.a0||memo.answers[0].label);
  txt(btns[0].querySelector('small'),m.h0||memo.answers[0].hint);
  txt(btns[1].querySelector('span'),m.a1||memo.answers[1].label);
  txt(btns[1].querySelector('small'),m.h1||memo.answers[1].hint);
  inbox.dataset.memo=memo.key;
  inbox.showModal();
  inbox.querySelector('h2').tabIndex=-1;
  inbox.querySelector('h2').focus({preventScroll:true});
  audio.mail();
}
function answerMail(index){
  if(state!=='mail')return;
  const key=shift.mail?.key;
  const option=shift.reply(index);
  inbox.close();document.activeElement?.blur();
  if(option){
    const m=L().memos[key];
    const line=index===0?(m?.l0||option.line):(m?.l1||option.line);
    if(option.dir)notice(L().types[option.dir]+' '+TYPES[option.dir].arrow,1.6);
    else if(option.bonus)flash('+'+option.bonus,'perfect');
    else if(option.instantShield)flash(L().ui.shielded,'good');
    say(option.dir?(store.data.lang==='zh'?'包在我身上！':'On it!'):line);
    audio.chime([587,784]);
  }else say(store.data.lang==='zh'?'已读不回。':'Left on read.');
  render();
  runCountdown([{text:L().ui.resuming,ms:560,final:true}],()=>audio.setMusic({playing:true}));
}
for(const btn of all('#mail [data-answer]'))btn.onclick=()=>answerMail(Number(btn.dataset.answer));
$('#skipMail').onclick=()=>answerMail();
inbox.addEventListener('cancel',e=>{e.preventDefault();answerMail()});

function openDraft(draftData){
  state='draft';
  audio.setMusic({playing:false});
  const t=L(), zh=store.data.lang==='zh';
  txt($('#draftWave'),zh?`第 ${draftData.wave} 波`:`${t.ui.wave} ${draftData.wave}`);
  txt($('#draftSub'),zh?`${t.ui.draftSub} ${draftData.wave} 波货车`:`${t.ui.draftSub} ${draftData.wave}`);
  $('#draftCards').innerHTML=draftData.options.map((c,i)=>{
    const [name,desc]=t.cards[c.id]||[c.id,''];
    return `<button class="draftCard" data-card="${i}">
      <kbd>${i+1}</kbd><span class="dIcon">${c.icon}</span><strong>${name}</strong><small>${desc}</small>
    </button>`;
  }).join('');
  for(const btn of all('.draftCard'))btn.onclick=()=>chooseCard(Number(btn.dataset.card));
  draftModal.showModal();
  audio.chime([523,659,784,1046]);
}
function chooseCard(index){
  if(state!=='draft')return;
  const card=shift.pickCard(index);
  draftModal.close();document.activeElement?.blur();
  audio.cardPick();
  if(card){
    const name=L().cards[card.id]?.[0]||card.id;
    flash(card.icon+' '+name,'perfect');
    if(shift.cards.length>=3)awardBadge('deckBuilder');
  }
  render();
  runCountdown([{text:L().ui.resuming,ms:580,final:true}],()=>audio.setMusic({playing:true}));
}
draftModal.addEventListener('cancel',e=>{e.preventDefault();chooseCard(0)});

function pause(refresh=false){
  if(!refresh && state!=='playing')return;
  state='pause';
  audio.setMusic({playing:false});
  const t=L(), d=store.data;
  const html=`<p>${shift.mode==='tutorial'?t.tutorial.badge:t.modes[mode].title} · ${shift.sorted} ${t.ui.stats.sorted} · ${shift.score} pts</p>
    <div class="sliderRow"><span>🎵 ${t.bgmVol}</span><input id="bgmRange" type="range" min="0" max="100" value="${Math.round(d.bgmVol*100)}"></div>
    <div class="sliderRow"><span>🔊 ${t.sfxVol}</span><input id="sfxRange" type="range" min="0" max="100" value="${Math.round(d.sfxVol*100)}"></div>
    <div class="sliderRow"><span>🎮 ${t.inputMode}</span>
      <div class="segRow">${['auto','keyboard','touch'].map(im=>`<button data-pim="${im}" class="${d.inputMode===im?'active':''}">${t.inputModes[im]}</button>`).join('')}</div>
    </div>`;
  dialog(t.onBreak,html,[
    [t.resume,resume,'primary'],
    [[d.mute?t.soundOn:t.soundOff,()=>{toggleMute();pause(true)},'minor'],[t.language+': '+(d.lang==='zh'?'中文':'EN'),toggleLang,'minor']],
    [[t.restart,()=>start(shift.mode),'minor'],[t.mainMenu,home,'minor']]
  ]);
  $('#bgmRange').oninput=e=>{d.bgmVol=Number(e.target.value)/100;store.save();audio.syncGain()};
  $('#sfxRange').oninput=e=>{d.sfxVol=Number(e.target.value)/100;store.save();audio.syncGain()};
  $('#sfxRange').onchange=()=>audio.chime([659,880]);
  for(const b of all('[data-pim]'))b.onclick=()=>{d.inputMode=b.dataset.pim;store.save();applyInputMode();pause(true)};
}
function resume(){
  if(state!=='pause')return;
  panel.close();document.activeElement?.blur();
  audio.ensure();
  runCountdown([{text:L().ui.resuming,ms:520,final:true}],()=>audio.setMusic({playing:true}));
}

function gradeRank(g){return {S:4,A:3,B:2,C:1}[g]||0}

// Emotional Clock-Out celebration before Pay Slip!
function startClockOut(endData){
  state='clockout';
  pendingEndData=endData;
  clockOutStart=performance.now();
  audio.setMusic({playing:false});
  audio.clockOut();
  $('#lastTruckBar').hidden=true;
  $('#boss').hidden=true;
  $('#clockOutOverlay').hidden=false;
  stars(26,34,12);stars(50,42,10);
  if(reduced.matches){
    setTimeout(()=>settle(endData),420);
  }
}

function settle({key,won}){
  clearCountdown();
  $('#clockOutOverlay').hidden=true;
  state='over';
  audio.setMusic({playing:false});
  const t=L(), g=shift, d=store.data, zh=d.lang==='zh';

  // Stage E: Orientation completion slip
  if(g.mode==='tutorial'){
    d.onboarded=true;
    let bonus=0;
    if(!d.onboardingRewarded){
      d.onboardingRewarded=true;
      bonus=60;d.coins+=bonus;
    }
    store.save();
    const html=`
      <div class="slipHero"><div><p style="margin:0">${t.tutorial.doneCap}</p></div><div class="stampBadge A">OK</div></div>
      ${bonus?`<div class="kpiCard pay" style="margin:.5em 0"><small>${t.tutorial.bonusLabel}</small><b>+${bonus} 🐟</b></div>`:''}
      <div class="nextTargetBox"><strong>${t.ui.nextTargetLabel}:</strong> ${t.days.mon.nextGoal}</div>`;
    dialog(t.tutorial.doneTitle,html,[
      [t.startMon,()=>{mode='story';d.selectedDay=1;store.save();start('story')},'primary'],
      [t.mainMenu,home,'minor']
    ]);
    audio.gradeStamp('A');
    return;
  }

  const grade=calcGrade(g);
  const isFirstClear=g.mode==='story' && won && !d.dayCleared[g.day];
  const pay=calcPayroll(g,grade,g.perks,isFirstClear);
  d.coins+=pay.total;

  const record=g.score>prevBestBeforeRun;
  if(record)setHighScore(mode,g.score);

  let canAdvance=false;
  if(mode==='story' && won){
    d.dayCleared[g.day]=true;
    if(gradeRank(grade)>gradeRank(d.dayGrades[g.day]))d.dayGrades[g.day]=grade;
    if(g.day<5 && d.unlockedDay<=g.day)d.unlockedDay=g.day+1;
    if(g.day<5)canAdvance=true;
    awardBadge('clockedOut');
    if(g.day===5)awardBadge('weekendHero');
  }
  if(mode==='sprint' && g.perfect===30)awardBadge('purrfect30');
  if(mode==='daily' && won){
    const today=todayKey();
    if(d.lastDaily!==today){d.dailyStreak=(d.dailyStreak||0)+1;d.lastDaily=today}
  }
  if(g.record>=30)awardBadge('smoothOp');
  if((d.totalCats||0)>=10)awardBadge('catWhisperer');
  store.save();

  const [rawTitle,rawCap]=t.ui.endings[key]||t.ui.endings.onTime;
  const caption=rawCap.replace('{t}',Math.floor(g.time)).replace('{w}',g.wave).replace('{p}',g.perfect).replace('{s}',g.sorted);
  const {tip:coachTip,goal:nextGoal}=analyzeShift(g,prevBestBeforeRun,d.lang);

  // Occasional rescued cat welcome greeting at clock-out!
  let catWelcomeHtml='';
  if(won && d.catsFound.length){
    const cid=d.catsFound[Math.floor(Math.random()*d.catsFound.length)];
    const cname=t.cats[cid]?.[0]||cid;
    catWelcomeHtml=`<div class="catWelcome"><svg viewBox="-36 -32 72 66">${catMarkSVG(cid)}</svg><span>${t.ui.catGreet.replace('{cat}',cname)}</span></div>`;
  }

  // Mode-tailored context chips
  const chips=[];
  if(g.rules.fair)chips.push(`<span class="metaChip fair">${t.fairBadge}</span>`);
  if(mode==='story')chips.push(`<span class="metaChip">${t.days[DAYS[g.day-1].key].name}</span>`);
  if(mode==='daily')chips.push(`<span class="metaChip">📅 ${g.seedDate}</span>`);
  if(mode==='endless')chips.push(`<span class="metaChip">🚚 ${zh?`第 ${g.wave} 波`:`${t.ui.wave} ${g.wave}`}</span>`);
  if(!g.rules.fair && g.perks.length){
    chips.push(`<span class="metaChip">${t.ui.activePerksLabel}: ${g.perks.map(id=>t.perks[id]?.[0]||id).join(' / ')}</span>`);
  }
  if(mode==='endless' && g.cards.length){
    chips.push(`<span class="metaChip">${t.ui.draftCardsLabel}: ${g.cards.map(id=>t.cards[id]?.[0]||id).join(' · ')}</span>`);
  }

  const scoreDiff=prevBestBeforeRun>0?(g.score>=prevBestBeforeRun?`★ +${g.score-prevBestBeforeRun}`:`${g.score-prevBestBeforeRun}`):'';
  const st=t.ui.stats;
  const statRows=[
    [st.time,Math.ceil(g.time)+'s'],
    [st.sorted,g.sorted],
    [st.perfect,g.perfect],
    [st.early,g.earlyHits],
    [st.combo,g.record],
    [st.cats,g.cats],
    [st.errors,g.errors],
    [st.best,highScore(mode)]
  ];
  if(g.jobs)statRows.splice(6,0,[st.jobs,g.jobs]);

  const payRows=[
    [t.ui.payBase,`+${pay.base} 🐟`],
    [t.ui.paySort,`+${pay.sorting} 🐟`],
    [t.ui.payBonus,`+${pay.bonus} 🐟`],
    ...(pay.firstClear?[[t.ui.payFirst,`+${pay.firstClear} 🐟`]]:[])
  ];

  // 3-Tier Pay Slip: Tier 1 Emotion -> Tier 2 Top 3 KPIs -> Tier 3 Single Coach Tip + Next Goal -> Collapsible Details
  const slipHtml=`
    ${catWelcomeHtml}
    <div class="slipHero">
      <div><p style="margin:0">${caption}</p></div>
      <div class="stampBadge ${grade}">${grade}</div>
    </div>
    <div class="modeMetaRow">${chips.join('')}</div>
    <div class="slipTop3">
      <div class="kpiCard"><small>${won?'✓':'✕'}</small><b>${won?t.ui.shiftStatusDone:t.ui.shiftStatusFail}</b></div>
      <div class="kpiCard"><small>${scoreDiff||(record?'★ PB!':t.best+' '+highScore(mode))}</small><b>${g.score} pts</b></div>
      <div class="kpiCard pay"><small>🐟 ${t.ui.payTitle}</small><b>+${pay.total} 🐟</b></div>
    </div>
    <div class="coachCard"><span class="coachTag">💡 ${t.ui.tipLabel}</span><p>${coachTip}</p></div>
    <div class="nextTargetBox"><strong>🎯 ${t.ui.nextTargetLabel}:</strong> ${nextGoal}</div>
    <details class="slipDetails">
      <summary>${t.ui.detailsToggle}</summary>
      ${payRows.map(([a,b])=>`<div class="line">${a}<b>${b}</b></div>`).join('')}
      ${statRows.map(([a,b])=>`<div class="line">${a}<b>${b}</b></div>`).join('')}
    </details>`;

  const actions=[];
  if(canAdvance){
    const nextShort=t.days[DAYS[g.day].key].short;
    actions.push([t.nextDay.replace('{day}',nextShort),()=>{d.selectedDay=g.day+1;store.save();start('story')},'primary']);
  }
  actions.push([t.playAgain,()=>start(mode),canAdvance?'minor':'primary']);
  actions.push([
    [t.share,e=>{
      const text=formatShareSlip(g,grade,d.lang);
      navigator.clipboard?.writeText(text).catch(()=>{});
      txt(e.target,t.copied);
      audio.chime([659,880]);
    },'minor'],
    [t.clockOut,home,'minor']
  ]);

  dialog(rawTitle,slipHtml,actions);
  audio.gradeStamp(grade);
}

$('#choose').onclick=chooseMode;
$('#skipOnboard').onclick=()=>{store.data.onboarded=true;store.save();updateHomeMeta();chooseMode()};
$('#lockerBtn').onclick=()=>openLocker(0);
$('#start').onclick=()=>start();
$('#guide').onclick=()=>openGuideSettings(0);
$('#pause').onclick=()=>pause();
panel.addEventListener('cancel',e=>{e.preventDefault();if(state==='pause')resume();else home()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')pause()});
window.addEventListener('blur',()=>{if(state==='playing')pause()});

function notice(message,duration=1.6){
  if(!shift)return;
  noticeUntil=shift.time+duration;tip=message;
  txt($('#notice'),message);$('#notice').hidden=false;
}
function say(line,seconds=1.4){
  if(!shift)return;
  talkUntil=shift.time+seconds;
  txt($('#talk'),line);$('#talk').hidden=false;
}
function flash(text,kind=''){
  const node=document.createElement('div');
  node.className='word'+(kind?' '+kind:'');
  node.textContent=text;
  $('#effects').append(node);
  node.onanimationend=()=>node.remove();
  if(reduced.matches){node.style.setProperty('animation','none','important');node.style.transform='translate(-50%,0)';setTimeout(()=>node.remove(),480)}
}
function pulse(el,frames=[{scale:1},{scale:1.15},{scale:1}],ms=200){
  if(!reduced.matches&&el)el.animate(frames,{duration:ms,easing:'ease-out'});
}
function stars(x,y,n=7){
  if(reduced.matches)return;
  for(let i=0;i<n;i++){
    const star=document.createElement('i');star.className='spark';star.textContent=i%2?'✦':'★';
    star.style.left=x+'%';star.style.top=y+'%';$('#effects').append(star);
    const a=i*Math.PI*2/n;
    star.animate([{transform:'scale(.4)'},{transform:'translate('+Math.cos(a)*9+'cqw,'+Math.sin(a)*7+'cqw) rotate(115deg)',opacity:0}],{duration:430}).onfinish=()=>star.remove();
  }
}
const destinations={left:[15,57],right:[85,57],up:[50,14],down:[50,89]};
function pawStormFX(){
  if(reduced.matches)return;
  for(const side of [-1,1]){
    const arm=document.createElement('div');
    arm.className='storm';
    arm.innerHTML='<svg viewBox="0 0 220 330"><path d="M35 330V151C-16 127 7 45 46 63C37 15 78 5 97 37C109 4 170 21 159 62C214 29 234 130 176 151V330" stroke="#4f2413" fill="#ffa83d" stroke-width="7"/><path d="M38 151C-14 124 6 45 48 68C39 17 77 11 98 44C116 5 166 30 155 70C212 32 227 130 173 151V187L131 174 100 191 82 172 38 185Z" fill="#fff3cc"/><path fill="#d55b1a" d="M38 218L119 237 38 249ZM173 256L92 273 173 293Z"/><use href="#paw" x="50" y="42" width="114" height="114" color="#ff8471"/></svg>';
    $('#effects').append(arm);
    const pose=(x,y,r)=>({transform:'translate('+side*x+'cqw,'+y+'cqw) rotate('+side*r+'deg)'});
    arm.animate([pose(34,24,30),pose(12,-9,4),pose(5,-15,-18),pose(10,26,20)],{duration:720,easing:'ease-out'}).onfinish=()=>arm.remove();
  }
}
function send(item,success){
  const node=boxes.get(item.id);if(!node)return;
  boxes.delete(item.id);
  if(reduced.matches){node.remove();return}
  const [x,y]=success?destinations[item.type]:[50,86];
  const top=parseFloat(node.style.top)||65;
  node.style.zIndex=900;
  node.animate([
    {left:'50%',top:top+'%',transform:'translate(-50%,-50%)'},
    {left:((50+x)/2)+'%',top:((top+y)/2-(success?10:0))+'%',transform:'translate(-50%,-50%) rotate('+(x<50?-12:12)+'deg) scale(.84)',offset:.5},
    {left:x+'%',top:y+'%',transform:'translate(-50%,-50%) scale(.12)',opacity:.25}
  ],{duration:success?250:185,easing:'ease-in'}).onfinish=()=>node.remove();
}
function shake(){
  board.classList.remove('shake');void board.offsetHeight;board.classList.add('shake');
}
board.addEventListener('animationend',e=>{if(e.target===board)board.classList.remove('shake')});

function drawSeal(boss){
  const t=L().ui;
  $('#seal').innerHTML=boss.won?`<strong>${store.data.lang==='zh'?'拒签！':'DENIED!'}</strong>`:boss.sequence.map((k,i)=>
   '<b class="'+(i<boss.index?'passed':i===boss.index?'next':'')+'">'+TYPES[k].arrow+'</b>').join('');
  txt($('#boss h2'),boss.won?t.weekendQ:t.oneLast);
  txt($('#boss p'),boss.won?t.parcelOpened:t.followArrows);
}

function report(name,data){
  if(['hit','wrong','skill','step','misstep','bonus','crack'].includes(name))
    crew.cue(name==='hit'&&data.perfect?'perfect':name,shift.time);
  const t=L(), zh=store.data.lang==='zh';
  switch(name){
    case 'memo':readMail(data);break;
    case 'draft':openDraft(data);break;
    case 'protected':
      send(data,false);say(zh?'盾挡住了！':'Saved!');flash(t.ui.shielded,'good');setFeedback(t.ui.shielded,'good');audio.shield();break;
    case 'jobEnd':notice(data);setFeedback(data,'good');break;
    case 'tutPrompt':{
      const txtMsg=t.tutorial[data];
      if(txtMsg){notice(txtMsg,3.2);setFeedback(txtMsg,'',t.tutorial.badge)}
      break;
    }
    case 'tutWrong':{
      const msg=data.item.type==='right'?t.tutorial.stageC1:t.tutorial.stageAWrong;
      notice(msg,2.2);setFeedback(msg,'early',t.tutorial.badge);
      audio.chime([260],0.04,'triangle');
      break;
    }
    case 'tutRetry':
      send(data,false);
      notice(t.tutorial.stageRetry,2.0);setFeedback(t.tutorial.stageRetry,'early',t.tutorial.badge);
      break;
    case 'spawn':{
      const node=drawBox(data,store.data.lang);
      boxes.set(data.id,node);$('#parcels').prepend(node);
      if(data.mod==='group'){
        for(const offset of [-1,1]){
          const copy=node.querySelector('svg:not(.bundle)').cloneNode(true);
          copy.querySelector('defs')?.remove();
          copy.classList.add('bundle');
          copy.style.transform='translate('+offset*29+'%,-16%) rotate('+offset*12+'deg) scale(.79)';
          node.prepend(copy);
        }
        maybeHint('group');
      }else if(data.mod==='cat')maybeHint('cat');
      else if(data.mod==='heavy')maybeHint('heavy');
      else if(data.mod==='express')maybeHint('express');
      else if(data.mod==='flip')maybeHint('flip');
      else if(data.type==='down')maybeHint('down');
      else if(data.type==='up')maybeHint('up');
      break;
    }
    case 'overtake':{
      const el=boxes.get(data.id);
      if(el)el.classList.add('overtaking');
      notice(t.ui.overtake,1.25);
      setFeedback(t.ui.overtake,'early');
      audio.overtake();
      break;
    }
    case 'lastTruck':
      $('#lastTruckBar').hidden=false;
      txt($('#lastTruckText'),t.ui.lastTruck);
      setFeedback(t.ui.lastTruck,'perfect',t.ui.remaining.replace('{n}',data.total));
      say(zh?'最后一车！冲呀！':'Last truck! Let’s go!');
      audio.lastTruck();
      break;
    case 'skillReady':maybeHint('skill');break;
    case 'crack':{
      const el=boxes.get(data.id);
      if(el){
        refreshBox(el,data,store.data.lang);
        el.classList.remove('cracked');void el.offsetHeight;el.classList.add('cracked');
      }
      flash(t.ui.crack,'good');setFeedback(t.ui.crack,'good');
      audio.crack();stars(50,62,5);
      break;
    }
    case 'flip':{
      const el=boxes.get(data.id);
      if(el){refreshBox(el,data,store.data.lang);el.classList.add('flipped')}
      flash(t.ui.flip,'early');audio.flip();
      break;
    }
    case 'earlyWrong':{
      const coached=showMistakeCoach('EARLY_WRONG',data.item);
      if(!coached){
        notice(t.ui.waitGold,0.85);
        setFeedback(t.ui.waitGold,'early');
        audio.chime([260],0.04,'triangle');
      }
      break;
    }
    case 'tooEarly':
      if(shift.time<10)setFeedback(t.ui.waitGold,'');
      break;
    case 'phase':{
      if(mode==='story'&&data===1)maybeHint('down');
      if(mode==='story'&&data===2)maybeHint('up');
      if(mode==='endless'&&data===3)notice(zh?'新货车到达！开始加速':'Next load! Picking up speed',1.6);
      audio.chime([523,659,784]);break;
    }
    case 'warn':notice((zh?'即将触发：':'Up next: ')+(t.events[data]?.[0]||EVENTS[data][0]),1.3);break;
    case 'event':{
      const lines=zh?{nap:'终于能喘口气！',check:'快假装很忙！',rush:'怎么全是猫粮？！',gold:'亮闪闪！',fish:'加餐时间！',boost:'火力全开！'}:
        {nap:'My turn next!',check:'Act busy!',rush:'More kibble?!',gold:'Shiny!',fish:'Tuna time!',boost:'Power up!'};
      say(lines[data]||'');audio.chime([392,587,784]);break;
    }
    case 'bonus':{
      const msg=data.type==='check'?(zh?`查岗通过！+${data.amount}`:`Inspection passed! +${data.amount}`):
        data.type==='fishHeal'?(zh?'加餐回血！+1 心':'Snack time! +1 heart'):
        (zh?`三连加餐！+${data.amount}`:`Three fish! +${data.amount}`);
      notice(msg);setFeedback(msg,'perfect');audio.chime([660,880,990]);break;
    }
    case 'hit':{
      const {item,gain,perfect,early,extra,count}=data;
      if(item.mod==='cat' && item.catBreed){
        const where=mode==='story'?t.days[DAYS[shift.day-1].key].short:t.modes[mode].title;
        const isNew=store.recordCat(item.catBreed,where);
        if(isNew){
          const cname=t.cats[item.catBreed]?.[0]||item.catBreed;
          showToast(`🐱 ${zh?'解锁图鉴':'Cat-alog'}: ${cname}!`);
        }
        if(store.data.totalCats>=10)awardBadge('catWhisperer');
      }
      if(item.order){
        const m=t.memos[item.order.key];
        say(item.order.line||m?.l0||'Done!');
      }else if(count===3)say(zh?'三连暴击！':'Triple stamp!');
      else if(item.mod==='cat')say(zh?'抓到你啦！':'Got you!');
      else if(shift.combo===15)say(t.ui.fever);
      else if(shift.combo%10===0)say(zh?'手速起飞！':'Hot paws!');

      send(item,true);
      const extraLabel={
        EARLY:t.ui.early,SAVED:zh?'救出小猫！':'SAVED!',SMASH:t.ui.smash,
        FULLHP:zh?'满血加分':'FULL HP',HEAL:zh?'回复 +1心':'+1 HEART',
        TRIPLE:zh?'三连全清！':'TRIPLE!',GOLD:zh?'黄金完美！':'GOLD!',POWER:zh?'满能加分':'POWER!'
      }[extra]||extra;

      const label=extraLabel||(perfect?t.ui.perfect:early?t.ui.early:t.ui.good);
      const kind=perfect?'perfect':early?'early':'good';
      flash(`${label} +${gain}`,kind);
      setFeedback(early?t.ui.earlyHint:`${label} +${gain}`,kind,shift.combo>=2?`${shift.combo} COMBO`:'');
      stars(...destinations[item.type],perfect?10:4);
      audio.stamp(shift.combo,perfect,early);
      if(perfect && !reduced.matches){
        hitstopUntil=performance.now()+26;
        board.classList.add('hitstop');
      }
      if(shift.combo>=30)awardBadge('smoothOp');
      pulse($('#score'));pulse($('#combo'));break;
    }
    case 'wrong':{
      const isMiss=data.why==='MISSED';
      say(shift.lives===1?(zh?'最后一颗心！':'Last heart!'):(zh?'哎呀！':'Oops!'));
      send(data.item,false);shake();
      const reason=isMiss?t.ui.missed:`${t.ui.wrongDir} ${t.typeIcons[data.item.type]} ${TYPES[data.item.type].arrow}`;
      flash(reason,'bad');
      setFeedback(reason,'bad');
      audio.wrong();
      if(shift.lives>0)showMistakeCoach(isMiss?'MISSED':'WRONG',data.item);
      break;
    }
    case 'skill':{
      const where=mode==='story'?t.days[DAYS[shift.day-1].key].short:t.modes[mode].title;
      for(const item of data.items){
        if(item.mod==='cat'&&item.catBreed)store.recordCat(item.catBreed,where);
        send(item,true);
      }
      pawStormFX();stars(50,60,15);flash(`${t.ui.pawStorm}! +${data.gain}`,'perfect');
      setFeedback(`${t.ui.pawStorm}! +${data.gain}`,'perfect');
      audio.pawStorm();break;
    }
    case 'bossWarn':
      $('#lastTruckBar').hidden=true;
      notice(t.ui.bossIncoming,2.0);setFeedback(t.ui.bossIncoming,'bad');
      audio.chime([330,392,494],0.06,'triangle');break;
    case 'boss':
      $('#effects').replaceChildren();$('#boss').hidden=false;$('#notice').hidden=true;
      drawSeal(data);audio.chime([262,330,392,523]);break;
    case 'misstep':shake();audio.chime([160],0.1,'triangle');break;
    case 'step':
      drawSeal(data);audio.chime(data.won?[659,784,1046]:[392+data.index*110]);stars(50,35);break;
    case 'end':
      if(data.won && shift.mode!=='endless')startClockOut(data);
      else settle(data);
      break;
  }
}

function sortParcel(dir){
  if(state!=='playing')return;
  for(const btn of controls[dir]){
    btn.classList.add('press');setTimeout(()=>btn.classList.remove('press'),140);
  }
  shift.sort(dir);render();
}
function skill(){
  if(state!=='playing'||!shift.canSkill)return;
  const zh=store.data.lang==='zh';
  if(shift.mission||shift.queue.some(item=>item.order))notice(zh?'老板专单必须亲手分拣！':'By paw only! Finish the job first.',1);
  else if(shift.energy!==100)notice(zh?`充能 ${shift.energy}% · 完美命中充能更快`:`Charge ${shift.energy}% • Perfect charges faster`,1.1);
  else if(!shift.queue.length)notice(zh?'等包裹上带再放！':'Wait for a parcel first',0.85);
  else shift.useSkill();
  render();
}
$('#skill').onclick=$('#mobileSkill').onclick=skill;

function tease(who){
  if(state!=='playing'||shift.boss||shift.mode==='tutorial')return;
  const t=L(), zh=store.data.lang==='zh';
  crew.cue(who,shift.time);
  if(who==='pet'){
    const boosted=shift.petBonus();
    say(boosted?(zh?'士气大涨！+5%':'Purr power! +5%'):(zh?'呼噜呼噜～':'Prrrrr!'));
    if(boosted){flash(t.ui.petBoost,'good');setFeedback(t.ui.petBoost,'good')}
    audio.purr();
    if(shift.petCount>=5)awardBadge('headPat');
  }else{
    const slowedCheck=shift.pokeBonus();
    say(slowedCheck?(zh?'老板走神了！+1.5秒':'Distracted! +1.5s'):(zh?'快装作很忙！':'He saw that!'));
    if(slowedCheck){flash(t.ui.pokeBoost,'good');setFeedback(t.ui.pokeBoost,'good')}
    audio.poke();
    if(shift.pokeCount>=5)awardBadge('hrViolation');
  }
}
$('#pet').onclick=()=>tease('pet');
$('#prod').onclick=()=>tease('prod');

const bindings={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'up',KeyA:'left',KeyD:'right',KeyS:'down',KeyW:'up'};
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  const key=e.code;
  if(state==='mistake'){
    if(['Space','Enter','Escape'].includes(key)){e.preventDefault();if(!e.repeat)closeMistakeCoach()}
    return;
  }
  if(state==='mail'){
    if(['Digit1','Digit2','Numpad1','Numpad2'].includes(key)){
      e.preventDefault();if(!e.repeat)answerMail(Number(key.slice(-1))-1);
    }else if(bindings[key]||key==='Space')e.preventDefault();
    return;
  }
  if(state==='draft'){
    if(['Digit1','Digit2','Digit3','Numpad1','Numpad2','Numpad3'].includes(key)){
      e.preventDefault();if(!e.repeat)chooseCard(Number(key.slice(-1))-1);
    }else if(bindings[key]||key==='Space')e.preventDefault();
    return;
  }
  if(state==='playing'&&(bindings[key]||['KeyP','Escape','Space'].includes(key))){
    e.preventDefault();if(e.repeat)return; // Strict anti-hold-repeat!
    if(key==='KeyP'||key==='Escape')pause();
    else if(key==='Space')skill();
    else sortParcel(bindings[key]);
  }else if(!e.repeat&&state==='pause'&&key==='KeyP'){e.preventDefault();resume()}
  else if(!e.repeat&&state==='home'&&['Space','Enter'].includes(key)&&document.activeElement===document.body){e.preventDefault();start()}
});

const timerEl=$('#timer b'), scoreEl=$('#score'), msg=$('#event'), paceEl=$('#pace');

function render(){
  const g=shift;if(!g)return;
  const t=L(), zh=store.data.lang==='zh';
  crew.render(g,reduced.matches);

  if(renderedMaxLives!==g.maxLives){
    renderedMaxLives=g.maxLives;
    $('#lives').innerHTML='<svg><use href="#life"/></svg>'.repeat(g.maxLives);
  }
  all('#lives svg').forEach((el,i)=>el.classList.toggle('lost',g.lives<=i));

  $('#petHint').hidden=!g.canPet;

  const chasing=g.mission?.task==='cover'||g.mission?.task==='vip';
  $('#laserDot').hidden=!chasing;
  if(chasing&&!reduced.matches){
    $('#laserDot').style.left=72+6*Math.sin(7*g.time)+'%';
    $('#laserDot').style.top=17+5*Math.sin(9*g.time)+'%';
  }
  const packed=g.mail?.key==='boxed'||g.delivery?.key==='boxed'||g.queue.some(i=>i.order?.key==='boxed');
  board.classList.toggle('bossAway',!!packed);
  $('#prod').disabled=!!packed;

  const timed=Number.isFinite(g.rules.limit) && g.mode!=='story';
  const storyDisplayLimit=g.dayCfg?g.dayCfg.limit:90;
  const seconds=g.mode==='tutorial'?Math.floor(g.time):
    g.mode==='story'?Math.max(0,Math.ceil(storyDisplayLimit-g.time)):
    timed?Math.max(0,Math.ceil(g.rules.limit-g.time)):Math.floor(g.time);
  $('#talk').hidden=g.time>=talkUntil||!!g.boss;
  $('#tracks').style.setProperty('--offset',g.travel%1);
  $('#tracks').hidden=!!g.boss||state==='clockout';
  if(seconds!==tickSecond && state==='playing'){
    tickSecond=seconds;
    if((timed||g.mode==='story') && seconds>0 && seconds<=10 && !g.boss?.won && !g.lastTruck)audio.chime([seconds>5?560:760],0.028,'triangle');
  }
  txt(timerEl,pad2(Math.floor(seconds/60))+':'+pad2(seconds%60));
  const urgent=(timed && seconds<=10) || !!g.lastTruck;
  $('#timer').classList.toggle('urgent',urgent);
  txt(scoreEl,String(g.score).padStart(5,'0'));

  // Mode / PB Pace / Last Truck Context Pill
  if(g.mode==='tutorial'){
    paceEl.hidden=false;paceEl.className='tag';
    txt(paceEl,`${g.tutIndex}/${TUTORIAL_STEPS.length}`);
  }else if(g.lastTruck){
    paceEl.hidden=false;paceEl.className='behind';
    txt(paceEl,t.ui.remaining.replace('{n}',g.lastTruckRemaining));
    $('#lastTruckBar').hidden=false;
    txt($('#lastTruckCount'),t.ui.remaining.replace('{n}',g.lastTruckRemaining));
  }else if(mode==='sprint' && prevBestBeforeRun>0){
    const expected=Math.round(prevBestBeforeRun*(g.time/30));
    const diff=g.score-expected;
    paceEl.hidden=false;paceEl.className=diff>=0?'ahead':'behind';
    txt(paceEl,(diff>=0?t.ui.pbAhead:t.ui.pbBehind)+diff);
  }else if(mode==='story'){
    paceEl.hidden=false;paceEl.className='tag';
    txt(paceEl,t.days[DAYS[g.day-1].key].short);
  }else if(mode==='endless'){
    paceEl.hidden=false;paceEl.className='tag';
    txt(paceEl,zh?`第${g.wave}波`:`${t.ui.wave} ${g.wave}`);
  }else if(mode==='daily'){
    paceEl.hidden=false;paceEl.className='fair';
    txt(paceEl,`${g.sorted}/40`);
  }else paceEl.hidden=true;

  $('#sunset').style.opacity=g.lastTruck?0.58:Math.max(0,(g.time-38)/65);
  board.classList.toggle('fever',g.fever && !g.boss);
  $('#feverTag').hidden=!g.fever;

  if(state==='playing')audio.setMusic({playing:true,fever:g.fever,slow:g.slow||g.mode==='tutorial',urgent});

  const f=g.front;
  for(const item of g.queue){
    const el=boxes.get(item.id), age=item.age;
    if(!el)continue;
    el.style.top=(18+22.5*age)+'%';
    el.style.width=(9.3+age*4.05)+'%';
    el.style.opacity=Math.min(age*6,1);
    el.style.zIndex=2+Math.round(age*100);
    el.classList.toggle('frontTarget',item===f);
    el.classList.toggle('active',item===f&&g.onGold);
  }
  board.classList.toggle('ready',g.canSort||g.canEarly);
  board.classList.toggle('gold',g.onGold);

  // Highlight bins during orientation Stages A/B1/C1 (NOT Stage B2 independent test!), cats, or boss mail
  const tutHighlight=g.mode==='tutorial' && f && ['A','B1','C1'].includes(f.tutStage);
  const teach=tutHighlight || (g.mode!=='tutorial' && f && (f.mod==='cat'||f.order));
  const shownDir=f?(f.mod==='flip'&&!f.flipped?null:f.type):null;
  for(const dir of directions){
    const lit=!!((g.canSort||g.canEarly||tutHighlight)&&teach&&shownDir===dir);
    for(const btn of controls[dir])btn.classList.toggle('hint',lit);
  }
  $('#combo').hidden=g.combo<2;
  txt($('#combo strong'),g.combo);
  txt($('#combo small'),'× '+g.multiplier);

  $('#skill b').style.width=g.energy+'%';
  $('#mobileSkillFill').style.width=g.energy+'%';
  txt($('#mobileSkill b'),g.energy+'%');
  for(const btn of [$('#skill'),$('#mobileSkill')]){
    btn.classList.toggle('charged',g.energy===100&&g.canSkill);
    btn.disabled=!g.canSkill;
  }
  if(g.time>=noticeUntil)$('#notice').hidden=true;

  $('#shield').hidden=!g.shields;
  txt($('#shield b'),g.shields>1?g.shields:'');

  let eventText='', eventLine='';
  const e=g.event;
  if(e){
    const [eTitle,eHint]=t.events[e.type]||EVENTS[e.type];
    const duration=EVENTS[e.type][2];
    const leftSec=duration?' '+Math.max(1,Math.ceil(e.at+duration-g.time))+'s':'';
    const detail={
      check:`${e.streak}/5 • +100`,
      fish:`${e.catch}/3 • ${g.lives<g.maxLives?'+1 ♥':'+60'}`,
      gold:`Perfect +30 • +${e.earned}`,
      boost:g.energy===100?'MAX • +15':eHint,
      rush:`← ${e.remaining+g.queue.filter(i=>i.mod==='food').length}`
    }[e.type]||eHint;
    eventText=eTitle+leftSec+'<small>'+detail+'</small>';
    eventLine=eTitle+leftSec+' · '+detail;
  }else if(g.slow)eventLine=eventText=zh?'猫爪风暴 · 慢动作':'Paw Storm • Slow motion';

  const delivery=g.queue.find(item=>item.order);
  if(delivery||g.mission){
    const job=g.mission;
    const headline=delivery?(delivery.order.key==='boxed'?(zh?'箱中老板':'Boss in a Box'):(zh?'老板午饭':'Lunch Run')):
      job.task==='cover'?(zh?'代理店长':'Acting Manager'):
      job.task==='vip'?(zh?'VIP 加急':'VIP Rush'):
      job.task==='audit'?(zh?'突击抽检':'Safety Audit'):(zh?'双完美对赌':'Double or Nothing');
    const task=delivery?`${t.types[delivery.type]} ${TYPES[delivery.type].arrow}`:
      job.task==='perfect'?`${job.perfect}/2 Perfect • ${job.left}`:`${job.left} ${zh?'箱剩余':'left'}`;
    eventText=headline+'<small>'+task+'</small>';
    eventLine=headline+' · '+task;
  }
  if(msg.innerHTML!==eventText)msg.innerHTML=eventText;
  msg.hidden=!eventText;
  if(msg.dataset.type!==(e?.type||''))msg.dataset.type=e?.type||'';

  if(g.boss){
    const pct=Math.max(0,((g.boss.startAt+g.boss.duration-g.time)/(g.boss.duration||6))*100);
    $('.meter i').style.width=pct+'%';
  }

  // Keep dedicated feedback bar fresh with gentle guidance when idle
  if(performance.now()>feedbackUntil && state==='playing'){
    const bar=$('#feedbackBar');
    if(g.lastTruck){
      bar.className='perfect';
      txt($('#fbMain'),t.ui.lastTruck);
      txt($('#fbSide'),t.ui.remaining.replace('{n}',g.lastTruckRemaining));
      $('#fbSide').hidden=false;
    }else if(g.boss){
      bar.className='bad';
      txt($('#fbMain'),g.boss.won?t.ui.parcelOpened:g.boss.sequence.slice(g.boss.index).map(k=>TYPES[k].arrow).join(' '));
      $('#fbSide').hidden=true;
    }else if(g.mode==='tutorial' && !$('#notice').hidden){
      bar.className='';
      txt($('#fbMain'),tip);
      txt($('#fbSide'),t.tutorial.badge);
      $('#fbSide').hidden=false;
    }else{
      bar.className='';
      const prompt=f&&(g.canSort||g.canEarly)?
        (f.mod==='flip'&&!f.flipped?'? ? ?':`${t.typeIcons[f.type]} ${t.types[f.type]} ${TYPES[f.type].arrow}`):
        (eventLine||t.ui.waitGold);
      txt($('#fbMain'),prompt);
      if(eventLine && prompt!==eventLine){txt($('#fbSide'),eventLine);$('#fbSide').hidden=false}
      else $('#fbSide').hidden=true;
    }
  }
}

function loop(now){
  if(state==='clockout' && shift){
    const p=Math.min(1,(now-clockOutStart)/1350);
    crew.setClockOut(p);
    crew.render(shift,reduced.matches);
    if(p>=1 && pendingEndData){
      const d=pendingEndData;pendingEndData=null;
      settle(d);
    }
  }else if(state==='playing'){
    if(now<hitstopUntil){last=now;requestAnimationFrame(loop);return}
    board.classList.remove('hitstop');
    let delta=Math.max(0,(now-last)/1000);last=now;
    if(delta>1){pause();requestAnimationFrame(loop);return}
    while(state==='playing'&&delta>0){
      const part=Math.min(1/60,delta);shift.tick(part);delta-=part;
    }
    render();
  }
  requestAnimationFrame(loop);
}

applyLocale();
home();
requestAnimationFrame(loop);
