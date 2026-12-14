const Fruit = (() => {
  const skins=[
    {rind:'#43ad69',shadow:'#247752',flesh:'#ff637d',shine:'#adf375'},
    {rind:'#ffa236',shadow:'#c66030',flesh:'#ffcf52',shine:'#ffe090'},
    {rind:'#ed5263',shadow:'#a73c60',flesh:'#fff0aa',shine:'#ff9c93'},
    {rind:'#ffd449',shadow:'#de8c35',flesh:'#fff48b',shine:'#fffbc0'}
  ];
  const comboColors=['#68ffdf','#ffdc54','#ff85dc','#fff88f'];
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
      Pixels.rect(c,-12,-9,2,4,'#fffada');
      Pixels.rect(c,-10,-11,4,2,'#fffada');
      Pixels.rect(c,-5,-12,2,2,'#fffada');
    }
    c.restore();
  }
  function board(c,w,h) {
    // Painted once per resize, with a quiet centre for the flying fruit.
    const rng=Pixels.random(396);
    const planks=['#312450','#352957','#302d57','#26365b','#20405b','#184759'];
    for(let i=0;i<planks.length;i++) {
      const top=Math.floor(i*h/6);
      Pixels.rect(c,0,top,w,Math.ceil(h/6),planks[i]);
      Pixels.rect(c,0,top,w,1,'#151931');
      Pixels.rect(c,0,top+1,w,1,'#ffffff14');
      for(let j=0;j<14;j++)Pixels.rect(c,rng()*w,top+2+rng()*(h/6-4),2+rng()*18,1,'#ffffff0d');
    }
    const r=Math.min(w*.25,h*.22);
    for(const side of [-1,1]) {
      const edge=side===1?0:w;
      const leaf=(x,y)=>[edge+side*r*x,h-r*y];
      Pixels.poly(c,[leaf(0,0),leaf(0,1.3),leaf(.26,.87),leaf(.32,.43)],'#246474');
      Pixels.poly(c,[leaf(0,0),leaf(.26,.63),leaf(.79,.8),leaf(.53,.27)],'#26747a');
      Pixels.poly(c,[leaf(0,0),leaf(.36,.3),leaf(1,.17),leaf(.74,0)],'#195565');
      Pixels.poly(c,[leaf(0,0),leaf(.24,.32),leaf(.62,.67)],'#3c9386');
      Pixels.plus(c,edge+side*r*.93,h-r*.9,2,'#5892a2');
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
    const whole=[],pieces=[],drops=[],trail=[],cuts=[];
    const reduced=typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let combo=0,comboAt=-2;
    let direction=null,swingLength=0,sounded=false,movedAt=0,bonusAt=-2,bonusX=0,bonusY=0;
    function resize(width,height) {
      const ratio=w?width/w:1;
      for(const body of [...whole,...pieces,...drops]){body.x*=ratio;body.vx*=ratio;}
      anchor=null;trail.length=0;cuts.length=0;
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
          if((group===drops && time-b.at>=.7) || (b.y>h+b.r+4 && b.vy>0))group.splice(i,1);
        }
      }
      while(trail.length && time-trail[0].at>.14)trail.shift();
      while(cuts.length && time-cuts[0].at>=.22)cuts.shift();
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
        drops.push({x:f.x,y:f.y,vx:random(-78,78),vy:random(-88,18),angle:0,spin:0,r:random(1,3),color:shades[j%shades.length],at:time,spark:j%5===0});
      }
      if(drops.length>112)drops.splice(0,drops.length-112);
      if(!reduced) {
        cuts.push({x:f.x,y:f.y,r:f.r,angle,at:time,color:shades[0]});
        if(cuts.length>6)cuts.shift();
      }
    }
    function point(x,y) {
      anchor={x,y};hits=0;trail.length=0;trail.push({x,y,at:time});
      sounded=false;direction=null;swingLength=0;movedAt=time;
      slice(0,0,0);
    }
    // A press is a zero-length slice; a swipe extends it from the previous point.
    function slice(dx,dy,len2) {
      for(let i=whole.length-1;i>=0;i--){
        const f=whole[i];
        const u=len2 ? Math.max(0,Math.min(1,((f.x-anchor.x)*dx+(f.y-anchor.y)*dy)/len2)) : 0;
        if(Math.hypot(anchor.x+dx*u-f.x,anchor.y+dy*u-f.y)>f.r)continue;
        split(f,len2 ? Math.atan2(dy,dx) : -Math.PI/4);whole.splice(i,1);
        hits=time-lastHit<=.55?hits+1:1;
        lastHit=time;score+=hits;
        // A new press resets the scoring streak, but not a just-earned banner.
        if(hits>=2){combo=hits;comboAt=time;}
        if(f.bonus){score+=5;bonusAt=time;bonusX=f.x;bonusY=f.y;env.sound('score');}
        swingLength=Math.max(swingLength,3);
      }
      if(!sounded && swingLength>=3){env.sound('blade');sounded=true;}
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
      slice(dx,dy,len2);
      trail.push({x,y,at:time});anchor={x,y};
    }
    function drawCombo(c) {
      const age=time-comboAt;
      if(age>=1)return;
      const tier=Math.min(combo-2,comboColors.length-1);
      const accent=comboColors[tier];
      const pop=reduced?0:Math.sin(Math.PI*Math.min(1,age/.23));
      const width=Math.min(w*.92,250)*(.63+.12*tier)*(1+.065*pop);
      c.save();
      c.globalAlpha=Math.min(1,(1-age)/.26);
      c.translate(Math.round(w/2),Math.round(h*.30+Math.min(29,Math.max(0,w-h)*.06)-(reduced?0:age*8)));
      c.scale(width/168,width/168);
      // A pixel-cut badge with a darker edge for contrast against fruit and juice.
      Pixels.poly(c,[[-84,3],[-68,-19],[68,-19],[84,3],[68,25],[-68,25]],'#150f31');
      Pixels.poly(c,[[-84,0],[-68,-21],[68,-21],[84,0],[68,21],[-68,21]],accent);
      Pixels.poly(c,[[-78,0],[-66,-17],[66,-17],[78,0],[66,17],[-66,17]],'#251a42');
      for(const side of [-1,1]) {
        Pixels.plus(c,side*63,-27-pop*3,3,'#fff8dd');
        for(let i=0;i<=tier;i++)Pixels.plus(c,side*(49-i*12),28+pop*4,2,accent);
      }
      c.fillStyle=accent;c.font='900 24px sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.fillText('КОМБО ×'+combo,0,1,132);
      c.restore();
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
      c.save();
      for(const d of drops){
        c.globalAlpha=Math.min(1,(.7-(time-d.at))/.35);
        if(d.spark)Pixels.plus(c,d.x,d.y,Math.round(d.r),'#fff7c0');
        else Pixels.rect(c,d.x,d.y,d.r,d.r,d.color);
      }
      for(const cut of cuts){
        const progress=(time-cut.at)/.22;
        c.save();c.translate(cut.x,cut.y);c.rotate(cut.angle);
        c.globalAlpha=1-progress;
        const radius=cut.r*(1.3+.9*progress);
        Pixels.poly(c,[[-radius,0],[0,-3],[radius,0],[0,3]],cut.color);
        Pixels.rect(c,-radius,0,2*radius,1,'#fffde3');
        Pixels.plus(c,radius,0,2,'#fffde3');
        c.restore();
      }
      c.restore();
      drawCombo(c);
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
