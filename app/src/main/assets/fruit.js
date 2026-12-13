const Fruit = (() => {
  const skins=[
    {rind:'#43ad69',shadow:'#247752',flesh:'#ff637d',shine:'#adf375'},
    {rind:'#ffa236',shadow:'#c66030',flesh:'#ffcf52',shine:'#ffe090'},
    {rind:'#ed5263',shadow:'#a73c60',flesh:'#fff0aa',shine:'#ff9c93'},
    {rind:'#ffd449',shadow:'#de8c35',flesh:'#fff48b',shine:'#fffbc0'}
  ];
  const gravity=260;
  const random=(a,b)=>a+Math.random()*(b-a);

  function fruitArt(c,x,y,r,angle,type,half=0) {
    const palette=skins[type];
    c.save();c.translate(x,y);c.rotate(angle);c.scale(r/18,r/18);
    if(half) {
      c.beginPath();c.rect(-20,half>0?0:-20,40,20);c.clip();
    }
    Pixels.oval(c,0,0,18,18,palette.shadow);
    Pixels.oval(c,-1,-1,17,17,palette.rind);
    if(half) {
      Pixels.oval(c,0,0,15,15,palette.flesh);
      if(type===1) {
        for(let i=0;i<8;i++){
          c.save();c.rotate(i*Math.PI/4);Pixels.rect(c,0,0,1,14,'#fff0b9');c.restore();
        }
      } else {
        for(const [a,b] of [[-8,5],[2,9],[8,4],[-6,-7],[6,-8],[0,-3]])Pixels.rect(c,a,b,2,3,'#654955');
      }
    } else {
      if(type===0) {
        for(const dx of [-8,1,10])Pixels.poly(c,[[dx-2,-14],[dx+1,-14],[dx+4,-3],[dx+2,9],[dx,15],[dx-2,14],[dx,3]],palette.shine);
      } else {
        Pixels.oval(c,-7,-7,4,2,palette.shine);
        Pixels.rect(c,0,-21,2,6,'#765340');
        Pixels.poly(c,[[1,-17],[5,-23],[13,-22],[9,-17]],'#7eaa69');
      }
    }
    c.restore();
  }
  function board(c,w,h) {
    const rng=Pixels.random(396);
    for(let i=0;i<6;i++) {
      const top=Math.floor(i*h/6);
      Pixels.rect(c,0,top,w,Math.ceil(h/6),i%2?'#314e50':'#345456');
      Pixels.rect(c,0,top,w,1,'#243f43');
      for(let j=0;j<14;j++)Pixels.rect(c,rng()*w,top+2+rng()*(h/6-4),2+rng()*18,1,'#3c5b5c');
    }
  }
  function cover(c,w,h) {
    board(c,w,h);
    fruitArt(c,w*.24,h*.60,15,-.3,1);
    fruitArt(c,w*.53,h*.49-5,24,-.38,0,-1);
    fruitArt(c,w*.53+5,h*.49+6,24,-.23,0,1);
    fruitArt(c,w*.81,h*.30,13,.4,2);
    Pixels.poly(c,[[w*.12,h*.82],[w*.67,h*.39],[w*.89,h*.27],[w*.61,h*.46]],'#eeffe8');
  }
  function play(env) {
    let w,h,back,remaining=45,next=.35,wave=0,score=0,anchor=null,hits=0,lastHit=-1,time=0;
    const whole=[],pieces=[],drops=[],trail=[];
    let direction=null,swingLength=0,sounded=false,movedAt=0,bonusAt=-2,bonusX=0,bonusY=0;
    function resize(width,height) {
      const ratio=w?width/w:1;
      for(const body of [...whole,...pieces,...drops]){body.x*=ratio;body.vx*=ratio;}
      anchor=null;trail.length=0;
      w=width;h=height;
      back=document.createElement('canvas');back.width=w;back.height=h;board(back.getContext('2d'),w,h);
    }
    function launch() {
      const count=1+(wave%3);
      for(let i=0;i<count;i++) {
        const r=random(10,15),slot=(i+random(.25,.75))/count;
        const x=r+slot*(w-2*r);
        const vy=-random(282,360);
        const apexX=r+(1-slot)*(w-2*r);
        // Aim towards the opposite side but keep both ends of the arc on the board.
        const vx=(apexX-x)*random(.45,.95)/(-2*vy/gravity);
        const bonus=wave%4===2 && i===1;
        whole.push({x,y:h+r+2,vx,vy,r,angle:random(-.5,.5),spin:random(-2,2),type:bonus?3:(wave+i)%3,bonus});
      }
      wave++;
      next=remaining>20?1.55:1.15;
    }
    function travel(body,dt) {
      body.x+=body.vx*dt;body.y+=body.vy*dt+.5*gravity*dt*dt;
      body.vy+=gravity*dt;
    }
    function update(dt) {
      time+=dt;remaining=Math.max(0,remaining-dt);
      if(remaining===0){env.finish('Время вышло!','Фруктовый раунд завершён.',score);return;}
      next-=dt;if(next<=0)launch();
      for(const group of [whole,pieces,drops]){
        for(let i=group.length-1;i>=0;i--){
          const b=group[i];
          travel(b,dt);b.angle+=b.spin*dt;
          if(b.y>h+b.r+4 && b.vy>0)group.splice(i,1);
        }
      }
      while(trail.length && time-trail[0].at>.14)trail.shift();
      const info=['Очки · '+score,'Время · '+Math.ceil(remaining)+' с'];
      if(hits>1 && time-lastHit<.55)info.push('Комбо ×'+hits);
      env.hud(...info);
    }
    function split(f,angle) {
      const nx=-Math.sin(angle),ny=Math.cos(angle);
      for(const side of [-1,1]) {
        pieces.push({...f,x:f.x+nx*side*2,y:f.y+ny*side*2,angle,half:side,
          vx:f.vx+nx*side*50,vy:f.vy*.5+ny*side*50,spin:side*2});
      }
      const shades=f.bonus?['#ffe055','#ff92c9','#8fffea','#fff9bd']:[skins[f.type].flesh,skins[f.type].shine,skins[f.type].rind];
      for(let j=0;j<(f.bonus?30:15);j++){
        drops.push({x:f.x,y:f.y,vx:random(-78,78),vy:random(-88,18),angle:0,spin:0,r:random(1,3),color:shades[j%shades.length]});
      }
    }
    function point(x,y) {
      anchor={x,y};hits=0;trail.length=0;trail.push({x,y,at:time});
      sounded=false;direction=null;swingLength=0;movedAt=time;
    }
    function drag(x,y) {
      if(!anchor)return;
      const dx=x-anchor.x,dy=y-anchor.y,len2=dx*dx+dy*dy;
      if(len2<.25)return;
      const length=Math.sqrt(len2);
      if(time-movedAt>.18 || (direction && dx*direction.x+dy*direction.y<-.5*length)) {
        sounded=false;swingLength=0;
      }
      swingLength+=length;direction={x:dx/length,y:dy/length};movedAt=time;
      for(let i=whole.length-1;i>=0;i--){
        const f=whole[i];
        const u=Math.max(0,Math.min(1,((f.x-anchor.x)*dx+(f.y-anchor.y)*dy)/len2));
        if(Math.hypot(anchor.x+dx*u-f.x,anchor.y+dy*u-f.y)>f.r)continue;
        split(f,Math.atan2(dy,dx));whole.splice(i,1);
        hits=time-lastHit<=.55?hits+1:1;
        lastHit=time;score+=hits;
        if(f.bonus){score+=5;bonusAt=time;bonusX=f.x;bonusY=f.y;env.sound('score');}
        swingLength=Math.max(swingLength,3);
      }
      if(!sounded && swingLength>=3){env.sound('blade');sounded=true;}
      trail.push({x,y,at:time});anchor={x,y};
    }
    function draw(c) {
      c.drawImage(back,0,0);
      for(const b of [...pieces,...whole]){
        if(b.bonus && !b.half){
          const halo=b.r+5+Math.sin(time*7)*2;
          c.save();c.shadowColor='#ffe977';c.shadowBlur=10;c.strokeStyle='#ffec84';c.lineWidth=1.5;
          c.beginPath();c.arc(b.x,b.y,halo,0,Math.PI*2);c.stroke();c.restore();
          for(let k=0;k<4;k++){
            const a=time*2+k*Math.PI/2;
            Pixels.plus(c,b.x+Math.cos(a)*(halo+3),b.y+Math.sin(a)*(halo+3),2,'#fff9b0');
          }
        }
        fruitArt(c,b.x,b.y,b.r,b.angle,b.type,b.half);
      }
      for(const d of drops)Pixels.rect(c,d.x,d.y,d.r,d.r,d.color);
      c.save();c.lineCap='round';
      if(time-bonusAt<.8) {
        c.fillStyle='#ffed66';c.font='bold 14px sans-serif';c.textAlign='center';
        c.fillText('+5',bonusX,bonusY-8-(time-bonusAt)*21);
      }
      for(let i=1;i<trail.length;i++){
        const a=trail[i-1],b=trail[i];
        c.globalAlpha=Math.max(0,1-(time-a.at)/.14);
        c.lineWidth=2+3*c.globalAlpha;c.strokeStyle='hsl('+Math.floor((time*200+i*13)%360)+',95%,68%)';
        c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
        c.lineWidth=1;c.strokeStyle='#fffade';c.stroke();
      }
      c.restore();
    }
    env.hud('Очки · 0','Время · 45 с');
    return {resize,update,draw,point,drag,release(){anchor=null;}};
  }
  return {play,cover};
})();
