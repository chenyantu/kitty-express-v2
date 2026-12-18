'use strict';
// Web Audio synthesizer: lo-fi warehouse BGM (Fever / Last Truck / Slow-Mo layers) + distinct 4-result SFX + Clock-Out bell.
function createAudio(store){
  let ctx=null, bgmGain=null, sfxGain=null, bgmTimer=null, step=0;
  let state={playing:false,fever:false,slow:false,urgent:false};

  function ensure(){
    if(store.data.mute)return null;
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        bgmGain=ctx.createGain();
        sfxGain=ctx.createGain();
        bgmGain.connect(ctx.destination);
        sfxGain.connect(ctx.destination);
        syncGain();
      }
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      return ctx;
    }catch{return null}
  }

  function syncGain(){
    if(!ctx)return;
    const m=store.data.mute?0:1;
    const t=ctx.currentTime;
    bgmGain.gain.setTargetAtTime(m*Math.max(0,Math.min(1,store.data.bgmVol))*0.24,t,0.03);
    sfxGain.gain.setTargetAtTime(m*Math.max(0,Math.min(1,store.data.sfxVol)),t,0.02);
  }

  function tone(freq,dur,vol,wave='sine',delay=0,dest='sfx',slide=0){
    const c=ensure();if(!c)return;
    const out=dest==='bgm'?bgmGain:sfxGain;
    const t=c.currentTime+delay;
    const osc=c.createOscillator(), amp=c.createGain();
    osc.type=wave;
    osc.frequency.setValueAtTime(freq,t);
    if(slide)osc.frequency.exponentialRampToValueAtTime(Math.max(40,slide),t+dur);
    amp.gain.setValueAtTime(0.0001,t);
    amp.gain.linearRampToValueAtTime(vol,t+0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    osc.connect(amp);amp.connect(out);
    osc.start(t);osc.stop(t+dur+0.02);
  }

  function noiseHit(dur=0.04,vol=0.08,hp=2600,dest='sfx'){
    const c=ensure();if(!c)return;
    const out=dest==='bgm'?bgmGain:sfxGain;
    const len=Math.max(1,Math.floor(c.sampleRate*dur));
    const buf=c.createBuffer(1,len,c.sampleRate);
    const d=buf.getChannelData(0);
    for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
    const src=c.createBufferSource();src.buffer=buf;
    const flt=c.createBiquadFilter();flt.type='highpass';flt.frequency.value=hp;
    const amp=c.createGain();amp.gain.value=vol;
    src.connect(flt);flt.connect(amp);amp.connect(out);
    src.start();
  }

  const bass=[174.61,0,174.61,220, 196,0,196,246.94, 164.81,0,164.81,196, 220,0,196,164.81];
  const chords=[
    [349.23,440,523.25], null, null, null,
    [392,493.88,587.33], null, null, null,
    [329.63,392,493.88], null, null, null,
    [329.63,440,523.25], null, [392,493.88], null
  ];
  const feverLead=[659.25,0,783.99,880, 783.99,0,659.25,587.33, 659.25,0,783.99,987.77, 880,0,783.99,659.25];

  function scheduleBeat(){
    if(!state.playing || store.data.mute || store.data.bgmVol<=0.01)return;
    const c=ensure();if(!c||c.state!=='running')return;
    const idx=step%16;
    const pitch=state.slow?0.84:state.urgent?1.05:1;
    if(bass[idx])tone(bass[idx]*pitch,0.18,0.42,'triangle',0,'bgm');
    if(chords[idx])for(const f of chords[idx])tone(f*pitch,0.28,0.14,'sine',0,'bgm');
    if(idx%2===0)noiseHit(0.03,idx%4===2?0.12:0.06,state.fever?4200:3000,'bgm');
    if(idx%8===0 || ((state.fever||state.urgent)&&idx%4===0))tone(118*pitch,0.1,0.34,'sine',0,'bgm',48);
    if((state.fever||state.urgent) && feverLead[idx])tone(feverLead[idx]*pitch,0.15,0.19,'triangle',0,'bgm');
    step++;
    const nextMs=state.slow?280:state.urgent?172:state.fever?182:205;
    bgmTimer=setTimeout(scheduleBeat,nextMs);
  }

  function setMusic(next){
    const wasPlaying=state.playing;
    state={...state,...next};
    if(state.playing && !wasPlaying){
      clearTimeout(bgmTimer);step=0;
      bgmTimer=setTimeout(scheduleBeat,120);
    }else if(!state.playing && wasPlaying){
      clearTimeout(bgmTimer);bgmTimer=null;
    }
  }

  function chime(notes,volume=0.07,wave='sine'){
    notes.forEach((f,i)=>tone(f,0.21,volume,wave,i*0.075));
  }

  // Distinct audible signature for Perfect vs Good vs Early!
  function stamp(combo,perfect,early=false){
    const base=523*2**(Math.min(combo,14)/12);
    tone(145,0.06,0.12,'triangle',0,'sfx',72);
    if(early){
      // Soft positive marimba cue (never sounds like an error!)
      tone(440,0.11,0.055,'sine',0);
      tone(523,0.12,0.045,'sine',0.05);
      return;
    }
    if(perfect){
      tone(base,0.19,0.088,'sine',0);
      tone(base*1.5,0.22,0.08,'triangle',0.04);
      tone(base*2,0.16,0.045,'sine',0.07);
      noiseHit(0.03,0.045,4600);
    }else{
      tone(base,0.15,0.068,'sine',0);
    }
  }

  function crack(){tone(220,0.09,0.1,'sawtooth',0,'sfx',120);noiseHit(0.05,0.09,1800)}
  function flip(){tone(620,0.1,0.055,'sine',0,'sfx',940)}
  function overtake(){tone(420,0.14,0.065,'triangle',0,'sfx',880)}
  function lastTruck(){tone(349,0.12,0.08,'triangle',0);tone(440,0.18,0.085,'triangle',0.14)}
  function clockOut(){
    // Crisp timeclock punch + joyful off-the-clock chord!
    tone(1100,0.06,0.11,'triangle',0,'sfx',1560);
    chime([523,659,784,988,1046],0.08,'triangle');
  }
  function wrong(){chime([175,112],0.09,'triangle')}
  function shield(){chime([784,659,988],0.075,'sine')}
  function pawStorm(){chime([392,523,659,784,1046],0.08,'triangle')}
  function mail(){chime([784,1175,988],0.075,'sine')}
  function countdown(final=false){tone(final?880:523,final?0.22:0.11,0.08,'triangle')}
  function cardPick(){chime([523,659,988],0.075,'sine')}
  function badge(){chime([659,880,1046,1318],0.075,'triangle')}
  function gradeStamp(grade){
    tone(120,0.12,0.18,'triangle',0,'sfx',55);
    if(grade==='S')chime([523,659,784,1046,1318],0.08,'triangle');
    else if(grade==='A')chime([523,659,784,1046],0.075,'sine');
    else if(grade==='B')chime([440,554,659],0.07,'sine');
    else chime([330,277,220],0.07,'triangle');
  }
  function purr(){
    const c=ensure();if(!c)return;
    const t=c.currentTime,tn=c.createOscillator(),fl=c.createOscillator();
    const lvl=c.createGain(),dp=c.createGain(),env=c.createGain();
    tn.type='triangle';tn.frequency.setValueAtTime(126,t);tn.frequency.exponentialRampToValueAtTime(98,t+0.56);
    fl.frequency.value=24;lvl.gain.value=0.55;dp.gain.value=0.44;
    fl.connect(dp).connect(lvl.gain);
    env.gain.setValueAtTime(0.001,t);env.gain.linearRampToValueAtTime(0.16,t+0.08);
    env.gain.exponentialRampToValueAtTime(0.001,t+0.68);
    tn.connect(lvl).connect(env).connect(sfxGain);
    tn.start(t);fl.start(t);tn.stop(t+0.7);fl.stop(t+0.7);
  }
  function poke(){chime([330,247],0.065,'triangle')}

  return {ensure,syncGain,setMusic,chime,stamp,crack,flip,overtake,lastTruck,clockOut,wrong,shield,pawStorm,mail,countdown,cardPick,badge,gradeStamp,purr,poke};
}
