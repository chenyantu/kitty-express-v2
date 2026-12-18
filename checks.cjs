// Offline verification for Kitty Express v2: run with node checks.cjs
const assert = require('node:assert/strict');
const {Shift,MEMOS,TIMES,TUTORIAL_STEPS} = require('./shift.js');
const {DAYS,calcGrade,calcPayroll,analyzeShift,formatShareSlip} = require('./meta.js');

function play(s,until,move=g=>g.sort(g.front.type)){
  while(!s.done && s.time<until){
    if(s.mail)s.reply(-1);
    if(s.draft)s.pickCard(0);
    s.tick(1/60);
    if(s.onGold && s.front)move(s);
  }
  return s;
}

// 1. 5-Stage Independent Orientation Tutorial
const tut=new Shift(()=>{},'tutorial');
while(!tut.done && tut.time<40){
  tut.tick(1/60);
  if(tut.front && (tut.onGold || tut.front.age>=1.85)) tut.sort(tut.front.type);
}
assert(tut.done && tut.sorted===TUTORIAL_STEPS.length && tut.lives===3,'Tutorial completes cleanly');

// 2. 5-Day Workweek (Last Truck on Mon-Thu + Boss Finale on Fri)
for(const d of DAYS){
  const s=new Shift(()=>{},'story',{day:d.day});
  let sawLastTruck=false;
  s.report=(n)=>{if(n==='lastTruck')sawLastTruck=true};
  while(!s.done && s.time<d.limit+12){
    if(s.mail)s.reply(-1);
    s.tick(1/60);
    if(s.boss && !s.boss.won)s.boss.sequence.forEach(dir=>s.sort(dir));
    else if(s.onGold && s.front)s.sort(s.front.type);
  }
  assert(sawLastTruck,`Day ${d.day} triggers Last Truck`);
  assert(s.done && s.lives===3,`Day ${d.day} finishes cleanly`);
  const grade=calcGrade(s);
  const pay=calcPayroll(s,grade,[],true);
  assert(pay.total>0 && pay.firstClear===50,`Day ${d.day} payroll + firstClear`);
}

// 3. Anti-arbitrage payroll (0 sorts = 0 pay)
const quitter=new Shift(()=>{},'story',{day:1});
quitter.time=3;quitter.finish();
assert.equal(calcPayroll(quitter,'C').total,0,'Zero-sort quick quit pays 0');

// 4. Mistake diagnostics & single coaching advice
const diag=new Shift(()=>{},'story',{day:1});
diag.wrongDirErrors=3;diag.wrongByType.right=3;diag.sorted=6;
const {tip,goal}=analyzeShift(diag,0,'zh');
assert(tip.includes('雪花'),'Advice pinpoints chilled snowflake');
assert(goal.length>4,'Generates personalized next goal');

// 5. Daily Seed & Endless Draft
const d1=play(new Shift(()=>{},'daily',{seedDate:'2026-12-18'}),60);
const d2=play(new Shift(()=>{},'daily',{seedDate:'2026-12-18'}),60);
assert.equal(d1.score,d2.score);
assert(formatShareSlip(d1,calcGrade(d1),'zh').includes('标准规则'));

let drafted=0;
const end=new Shift(n=>{if(n==='draft')drafted++},'endless');
play(end,95);
assert(drafted>=2,'Endless wave drafts trigger');
console.log('ALL KITTY EXPRESS V2 CHECKS PASSED!');
