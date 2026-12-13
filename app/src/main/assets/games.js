const Games = (() => {
  const {rect,oval,poly,sprite,fish,bee,rocket,flower} = Pixels;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const mod=(a,b)=>((a%b)+b)%b;
  const range=(a,b)=>a+Math.random()*(b-a);

  function background(w,h,paint) {
    const tile=document.createElement('canvas');tile.width=w;tile.height=h;
    paint(tile.getContext('2d'),w,h);return tile;
  }
  function aquarium(env) {
    const school=[], ripples=[];
    let w,h,back,time=0,taps=0;
    function resize(width,height) {
      for(const f of school) {f.x*=width/w;f.y*=height/h;}
      w=width;h=height;back=background(w,h,Pixels.aquarium);
      if(school.length===0) {
        const colors=['orange','gold','mint','lilac'];
        for(let i=0;i<9;i++) school.push({
          x:w*(.18+.32*(i%3)+range(-.06,.06)),y:h*(.23+.24*Math.floor(i/3)+range(-.06,.06)),
          vx:(i%2?1:-1)*range(9,15),vy:range(-4,4),phase:range(0,8),timer:0,
          depth:i%4===0?1.15:.77+Math.random()*.23,color:colors[i%4]
        });
      }
    }
    function point(x,y) {
      ripples.push({x,y,age:0});if(ripples.length>12)ripples.shift();
      let startled=false;
      for(const f of school) {
        const dx=f.x-x,dy=f.y-y,dist=Math.hypot(dx,dy), radius=clamp(w*.56,71,125);
        if(dist>radius)continue;
        const angle=dist<1?f.phase:Math.atan2(dy,dx);
        const proximity=1-dist/radius;
        const speed=100+85*proximity;
        f.vx=Math.cos(angle)*speed;
        f.vy=Math.sin(angle)*speed;
        f.timer=1.35+.45*proximity;
        startled=true;
      }
      taps++;env.sound(startled?'fishCry':'water');env.hud('В стае · 9','Всплески · '+taps);
    }
    function update(dt) {
      time+=dt;
      for(const f of school) {
        f.timer=Math.max(0,f.timer-dt);
        if(f.timer>0) {
          const turn=2.8*Math.sin(time*14+f.phase)*Math.min(1,f.timer)*dt;
          const damp=Math.exp(-1.55*dt);
          const vx=f.vx*Math.cos(turn)-f.vy*Math.sin(turn);
          f.vy=(f.vx*Math.sin(turn)+f.vy*Math.cos(turn))*damp;
          f.vx=vx*damp;
        }
        else {
          const heading=f.vx<0?-1:1;
          f.vx+=(heading*(11+4*Math.sin(time*.7+f.phase))-f.vx)*dt;
          f.vy+=(Math.sin(time*.9+f.phase)*6-f.vy)*dt;
        }
        f.x+=f.vx*dt;f.y+=f.vy*dt;
        if(f.x<14||f.x>w-14){f.x=clamp(f.x,14,w-14);f.vx=f.x<=14?Math.abs(f.vx)+1:-Math.abs(f.vx)-1;}
        if(f.y<h*.12||f.y>h*.87){f.y=clamp(f.y,h*.12,h*.87);f.vy=f.y<=h*.12?Math.abs(f.vy):-Math.abs(f.vy);}
      }
      for(let i=ripples.length-1;i>=0;i--) if((ripples[i].age+=dt)>.8)ripples.splice(i,1);
    }
    function draw(c) {
      c.drawImage(back,0,0);
      for(let i=0;i<16;i++) {
        const y=h-mod(time*(5+i%4)+i*31,h+9),x=w*(.06+mod(i*.163,.90))+Math.sin(time*.8+i)*2;
        Pixels.bubble(c,x,y,1+i%3);
      }
      for(const f of school)fish(c,f.x,f.y,f.depth,f.vx<0,f.color,time*(f.timer>0?16:6)+f.phase);
      for(const r of ripples) {
        c.save();c.globalAlpha=.85*(1-r.age/.8);c.strokeStyle='#e3ffe9';c.lineWidth=1.3;
        for(const offset of [0,5]) {const radius=3+r.age*36-offset;if(radius>0){c.beginPath();c.arc(r.x,r.y,radius,0,Math.PI*2);c.stroke();}}
        c.restore();
      }
    }
    env.hud('В стае · 9','Всплески · 0');
    return {resize,point,update,draw};
  }

  function car(c,x,y,body,rotation=0,player=false) {
    c.save();c.translate(Math.round(x),Math.round(y));c.rotate(rotation);
    rect(c,-6,-10,13,22,'#363940');rect(c,-7,-7,14,14,'#363940');
    rect(c,-5,-11,10,22,body);rect(c,-6,-8,12,16,body);
    rect(c,-4,-10,8,2,player?'#ffe9a0':'#ffffff65');
    poly(c,[[-4,-6],[4,-6],[5,-2],[-5,-2]],'#34495a');rect(c,-3,-5,4,2,'#83a6a7');
    rect(c,-4,4,8,3,'#48566a');rect(c,-3,4,5,1,'#78969e');
    rect(c,-5,-10,2,2,'#fff2bf');rect(c,3,-10,2,2,'#fff2bf');
    rect(c,-5,9,2,2,'#ac5d55');rect(c,3,9,2,2,'#ac5d55');c.restore();
  }
  function person(c,x,y,phase,color) {
    x=Math.round(x);y=Math.round(y);const step=Math.sin(phase)>0?1:-1;
    oval(c,x+1,y+2,4,3,'#474653');
    rect(c,x-2+step,y+1,2,4,'#393c4d');rect(c,x+1-step,y,2,4,'#393c4d');
    rect(c,x-3,y-2,7,5,color);rect(c,x-4,y,2,2,'#e7b08c');rect(c,x+3,y-1,2,2,'#e7b08c');
    rect(c,x-2,y-5,5,4,'#f1bf97');rect(c,x-2,y-6,5,2,'#654955');
  }
  function tree(c,x,y,s) {
    oval(c,x+2,y+3,s,s-1,'#668568');oval(c,x,y,s,s-1,'#416e60');
    oval(c,x-1,y-2,s-1,s-2,'#6e9972');rect(c,x-s+2,y-3,4,2,'#97b782');
  }
  function road(env) {
    const first=121, spacing=185, goal=8, h=320;
    let w,roadWidth,center,playerX,travel=0,speed=0,clock=0,gas=false,passed=0,done=false;
    const py=h*.74;
    let violations=0,policeGap=0;
    function light(i,t) {
      const phase=mod(t+i*1.67,8.6);
      if(phase<4.6 || phase>=8.25)return 0;
      return phase<7.45?2:1;
    }
    let crash=null;
    function impact(other,index) {
      gas=false;
      env.engine?.(false,speed);
      const dx=other.x-playerX, dy=other.y-py;
      crash={age:0,index,other,vehicles:[],flashX:dx/2,flashY:dy/2};
      if(!other.walk) {
        const crossSpeed=other.dx===1?46:-49;
        // Resolve equal-mass cars along the face that first made contact.
        const nx=Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0;
        const ny=nx===0?(Math.sign(dy)||-1):0;
        const closing=Math.max(0,-crossSpeed*nx-speed*ny);
        const impulse=.88*closing;
        const spin=(dx*ny-dy*nx)*impulse/190;
        crash.vehicles=[
          {x:0,y:0,vx:-impulse*nx,vy:-speed-impulse*ny,angle:0,spin:-spin,color:'#f5ba56'},
          {x:dx,y:dy,vx:crossSpeed+impulse*nx,vy:impulse*ny,angle:other.dx*Math.PI/2,spin:-spin,color:other.color}
        ];
      }
      env.sound('crash');
      env.hud('Перекрёстки · '+passed+'/'+goal,other.walk?'Пешеход на переходе':'Авария');
    }
    function updateImpact(dt) {
      crash.age+=dt;
      const drag=Math.exp(-1.65*dt);
      for(const body of crash.vehicles) {
        body.x+=body.vx*dt;
        body.y+=body.vy*dt;
        body.angle+=body.spin*dt;
        body.vx*=drag;
        body.vy*=drag;
        body.spin*=drag;
      }
      if(crash.age>=3) {
        done=true;
        const walk=crash.other.walk;
        env.finish(walk?'Пешеход на переходе':'Столкновение',walk?'Уступи дорогу пешеходу.':'Пропусти машины на перекрёстке.',passed);
      }
    }
    function resize(width) {w=width;center=w*.50;roadWidth=Math.min(105,w*.56);playerX=center+roadWidth*.21;}
    function crossY(i) {return py+travel-(first+spacing*i);}
    function hazards(i) {
      const shift=i*1.67,cycle=8.6, y=crossY(i);
      function pos(t,rate,period=cycle) {return playerX+(mod(clock+shift-t+period/2,period)-period/2)*rate;}
      return [
        {x:pos(3.2,46),y:y+8,dx:1,color:'#b3dacc'},
        {x:pos(3.85,-49),y:y-8,dx:-1,color:'#df8d84'},
        {x:pos(2.15,i%2?-21:21),y:y+32,walk:true,color:i%2?'#f2b86e':'#ac9bd4'}
      ];
    }
    function update(dt) {
      if(done)return;
      if(crash){updateImpact(dt);return;}
      const previousTravel=travel;
      clock+=dt;speed=clamp(speed+(gas?55:-125)*dt,0,53);travel+=speed*dt;
      // The front bumper crosses the painted stop line before the zebra crossing.
      const stopAt=first+spacing*passed-42-11;
      if(previousTravel<stopAt && travel>=stopAt && light(passed,clock-(travel-stopAt)/speed)===0) {
        violations++;
        policeGap=violations===1?80:Math.max(23,policeGap-12);
      }
      if(violations) {
        policeGap-=dt*(1.15+3*(1-speed/53));
        if(policeGap<=20) {
          done=true;env.finish('Патруль догнал!','Остановись перед стоп-линией на красный.',passed);return;
        }
      }
      if(gas)env.engine?.(true,speed);
      for(let i=Math.max(0,passed);i<Math.min(goal,passed+3);i++) {
        if(Math.abs(crossY(i)-py)>60) continue;
        for(const a of hazards(i)) {
          if(Math.abs(a.x-playerX)<(a.walk?8:15) && Math.abs(a.y-py)<(a.walk?13:15)) {
            impact(a,i);
            return;
          }
        }
      }
      if(passed<goal && crossY(passed)>py+30) {
        passed++;env.sound('score');
        if(passed===goal) {done=true;env.finish('Маршрут пройден!','Все восемь перекрёстков позади.',passed);return;}
      }
      const gauges=['Перекрёстки · '+passed+'/'+goal,Math.round(speed*.9)+' км/ч'];
      if(violations)gauges.push('Погоня · '+Math.ceil(policeGap-20)+' м');
      env.hud(...gauges);
    }
    function draw(c) {
      const left=center-roadWidth/2,right=center+roadWidth/2;
      rect(c,0,0,w,h,'#94b18b');
      for(let row=-2;row<=3;row++) {
        const idx=Math.floor(travel/spacing)+row,cy=crossY(idx);
        for(let side of [-1,1]) {
          const base=side<0?left-13:right+13, bx=side<0?base-31:base+2;
          const roof=mod(idx+(side===1?2:0),3);
          rect(c,bx+3,cy+57,30,45,'#769579');rect(c,bx,cy+54,29,44,'#e7c599');
          rect(c,bx-2,cy+52,33,39,'#755f67');rect(c,bx,cy+54,29,34,['#c38272','#97a4a3','#b89475'][roof]);
          rect(c,bx+2,cy+56,25,2,'#f0c89d');rect(c,bx+4,cy+63,9,8,'#736e77');rect(c,bx+5,cy+64,7,4,'#bdc1b1');
          tree(c,base+side*7,cy+115,8);tree(c,base+side*17,cy+140,10);
        }
      }
      rect(c,left-7,0,roadWidth+14,h,'#ded1b2');rect(c,left-2,0,roadWidth+4,h,'#a9a695');rect(c,left,0,roadWidth,h,'#595867');
      for(let y=mod(travel,23)-23;y<h;y+=23)rect(c,center-1,y,2,11,'#ebc985');
      rect(c,left+3,0,1,h,'#c4b8ac');rect(c,right-4,0,1,h,'#c4b8ac');
      for(let i=Math.max(0,passed-2);i<Math.min(goal,passed+4);i++) {
        const y=crossY(i);if(y< -44 || y>h+44)continue;
        rect(c,0,y-23,w,46,'#dbcbae');rect(c,0,y-18,w,36,'#595867');
        rect(c,left,y-23,roadWidth,46,'#595867');
        for(let xx=1;xx<w;xx+=18) if(xx<left-10||xx>right+4)rect(c,xx,y,9,1,'#dec18a');
        for(let xx=left+5;xx<right-4;xx+=8)rect(c,xx,y+28,5,9,'#e5dfcb');
        rect(c,center+2,y+42,roadWidth/2-5,2,'#e1d9bf');
        const lampX=right+4,active=light(i,clock);
        rect(c,lampX+3,y+32,2,12,'#565462');
        rect(c,lampX,y+18,8,19,'#30303d');
        ['#ff645e','#ffcc54','#76f1a2'].forEach((col,k)=>{
          oval(c,lampX+4,y+21+k*6,2,2,k===active?col:'#595561');
        });
        for(const a of hazards(i)) {
          if(a.walk) {if(a.x>=left-9 && a.x<=right+9)person(c,a.x,a.y,clock*10,a.color);}
          else if(!crash || i!==crash.index || a.dx!==crash.other.dx) car(c,a.x,a.y,a.color,a.dx*Math.PI/2);
        }
      }
      if(violations) {
        const x=playerX+Math.sin(clock*1.7)*2,y=py+policeGap;
        car(c,x,y,'#dbe6f2');
        rect(c,x-5,y-1,10,3,'#33476a');
        rect(c,x-4,y-2,4,2,Math.sin(clock*13)>0?'#ff6469':'#923f53');
        rect(c,x,y-2,4,2,Math.sin(clock*13)>0?'#466f9f':'#65caff');
      }
      if(crash && crash.vehicles.length) {
        crash.vehicles.forEach((body,i)=>car(c,playerX+body.x,py+body.y,body.color,body.angle,i===0));
      } else car(c,playerX,py,'#f5ba56',0,true);
      if(crash && crash.age<.35) {
        for(let i=0;i<8;i++) {
          const angle=i*Math.PI/4, dist=2+crash.age*31;
          rect(c,playerX+crash.flashX+Math.cos(angle)*dist,py+crash.flashY+Math.sin(angle)*dist,2,2,i%2?'#fff5ce':'#ffb261');
        }
      }
    }
    env.hud('Перекрёстки · 0/8','0 км/ч');
    function pedal(value) {
      gas=value && !crash && !done;
      env.engine?.(gas,speed);
    }
    return {resize,update,draw,gas:pedal,release(){pedal(false);}};
  }
  function asteroid(c,a) {
    sprite(c,a.x,a.y,a.r/10,false,()=>{
      poly(c,[[-10,-2],[-7,-8],[-1,-10],[6,-8],[10,-3],[9,4],[4,9],[-3,8],[-8,5]],'#726277');
      poly(c,[[-9,-3],[-6,-7],[-1,-9],[5,-7],[8,-3],[7,2],[3,6],[-4,5]],'#ad929c');
      rect(c,-5,-5,5,3,'#827083');rect(c,2,0,4,3,'#826e82');rect(c,-2,4,2,1,'#d0acaa');rect(c,1,-7,3,1,'#d9b6ae');
    });
  }
  function orbit(env) {
    let w,h,x,dest,py,time=0,next=.65,started=false,done=false,dir=0,back;
    const rocks=[];
    function resize(width,height) {
      const ratio=w?width/w:1;
      x=w?x*ratio:width/2;dest=w?dest*ratio:x;rocks.forEach(a=>a.x*=ratio);
      w=width;h=height;py=h*.82;
      back=background(w,h,(c,w,h)=>{
        rect(c,0,0,w,h,'#403552');Pixels.stars(c,w,h,Pixels.random(37),Math.round(w*.44));
        Pixels.moon(c,w*.78,h*.17,18);
        poly(c,[[0,h*.96],[w*.16,h*.91],[w*.30,h*.97],[w*.55,h*.94],[w*.72,h*.97],[w*.89,h*.91],[w,h*.94],[w,h],[0,h]],'#685674');
      });
    }
    function update(dt) {
      if(done||!started)return;
      if(dir)dest=clamp(dest+dir*dt*124,12,w-12);
      x+=clamp(dest-x,-155*dt,155*dt);time+=dt;next-=dt;
      if(next<=0) {
        const r=range(5,10);rocks.push({x:range(r,w-r),y:-r,r,v:range(45,68)+time*.8});
        next=range(.46,.79);
      }
      for(let i=rocks.length-1;i>=0;i--) {
        const a=rocks[i];a.y+=a.v*dt;
        if(Math.hypot(a.x-x,(a.y-py)*.73)<a.r*.90+4) {
          done=true;env.finish('Рейс окончен','Астероид задел корабль.',Math.floor(time));return;
        }
        if(a.y>h+15)rocks.splice(i,1);
      }
      if(time>=45) {done=true;env.finish('Орбита достигнута!','Корабль миновал пояс астероидов.',45);return;}
      env.hud('Полёт · '+Math.floor(time)+'/45 с');
    }
    function draw(c) {
      c.drawImage(back,0,0);
      for(let i=0;i<25;i++)rect(c,mod(i*43,w),mod(i*31+time*(7+i%4),h),1,i%4===0?3:1,'#c4b1c9');
      for(const a of rocks)asteroid(c,a);
      rocket(c,x,py,.82,false,Math.floor(time*15)%5!==0 || !started);
    }
    env.hud('Полёт · 0/45 с');
    return {resize,update,draw,point(px){started=true;dest=clamp(px,12,w-12);},steer(n){dir=n;if(n)started=true;},release(){dir=0;}};
  }
  function grove(env) {
    const slots=[[.21,.29],[.69,.23],[.48,.46],[.82,.59],[.19,.67],[.52,.83]];
    let w,h,back,x,y,active=2,remaining=30,nectar=0,started=false,flying=false,done=false;
    let t=0,lastX=0,lastY=0,flight=0,flowerTime=3,spark=0,lookLeft=false;
    const location=i=>({x:w*slots[i][0],y:h*slots[i][1]});
    function choose() {active=(active+1+Math.floor(Math.random()*(slots.length-1)))%slots.length;flowerTime=3;}
    function resize(width,height) {
      x=w?x*width/w:width*.34;y=h?y*height/h:height*.50;
      if(w){lastX*=width/w;lastY*=height/h;}
      w=width;h=height;back=background(w,h,Pixels.meadow);
    }
    function point(px,py) {
      if(done || flying)return;
      const target=location(active);
      if(Math.hypot(px-target.x,py-target.y)>Math.min(25,w*.14))return;
      started=true;flying=true;flight=0;lastX=x;lastY=y;lookLeft=target.x<x;env.sound('wing');
    }
    function update(dt) {
      t+=dt;spark=Math.max(0,spark-dt);
      if(!started||done)return;
      remaining=Math.max(0,remaining-dt);
      if(flying) {
        const target=location(active);flight=Math.min(1,flight+dt*2);
        x=lastX+(target.x-lastX)*flight;y=lastY+(target.y-lastY)*flight-Math.sin(flight*Math.PI)*9;
        if(flight===1) {flying=false;nectar++;spark=.65;env.sound('score');choose();}
      } else if((flowerTime-=dt)<=0)choose();
      if(nectar===12||remaining===0) {
        done=true;env.finish(nectar===12?'Мёд собран!':'Солнце село',nectar===12?'Весь нектар доставлен в улей.':'Пора возвращаться в улей.',nectar);return;
      }
      env.hud('Нектар · '+nectar+'/12','До заката · '+Math.ceil(remaining)+' с');
    }
    function draw(c) {
      c.drawImage(back,0,0);
      slots.forEach((_,i)=>{
        const a=location(i),lit=i===active;
        rect(c,a.x-1,a.y+3,3,18,'#3d745d');rect(c,a.x-6,a.y+13,6,3,'#669163');
        if(lit) {
          oval(c,a.x,a.y,18,18,'#f5e6a544');
          const d=13+Math.round(Math.sin(t*5)*2);Pixels.plus(c,a.x+d,a.y-7,2,'#fff4ab');Pixels.plus(c,a.x-d,a.y+6,2,'#fff5b4');
        }
        flower(c,a.x,a.y,lit?1.8:1.04,lit?'#fff0ac':i%2?'#d7adad':'#d7cdb5');
      });
      bee(c,x,y+(flying?0:Math.sin(t*3)*1.5),.85,lookLeft,t*12);
      if(spark>0){Pixels.plus(c,x-7,y-9-(.65-spark)*9,2,'#fff5ae');Pixels.plus(c,x+6,y-11,1,'#fff9c2');}
    }
    env.hud('Нектар · 0/12','До заката · 30 с');
    return {resize,point,update,draw};
  }
  return {reef:aquarium,road,orbit,grove,fruit:env=>Fruit.play(env),mario:env=>Platform.play(env)};
})();
