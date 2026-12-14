// World coordinates are in blocks. Actors use their feet as their vertical origin.
const Platform = (() => {
  const floor=13, pole=198.5, door=204.5;
  const cave={ceiling:2,entryX:3.5,entryY:5,exitX:15,exitY:12};
  const surfaceHint='Удерживай прыжок, чтобы прыгнуть выше. Нажми ▼ на четвёртой трубе, чтобы найти секрет.';
  const caveHint='Выход справа: запрыгни на зелёную трубу, и Марио вернётся наверх.';
  const gaps=[[69,71],[86,89],[153,155]];
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const key=(x,y)=>x+','+y;
  const colors={r:'#d83e32',b:'#284e84',h:'#614235',s:'#ffcb93',k:'#332e38',y:'#ffde6e',w:'#fff4da'};
  const standing=[
    '    rrrrr   ','   rrrrrrrr ','   hhssks   ','  hshssks ss','  hshsssss s','   ss hhhh  ',
    '    sssss   ','  rrbrrbrr  ',' rrrbrrbrrr ',' ss byyb ss ',' s  bbbb  s ','   bbbbbb   ','   bb  bb   ','  hhh  hhh  '];
  const walker=['    hhhh    ','   hyyyyh   ','  hyyyyyyh  ',' hyykyykyyh ','hyywwyywwyyh',' hhhhhhhhhh ','   ssssss   ','  kkk  kkk  '];
  const running=standing.slice(0,11).concat(['   bbbbbbb  ','  bb   bbhh ',' hhhh       ']);
  const airborne=standing.slice(0,11).concat(['  bbbbbbbb  ',' hh    bbb  ','        hh  ']);
  const skyNotes=[72,0,76,79,0,76,81,79,74,0,77,81,79,0,76,74,72,76,0,79,83,81,79,76,74,77,0,71,72,0,67,0];
  const caveNotes=[48,0,55,0,51,58,0,55,46,0,53,0,50,0,55,0];
  function stamp(c,rows,x,y,width,height,flip=false,fire=false) {
    c.save();c.translate(x,y);c.scale((flip?-1:1)*width/rows[0].length,height/rows.length);
    for(let i=0;i<rows.length;i++)for(let j=0;j<rows[i].length;j++){
      const p=rows[i][j];if(p===' ')continue;
      c.fillStyle=fire&&p==='r'?'#ffefd3':fire&&p==='b'?'#d84e38':colors[p];c.fillRect(j-rows[0].length/2,i-rows.length,1.02,1.02);
    }
    c.restore();
  }
  function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function cover(c,w,h){
    rect(c,0,0,w,h,'#80c4ef');Pixels.oval(c,w*.72,19,19,8,'#fff4dd');
    Pixels.poly(c,[[0,h],[w*.22,h*.46],[w*.5,h],[w*.72,h*.54],[w,h]],'#78b881');
    rect(c,0,h*.84,w,h*.16,'#b26b4c');rect(c,0,h*.83,w,3,'#eeb379');
    rect(c,w*.72,h*.58,23,h*.25,'#30885e');rect(c,w*.72-2,h*.54,27,6,'#68bd6f');
    rect(c,w*.39,16,16,16,'#e7943e');c.fillStyle='#ffefb0';c.font='bold 14px monospace';c.fillText('?',w*.39+4,29);
    stamp(c,standing,w*.45,h*.78,28,33);stamp(c,walker,w*.60,h*.84,17,14);
  }
  function makeMap(cellar){
    const tiles=new Map(), foes=[], items=[];
    const put=(x,y,type)=>tiles.set(key(x,y),type);
    if(cellar){
      for(let x=0;x<18;x++){
        put(x,floor,'stone');put(x,cave.ceiling,'stone');
        if(x<2)for(let y=3;y<13;y++)put(x,y,'stone');
        if(x>=5 && x<=11){put(x,12,'brick');for(let y=8;y<=10;y++)items.push({type:'coin',x:x+.5,y:y+.8});}
      }
      put(cave.exitX,cave.exitY,'rim');put(cave.exitX+1,cave.exitY,'rim');return {tiles,foes,items};
    }
    for(let x=0;x<212;x++)if(!gaps.some(([a,b])=>x>=a && x<b))put(x,floor,'ground');
    for(const x of [16,21,23,78,94,106,109,112,170])put(x,9,'coinBox');
    for(const x of [20,22,24,77,79,100,101,118,129,130,168,169,171])put(x,9,'brick');
    for(let x=80;x<=87;x++)put(x,5,'brick');
    for(const x of [91,92,93,121,122,123,128,131])put(x,5,'brick');
    put(22,5,'coinBox');put(21,9,'power');put(78,9,'power');put(109,5,'power');
    put(94,5,'coinBox');put(94,9,'coinBrick');put(101,9,'starBox');put(129,5,'coinBox');put(130,5,'coinBox');put(64,8,'hidden');
    for(const [x,height] of [[28,2],[38,3],[46,4],[57,4],[163,2],[179,2]]){
      for(let j=0;j<height;j++)for(let i=0;i<2;i++)put(x+i,floor-height+j,j===0?'rim':'pipe');
    }
    for(const [x,steps,descending] of [[134,4,false],[140,4,true],[148,4,false],[155,4,true],[181,8,false]]){
      for(let i=0;i<steps;i++)for(let j=1;j<=(descending?steps-i:i+1);j++)put(x+i,floor-j,'stone');
    }
    for(let j=1;j<=8;j++)put(189,floor-j,'stone');put(198,12,'stone');
    for(const x of [22,40,50,52,80,82,96,98,107,114,116,124,126,128,130,174,176]){
      foes.push({x:x+.5,y:x===80||x===82?5:floor,vx:-1.55,vy:0,w:.84,h:.86,type:x===107?'turtle':'walker'});
    }
    return {tiles,foes,items};
  }
  function play(env){
    let map=makeMap(false),surface=map,cellar=false,p,cam=0,view=16,unit=16,height=240;
    let lives=3,coins=0,score=0,clock=400,checkpoint=false,phase='play',delay=0,time=0;
    let form=0,invul=0,star=0,ground=false,facing=1,jumpBuffer=0,shotDelay=0,flagY=3;
    const held=new Set(), sparks=[], shots=[],bumps=new Map();
    let beat=0,nextNote=.45,coinBrickUntil=0;
    function spawn(x,y){p={x,y,w:.76,h:form?1.8:.94,vx:0,vy:0};ground=false;jumpBuffer=0;cam=clamp(x-view*.35,0,Math.max(0,(cellar?18:211)-view));}
    spawn(3,floor);
    function coin(){score+=200;coins++;if(coins===100){coins=0;lives++;}env.sound('score');}
    function debris(x,y,n,col){for(let i=0;i<n;i++)sparks.push({x,y,vx:(i%4-1.5)*2,vy:-4-i%3,life:.45,color:col});}
    function die(){
      if(phase!=='play')return;
      phase='death';delay=1.1;lives--;p.vy=-8;env.sound('end');
    }
    function secret(enter){
      cellar=enter;map=enter?makeMap(true):surface;shots.length=0;sparks.length=0;
      // Leave space under the ceiling even when Mario is powered up.
      spawn(enter?cave.entryX:164,enter?cave.entryY:11);
      env.hint(enter?caveHint:surfaceHint);env.sound('wing');
    }
    function press(action,on){
      if(!on){held.delete(action);return;}
      if(held.has(action)||phase!=='play')return;
      held.add(action);
      if(action==='jump')jumpBuffer=.13;
      if(action==='run' && form===2 && shots.length<2 && shotDelay<=0){
        shots.push({x:p.x+facing*.52,y:p.y-.8,w:.32,h:.32,vx:facing*12,vy:0});shotDelay=.2;env.sound('wing');
      }
    }
    function hitBlock(x,y,type){
      if(type==='coinBrick'){
        if(!coinBrickUntil)coinBrickUntil=time+3.8;
        if(time>=coinBrickUntil)map.tiles.set(key(x,y),'used');
        bumps.set(key(x,y),time);coin();debris(x+.5,y-.1,5,'#ffde63');return;
      }
      if(['brick','power','coinBox','starBox','hidden'].includes(type))bumps.set(key(x,y),time);
      if(type==='brick'){
        if(form){map.tiles.delete(key(x,y));score+=50;debris(x+.5,y+.5,8,'#df9056');}
        else debris(x+.5,y+1,2,'#d7ac82');
        return;
      }
      if(!['power','coinBox','starBox','hidden'].includes(type))return;
      map.tiles.set(key(x,y),'used');
      if(type==='coinBox'){coin();debris(x+.5,y-.1,5,'#ffde63');return;}
      const kind=type==='hidden'?'life':type==='starBox'?'star':form?'flower':'mushroom';
      map.items.push({type:kind,x:x+.5,y:y+.8,w:.85,h:.85,vx:kind==='flower'?0:2.4,vy:0,emerge:.4});
      env.sound('wing');
    }
    function blocks(a,cb,hidden=false){
      for(let y=Math.floor(a.y-a.h);y<=Math.floor(a.y-.00001);y++)
        for(let x=Math.floor(a.x-a.w/2);x<=Math.floor(a.x+a.w/2-.00001);x++){
          const type=map.tiles.get(key(x,y));if(type && (hidden||type!=='hidden'))cb(x,y,type);
        }
    }
    function move(a,dt,player=false){
      const dx=a.vx*dt,dy=a.vy*dt;
      a.x+=dx;let wall=false,land=false;
      if(dx)blocks(a,x=>{a.x=dx>0?Math.min(a.x,x-a.w/2):Math.max(a.x,x+1+a.w/2);wall=true;});
      const oldTop=a.y-a.h;
      a.y+=dy;
      if(dy)blocks(a,(x,y,t)=>{
        if(dy>0){a.y=Math.min(a.y,y);land=true;}
        else if(oldTop>=y+1-.001){a.y=Math.max(a.y,y+1+a.h);if(player)hitBlock(x,y,t);else if(t==='hidden')return;}
        else return;
        a.vy=0;
      },player && dy<0);
      return {wall,land};
    }
    const touches=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)/2 && a.y>b.y-b.h && a.y-a.h<b.y;
    function enemies(dt,oldFeet){
      for(const f of map.foes){
        if(f.dead||f.x>cam+view+1||f.x<cam-2)continue;
        f.vy+=30*dt;if(move(f,dt).wall)f.vx*=-1;
        if(f.y>17){f.dead=true;continue;}
        if(f.type==='shell'&&f.vx)for(const other of map.foes){
          if(!other.dead && other!==f && touches(f,other)){other.dead=true;score+=200;}
        }
        if(!touches(p,f))continue;
        if(star>0){f.dead=true;score+=100;continue;}
        if(p.vy>=0 && oldFeet<=f.y-f.h+.24){
          p.vy=held.has('jump')?-10:-6;ground=false;score+=100;env.sound('wing');
          if(f.type==='turtle'){f.type='shell';f.vx=0;f.h=.6;}
          else if(f.type==='shell'){f.vx=f.vx?0:facing*9;invul=.25;}
          else f.dead=true;
        }else if(invul<=0){
          if(f.type==='shell'&&!f.vx){f.vx=f.x>=p.x?9:-9;invul=.25;}
          else if(form){form=0;p.h=.94;invul=1.8;env.sound('water');}
          else {die();return;}
        }
      }
    }
    function pickups(dt){
      for(const a of map.items){
        if(a.dead)continue;
        if(a.type==='coin'){if(Math.abs(a.x-p.x)<.65 && a.y>p.y-p.h-.3 && a.y<p.y+.3){a.dead=true;coin();}continue;}
        if(a.emerge>0){const step=Math.min(a.emerge,dt);a.y-=step*2;a.emerge-=step;continue;}
        a.vy+=30*dt;const contact=move(a,dt);
        if(contact.wall)a.vx*=-1;if(contact.land && a.type==='star')a.vy=-10;
        if(a.y>16){a.dead=true;continue;}
        if(!touches(p,a))continue;
        a.dead=true;score+=1000;env.sound('score');
        if(a.type==='life')lives++;
        else if(a.type==='star')star=9;
        else form=a.type==='flower'?2:Math.max(form,1);
      }
    }
    function update(dt){
      time+=dt;
      if(phase==='done')return;
      if(phase==='death'){
        p.y+=p.vy*dt;p.vy+=23*dt;
        if((delay-=dt)<=0){
          if(!lives){phase='done';env.finish('Игра окончена','Попробуй ещё раз пройти мир 1–1.',score);return;}
          form=0;star=0;invul=1;cellar=false;map=surface=makeMap(false);clock=400;phase='play';coinBrickUntil=0;shots.length=sparks.length=0;bumps.clear();spawn(checkpoint?72:3,floor);env.hint(surfaceHint);
        }
      }else if(phase==='flag'){
        p.y=Math.min(floor,p.y+6*dt);flagY=Math.min(11,flagY+7*dt);
        if(p.y===floor)p.x=Math.min(door,p.x+4*dt);
        if(p.x===door){score+=Math.ceil(clock)*50;phase='done';env.finish('Мир 1–1 пройден!','Флаг спущен. Бонус за оставшееся время начислен.',score);}
      }else{
        clock-=dt*2.5;invul-=dt;star-=dt;shotDelay-=dt;
        nextNote-=dt;
        if(nextNote<=0){
          const notes=cellar?caveNotes:skyNotes, note=notes[beat++%notes.length];
          nextNote+=star>0 ? .11 : clock<100 ? .15 : .19;
          if(note)env.sound('platformNote',440*2**((note-69)/12));
        }
        if(clock<=0){die();return;}
        const crouch=ground&&form&&held.has('down');
        const targetH=form&&!crouch?1.8:.94;
        if(targetH<=p.h)p.h=targetH;
        else {let clear=true;blocks({...p,h:targetH},()=>{clear=false;});if(clear)p.h=targetH;}
        const dir=Number(held.has('right'))-Number(held.has('left'));
        const target=crouch?0:dir*(held.has('run')?10.3:6.4);
        const accel=ground?(dir?23:34):16;
        p.vx+=clamp(target-p.vx,-accel*dt,accel*dt);if(dir)facing=dir;
        if(!cellar&&ground&&held.has('down')&&p.x>57.3&&p.x<58.7&&p.y===9){secret(true);return;}
        if(ground&&jumpBuffer>0){p.vy=Math.abs(p.vx)>7?-16:-15.3;jumpBuffer=0;ground=false;env.sound('jump');}
        jumpBuffer-=dt;
        p.vy=Math.min(19,p.vy+(p.vy<0?(held.has('jump')?24:60):34)*dt);
        const oldFeet=p.y,contact=move(p,dt,true);ground=contact.land;if(contact.wall)p.vx=0;
        p.x=clamp(p.x,cam+p.w/2,(cellar?17:210)-p.w/2);
        cam=Math.max(cam,clamp(p.x-view*.39,0,Math.max(0,(cellar?18:211)-view)));
        if(cellar&&ground&&p.y===cave.exitY&&p.x>cave.exitX+.2&&p.x<cave.exitX+1.8){secret(false);return;}
        if(!cellar&&p.x>72)checkpoint=true;
        if(p.y>16){die();return;}
        for(const s of shots){
          s.vy+=28*dt;const hit=move(s,dt);if(hit.land)s.vy=-7;
          if(hit.wall||s.x<cam||s.x>cam+view||s.y>16)s.dead=true;
          if(!s.dead)for(const f of map.foes)if(!f.dead&&touches(s,f)){f.dead=s.dead=true;score+=100;break;}
        }
        for(let i=shots.length-1;i>=0;i--)if(shots[i].dead)shots.splice(i,1);
        enemies(dt,oldFeet);if(phase==='play')pickups(dt);
        if(!cellar&&phase==='play'&&p.x>=pole-.4){
          const elevation=floor-p.y;
          phase='flag';p.x=pole;facing=1;
          score+=elevation>=9?5000:elevation>=6?2000:elevation>=4?800:elevation>=2?400:100;
          env.sound('score');
        }
      }
      for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=20*dt;if((s.life-=dt)<=0)sparks.splice(i,1);}
      env.hud('1–1 · ♥ '+lives,'Монеты · '+coins,'Очки · '+score,'Время · '+Math.max(0,Math.ceil(clock)));
    }
    function tile(c,x,y,t){
      if(t==='hidden')return;
      if(t==='coinBrick'||t==='starBox')t='brick';
      const impact=bumps.get(key(x,y));
      if(impact!==undefined && time-impact<.2)y-=.24*Math.sin(Math.PI*(time-impact)/.2);
      if(t==='rim'||t==='pipe'){
        rect(c,x,y,1,1,'#24634c');rect(c,x+.07,y,.85,.98,'#3da458');rect(c,x+.16,y,.18,.98,'#9ada78');
        if(t==='rim')rect(c,x,y,1,.12,'#b3e984');return;
      }
      if(['brick','ground','stone'].includes(t)){
        const base=cellar?'#6194b7':t==='stone'?'#ca9167':'#ce794c';
        rect(c,x,y,1,1,cellar?'#2d4d70':'#78483f');
        rect(c,x+.04,y+.05,.91,.86,base);
        rect(c,x+.04,y+.05,.91,.10,cellar?'#a7d2d7':'#f0b37b');
        if(t!=='stone'){rect(c,x,y+.48,1,.09,'#814c46');rect(c,x+.53,y+.1,.08,.38,'#814c46');rect(c,x+.23,y+.55,.08,.38,'#814c46');}
        return;
      }
      rect(c,x,y,1,1,'#92543f');rect(c,x+.07,y+.06,.84,.83,t==='used'?'#b98d6a':'#ffb947');
      if(t!=='used'){c.fillStyle='#784733';c.font='bold .78px monospace';c.textAlign='center';c.fillText('?',x+.5,y+.76);}
    }
    function draw(c){
      c.save();
      c.scale(unit,unit);c.translate(0,height/unit-15);
      rect(c,0,15-height/unit,view,height/unit,cellar?'#26314e':'#8bcdf0');
      if(!cellar){
        for(let i=Math.floor(cam*.32/12)-1;i<(cam*.32+view)/12+1;i++){
          const x=i*12-cam*.32;
          rect(c,x+3,2,2.4,.65,'#fff7e2');rect(c,x+3.5,1.65,1.25,1,'#fff7e2');
          c.fillStyle='#83bd8e';c.beginPath();c.moveTo(x,13);c.quadraticCurveTo(x+2,5.9,x+5,13);c.fill();
        }
      }
      c.translate(-cam,0);
      if(!cellar){
        rect(c,pole,2.8,.14,9.3,'#488557');rect(c,pole-.09,2.66,.35,.32,'#fadb78');
        c.fillStyle='#f9f8ce';c.beginPath();c.moveTo(pole,flagY);c.lineTo(pole-1.6,flagY+.48);c.lineTo(pole,flagY+.98);c.fill();
        for(let j=0;j<3;j++)for(let i=0;i<5;i++)tile(c,202+i,12-j,'brick');
        for(const x of [202,204,206])tile(c,x,9,'brick');
        rect(c,door-.5,11.4,1,1.6,'#513a41');rect(c,door-.3,11.15,.6,.35,'#513a41');
      }
      for(let x=Math.floor(cam);x<=Math.ceil(cam+view);x++)for(let y=2;y<=13;y++){
        const t=map.tiles.get(key(x,y));if(t){tile(c,x,y,t);if(y===13)tile(c,x,14,t);}
      }
      if(cellar){
        const x=cave.exitX+1,y=cave.exitY;
        c.fillStyle='#bcffd8';c.font='bold .56px sans-serif';c.textAlign='center';c.fillText('Выход',x,y-1.6);
        c.beginPath();c.moveTo(x-.24,y-1.38);c.lineTo(x+.24,y-1.38);c.lineTo(x,y-1.08);c.fill();
      }
      for(const a of map.items){
        if(a.dead||a.x<cam-1||a.x>cam+view+1)continue;
        const x=a.x,y=a.y;
        if(a.type==='coin'){rect(c,x-.23,y-.68,.46,.68,'#ffb52e');rect(c,x-.07,y-.58,.12,.43,'#fff49a');}
        else if(a.type==='star'){c.font='bold 1.1px sans-serif';c.fillStyle='#ffe34c';c.textAlign='center';c.fillText('★',x,y);}
        else {rect(c,x-.23,y-.48,.46,.47,'#ffe0ab');rect(c,x-.45,y-.7,.9,.32,a.type==='life'?'#43aa61':'#e65144');rect(c,x-.29,y-.89,.58,.23,a.type==='flower'?'#ffcd53':'#f8a77a');rect(c,x-.29,y-.64,.19,.16,'#fff3d4');}
      }
      for(const f of map.foes)if(!f.dead&&f.x>=cam-1&&f.x<cam+view+1){
        if(f.type==='walker')stamp(c,walker,f.x,f.y,.98,.89,Math.sin(time*8)>0);
        else {rect(c,f.x-.42,f.y-.62,.84,.53,'#37865c');rect(c,f.x-.25,f.y-.75,.5,.28,'#a5cf74');rect(c,f.x-.39,f.y-.12,.78,.12,'#edc576');if(f.type==='turtle')rect(c,f.x-.4,f.y-1.04,.43,.42,'#e7b963');}
      }
      for(const s of sparks)rect(c,s.x,s.y,.16,.15,s.color);
      for(const s of shots)rect(c,s.x-.15,s.y-.3,.3,.3,'#ff9b37');
      if(invul<=0||Math.floor(time*15)%2){
        const step=Math.abs(p.vx)>1&&Math.sin(time*22)>0;
        const pose=phase==='flag'?standing:!ground?airborne:step?running:standing;
        stamp(c,pose,p.x,p.y,1.02,p.h,facing<0,form===2||(star>0&&Math.floor(time*9)%2));
      }
      c.restore();
    }
    function resize(w,h){
      height=h;unit=Math.min(h/15,w/15);view=w/unit;
      cam=clamp(cam,0,Math.max(0,(cellar?18:211)-view));
    }
    return {resize,update,draw,press,release(){held.clear();jumpBuffer=0;}};
  }
  return {play,cover,surfaceHint};
})();
