(() => {
  const $=id=>document.getElementById(id);
  const library=[
    {id:'reef',title:'Аквариум',genre:'Песочница',color:'#9bdece',caption:'Накорми рыбок и собери три жемчужины.',hint:'Накорми рыбок и лови всплывающие жемчужины. Собери три, чтобы позвать черепашку.'},
    {id:'road',title:'Перекрёстки',genre:'Вождение',color:'#f5be82',unit:'/8',caption:'Проедь восемь перекрёстков.',hint:'Влево и вправо — стрелки или A и D. Газ — пробел или стрелка вверх.'},
    {id:'orbit',title:'Лунный рейс',genre:'На выживание',color:'#c3a6e6',unit:' с',caption:'Увернись от астероидов.',hint:'Коснись поля, чтобы взлететь. Веди корабль пальцем и продержись 45 секунд.'},
    {id:'grove',title:'Пчелиный луг',genre:'На время',color:'#b8d692',unit:'/12',caption:'Собери нектар до заката.',hint:'Коснись светящегося цветка. Собери нектар с 12 цветков за 30 секунд.'}
  ];
  library.push({id:'piano',title:'Фортепиано',genre:'Музыка',color:'#f4b4c5',caption:'Сыграй любимую мелодию.',hint:'Касайся клавиш или скользи по ним. Нажми несколько сразу, чтобы сыграть аккорд.'});
  const paths={
    play:'M5 3h3v2h3v2h3v2h-3v2H8v2H5z',
    sound:'M1 6h3V4h3V2h2v12H7v-2H4v-2H1z M11 5h2v6h-2z M13 2h2v3h-2z M15 5h1v6h-1z M13 11h2v3h-2z',
    mute:'M1 6h3V4h3V2h2v12H7v-2H4v-2H1z M10 5h2v2h2V5h2v2h-2v2h2v2h-2V9h-2v2h-2V9h2V7h-2z',
    back:'M7 2h3v2H8v2H6v1h9v2H6v1h2v2h2v2H7v-2H5v-2H3V9H1V7h2V6h2V4h2z',
    pause:'M3 2h4v12H3z M10 2h4v12h-4z',
    pedal:'M6 1h6v2h2v10h-2v2H4v-2H2v-3h2V5h2z M8 4v5h1V4z M11 4v5h1V4z',
    star:'M7 1h2v3h2v2h4v2h-2v2h-2v4H9v-2H7v2H5v-4H3V8H1V6h4V4h2z'
  };
  library.push({id:'mario',title:'Марио · Мир 1–1',genre:'Платформер',color:'#ffca85',unit:' очк.',caption:'Доберись до флага и замка.',hint:Platform.surfaceHint});
  library.push({id:'paint',title:'Раскраска',genre:'Мастерская',color:'#f9ba97',caption:'Раскрась свой витраж.',hint:'Начни мазок внутри детали. Включи «За контур», чтобы свободно провести кистью через весь рисунок.'});
  function icon(name) {
    return '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="'+paths[name]+'"/></svg>';
  }
  library.push({id:'fruit',title:'Фруктовый взмах',genre:'На время',color:'#f5b87e',unit:' очк.',caption:'Рассекай фрукты на лету.',hint:'Коснись фрукта или разрежь несколько одним взмахом. Сияющий фрукт даёт ещё 5 очков.'});
  document.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon);});
  Pixels.pad($('brand-icon').getContext('2d'));Pixels.handheld($('console-art').getContext('2d'));
  function read(key,fallback) {try{const value=localStorage.getItem('pocket.'+key);return value===null?fallback:value;}catch(e){return fallback;}}
  function write(key,value) {try{localStorage.setItem('pocket.'+key,value);}catch(e){/* Play still works with storage disabled. */}}
  let audible=read('audio','on')==='on',engineEnabled=read('engine','on')==='on',audio;
  const soundDialog=$('sound-dialog'),soundSettings=$('sound-settings');
  function soundUI() {
    soundSettings.querySelector('.icon').innerHTML=icon(audible?'sound':'mute');
    for(const [id,on] of [['sound',audible],['motor-toggle',engineEnabled]]) {
      const button=$(id);
      button.querySelector('strong').textContent=on?'Вкл.':'Выкл.';
      button.setAttribute('aria-pressed',String(on));
    }
    $('motor-toggle').disabled=!audible;
    $('sound-muted').hidden=audible;
  }
  function unlockAudio() {
    if(!audible)return;
    try {
      if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state==='suspended'||audio.state==='interrupted')return audio.resume().catch(()=>{});
    } catch(e) { /* Play still works without Web Audio. */ }
  }
  let rinseBuffer;
  function rinseSound() {
    if(!audible)return;
    let cancelled=false,source=null,level=null;
    const play=()=>{
      if(cancelled || !audible || audio?.state!=='running')return;
      if(!rinseBuffer) {
        const rate=audio.sampleRate;
        rinseBuffer=audio.createBuffer(1,Math.ceil(rate*.78),rate);
        const samples=rinseBuffer.getChannelData(0);
        const bubbles=[[.09,460,.07],[.19,720,.055],[.31,550,.075],[.45,860,.05],[.6,650,.07],[.69,1030,.05]];
        let ripple=0;
        for(let i=0;i<samples.length;i++){
          const t=i/rate;
          ripple=.78*ripple+.22*(Math.random()*2-1);
          let value=t<.71?.24*ripple*Math.sin(Math.PI*t/.71)**1.5:0;
          for(const [start,hz,len] of bubbles) {
            const age=t-start;
            if(age<0||age>=len)continue;
            const x=age/len,phase=2*Math.PI*hz*age*(1-.28*x);
            value+=.072*Math.sin(phase)*Math.min(1,age/.005)*(1-x)**2;
          }
          samples[i]=value;
        }
      }
      source=audio.createBufferSource();level=audio.createGain();source.buffer=rinseBuffer;
      source.connect(level);level.connect(audio.destination);
      source.onended=()=>{source.disconnect();level.disconnect();source=null;level=null;};
      source.start();
    };
    const resume=unlockAudio();
    if(resume)resume.then(play);else play();
    return ()=>{
      cancelled=true;
      if(!source)return;
      const now=audio.currentTime;
      level.gain.setTargetAtTime(0,now,.008);
      source.stop(now+.035);
    };
  }
  let noise;
  function burstSound(boom) {
    if(!noise) {
      noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.5),audio.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    const now=audio.currentTime,len=boom ? .46 : .17;
    const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
    src.buffer=noise;filter.type=boom?'lowpass':'bandpass';
    filter.frequency.setValueAtTime(boom?1500:1150,now);
    if(!boom)filter.frequency.exponentialRampToValueAtTime(6800,now+.05);
    filter.frequency.exponentialRampToValueAtTime(boom?95:1650,now+len);
    gain.gain.setValueAtTime(.001,now);
    gain.gain.exponentialRampToValueAtTime(boom ? .55 : .31,now+(boom ? .005 : .035));
    gain.gain.exponentialRampToValueAtTime(.0001,now+len);
    src.connect(filter);filter.connect(gain);gain.connect(audio.destination);
    src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();};
    src.start(now);src.stop(now+len);
  }
  function sound(kind,frequency) {
    if(!audible || !audio || audio.state!=='running')return;
    if(kind==='platformNote'){
      const note=audio.createOscillator(),volume=audio.createGain(),now=audio.currentTime;
      note.type='triangle';note.frequency.value=frequency;
      volume.gain.setValueAtTime(.0001,now);volume.gain.linearRampToValueAtTime(.043,now+.008);
      volume.gain.exponentialRampToValueAtTime(.0001,now+.15);
      note.connect(volume);volume.connect(audio.destination);note.start(now);note.stop(now+.16);
      note.onended=()=>{note.disconnect();volume.disconnect();};return;
    }
    if(kind==='volley'||kind==='blade'){burstSound(kind==='volley');return;}
    if(kind==='fishCry') {
      const now=audio.currentTime;
      const pitch=.88+Math.random()*.24;
      const voice=audio.createOscillator();
      const volume=audio.createGain();
      voice.type='triangle';
      for(const [t,hz] of [[0,510],[.045,1230],[.093,950],[.13,1120],[.245,490]]) {
        if(t===0) voice.frequency.setValueAtTime(hz*pitch,now);
        else voice.frequency.exponentialRampToValueAtTime(hz*pitch,now+t);
      }
      volume.gain.setValueAtTime(.0001,now);
      volume.gain.linearRampToValueAtTime(.085,now+.017);
      volume.gain.exponentialRampToValueAtTime(.0001,now+.25);
      voice.connect(volume);volume.connect(audio.destination);
      voice.onended=()=>{voice.disconnect();volume.disconnect();};
      voice.start(now);voice.stop(now+.26);
      return;
    }
    if(kind==='crash') {
      const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.65),audio.sampleRate);
      const samples=buffer.getChannelData(0);
      let rumble=0;
      for(let i=0;i<samples.length;i++) {
        const t=i/audio.sampleRate, noise=Math.random()*2-1;
        rumble=.94*rumble+.06*noise;
        samples[i]=.38*noise*Math.exp(-18*t)+rumble*Math.exp(-6*t)
          +.24*Math.sin(2*Math.PI*(48*t+2*(1-Math.exp(-25*t))))*Math.exp(-12*t);
      }
      const hit=audio.createBufferSource();
      hit.buffer=buffer;
      hit.connect(audio.destination);
      hit.onended=()=>hit.disconnect();
      hit.start();
      return;
    }
    const notes={open:[330,495,.09],score:[587,880,.13],water:[510,180,.12],wing:[240,360,.07],end:[349,247,.22],pause:[330,290,.06],slice:[960,145,.085]};
    const [start,end,len]=kind==='jump'?[185,670,.13]:notes[kind];const now=audio.currentTime;
    const osc=audio.createOscillator(),gain=audio.createGain();
    osc.type=kind==='water'?'sine':'triangle';osc.frequency.setValueAtTime(start,now);osc.frequency.exponentialRampToValueAtTime(end,now+len);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.065,now+.009);gain.gain.exponentialRampToValueAtTime(.0001,now+len);
    osc.connect(gain);gain.connect(audio.destination);osc.start(now);osc.stop(now+len+.01);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
  }
  let motor=null;
  function engine(pressed,speed) {
    if(!pressed || !engineEnabled || !audible || !audio || audio.state!=='running') {
      if(motor) {
        motor.level.gain.setTargetAtTime(0,audio.currentTime,.015);
        motor.tone.stop(audio.currentTime+.08);
        motor=null;
      }
      return;
    }
    if(!motor) {
      const tone=audio.createOscillator(),level=audio.createGain(),filter=audio.createBiquadFilter();
      tone.type='sawtooth';
      filter.type='lowpass';filter.frequency.value=460;
      level.gain.setValueAtTime(0,audio.currentTime);
      level.gain.setTargetAtTime(.085,audio.currentTime,.022);
      tone.connect(filter);filter.connect(level);level.connect(audio.destination);
      tone.frequency.value=55+speed*2.35;
      tone.onended=()=>{tone.disconnect();filter.disconnect();level.disconnect();};
      tone.start();motor={tone,level};
    }
    motor.tone.frequency.setTargetAtTime(55+speed*2.35,audio.currentTime,.045);
  }
  soundUI();
  soundSettings.onclick=()=>soundDialog.showModal();
  $('sound-done').onclick=()=>soundDialog.close();
  $('sound').onclick=()=>{
    audible=!audible;
    write('audio',audible?'on':'off');soundUI();
    if(audible) {
      const resume=unlockAudio();
      if(resume)resume.then(()=>sound('open'));else sound('open');
    }
  };
  $('motor-toggle').onclick=()=>{
    engineEnabled=!engineEnabled;
    write('engine',engineEnabled?'on':'off');soundUI();
  };

  const covers=[];
  library.forEach(item=>{
    const btn=document.createElement('button');btn.className='card';btn.style.setProperty('--tint',item.color);
    btn.setAttribute('aria-label','Играть — '+item.title);
    btn.innerHTML='<canvas class="cover" aria-hidden="true"></canvas><span class="card-info"><span><span class="genre"></span><strong class="card-title"></strong><span class="caption"></span></span><span class="play-key icon">'+icon('play')+'</span></span>';
    btn.querySelector('.genre').textContent=item.genre;btn.querySelector('.card-title').textContent=item.title;
    btn.querySelector('.caption').textContent=item.caption;
    const canvas=btn.querySelector('canvas');$('shelf').appendChild(btn);covers.push({canvas,id:item.id});
    btn.onclick=()=>openGame(item,btn);
  });
  function drawCovers() {
    for(const {canvas,id} of covers) {
      const bounds=canvas.getBoundingClientRect();if(!bounds.width||!bounds.height)continue;
      const h=94,w=Math.max(100,Math.round(h*bounds.width/bounds.height));
      canvas.width=w;canvas.height=h;Pixels.cover(canvas.getContext('2d'),w,h,id);
    }
  }
  const canvas=$('world'),ctx=canvas.getContext('2d');
  let current=null,game=null,mode='menu',lastCard=null,lastFrame=0,frameId=0;
  let worldPointer=null,orbitKeys=new Set(),lastHud='';
  function hud(...values) {
    const signature=values.join('|');if(lastHud===signature)return;lastHud=signature;
    const el=$('hud');
    values.forEach((v,i)=>{const span=el.children[i]||el.appendChild(document.createElement('span'));span.textContent=v;});
    while(el.children.length>values.length)el.lastChild.remove();
  }
  function sizeWorld() {
    if(game && game.layout){game.layout();return;}
    if(!game || !game.draw)return;
    const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;
    const h=320,w=Math.max(90,Math.round(h*b.width/b.height));
    if(canvas.width!==w||canvas.height!==h) {
      canvas.width=w;canvas.height=h;ctx.imageSmoothingEnabled=false;game.resize(w,h);game.draw(ctx);
    }
  }
  function run(now) {
    frameId=0;if(mode!=='play')return;
    let remaining=Math.min(.09,Math.max(0,(now-lastFrame)/1000));
    lastFrame=now;
    while(remaining>0 && mode==='play') {const dt=Math.min(remaining,1/60);game.update(dt);remaining-=dt;}
    game.draw(ctx);
    if(mode==='play')frameId=requestAnimationFrame(run);
  }
  function startLoop() {
    if(!game.update)return;
    cancelAnimationFrame(frameId);lastFrame=performance.now();frameId=requestAnimationFrame(run);
  }
  function release() {
    padInputs.clear();
    for(const b of $('platform-pad').children)b.classList.remove('held');
    worldPointer=null;orbitKeys.clear();
    roadInputs.clear();
    for(const button of $('road-pad').children)button.classList.remove('held');
    if(game && game.release)game.release();
  }
  function noPause(id) {return id==='piano'||id==='reef'||id==='paint';}
  $('feed').onclick=()=>{
    if(mode!=='play' || current.id!=='reef')return;
    unlockAudio();game.feed();
  };
  function gameHint(text) {
    $('hint').textContent=text;
    $('world').setAttribute('aria-label',current.title+'. '+text);
  }
  function openGame(item,button) {
    stopFireworks();
    $('play').classList.toggle('road-play',item.id==='road');
    soundSettings.hidden=true;
    $('platform-pad').hidden=item.id!=='mario';
    $('play').classList.toggle('platform-play',item.id==='mario');
    release();current=item;lastCard=button;unlockAudio();sound('open');
    $('library').hidden=true;$('play').hidden=false;$('overlay').hidden=true;
    document.body.classList.add('playing');document.documentElement.style.setProperty('--accent',item.color);
    $('game-title').textContent=item.title;gameHint(item.hint);
    $('hint').hidden=item.id==='reef'||item.id==='road';
    const instrument=item.id==='piano';
    $('feed').hidden=item.id!=='reef';
    $('pause').hidden=$('pause').disabled=noPause(item.id);
    const painting=item.id==='paint';
    document.body.classList.toggle('painting',painting);
    $('piano').hidden=!instrument;$('paint').hidden=!painting;
    $('frame').classList.toggle('paint-frame',painting);
    canvas.hidden=instrument||painting;$('hud').hidden=canvas.hidden;
    mode='play';lastHud='';
    if(painting) game=Coloring.open($('paint'),read,write,rinseSound);
    else if(instrument) game=Piano.open($('piano'),()=>{unlockAudio();return audible?audio:null;},()=>mode==='play');
    else game=Games[item.id]({hud,finish,sound,engine,hint:gameHint});
    canvas.width=0;sizeWorld();window.scrollTo(0,0);
    if(item.id==='road'){showGarage();return;}
    startLoop();
    $('library-back').focus({preventScroll:true});
  }
  function showGarage() {
    mode='garage';$('pause').disabled=true;$('road-pad').hidden=true;
    const list=$('road-cars');list.replaceChildren();
    game.cars.forEach((car,i)=>{
      const button=document.createElement('button'),preview=document.createElement('canvas');
      preview.width=20;preview.height=28;preview.setAttribute('aria-hidden','true');
      game.preview(preview.getContext('2d'),i);button.append(preview,car.name);
      button.onclick=()=>{
        if(mode!=='garage')return;
        game.choose(i);$('garage').hidden=true;$('road-pad').hidden=false;
        $('pause').disabled=false;mode='play';unlockAudio();sound('open');
        game.draw(ctx);startLoop();$('pause').focus({preventScroll:true});
      };
      list.appendChild(button);
    });
    $('garage').hidden=false;list.firstElementChild.focus({preventScroll:true});
  }
  function toMenu() {
    if(!game)return;
    stopFireworks();
    $('garage').hidden=true;$('road-pad').hidden=true;
    release();cancelAnimationFrame(frameId);mode='menu';game=null;current=null;
    $('play').hidden=true;$('overlay').hidden=true;$('library').hidden=false;document.body.classList.remove('playing','painting');
    soundSettings.hidden=false;drawCovers();if(lastCard)lastCard.focus({preventScroll:true});window.scrollTo(0,0);
  }
  function dialog(title,detail,action,symbol) {
    release();cancelAnimationFrame(frameId);$('dialog-title').textContent=title;$('dialog-text').textContent=detail;
    $('primary').textContent=action;$('overlay').querySelector('.dialog-symbol').innerHTML=icon(symbol);
    $('overlay').hidden=false;$('pause').disabled=true;$('primary').focus({preventScroll:true});
  }
  function pause() {
    if(mode!=='play')return;
    // Free play has no pause dialog. Release held input on blur or sleep.
    if(noPause(current.id)){release();return;}
    mode='pause';dialog('Пауза',current.title,'Продолжить','pause');
  }
  function resume() {
    $('overlay').hidden=true;$('pause').disabled=false;mode='play';unlockAudio();startLoop();$('pause').focus({preventScroll:true});
  }
  let celebrationFrame=0;
  function stopFireworks() {
    cancelAnimationFrame(celebrationFrame);
    $('fireworks').hidden=true;
  }
  function celebrate() {
    const surface=$('fireworks');
    surface.hidden=false;
    const bounds=surface.getBoundingClientRect();
    surface.width=Math.max(1,Math.round(bounds.width));surface.height=Math.max(1,Math.round(bounds.height));
    const pen=surface.getContext('2d'),start=performance.now();
    const volleys=[[.23,.22,'#ffb96a'],[.76,.28,'#86e9ec'],[.47,.16,'#e6a3ff']];
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let fired=0;
    function frame(now) {
      const t=(now-start)/1000;
      pen.clearRect(0,0,surface.width,surface.height);
      if(t>=1.8){stopFireworks();return;}
      volleys.forEach(([x,y,color],i)=>{
        const age=t-i*.37;
        if(age<0||age>1)return;
        if(fired===i){sound('volley');fired++;}
        const cx=x*surface.width,cy=y*surface.height;
        pen.strokeStyle=color;pen.lineWidth=2;pen.globalAlpha=1-age;
        for(let j=0;j<20;j++){
          const angle=j*Math.PI/10+i,spread=(j%2?54:39)*(reduced ? .3 : 1);
          const radius=4+spread*(1-Math.exp(-3*age));
          const dx=Math.cos(angle),dy=Math.sin(angle),fall=age*age*(reduced?0:26);
          pen.beginPath();pen.moveTo(cx+dx*radius*.82,cy+dy*radius*.82+fall);
          pen.lineTo(cx+dx*radius,cy+dy*radius+fall);pen.stroke();
        }
      });
      celebrationFrame=requestAnimationFrame(frame);
    }
    celebrationFrame=requestAnimationFrame(frame);
  }
  function finish(title,reason,value,won=true) {
    if(mode!=='play')return;
    mode='result';const key='best.'+current.id;
    const best=Math.max(Number(read(key,'0'))||0,value);write(key,String(best));
    dialog(title,reason+' Результат '+value+current.unit+'. Рекорд '+best+current.unit+'.','Играть снова','star');
    if(won)celebrate();
  }
  $('brand').onclick=toMenu;$('library-back').onclick=toMenu;$('secondary').onclick=toMenu;
  $('pause').onclick=()=>{sound('pause');pause();};
  $('primary').onclick=()=>{if(mode==='pause')resume();else if(mode==='result')openGame(current,lastCard);};
  window.arcadeBack=()=>{
    if(soundDialog.open){soundDialog.close();return true;}
    if(mode==='menu')return false;
    if(mode==='play' && !noPause(current.id))pause();else toMenu();
    return true;
  };
  window.arcadeSleep=()=>{stopFireworks();pause();if(audio && audio.state==='running')audio.suspend().catch(()=>{});};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)window.arcadeSleep();});
  window.addEventListener('blur',pause);
  function point(e,handle=game.point) {
    if(!handle)return;
    const b=canvas.getBoundingClientRect();handle((e.clientX-b.left)*canvas.width/b.width,(e.clientY-b.top)*canvas.height/b.height);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(mode!=='play'||worldPointer!==null||e.button!==0)return;
    unlockAudio();worldPointer=e.pointerId;canvas.setPointerCapture(e.pointerId);point(e);
  });
  canvas.addEventListener('pointermove',e=>{
    if(mode!=='play'||worldPointer!==e.pointerId)return;
    if(game.drag)point(e,game.drag);
    else if(current.id==='orbit')point(e);
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(name=>canvas.addEventListener(name,e=>{
    if(e.pointerId!==worldPointer)return;
    if(game.drag){
      if(name==='pointerup')point(e,game.drag);
      game.release();
    }
    worldPointer=null;
  }));
  // Track fingers and keys independently: releasing one source shouldn't cancel another.
  const roadInputs=new Map();
  const roadKeys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'gas',KeyW:'gas',Space:'gas'};
  function roadInput(id,move) {
    if(move)roadInputs.set(id,move);else roadInputs.delete(id);
    const held=Array.from(roadInputs.values());
    game.gas(held.includes('gas'));
    game.steer(Number(held.includes('right'))-Number(held.includes('left')));
    for(const button of $('road-pad').children)button.classList.toggle('held',held.includes(button.dataset.road));
  }
  for(const button of $('road-pad').children) {
    button.onpointerdown=e=>{
      if(mode!=='play'||current.id!=='road'||e.button!==0)return;
      e.preventDefault();unlockAudio();button.setPointerCapture(e.pointerId);
      roadInput(e.pointerId,button.dataset.road);
    };
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
      if(roadInputs.has(e.pointerId))roadInput(e.pointerId);
    };
  }
  const padInputs=new Map();
  const keyMoves={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'down',KeyS:'down',ShiftLeft:'run',ShiftRight:'run',KeyX:'run',Space:'jump',ArrowUp:'jump',KeyZ:'jump'};
  function padInput(id,move,on) {
    if(on)padInputs.set(id,move);else padInputs.delete(id);
    const pressed=Array.from(padInputs.values()).includes(move);
    game.press(move,pressed);
    $('platform-pad').querySelector('[data-move="'+move+'"]').classList.toggle('held',pressed);
  }
  for(const button of $('platform-pad').children){
    button.onpointerdown=e=>{
      if(mode!=='play'||!game.press||e.button!==0)return;
      e.preventDefault();unlockAudio();button.setPointerCapture(e.pointerId);padInput(e.pointerId,button.dataset.move,true);
    };
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
      if(padInputs.has(e.pointerId))padInput(e.pointerId,button.dataset.move,false);
    };
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && mode!=='menu'){e.preventDefault();if(!e.repeat)window.arcadeBack();return;}
    if(mode!=='play')return;
    if(game.press && keyMoves[e.code]){e.preventDefault();if(!e.repeat)padInput(e.code,keyMoves[e.code],true);return;}
    if(current.id==='road' && roadKeys[e.code]){e.preventDefault();if(!e.repeat)roadInput(e.code,roadKeys[e.code]);return;}
    if(current.id==='orbit'&&['ArrowLeft','ArrowRight'].includes(e.code)){
      e.preventDefault();orbitKeys.add(e.code);game.steer(Number(orbitKeys.has('ArrowRight'))-Number(orbitKeys.has('ArrowLeft')));
    }
  });
  document.addEventListener('keyup',e=>{
    if(mode!=='play')return;
    if(game.press && padInputs.has(e.code)){e.preventDefault();padInput(e.code,keyMoves[e.code],false);return;}
    if(current.id==='road' && roadInputs.has(e.code)){e.preventDefault();roadInput(e.code);return;}
    if(current.id==='orbit'&&orbitKeys.delete(e.code))game.steer(Number(orbitKeys.has('ArrowRight'))-Number(orbitKeys.has('ArrowLeft')));
  });
  function layout() {if(mode==='menu')drawCovers();else sizeWorld();}
  window.addEventListener('resize',layout);
  if(window.ResizeObserver){const observer=new ResizeObserver(layout);observer.observe($('frame'));observer.observe($('shelf'));}
  drawCovers();
})();
