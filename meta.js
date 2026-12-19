'use strict';
// Kitty Express v2: Campaign pacing, economy, diagnostics, Cat-alog clues, outfit previews, and bilingual i18n.
function hashStr(str){
  let h=2166136261>>>0;
  for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}
  return h>>>0;
}
function mulberry32(seed){
  let a=seed>>>0;
  return ()=>{
    a|=0;a=a+0x6D2B79F5|0;
    let t=Math.imul(a^a>>>15,1|a);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
function todayKey(){
  const d=new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

// 5-Day Workweek: One primary new mechanic per day, fair without perks, clear 3-act pacing + Last Truck finale.
const DAYS=[
  {day:1,key:'mon',limit:58,lastTruckAt:44,lastTruckCount:6,hasBossQte:false,bossLen:0,
    speedMult:0.9,intervalScale:1.12,mailTimes:[],eventTimes:[20],eventPool:['gold','nap'],
    maxDirs:3,unlockAt:[0,16,999,999],allowGroup:false,allowCat:false,allowHeavy:false,allowExpress:false,allowFlip:false,
    guaranteedCatAt:0,firstHeavyAt:0,firstExpressAt:0,firstFlipAt:0,rewardBase:34},
  {day:2,key:'tue',limit:68,lastTruckAt:53,lastTruckCount:7,hasBossQte:false,bossLen:0,
    speedMult:0.95,intervalScale:1.04,mailTimes:[34],eventTimes:[16,38],eventPool:['nap','gold','fish'],
    maxDirs:3,unlockAt:[0,12,999,999],allowGroup:true,allowCat:false,allowHeavy:true,allowExpress:false,allowFlip:false,
    guaranteedCatAt:0,firstHeavyAt:10,firstExpressAt:0,firstFlipAt:0,rewardBase:44},
  {day:3,key:'wed',limit:75,lastTruckAt:59,lastTruckCount:7,hasBossQte:false,bossLen:0,
    speedMult:1.0,intervalScale:1.0,mailTimes:[36],eventTimes:[14,42],eventPool:['gold','check','fish','nap'],
    maxDirs:4,unlockAt:[0,10,22,48],allowGroup:true,allowCat:true,allowHeavy:true,allowExpress:true,allowFlip:false,
    guaranteedCatAt:18,firstHeavyAt:0,firstExpressAt:28,firstFlipAt:0,rewardBase:54},
  {day:4,key:'thu',limit:82,lastTruckAt:66,lastTruckCount:8,hasBossQte:false,bossLen:0,
    speedMult:1.04,intervalScale:0.96,mailTimes:[14,46],eventTimes:[12,30,52],eventPool:['boost','rush','check','gold'],
    maxDirs:4,unlockAt:[0,8,20,44],allowGroup:true,allowCat:true,allowHeavy:true,allowExpress:true,allowFlip:true,
    guaranteedCatAt:24,firstHeavyAt:0,firstExpressAt:0,firstFlipAt:16,rewardBase:66},
  {day:5,key:'fri',limit:90,lastTruckAt:72,lastTruckCount:7,hasBossQte:true,bossAt:84.2,bossLen:5,
    speedMult:1.07,intervalScale:0.94,mailTimes:[10,36,58],eventTimes:[12,28,48,62],eventPool:['check','rush','gold','boost','fish','nap'],
    maxDirs:4,unlockAt:[0,8,18,40],allowGroup:true,allowCat:true,allowHeavy:true,allowExpress:true,allowFlip:true,
    guaranteedCatAt:22,firstHeavyAt:0,firstExpressAt:0,firstFlipAt:0,rewardBase:85}
];

const PERKS=[
  {id:'grip',cost:65,icon:'🐾',kind:'assist'},
  {id:'espresso',cost:80,icon:'☕',kind:'build'},
  {id:'excuse',cost:90,icon:'🛡️',kind:'assist'},
  {id:'overtimePay',cost:110,icon:'💰',kind:'growth'},
  {id:'magnet',cost:85,icon:'🐟',kind:'collect'},
  {id:'steelStamp',cost:100,icon:'🔨',kind:'rule'}
];

const OUTFITS=[
  {id:'classic',cost:0,icon:'🧢'},
  {id:'chef',cost:90,icon:'👨‍🍳'},
  {id:'shades',cost:120,icon:'😎'},
  {id:'crown',cost:180,icon:'👑'}
];

const CATS=[
  {id:'mochi',fur:'#fff5e4',ear:'#ffb199',patch:'#f39c4c',eye:'#351b12'},
  {id:'loaf',fur:'#3e3a42',ear:'#ff9f95',patch:'#fff6e6',eye:'#ffe169'},
  {id:'noodle',fur:'#f5e2c4',ear:'#6c4b3c',patch:'#6c4b3c',eye:'#4cc3f7'},
  {id:'shadow',fur:'#2b2633',ear:'#826270',patch:'#4a4257',eye:'#ffd83d'},
  {id:'wrinkles',fur:'#f5b9a8',ear:'#e28e7b',patch:'#e59d8d',eye:'#3e6b6b'},
  {id:'crumbs',fur:'#ffad42',ear:'#ff8d6b',patch:'#d65c1b',eye:'#351b12'},
  {id:'cloud',fur:'#e9edf2',ear:'#f7b2ba',patch:'#b8c4d4',eye:'#4495d6'},
  {id:'cardboard',fur:'#d6a063',ear:'#a86d37',patch:'#8c5222',eye:'#2c170e'}
];

const BADGES=[
  {id:'clockedOut',reward:35,icon:'⏰'},
  {id:'weekendHero',reward:100,icon:'🎉'},
  {id:'purrfect30',reward:90,icon:'✨'},
  {id:'catWhisperer',reward:70,icon:'🐱'},
  {id:'smoothOp',reward:60,icon:'🔥'},
  {id:'headPat',reward:35,icon:'💛'},
  {id:'hrViolation',reward:35,icon:'💨'},
  {id:'deckBuilder',reward:70,icon:'🃏'}
];

const CARDS=[
  {id:'oiled',tag:'safe',icon:'🛢️'},
  {id:'raise',tag:'score',icon:'📈'},
  {id:'armor',tag:'defense',icon:'🛡️'},
  {id:'catnip',tag:'skill',icon:'🌿'},
  {id:'tuna',tag:'heal',icon:'🍣'},
  {id:'doubleShift',tag:'risk',icon:'⚡'},
  {id:'precision',tag:'skill',icon:'🎯'},
  {id:'heavyDuty',tag:'utility',icon:'🔨'},
  {id:'kibbleMag',tag:'score',icon:'🧲'},
  {id:'distract',tag:'utility',icon:'🔴'},
  {id:'cushion',tag:'defense',icon:'🛋️'},
  {id:'turbo',tag:'risk',icon:'🚀'}
];

const I18N={
  en:{
    title:'Kitty Express: No Overtime!',
    brand:'KITTY EXPRESS',
    best:'Best',
    startOrientation:'Start Orientation',
    continueShift:'Continue · {day}',
    clockIn:'Clock In',
    otherShifts:'Other Shifts',
    skipToShifts:'Skip orientation · All shifts',
    guideSettings:'Guide & Settings',
    locker:'Locker',
    chooseShift:'Choose a Shift',
    mainMenu:'Main Menu',
    playAgain:'Play Again',
    nextDay:'Next Shift · {day} ▶',
    startMon:'Start Monday Shift ▶',
    clockOut:'Clock Out',
    resume:'Resume',
    restart:'Restart',
    share:'Copy Pay Slip',
    copied:'Copied!',
    onBreak:'On Break',
    soundOn:'Sound On',
    soundOff:'Sound Off',
    bgmVol:'Music Volume',
    sfxVol:'SFX Volume',
    language:'Language',
    inputMode:'Controls',
    inputModes:{auto:'Auto',keyboard:'Keyboard',touch:'Touch Pad'},
    largePad:'Large Touch Buttons',
    replayTutorial:'Replay Orientation',
    fairBadge:'Standard Challenge · Perks Off',
    growthBadge:'Growth Mode · Perks Active',
    noPerksEquipped:'No desk perks equipped',
    nextGoalPrefix:'Next goal: ',
    modes:{
      story:{title:'Workweek',tag:'Mon–Fri · Growth',desc:'Story campaign, character moments & one new mechanic per day. Perks allowed.'},
      sprint:{title:'Sprint',tag:'30s · Standard',desc:'Fixed 30 boxes, uniform rules (Perks Off). Built for PB practice.'},
      daily:{title:'Daily Shift',tag:'Daily · Standard',desc:'Same 40 seeded boxes for everyone today (Perks Off). Shareable report.'},
      endless:{title:'Endless',tag:'Roguelite · Growth',desc:'Survive escalating truck waves with Desk Perks + 3-card drafts every 30s.'}
    },
    days:{
      mon:{short:'Mon',name:'Mon · First Real Shift',desc:'Core sorting, Gold Zone, Perfect timing & your first Last Truck.',nextGoal:'Learn core sorting & nail your first Last Truck'},
      tue:{short:'Tue',name:'Tue · Heavy Crates',desc:'Focus: Heavy ×2 strapped crates (+ Bulk ×3). Tap twice or 1 Perfect!',nextGoal:'Master Heavy ×2 strapped crates'},
      wed:{short:'Wed',name:'Wed · Express & Rescue',desc:'Focus: Fast Express overtaking + guaranteed Cat in a Box rescue!',nextGoal:'Watch for overtaking Express boxes & rescue your first cat'},
      thu:{short:'Thu',name:'Thu · Storm Relief',desc:'Focus: Mislabelled Flip boxes + using Paw Storm to clear rush peaks.',nextGoal:'Use Paw Storm to clear peak belt pressure'},
      fri:{short:'Fri',name:'Fri · Final Exam',desc:'Full mix + Mr. Whiskers’ announced 5-arrow Final Parcel showdown!',nextGoal:'Beat Friday & unlock the Weekend!'}
    },
    types:{left:'Regular',right:'Chilled',down:'Fragile',up:'Special'},
    typeIcons:{left:'📦',right:'❄️',down:'🍷',up:'⭐'},
    events:{
      nap:['Catnap','Belt at half speed'],
      check:['Boss Check','5 in a row'],
      rush:['Kibble Rush','Kibble goes left'],
      fish:['Snack Break','Sort 3 for a heart'],
      gold:['Gold Rush','+30 per Perfect'],
      boost:['Power Paws','Double charge']
    },
    memos:{
      boxed:{subject:'I shipped myself.',text:'I climbed in to check the padding. Someone taped the box shut. Ginger, I can hear the conveyor.',
        a0:'Rescue the boss',h0:'↑ Special · +120 pts',l0:'You saw nothing.',
        a1:'Send him to Hawaii',h1:'← Regular · 1 shield',l1:'Aloha, boss!'},
      lunch:{subject:'My lunch is in transit.',text:'My tuna sandwich is on its way to a very confused accountant. Can you intercept it?',
        a0:'Put it on ice',h0:'→ Chilled · +1 heart or 80 pts',l0:'Lunch saved!',
        a1:'Deliver as ordered',h1:'← Regular · +110 pts',l1:'Enjoy, Dave!'},
      dot:{subject:'The red dot is back.',text:'It was on my desk. Now it’s on the wall. You’re in charge until I catch it.',
        a0:'Cover the shift',h0:'Next 3 boxes · +40 per hit',l0:'I run this place!',
        a1:'Take a breather',h1:'Half speed for 5 seconds',l1:'Nice and easy.'},
      overtime:{subject:'One tiny favor…',text:'I promised the board two perfect deliveries. Apparently they meant today. Help me out?',
        a0:'Double or nothing',h0:'2 Perfects in 3 boxes · +180 pts',l0:'Deal!',
        a1:'Ask for a raise',h1:'Get 60 points now',l1:'Paid in tuna!'},
      vip:{subject:'VIP express rush!',text:'A billionaire cat wants 3 boxes delivered right now. Big tip if you handle the speed.',
        a0:'Accept VIP rush',h0:'Next 3 boxes · +60 each + Shield',l0:'VIP coming through!',
        a1:'Standard queue',h1:'Calm belt 4s · +40 pts',l1:'Safety first.'},
      audit:{subject:'Surprise safety audit!',text:'The warehouse inspector is peering through the window. Impress them or bribe them?',
        a0:'Show off skills',h0:'3 hits in a row · +170 pts',l0:'Watch this!',
        a1:'Offer tuna bribes',h1:'+1 shield right away',l1:'Smooth talking!'}
    },
    perks:{
      grip:['Grip Pads','Wider Perfect window (+30%).','Workweek & Endless only'],
      espresso:['Catnip Espresso','Paw Storm charges +35% faster.','Workweek & Endless only'],
      excuse:['Excuse Slip','Start shift with 1 free mistake Shield.','Workweek & Endless only'],
      overtimePay:['Overtime Pay','Perfect hits earn +25% pts & +20% Fish Coins.','Workweek & Endless only'],
      magnet:['Tuna Magnet','Higher chance of Heart & Cat parcels.','Workweek & Endless only'],
      steelStamp:['Steel Stamp','Rule change: Crack Heavy ×2 crates in 1 hit!','Workweek & Endless only']
    },
    outfits:{
      classic:['Courier Cap','Standard Kitty Express teal cap.','Changes: Headwear'],
      chef:['Tuna Chef','Puffy chef toque for lunch intercepts.','Changes: Headwear'],
      shades:['Sunset Shades','Cool glasses & striped knit beanie.','Changes: Headwear + Eyes'],
      crown:['Top Cat Crown','Gleaming gold crown for overtime slayers.','Changes: Headwear']
    },
    cats:{
      mochi:['Mochi','Calico · Climbed in looking for warm bubble wrap.','Sleepy colleague who always appears before lunch.','Clue: Wiggling boxes from Wed onward.','“Purr… is it nap time yet?”'],
      loaf:['Sir Loaf','Tuxedo · Refuses to leave until politely applauded.','Dignified loafer who treats cartons as thrones.','Clue: Rescue boxed cats in Workweek or Endless.','“A fine shift, my good courier.”'],
      noodle:['Noodle','Siamese · Packed himself to avoid a vet visit.','Chatty escape artist hiding in express crates.','Clue: Watch for wiggling ↑ Rescue parcels.','“Don’t tell the vet I’m here!”'],
      shadow:['Shadow','Void · Only visible when the box blinks back.','Two glowing eyes staring out from dark cardboard.','Clue: Appears in late-week or Endless rescues.','“Blink twice for extra tuna.”'],
      wrinkles:['Wrinkles','Sphynx · Mistook the parcel heat lamp for a spa.','Always hunting for the warmest spot in the depot.','Clue: Rescue boxed cats in any shift.','“Turn up the sorting lamp, please.”'],
      crumbs:['Crumbs','Ginger Jr. · Ginger’s cousin sneaking snacks.','Smells faintly of stolen kibble samples.','Clue: Rescue boxed cats during busy shifts.','“Got any spare crunchies?”'],
      cloud:['Cloud','Ragdoll · 90% fluff, 10% postage weight.','So fluffy the box barely closes.','Clue: Watch for jumping cat ears on the belt.','“Floaty deliveries are best.”'],
      cardboard:['Cardboard','Tabby · Claims legal ownership of all empty boxes.','Warehouse supervisor’s unofficial rival.','Clue: Rescue boxed cats to invite home.','“Every box belongs to me.”']
    },
    badges:{
      clockedOut:['Clocked Out!','Finish any Workweek shift on time.'],
      weekendHero:['Weekend Hero','Beat Friday & defeat Mr. Whiskers!'],
      purrfect30:['Purrfect 30','Score 30/30 Perfect hits in Sprint.'],
      catWhisperer:['Cat Whisperer','Rescue 10 cats across all shifts.'],
      smoothOp:['Smooth Operator','Reach a 30+ combo streak.'],
      headPat:['Head Pat Fan','Pet Ginger 5 times in one shift.'],
      hrViolation:['HR Violation','Poke Mr. Whiskers 5 times in one shift.'],
      deckBuilder:['Deck Builder','Draft 3 shift cards in Endless.']
    },
    cards:{
      oiled:['Oiled Rollers','Belt -15% speed, score ×0.9.'],
      raise:['Union Raise','Perfect multiplier +0.5× permanently!'],
      armor:['Cardboard Armor','Gain +2 Shields immediately.'],
      catnip:['Catnip Surge','+40% Paw Storm charge & +2s slow time.'],
      tuna:['Emergency Tuna','+1 Max Heart (up to 4) & heal +1 Heart!'],
      doubleShift:['Double Shift','+35 flat pts per hit, belt +12% faster.'],
      precision:['Precision Stamp','Perfect window +25%, Good hits give 60% pts.'],
      heavyDuty:['Heavy Duty','Heavy ×2 boxes shatter in 1 hit (+50 pts).'],
      kibbleMag:['Kibble Magnet','+120 bonus on Cat Rescues & Event clears.'],
      distract:['Laser Bribe','Instant +1 Shield & +150 pts.'],
      cushion:['Combo Cushion','Next mistake only halves combo instead of 0.'],
      turbo:['Turbo Overtime','Score ×1.35 for the run, belt +15% faster.']
    },
    tutorial:{
      badge:'Orientation · Practice',
      stageA:'Cardboard box goes left ←',
      stageAWrong:'That’s a Regular box (📦). Send it left ←!',
      stageB1:'Sort as soon as it enters the Gold Zone!',
      stageB2:'Now try one on your own — no slowdown!',
      stageC1:'Snowflake (❄️) = Chilled. Send it right →!',
      stageC2:'Great! Sort Regular ← and Chilled →!',
      stageD:'You’ve got it! Try hitting the dashed line for double pay ✨',
      stageRetry:'Missed that one — no penalty! Try the next box.',
      doneTitle:'Orientation Complete!',
      doneCap:'You’ve got the rhythm! Ginger stamped your employee badge.',
      bonusLabel:'One-time Orientation Bonus'
    },
    mistakeHelp:{
      title:'Quick Tip (First Mistake)',
      gotIt:'Got it, continue ▶',
      missed:'That parcel slid off the bottom of the Gold Zone! Sort before it leaves the belt.',
      wrong:'Wrong bin! Look at the icon: {icon} {type} goes {arrow}.',
      earlyWrong:'Too early! Wait until the parcel reaches the Gold Zone — not a wrong bin.'
    },
    ui:{
      tabs:['Perks','Outfits','Cat-alog','Badges'],
      guideTabs:['How to Play','Settings'],
      equip:'Equip',equipped:'Equipped',buy:'Buy',tryOn:'Try On',previewing:'Previewing',needMore:'Need {n} more 🐟',
      slots:'Equipped',
      draftTitle:'Truck Unloaded!',
      draftSub:'Pick 1 workplace perk for Wave',
      ready:'READY',go:'CLOCK IN!',resuming:'RESUME',
      waitGold:'Wait for Gold Zone',
      perfect:'PERFECT!',good:'GOOD',early:'EARLY',earlyHint:'Early save · Wait a beat for ×2',
      wrongDir:'WRONG BIN!',missed:'MISSED!',crack:'CRACK! ×1',smash:'SMASH!',flip:'FLIP!',
      shielded:'SHIELD!',overtake:'⚡ Express overtaking!',
      lastTruck:'🚚 Last truck! Clear it to clock out!',
      remaining:'{n} left',
      clockOutBanner:'🎉 CLOCKED OUT!',
      bossIncoming:'⚠️ Final parcel from the boss incoming!',
      oneLast:'One Last Parcel',
      followArrows:'Press the arrows in order!',
      weekendQ:'Weekend overtime?',
      parcelOpened:'DENIED! +300',
      pbAhead:'PB +',pbBehind:'PB ',
      wave:'Wave',
      fever:'FEVER!',
      petReady:'Pat +5%',
      petBoost:'+5% ⚡',
      pokeBoost:'+1.5s 💨',
      kbdBar:'← A Regular · ↓ S Fragile · → D Chilled · ↑ W Special · Space Paw Storm',
      shiftStatusDone:'Shift Cleared',
      shiftStatusFail:'Shift Ended Early',
      detailsToggle:'Full Shift Breakdown ▾',
      payTitle:'Payroll Breakdown',
      payBase:'Base shift pay',
      paySort:'Valid sorts',
      payBonus:'Performance bonus',
      payFirst:'First-clear bonus',
      activePerksLabel:'Desk Perks Used',
      draftCardsLabel:'Wave Cards Drafted',
      tipLabel:'Coach Tip',
      nextTargetLabel:'Next Shift Goal',
      catGreet:'{cat} is waiting at the door to celebrate!',
      homeCatsTitle:'Rescued Crew (Tap to say hi)',
      foundOn:'Rescued {date} · {where}',
      stats:{time:'Time on shift',sorted:'Parcels sorted',perfect:'Perfect hits',early:'Early saves',
        combo:'Best combo',cats:'Cats rescued',jobs:'Boss jobs',errors:'Mistakes',wave:'Truck wave',best:'Best score'},
      endings:{
        endless:['Off the Clock!','Lasted {t}s through Wave {w}. The boss can take over!'],
        daily:['Daily Shift Done!','{p} Perfect hits out of {s} boxes.'],
        sprintPerfect:['Purrfect 30!','All 30 boxes stamped on the gold line!'],
        sprintDone:['Sprint Complete!','{p} Perfect hits out of 30 boxes.'],
        quit:['I Quit!','Ginger turned in the cap. Time to sell fish.'],
        overtime:['Overtime!','The boss slipped in one more task.'],
        weekend:['Weekend Unlocked!','Friday defeated! Ginger clocks out into sunshine!'],
        earlyOut:['Out Early!','Full hearts, fresh tuna, and a head start home!'],
        topCat:['Top Cat!','Your portrait goes up in the break room!'],
        onTime:['Right on Time!','Last truck cleared! Time for a catnap.']
      },
      hints:{
        down:'Fragile (🍷 glass) goes DOWN ↓!',
        up:'Special (⭐ hazard) goes UP ↑!',
        heavy:'Heavy ×2 crate! Tap twice — or 1 Perfect to smash!',
        express:'⚡ Express parcel moves faster and can overtake!',
        group:'Bulk ×3! Hit the dashed gold line to clear all 3 at once!',
        cat:'Box is wiggling! Send the cat UP ↑ to rescue!',
        flip:'Mislabelled box (?) — wait for it to flip mid-belt!',
        skill:'Paw Storm 100%! Tap or press Space to clear belt pressure!'
      },
      helpHtml:`<p>Watch the highlighted front parcel enter the <strong>Gold Zone</strong>, then tap its bin or press Arrows / WASD. <strong>Hit the dashed line for double pay!</strong></p>
        <p><strong>4 Hit Results:</strong> <em>PERFECT</em> (gold line, ×2 pay) · <em>GOOD</em> (in zone) · <em>EARLY</em> (slightly early right bin — saves your heart!) · <em>MISS / WRONG</em> (costs 1 heart).</p>
        <p><strong>Mode Rules:</strong> Workweek & Endless allow Desk Perks. Sprint & Daily are Standard Challenges (Perks Off) for fair comparison.</p>`,
      mailFrom:'FROM MR. WHISKERS',
      mailPaused:'Shift paused while you reply (safe countdown on resume)',
      bossMail:'Boss Mail',
      pawStorm:'Paw Storm',
      skip:'Skip (Esc)'
    }
  },
  zh:{
    title:'猫咪速递：绝不加班！',
    brand:'猫咪速递',
    best:'最高分',
    startOrientation:'开始入职',
    continueShift:'继续上班 · {day}',
    clockIn:'打卡上班',
    otherShifts:'其他班次',
    skipToShifts:'跳过入职 · 选择其他班次',
    guideSettings:'玩法与设置',
    locker:'工位柜',
    chooseShift:'选择班次',
    mainMenu:'返回主页',
    playAgain:'再来一班',
    nextDay:'下一班 · {day} ▶',
    startMon:'开始周一正式班次 ▶',
    clockOut:'打卡下班',
    resume:'继续上班',
    restart:'重新开班',
    share:'复制战报',
    copied:'已复制！',
    onBreak:'摸鱼休息',
    soundOn:'开启声音',
    soundOff:'关闭声音',
    bgmVol:'背景音乐音量',
    sfxVol:'音效音量',
    language:'界面语言',
    inputMode:'操作方式',
    inputModes:{auto:'自动识别',keyboard:'键盘模式',touch:'触屏按键'},
    largePad:'大按钮布局',
    replayTutorial:'重温入职教学',
    fairBadge:'标准挑战 · 装备加成关闭',
    growthBadge:'成长玩法 · 允许装备',
    noPerksEquipped:'当前未装备工位道具',
    nextGoalPrefix:'近期目标：',
    modes:{
      story:{title:'打工周',tag:'周一至周五 · 成长',desc:'一关认识一件新事，体验角色故事与准点下班。允许辅助装备。'},
      sprint:{title:'极速冲刺',tag:'30秒 · 标准挑战',desc:'固定 30 箱统一规则（关闭装备），专注练手感刷 PB。'},
      daily:{title:'每日班次',tag:'每日同题 · 标准',desc:'全服今日同款 40 箱（关闭装备），生成可对比分享战报。'},
      endless:{title:'无尽加班',tag:'肉鸽构筑 · 成长',desc:'顶住升级货车波次，支持局外装备 + 每 30 秒三选一卡牌。'}
    },
    days:{
      mon:{short:'周一',name:'周一 · 新人首班',desc:'核心学习：基础分类、金色区、Perfect 与第一次“最后一车”。',nextGoal:'练熟基础分拣，打通第一次“最后一车”'},
      tue:{short:'周二',name:'周二 · 加固重箱',desc:'核心学习：加固重箱 ×2（敲两下或完美一击碎）与三连捆绑箱。',nextGoal:'下一班：认识加固重箱 ×2'},
      wed:{short:'周三',name:'周三 · 超车与救猫',desc:'核心学习：超车加急件 ⚡ 辨认前后顺序 + 必遇首只钻箱小猫！',nextGoal:'下一班：留意加急件超车并救出首只小猫'},
      thu:{short:'周四',name:'周四 · 风暴解围',desc:'核心学习：半路翻面箱 ? 与主动留“猫爪风暴”化解高峰货流。',nextGoal:'下一班：练熟翻面箱与猫爪风暴解围'},
      fri:{short:'周五',name:'周五 · 终极考核',desc:'综合运用全部技巧 + 老板预告的 5 步终极急件，赢下双休日！',nextGoal:'下一班：打通周五终极考核，准点过周末！'}
    },
    types:{left:'普通件',right:'冷链件',down:'易碎件',up:'特殊件'},
    typeIcons:{left:'📦',right:'❄️',down:'🍷',up:'⭐'},
    events:{
      nap:['老板打盹','传送带半速摸鱼'],
      check:['老板查岗','连续分拣 5 箱'],
      rush:['猫粮狂潮','猫粮全往左送'],
      fish:['加餐时刻','分拣 3 箱回心'],
      gold:['黄金冲刺','每次完美 +30 分'],
      boost:['能量猫爪','充能速度翻倍']
    },
    memos:{
      boxed:{subject:'我不小心把自己打包了。',text:'我钻进箱子检查缓冲泡沫，结果有人顺手封箱了。姜姜，我听见传送带在响！',
        a0:'赶紧救出老板',h0:'↑ 特殊件 · +120 分',l0:'今天啥也没发生。',
        a1:'发往夏威夷',h1:'← 普通件 · 获得 1 护盾',l1:'老板度假愉快！'},
      lunch:{subject:'我的午饭发错货了！',text:'我的金枪鱼三明治正发往财务部，帮我截下来！',
        a0:'立刻冰镇保鲜',h0:'→ 冷链件 · 回 1 心或 +80 分',l0:'午饭保住了！',
        a1:'照单送给会计',h1:'← 普通件 · +110 分',l1:'财务部加餐！'},
      dot:{subject:'小红点又出现了！',text:'刚才还在我桌上，现在跑到墙上了！我抓到它之前你先代班！',
        a0:'趁机当代理店长',h0:'接下来 3 箱 · 每箱 +40 分',l0:'这里我说了算！',
        a1:'趁乱摸鱼歇会',h1:'传送带减速 5 秒',l1:'慢悠悠真舒服。'},
      overtime:{subject:'帮个小忙呗……',text:'我跟董事会吹牛说今天能出两单完美投递，拜托啦！',
        a0:'赌一把双完美',h0:'3 箱内 2 次完美 · +180 分',l0:'成交！',
        a1:'先谈涨薪',h1:'立刻到手 +60 分',l1:'鱼干结账！'},
      vip:{subject:'VIP 加急大单！',text:'土豪波斯猫加价催送 3 个箱子，顶住压力就有丰厚小费！',
        a0:'接下 VIP 急单',h0:'下 3 箱每箱 +60 分 + 护盾',l0:'VIP 优先通道！',
        a1:'按规矩慢慢来',h1:'减速 4 秒 · 稳拿 +40 分',l1:'安全第一。'},
      audit:{subject:'突击安全抽检！',text:'仓储督察正趴在窗外偷看！露一手还是用罐头打点一下？',
        a0:'炫技零失误',h0:'连对 3 箱 · +170 分',l0:'看我表演！',
        a1:'递上金枪鱼罐头',h1:'立刻获得 1 层护盾',l1:'懂事儿！'}
    },
    perks:{
      grip:['防滑肉垫','扩大完美判定窗口 +30%，更容易踩准中线。','仅限打工周与无尽加班'],
      espresso:['猫薄荷美式','猫爪风暴充能速度提升 +35%，适合风暴流。','仅限打工周与无尽加班'],
      excuse:['免责摸鱼条','开局自带 1 层防失误护盾，降低挫败感。','仅限打工周与无尽加班'],
      overtimePay:['双倍加班费','完美命中得分 +25%，结算鱼干 +20%。','仅限打工周与无尽加班（公平赛禁用）'],
      magnet:['金枪鱼磁铁','提高爱心贴纸与钻箱小猫的出现率。','仅限打工周与无尽加班'],
      steelStamp:['精钢印章','改规则装备：普通命中也能一击敲碎加固重箱 ×2！','仅限打工周与无尽加班']
    },
    outfits:{
      classic:['快递绿帽','猫咪速递经典标配青色快递帽。','变化部位：头部帽子'],
      chef:['鱼干大厨','蓬松大厨高帽，截胡老板午饭专业户。','变化部位：头部帽子'],
      shades:['落日墨镜','针织冷帽 + 酷炫墨镜，高连击气场拉满。','变化部位：头部 + 眼部'],
      crown:['销冠王冠','准点下班之王专属闪耀小金冠。','变化部位：头部王冠']
    },
    cats:{
      mochi:['麻薯','三花 · 钻进箱子只为蹭一口温热的泡泡纸。','总在午休前出现的瞌睡同事。','线索：周三之后的班次里，纸箱会自己抖动。','“呼噜……到午休时间了吗？”'],
      loaf:['吐司爵士','奶牛猫 · 不鼓掌绝对不肯从纸箱里出来。','把纸箱当成御用宝座的优雅绅士。','线索：在打工周或无尽里向上救援钻箱小猫。','“这班干得体面，小橘。”'],
      noodle:['面条','暹罗 · 为躲避洗澡把自己偷偷寄走了。','话多又爱躲进快递里的逃跑专家。','线索：留意传送带上长出猫耳的箱子。','“嘘！别告诉宠物医院我在这儿！”'],
      shadow:['煤球','黑猫 · 只有纸箱眨眼睛时才能发现它。','暗箱里突然睁开两只发亮的大眼睛。','线索：中后期打工周或无尽班次更容易遇到。','“眨两下眼，换一罐金枪鱼。”'],
      wrinkles:['褶子','无毛猫 · 把分拣台暖灯当成了高级汗蒸。','永远在仓库寻找最暖和角落的怕冷同事。','线索：任意含小猫的班次向上救援获得。','“分拣台的暖灯能再开大点吗？”'],
      crumbs:['碎碎','小橘 · 姜姜的表弟，专门潜入偷吃猫粮。','浑身散发着偷吃猫粮小样的香味。','线索：忙碌班次的钻箱救援里会冒头。','“表哥，还有剩下的猫粮吗？”'],
      cloud:['云朵','布偶 · 邮费称重 90% 是毛，10% 是猫。','蓬松到胶带都快封不住箱盖的毛球。','线索：看到抖动猫耳箱时果断送上方 ↑。','“轻飘飘的快递最舒服啦～”'],
      cardboard:['箱王','狸花 · 坚称仓库所有空箱都归它所有。','暗中觊觎老板工位的硬核纸箱收藏家。','线索：多救钻箱小猫，把它请回首页！','“这仓库里每个纸箱都是我的！”']
    },
    badges:{
      clockedOut:['准点打卡','按时完成任意一个打工周工作日。'],
      weekendHero:['双休英雄','打通周五终极考核，击败老板！'],
      purrfect30:['完美冲刺','极速冲刺模式达成 30/30 全完美。'],
      catWhisperer:['猫咪救星','累计救出 10 只钻箱小猫。'],
      smoothOp:['黄金手感','单局达成 30 连击以上。'],
      headPat:['撸猫狂魔','单局摸姜姜 5 次以上。'],
      hrViolation:['职场刺头','单局戳老板 Mr. Whiskers 5 次以上。'],
      deckBuilder:['卡牌构筑师','在无尽加班模式中抽取 3 张摸鱼卡。']
    },
    cards:{
      oiled:['滚轴打蜡','传送带减速 15%，但得分 ×0.9。'],
      raise:['工会加薪','完美命中倍率永久 +0.5×！'],
      armor:['纸板护甲','立刻获得 +2 层防失误护盾。'],
      catnip:['猫薄荷爆发','充能 +40%，猫爪风暴减速延长 2 秒。'],
      tuna:['救急金枪鱼','生命上限 +1（最高 4）并回复 1 颗心！'],
      doubleShift:['双倍班次','每箱额外 +35 固定分，但传送带 +12% 速度。'],
      precision:['精准印章','完美判定区 +25%，普通命中降为 60% 分。'],
      heavyDuty:['重装破箱','加固重箱 ×2 一击必碎，额外 +50 分。'],
      kibbleMag:['猫粮磁铁','每次救猫与完成事件额外 +120 分。'],
      distract:['红点贿赂','立刻获得 +1 护盾与 +150 分。'],
      cushion:['连击气垫','下次失误仅连击减半，不再清零。'],
      turbo:['极限加班','本局得分 ×1.35，传送带速度 +15%。']
    },
    tutorial:{
      badge:'入职教学 · 不计入挑战成绩',
      stageA:'纸箱送左边 ←',
      stageAWrong:'这是普通件，看纸箱标记（📦），送左边 ←！',
      stageB1:'进入金色区就能送！',
      stageB2:'很好！下一件不减速，自己独立送走它！',
      stageC1:'雪花（❄️）是冷链件，送右边 →！',
      stageC2:'普通件送左 ←，冷链件送右 →，来试几件！',
      stageD:'已经会分拣了！踩中虚线试试，工资更高 ✨',
      stageRetry:'这件滑过去了，不扣心！下一件再来。',
      doneTitle:'入职完成！准点下班！',
      doneCap:'你已经掌握分拣节奏啦！姜姜帮你盖好了入职章。',
      bonusLabel:'一次性入职奖励'
    },
    mistakeHelp:{
      title:'首次失误小提示',
      gotIt:'明白了，继续 ▶',
      missed:'漏件了！包裹滑出金色区底端就会扣心，记得在掉出前送走它。',
      wrong:'送错方向啦！看包裹图标：{icon} {type} 要送往 {arrow}。',
      earlyWrong:'出手太早啦！还没进金色区（不是分类错），等包裹滑进金色区再按。'
    },
    ui:{
      tabs:['工位装备','姜姜换装','猫咪图鉴','员工成就'],
      guideTabs:['玩法说明','游戏设置'],
      equip:'装备',equipped:'已装备',buy:'购买',tryOn:'试穿预览',previewing:'试穿中',needMore:'还差 {n} 🐟',
      slots:'已装备',
      draftTitle:'货车卸完！摸鱼三选一',
      draftSub:'挑选 1 张职场强化卡进入第',
      ready:'准备',go:'打卡开工！',resuming:'继续！',
      waitGold:'等待进入金色区',
      perfect:'完美！',good:'漂亮',early:'抢拍救回',earlyHint:'方向对了！再晚半拍踩虚线双倍分',
      wrongDir:'送错方向！',missed:'漏件！',crack:'敲裂！再拍一次',smash:'一击粉碎！',flip:'翻面！',
      shielded:'护盾挡下！',overtake:'⚡ 加急件即将超车！',
      lastTruck:'🚚 最后一车！清完就下班！',
      remaining:'剩余 {n} 件',
      clockOutBanner:'🎉 准点下班！',
      bossIncoming:'⚠️ 老板加塞最后一件急件！',
      oneLast:'最后一件急件！',
      followArrows:'按顺序敲击方向键！',
      weekendQ:'周末还要加班吗？',
      parcelOpened:'强行拒签！+300',
      pbAhead:'领先最佳 +',pbBehind:'落后最佳 ',
      wave:'第',
      fever:'狂热时刻！',
      petReady:'摸摸 +5%',
      petBoost:'+5% ⚡',
      pokeBoost:'+1.5秒 💨',
      kbdBar:'← A 普通件 · ↓ S 易碎件 · → D 冷链件 · ↑ W 特殊件 · 空格 猫爪风暴',
      shiftStatusDone:'班次完成',
      shiftStatusFail:'提前收工',
      detailsToggle:'展开详细统计 ▾',
      payTitle:'工资明细',
      payBase:'班次基础工资',
      paySort:'有效分拣收入',
      payBonus:'表现奖金',
      payFirst:'首次通关奖励',
      activePerksLabel:'本局生效装备',
      draftCardsLabel:'本局抽取卡牌',
      tipLabel:'本班复盘建议',
      nextTargetLabel:'下一班小目标',
      catGreet:'{cat} 在门口摇尾巴等你下班啦！',
      homeCatsTitle:'已救出的同事们（点击打招呼）',
      foundOn:'{date} 救出于 {where}',
      stats:{time:'在岗时长',sorted:'分拣包裹',perfect:'完美命中',early:'抢拍救回',
        combo:'最高连击',cats:'救出猫咪',jobs:'老板差事',errors:'失误次数',wave:'撑过波次',best:'历史最高'},
      endings:{
        endless:['终于下班！','扛住了 {t} 秒（第 {w} 波货车），剩下的留给老板吧！'],
        daily:['今日班次收工！','共 {s} 箱达成 {p} 次完美！'],
        sprintPerfect:['神级全完美！','30 箱全部精准踩线！仓库传奇！'],
        sprintDone:['极速冲刺完成！','30 箱中达成 {p} 次完美命中。'],
        quit:['老子不干了！','姜姜摘下快递帽，决定去摆摊卖鱼干。'],
        overtime:['被迫加班！','老板笑眯眯地递来“最后亿点小活”。'],
        weekend:['周末自由啦！','熬完周五打败老板，姜姜冲进阳光里！'],
        earlyOut:['提前下班！','满血通关，顺走一罐金枪鱼提前跑路！'],
        topCat:['本月销冠！','姜姜的照片挂上了茶水间荣誉墙！'],
        onTime:['准点下班！','最后一车清完，回家睡大觉！']
      },
      hints:{
        down:'易碎件（🍷 高脚杯）送下方 ↓！',
        up:'特殊件（⭐ 警示标）送上方 ↑！',
        heavy:'加固重箱 ×2！连按两下，或完美踩线一击碎！',
        express:'⚡ 加急件速度更快会超车，盯紧发光描边的目标！',
        group:'三连箱 ×3！踩中金色虚线可一击全清！',
        cat:'纸箱在抖动！里面是小猫，快送上方 ↑ 救援！',
        flip:'贴错标签箱（?）！滑到半路会翻出真实方向！',
        skill:'猫爪风暴 100% 满啦！按空格或点击一键清带解围！'
      },
      helpHtml:`<p>盯住带发光描边的最前方包裹，滑入<strong>金色区</strong>后点击对应货框或按方向键 / WASD。<strong>踩中虚线完美命中可拿双倍工资！</strong></p>
        <p><strong>四种判定反馈：</strong><em>完美</em>（踩线双倍分）· <em>漂亮</em>（正确送入）· <em>抢拍救回</em>（略早但方向对，不扣心！）· <em>失误</em>（送错或漏件，扣 1 心）。</p>
        <p><strong>模式规则隔离：</strong>打工周与无尽加班支持装备加成；极速冲刺与每日班次为标准挑战（关闭装备），保证成绩公平可比。</p>`,
      mailFrom:'来自 老板 MR. WHISKERS',
      mailPaused:'阅读邮件时传送带已暂停（关闭后有安全倒计时）',
      bossMail:'老板来信',
      pawStorm:'猫爪风暴',
      skip:'跳过 (Esc)'
    }
  }
};

function createStore(){
  const raw=(k)=>{try{return localStorage.getItem(k)}catch{return null}};
  const put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
  const KEY='kitty_express_v2_player_v1';
  const def={
    lang:'en',
    mute:false,
    bgmVol:0.48,
    sfxVol:0.8,
    inputMode:'auto', // 'auto' | 'keyboard' | 'touch'
    largePad:false,
    onboarded:false,
    onboardingRewarded:false,
    seenHints:{},
    mistakeTaught:{},
    coins:0,
    unlockedDay:1,
    selectedDay:1,
    dayGrades:{},
    dayCleared:{},
    best:{story:0,sprint:0,endless:0,daily:0},
    dailyBest:{},
    dailyStreak:0,
    lastDaily:'',
    perksOwned:[],
    equippedPerks:[],
    outfitsOwned:['classic'],
    outfit:'classic',
    catsFound:[],
    catLog:{},
    totalCats:0,
    badges:[]
  };
  let data={...def,best:{...def.best}};
  try{
    const saved=JSON.parse(raw(KEY)||'null');
    if(saved && typeof saved==='object'){
      data={
        ...def,...saved,
        best:{...def.best,...(saved.best||{})},
        dayGrades:{...(saved.dayGrades||{})},
        dayCleared:{...(saved.dayCleared||{})},
        dailyBest:{...(saved.dailyBest||{})},
        seenHints:{...(saved.seenHints||{})},
        mistakeTaught:{...(saved.mistakeTaught||{})},
        catLog:{...(saved.catLog||{})}
      };
    }
  }catch{}
  data.mute=false;
  if(!(data.bgmVol>0.05))data.bgmVol=0.48;
  if(!(data.sfxVol>0.05))data.sfxVol=0.8;
  if(data.lang!=='en'&&data.lang!=='zh')data.lang='en';
  data.coins=Math.max(0,Number(data.coins)||0);
  function save(){put(KEY,JSON.stringify(data))}
  function unlockBadge(id){
    if(data.badges.includes(id))return null;
    const b=BADGES.find(x=>x.id===id);
    if(!b)return null;
    data.badges.push(id);
    data.coins+=b.reward;
    save();
    return b;
  }
  function recordCat(catId,where=''){
    data.totalCats=(data.totalCats||0)+1;
    let isNew=false;
    if(catId && !data.catsFound.includes(catId)){
      data.catsFound.push(catId);
      data.catLog[catId]={date:todayKey(),where};
      isNew=true;
    }
    save();
    return isNew;
  }
  return {data,save,unlockBadge,recordCat};
}

function calcGrade(g){
  if(g.mode==='tutorial')return 'A';
  if(!g.lives && g.mode!=='endless')return 'C';
  if(g.mode==='story' && g.dayCfg?.hasBossQte && !g.boss?.won)return g.errors<=2?'B':'C';
  const total=Math.max(1,g.sorted);
  const perfRatio=g.perfect/total;
  if(g.mode==='endless'){
    if(g.time>=110 && g.score>=3000)return 'S';
    if(g.time>=65 || g.score>=1600)return 'A';
    if(g.time>=35 || g.score>=750)return 'B';
    return 'C';
  }
  if(g.mode==='sprint'){
    if(g.perfect>=25 && g.errors===0)return 'S';
    if(g.perfect>=18 && g.errors<=1)return 'A';
    if(g.sorted>=24)return 'B';
    return 'C';
  }
  if(g.errors===0 && perfRatio>=0.5)return 'S';
  if(g.errors<=1 && perfRatio>=0.3)return 'A';
  if(g.errors<=2)return 'B';
  return 'C';
}

// Structured anti-arbitrage payroll: Base + Valid Sorts + Performance Bonus + First-Clear Bonus.
function calcPayroll(g,grade,perks=[],isFirstClear=false){
  if(g.mode==='tutorial')return {base:0,sorting:0,bonus:0,firstClear:0,total:0};
  const activeRatio=Math.min(1,g.sorted/8);
  if(g.sorted===0 || g.time<5){
    return {base:0,sorting:0,bonus:0,firstClear:0,total:0};
  }
  const gradeMult={S:1.35,A:1.15,B:1.0,C:0.8}[grade]||1;
  const rawBase=g.mode==='story'?(DAYS[(g.day||1)-1]?.rewardBase||36):g.mode==='daily'?48:g.mode==='endless'?Math.min(75,Math.round(g.time*0.65)):32;
  const completed=(g.lives>0 && (!g.dayCfg?.hasBossQte || g.boss?.won)) || g.mode==='endless';
  const base=Math.round(rawBase*(completed?1:0.45*activeRatio));
  const sorting=Math.min(45,Math.round(g.sorted*1.1));
  let bonus=Math.round((g.perfect*1.8+g.cats*8+g.jobs*10)*gradeMult);
  if(!g.rules?.fair && perks.includes('overtimePay'))bonus=Math.round(bonus*1.2);
  const firstClear=isFirstClear?50:0;
  return {base,sorting,bonus,firstClear,total:Math.max(0,base+sorting+bonus+firstClear)};
}

// Generates exactly ONE actionable coaching tip + ONE personalized next-run goal.
function analyzeShift(g,prevBest,lang='zh'){
  const zh=lang==='zh';
  const t=I18N[lang]||I18N.en;
  const dirs=['left','right','down','up'];
  let worstType='left', worstCount=0;
  for(const d of dirs){
    const c=g.wrongByType?.[d]||0;
    if(c>worstCount){worstCount=c;worstType=d}
  }
  const typeName=t.types[worstType], icon=t.typeIcons[worstType], arrow={left:'←',right:'→',down:'↓',up:'↑'}[worstType];

  let tip='';
  if(g.missedErrors>0 && g.missedErrors>=g.wrongDirErrors){
    tip=zh?'漏件偏多：先保证每件都能送走，不用急着追 Perfect。':'Mostly missed boxes: focus on sending every parcel before chasing Perfects.';
  }else if(g.wrongDirErrors>0 && worstCount>0){
    tip=zh?`${typeName}认准 ${icon} 标记，下一班重点盯这个图标送往 ${arrow}。`:`For ${typeName}, watch the ${icon} icon and send ${arrow} next shift.`;
  }else if(g.earlyHits>=4 && g.earlyHits>g.perfect){
    tip=zh?'分类已经很准！试着再晚半拍踩进虚线，就能拿双倍工资。':'Your sorting is accurate! Wait half a beat for the dashed line to earn ×2 pay.';
  }else if(g.sorted>=8 && g.perfect/Math.max(1,g.sorted)<0.28){
    tip=zh?'试着盯住金色虚线等箱子落进来，而不是眼睛追着箱子跑。':'Try watching the dashed gold line instead of chasing parcels with your eyes.';
  }else if(g.lives===0 && g.mode!=='endless'){
    tip=zh?'忙不过来时记得按空格/猫爪风暴清带减速，保住红心！':'Use Paw Storm when the belt crowds up to clear boxes and protect your hearts!';
  }else{
    tip=zh?'节奏非常稳！保持盯准虚线的手感，去冲击更高评级或新班次吧。':'Great rhythm! Keep eyeing the gold line to push for an S-rank or the next shift.';
  }

  let goal='';
  const completed=g.lives>0 && (!g.dayCfg?.hasBossQte || g.boss?.won);
  if(!completed && g.mode!=='endless'){
    const targetSort=Math.max(6,Math.ceil((g.sorted+4)/5)*5);
    goal=zh?`稳定分拣满 ${targetSort} 件包裹，先撑到最后一车！`:`Sort ${targetSort} parcels cleanly and reach the Last Truck!`;
  }else if(prevBest>0 && g.score<prevBest && prevBest-g.score<=320){
    const needPerf=Math.max(1,Math.ceil((prevBest-g.score)/65));
    goal=zh?`再多打出 ${needPerf} 次 Perfect，就能超过你的最佳成绩！`:`${needPerf} more Perfect hit(s) will beat your personal best!`;
  }else if(g.mode==='story' && g.day<5 && completed){
    const nextDayCfg=DAYS[g.day];
    goal=t.days[nextDayCfg.key].nextGoal;
  }else if(g.mode==='endless'){
    goal=zh?`冲击第 ${g.wave+1} 波货车，再抽一张新摸鱼卡！`:`Survive to Wave ${g.wave+1} and draft another workplace card!`;
  }else{
    const targetPerf=Math.min(g.sorted||15,g.perfect+3);
    goal=zh?`挑战单局达成 ${targetPerf} 次 Perfect 踩线命中！`:`Aim for ${targetPerf} Perfect hits next shift!`;
  }
  return {tip,goal};
}

function formatShareSlip(g,grade,lang='zh'){
  const t=I18N[lang]||I18N.en;
  const modeLabel=g.mode==='daily'?`${t.modes.daily.title} ${g.seedDate||todayKey()}`:
    g.mode==='story'?`${t.modes.story.title} (${t.days[DAYS[(g.day||1)-1].key].short})`:
    t.modes[g.mode].title;
  const ruleTag=g.rules?.fair?(lang==='zh'?'标准规则':'Standard Rules'):(lang==='zh'?'成长模式':'Growth Mode');
  const bar=(g.history||[]).slice(-18).map(h=>h==='P'?'⭐':h==='C'?'🐱':h==='H'?'🔨':h==='E'?'⚡':h==='X'?'❌':'📦').join('');
  const tail=lang==='zh'?`评级 [${grade}] · ${g.score}分 · ${g.perfect}完美 · 最高${g.record}连击`:`Grade [${grade}] · ${g.score} pts · ${g.perfect} Perfect · ${g.record} Max Combo`;
  return `🐱 ${t.title}\n📅 ${modeLabel} (${ruleTag})\n🏆 ${tail}\n${bar||'📦📦📦'}`;
}

const _metaExports={DAYS,PERKS,OUTFITS,CATS,BADGES,CARDS,I18N,hashStr,mulberry32,todayKey,createStore,calcGrade,calcPayroll,analyzeShift,formatShareSlip};
if(typeof globalThis!=='undefined') Object.assign(globalThis,_metaExports);
if(typeof module!=='undefined') module.exports=_metaExports;
