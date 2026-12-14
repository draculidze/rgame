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
    const school=[],ripples=[],sparkles=[];
    let w,h,back,time=0,bites=0,pearls=0,pearl=null,turtle=null;
    function hud() {
      const status=pearl?'Лови жемчужину!':'Съедено · '+bites+'/5';
      env.hud(status,turtle && time-turtle.born<4?'Черепашка!':('Жемчужины · '+pearls+(turtle?'':'/3')));
    }
    function resize(width,height) {
      if(w && h) {
        for(const item of [...school,...ripples,...sparkles,pearl,turtle]) {
          if(item){item.x*=width/w;item.y*=height/h;}
        }
        for(const f of school)if(f.food){f.food.x=clamp(f.food.x*width/w,14,width-14);f.food.y*=height/h;}
      }
      w=width;h=height;back=background(w,h,Pixels.aquarium);
      if(!school.length) {
        const colors=['orange','gold','mint','lilac'];
        for(let i=0;i<9;i++)school.push({
          x:w*(.18+.32*(i%3)+range(-.06,.06)),y:h*(.23+.24*Math.floor(i/3)+range(-.06,.06)),
          vx:(i%2?1:-1)*range(9,15),vy:range(-4,4),phase:range(0,8),timer:0,
          depth:i%4===0?1.15:.77+Math.random()*.23,color:colors[i%4],food:null
        });
      }
    }
    function ripple(x,y) {
      ripples.push({x,y,age:0});if(ripples.length>12)ripples.shift();
    }
    // A pellet has exactly one hungry fish. Extra taps never flood the tank.
    function feed() {
      const hungry=school.filter(f=>!f.food);
      const n=Math.min(5,hungry.length);
      if(!n)return;
      for(let i=0;i<n;i++) {
        const food={x:clamp(w*(i+range(.28,.72))/n,14,w-14),y:range(4,17),speed:range(23,37)};
        const distance=f=>Math.hypot((food.x-f.x)/w,(food.y-f.y)/h);
        hungry.sort((a,b)=>distance(a)-distance(b));
        const f=hungry.shift();f.food=food;f.timer=0;
        ripple(food.x,food.y);
      }
      env.sound('water');
    }
    function sparkle(x,y,count) {
      for(let i=0;i<count;i++)sparkles.push({x,y,vx:range(-20,20),vy:range(-36,-12),age:0});
      if(sparkles.length>54)sparkles.splice(0,sparkles.length-54);
    }
    function point(x,y) {
      ripple(x,y);
      const hit=clamp(w*.1,16,50);
      if(pearl && Math.hypot(pearl.x-x,pearl.y-y)<hit) {
        sparkle(pearl.x,pearl.y,18);pearl=null;pearls++;
        if(pearls===3)turtle={x:w*.5,y:h*.74,vx:1,born:time,spin:0};
        env.sound('score');hud();return;
      }
      if(turtle && Math.hypot(turtle.x-x,turtle.y-y)<Math.max(22,hit)) {
        turtle.spin=.8;sparkle(turtle.x,turtle.y,12);env.sound('wing');return;
      }
      let startled=false;
      for(const f of school) {
        const dx=f.x-x,dy=f.y-y,dist=Math.hypot(dx,dy),radius=clamp(w*.56,71,125);
        if(dist>radius)continue;
        const angle=dist<1?f.phase:Math.atan2(dy,dx);
        const proximity=1-dist/radius,speed=100+85*proximity;
        f.vx=Math.cos(angle)*speed;f.vy=Math.sin(angle)*speed;
        f.timer=1.35+.45*proximity;startled=true;
      }
      env.sound(startled?'fishCry':'water');
    }
    function update(dt) {
      time+=dt;
      for(const f of school) {
        f.timer=Math.max(0,f.timer-dt);
        if(f.food)f.food.y=Math.min(h*.78,f.food.y+f.food.speed*dt);
        if(f.timer>0) {
          const turn=2.8*Math.sin(time*14+f.phase)*Math.min(1,f.timer)*dt;
          const damp=Math.exp(-1.55*dt);
          const vx=f.vx*Math.cos(turn)-f.vy*Math.sin(turn);
          f.vy=(f.vx*Math.sin(turn)+f.vy*Math.cos(turn))*damp;
          f.vx=vx*damp;
        } else if(f.food) {
          const dx=f.food.x-f.x,dy=f.food.y-f.y;
          const dist=Math.hypot(dx,dy);
          const speed=Math.min(4,75/Math.max(1,Math.hypot(dx/Math.max(1,w/300),dy)));
          f.vx=dx*speed;f.vy=dy*speed;
          if(dist<10 && f.food.y>=h*.12) {
            sparkle(f.food.x,f.food.y,5);f.food=null;
            f.vx=f.vx<0?-14:14;f.vy=9;
            bites=Math.min(10,bites+1);env.sound('platformNote',340+60*Math.min(5,bites));
          }
        } else {
          const heading=f.vx<0?-1:1;
          f.vx+=(heading*(11+4*Math.sin(time*.7+f.phase))-f.vx)*dt;
          f.vy+=(Math.sin(time*.9+f.phase)*6-f.vy)*dt;
        }
        f.x+=f.vx*dt;f.y+=f.vy*dt;
        if(f.x<14||f.x>w-14){f.x=clamp(f.x,14,w-14);f.vx=f.x<=14?Math.abs(f.vx)+1:-Math.abs(f.vx)-1;}
        if(f.y<h*.12||f.y>h*.87){f.y=clamp(f.y,h*.12,h*.87);f.vy=f.y<=h*.12?Math.abs(f.vy):-Math.abs(f.vy);}
      }
      if(!pearl && bites>=5) {
        // Keep surplus bites when several fish eat on the same frame.
        bites-=5;pearl={x:w/2,y:h*.84,age:0};env.sound('score');
      }
      if(pearl) {
        pearl.age+=dt;
        pearl.x=w/2+Math.sin(pearl.age*1.6)*Math.min(w*.24,64);
        pearl.y-=dt*24;
        if(pearl.y<h*.19)pearl=null;
      }
      if(turtle) {
        const t=time-turtle.born;
        turtle.x=w/2+Math.sin(t*.48)*(w/2-21);turtle.vx=Math.cos(t*.48);
        turtle.y=h*(.74-.09*Math.sin(t*.8));turtle.spin=Math.max(0,turtle.spin-dt);
      }
      for(let i=sparkles.length-1;i>=0;i--) {
        const s=sparkles[i];s.x+=s.vx*dt;s.y+=s.vy*dt;
        if((s.age+=dt)>.65)sparkles.splice(i,1);
      }
      for(let i=ripples.length-1;i>=0;i--)if((ripples[i].age+=dt)>.8)ripples.splice(i,1);
      hud();
    }
    function draw(c) {
      c.drawImage(back,0,0);
      for(let i=0;i<16;i++) {
        const y=h-mod(time*(5+i%4)+i*31,h+9),x=w*(.06+mod(i*.163,.90))+Math.sin(time*.8+i)*2;
        Pixels.bubble(c,x,y,1+i%3);
      }
      // A five-notch scallop opens when the school has eaten enough.
      sprite(c,w/2,h*.925,1,false,()=>{
        oval(c,0,5,17,4,'#a9796e');
        for(let i=0;i<5;i++){
          const x=(i-2)*5,y=Math.abs(i-2)*2-(pearl?8:4);
          oval(c,x,y,5,7,'#8e537d');oval(c,x,y,4,6,i<bites?'#ffe784':'#ef9ebb');
          rect(c,x-1,y-4,2,4,'#ffe9d0');
        }
        oval(c,0,3,14,4,'#824972');oval(c,0,1,13,3,'#ec83a1');
        rect(c,-8,-1,16,1,'#ffd7bc');
      });
      for(const f of school)fish(c,f.x,f.y,f.depth,f.vx<0,f.color,time*(f.timer>0||f.food?16:6)+f.phase);
      for(const f of school)if(f.food) {
        const {x,y}=f.food;
        oval(c,x,y,3,3,'#9b5535');oval(c,x,y-1,2,2,'#ffb643');rect(c,x-1,y-2,2,2,'#fff6b8');
      }
      if(turtle)sprite(c,turtle.x,turtle.y,1.15,turtle.vx<0,()=>{
        if(turtle.spin)c.rotate(turtle.spin*Math.PI*2/.8);
        const flap=Math.sin(time*6)>0?2:0;
        oval(c,11,-1,6,5,'#325d56');oval(c,11,-1,5,4,'#a6db79');
        rect(c,12,-3,2,2,'#22364a');rect(c,13,1,3,1,'#435865');
        for(const x of [-7,6])oval(c,x,5+flap,4,3,'#8ed171');
        oval(c,-2,0,12,8,'#214c4c');oval(c,-2,-1,11,6,'#5ca65c');
        oval(c,-2,-2,5,4,'#367568');rect(c,-9,-3,3,3,'#bcdf79');
        rect(c,-4,-5,4,2,'#8bcf6a');rect(c,5,-3,2,2,'#bcdf79');
        rect(c,-12,3,21,2,'#ffe898');
      });
      for(const r of ripples) {
        c.save();c.globalAlpha=.85*(1-r.age/.8);c.strokeStyle='#e3ffe9';c.lineWidth=1.3;
        for(const offset of [0,5]){const radius=3+r.age*36-offset;if(radius>0){c.beginPath();c.arc(r.x,r.y,radius,0,Math.PI*2);c.stroke();}}
        c.restore();
      }
      for(const s of sparkles)Pixels.plus(c,s.x,s.y,s.age<.35?2:1,'#fff8b6');
      if(pearl) {
        const {x,y,age}=pearl;
        oval(c,x,y,13+Math.sin(age*7),13+Math.sin(age*7),'#fff2a64d');
        oval(c,x,y,9,9,'#984d98');oval(c,x,y,8,8,'#eda4e9');
        oval(c,x-1,y-2,6,5,'#fff4ed');rect(c,x-4,y-5,4,3,'#fff');
        Pixels.plus(c,x-10,y-9,3,'#fff2ad');Pixels.plus(c,x+11,y+4,2,'#fff2ad');
      }
    }
    hud();
    return {resize,point,feed,update,draw};
  }

  function car(c,x,y,body,rotation=0,model) {
    c.save();c.translate(Math.round(x),Math.round(y));c.rotate(rotation);
    rect(c,-6,-10,13,22,'#363940');rect(c,-7,-7,14,14,'#363940');
    rect(c,-5,-11,10,22,body);rect(c,-6,-8,12,16,body);
    rect(c,-4,-10,8,2,model?'#ffe9a0':'#ffffff65');
    poly(c,[[-4,-6],[4,-6],[5,-2],[-5,-2]],'#34495a');rect(c,-3,-5,4,2,'#83a6a7');
    rect(c,-4,4,8,3,'#48566a');rect(c,-3,4,5,1,'#78969e');
    if(model==='taxi') {
      rect(c,-5,-1,10,4,'#fff4d7');
      for(let i=0;i<5;i++)rect(c,-5+i*2,-1+i%2*2,2,2,'#302b3e');
    } else if(model==='sport') {
      for(const sx of [-3,1]) {
        rect(c,sx,-10,2,4,'#fff5df');rect(c,sx,-2,2,6,'#fff5df');rect(c,sx,7,2,4,'#fff5df');
      }
      rect(c,-7,7,14,2,'#422a41');rect(c,-6,7,12,1,body);
    } else if(model==='pickup') {
      rect(c,-6,-9,12,4,body);rect(c,-4,0,8,2,'#274a64');
      rect(c,-6,2,12,9,body);rect(c,-5,2,10,8,'#2d4257');
      for(let i=-3;i<=3;i+=3)rect(c,i,3,1,6,'#527087');
    }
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
    const cars=[
      {model:'taxi',name:'Такси',color:'#f5ba56'},
      {model:'sport',name:'Спорт',color:'#ef5865'},
      {model:'pickup',name:'Пикап',color:'#54bdf5'}
    ];
    let selected=cars[0],playerLane=.21,steering=0,vx=0;
    const py=h*.74;
    const cycle=8.6,redTime=4.95;
    const crossings=Array.from({length:goal},(_,i)=>[
      {dx:1,offset:8,delay:.15,rate:46,color:'#b3dacc'},
      {dx:-1,offset:-8,delay:1.35,rate:49,color:'#df8d84'},
      {dx:i%2?-1:1,offset:32,walk:true,color:i%2?'#f2b86e':'#ac9bd4'}
    ]);
    let patrol=null;
    function phase(i,t) {return mod(t+i*1.67+.35,cycle);}
    function light(i,t) {
      const time=phase(i,t);
      if(time<redTime)return 0;
      return time<7.8?2:1;
    }
    let crash=null;
    function impact(other,index) {
      gas=false;
      env.engine?.(false,speed);
      const dx=other.x-playerX, dy=other.y-py;
      crash={age:0,index,other,vehicles:[],flashX:dx/2,flashY:dy/2};
      if(!other.walk && !other.stopped) {
        const crossSpeed=other.vx;
        // Resolve equal-mass cars along the face that first made contact.
        const nx=Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0;
        const ny=nx===0?(Math.sign(dy)||-1):0;
        const closing=Math.max(0,(vx-crossSpeed)*nx-speed*ny);
        const impulse=.88*closing;
        const spin=(dx*ny-dy*nx)*impulse/190;
        crash.vehicles=[
          {x:0,y:0,vx:vx-impulse*nx,vy:-speed-impulse*ny,angle:0,spin:-spin,color:selected.color},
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
        env.finish(walk?'Пешеход на переходе':'Столкновение',walk?'Уступи дорогу пешеходу.':'Пропусти машины на перекрёстке.',passed,false);
      }
    }
    // Lane positions are relative to the road, so a resize preserves the chosen path.
    function laneLimit() {return .5-9/roadWidth;}
    function resize(width) {
      w=width;center=w*.50;roadWidth=Math.min(105,w*.56);
      playerLane=clamp(playerLane,-laneLimit(),laneLimit());
      playerX=center+roadWidth*playerLane;
    }
    function steerPlayer(dt) {
      const limit=laneLimit();
      let next=clamp(playerLane+steering*(.21+speed*.006)*dt,-limit,limit);
      // A patrol alongside occupies a strip of road; don't slide through it.
      if(patrol && Math.abs(patrol.distance-travel)<23) {
        const gap=14/roadWidth;
        if(playerLane<patrol.lane)next=Math.min(next,patrol.lane-gap);
        else next=Math.max(next,patrol.lane+gap);
      }
      playerLane=clamp(next,-limit,limit);
      const x=center+roadWidth*playerLane;
      vx=dt?(x-playerX)/dt:0;playerX=x;
    }
    function crossY(i) {return py+travel-(first+spacing*i);}
    function hazards(i) {
      // Keep the same actors across light cycles. A wreck stays at its road position.
      const t=phase(i,clock),y=crossY(i);
      for(const a of crossings[i]) {
        a.y=y+a.offset;
        if(a.stopped) {
          a.x=center+a.lane*roadWidth;
        } else if(a.walk) {
          const progress=clamp((t-.55)/4.3,0,1);
          a.x=center+a.dx*(progress-.5)*(roadWidth+22);
        } else {
          // Cross traffic leaves its stop line on red only; the next car waits
          // behind the kerb throughout the player's green and yellow phases.
          const moving=t>=a.delay && t<redTime-.15;
          a.vx=moving?a.dx*a.rate:0;
          a.x=center-a.dx*(roadWidth/2+14)+a.vx*(t-a.delay);
        }
      }
      return crossings[i];
    }
    function stopActor(a) {
      a.lane=(a.x-center)/roadWidth;
      a.stopped=true;a.vx=0;
    }
    function touches(a,x,y) {
      return Math.abs(a.x-x)<(a.walk?8:15) && Math.abs(a.y-y)<(a.walk?13:15);
    }
    // Longitudinal distance is in world coordinates, not relative to the camera.
    function patrolX() {return center+patrol.lane*roadWidth;}
    function screenY(distance) {return py+travel-distance;}
    function startChase() {
      if(!patrol) patrol={distance:travel-72,lane:playerLane,speed:83,state:'pass',wait:0,officer:null};
    }
    function stopPatrol(wreck) {
      patrol.state='parked';patrol.speed=0;patrol.wreck=wreck;
      if(wreck)env.sound('crash');
    }
    function updatePatrol(dt) {
      const p=patrol;
      if(!p)return;
      if(p.state!=='parked') {
        // Pick a passing side while still behind, then commit until clear.
        const behind=p.distance<=travel-23;
        if(p.state==='pass' && (behind || p.target===undefined))p.target=(playerLane<0?1:-1)*Math.max(.21,16/roadWidth);
        p.lane+=clamp(p.target-p.lane,-.85*dt,.85*dt);
        if(p.state==='brake')p.speed=Math.max(0,p.speed-160*dt);
        p.distance+=p.speed*dt;
        if(behind && Math.abs(patrolX()-playerX)<14)p.distance=Math.min(p.distance,travel-23);
        if(p.state==='pass' && p.distance-travel>=36) {
          p.state='pullIn';p.target=playerLane+(playerLane<0?16:-16)/roadWidth;
        } else if(p.state==='pullIn' && Math.abs(p.lane-p.target)<.001)p.state='brake';
        for(let i=0;i<goal;i++) {
          const y=screenY(p.distance);
          if(Math.abs(crossY(i)-y)>50)continue;
          const hit=hazards(i).find(a=>touches(a,patrolX(),y));
          if(hit) {stopActor(hit);stopPatrol(true);break;}
        }
        if(!p.speed && p.state!=='parked')stopPatrol(false);
        return;
      }
      p.wait+=dt;
      if(!p.officer && p.wait>=.35) {
        p.officer={lane:p.lane+(playerLane<p.lane?-8:8)/roadWidth,distance:p.distance,age:0,hit:false};
      }
      const o=p.officer;
      if(o && !o.hit) {
        o.age+=dt;
        const dx=playerX-(center+o.lane*roadWidth),ds=travel-o.distance;
        const step=Math.min(1,dt*24/Math.max(.01,Math.hypot(dx,ds)));
        o.lane+=dx*step/roadWidth;o.distance+=ds*step;
        const x=center+o.lane*roadWidth,y=screenY(o.distance);
        for(let i=0;i<goal;i++) {
          if(Math.abs(crossY(i)-y)>24)continue;
          const hit=hazards(i).find(a=>!a.walk && a.vx && Math.abs(a.x-x)<14 && Math.abs(a.y-y)<10);
          if(hit) {stopActor(hit);o.hit=true;break;}
        }
        if(Math.abs(playerX-x)<9 && Math.abs(py-y)<14) {
          if(speed>0)o.hit=true;
          else if(!o.hit && o.age>=.3) {
            done=true;
            env.finish('Полицейский задержал!','Остановись перед стоп-линией на красный.',passed,false);
            return;
          }
        }
        if(o.hit)env.sound('crash');
      }
      if(travel-p.distance>100 && (!o || travel-o.distance>100))patrol=null;
    }
    function update(dt) {
      if(done)return;
      if(crash){updateImpact(dt);return;}
      const previousTravel=travel;
      clock+=dt;speed=clamp(speed+(gas?55:-125)*dt,0,53);
      steerPlayer(dt);
      // Stop only in the patrol's path. Steering around it leaves the other lane free.
      if(patrol && patrol.state==='parked' && patrol.distance>=travel) {
        const intercept=!patrol.wreck && !patrol.officer?.hit;
        if(Math.abs(patrolX()-playerX)<(intercept?19:14)) {
          const clearance=patrol.distance-travel-25;
          speed=clearance<.01?0:Math.min(speed,Math.sqrt(clearance*250),clearance/dt);
        }
      }
      travel+=speed*dt;
      // The front bumper crosses the painted stop line before the zebra crossing.
      const stopAt=first+spacing*passed-42-11;
      if(previousTravel<stopAt && travel>=stopAt && light(passed,clock-(travel-stopAt)/speed)===0)startChase();
      updatePatrol(dt);
      if(done)return;
      if(gas)env.engine?.(true,speed);
      for(let i=passed;i<Math.min(goal,passed+3);i++) {
        if(Math.abs(crossY(i)-py)>60) continue;
        for(const a of hazards(i)) {
          if(touches(a,playerX,py)) {
            impact(a,i);
            return;
          }
        }
      }
      if(passed<goal && crossY(passed)>py+30) {
        passed++;env.sound('score');
        if(passed===goal) {done=true;env.finish('Маршрут пройден!','Все восемь перекрёстков позади.',passed,true);return;}
      }
      const gauges=['Перекрёстки · '+passed+'/'+goal,Math.round(speed*.9)+' км/ч'];
      if(patrol) {
        const o=patrol.officer;
        gauges.push(o?(o.hit?'Погоня окончена':'Полицейский на дороге'):
          patrol.state==='parked'?'Патруль остановился':
          patrol.distance<travel?'Погоня · '+Math.ceil(travel-patrol.distance)+' м':'Патруль впереди');
      }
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
          if(a.walk) {if(a.x>=left-9 && a.x<=right+9)person(c,a.x,a.y,a.stopped?0:clock*10,a.color);}
          else if(!crash || !crash.vehicles.length || a!==crash.other)car(c,a.x,a.y,a.color,a.dx*Math.PI/2);
        }
      }
      if(patrol) {
        const x=patrolX(),y=screenY(patrol.distance);
        car(c,x,y,'#dbe6f2');
        rect(c,x-5,y-1,10,3,'#33476a');
        rect(c,x-4,y-2,4,2,Math.sin(clock*13)>0?'#ff6469':'#923f53');
        rect(c,x,y-2,4,2,Math.sin(clock*13)>0?'#466f9f':'#65caff');
        const o=patrol.officer;
        if(o) {
          const ox=Math.round(center+o.lane*roadWidth),oy=Math.round(screenY(o.distance));
          c.save();c.translate(ox,oy);
          if(o.hit)c.rotate(Math.PI/2);
          person(c,0,0,o.hit?0:o.age*12,'#3866a0');
          rect(c,-3,-7,7,3,'#233d69');rect(c,-2,-4,6,1,'#243055');
          rect(c,0,-6,2,2,'#ffd267');rect(c,1,-1,2,2,'#ffd267');
          c.restore();
        }
      }
      if(crash && crash.vehicles.length) {
        crash.vehicles.forEach((body,i)=>car(c,playerX+body.x,py+body.y,body.color,body.angle,i===0?selected.model:null));
      } else car(c,playerX,py,selected.color,0,selected.model);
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
    return {resize,update,draw,gas:pedal,cars,
      preview(c,i){car(c,c.canvas.width/2,c.canvas.height/2,cars[i].color,0,cars[i].model);},
      choose(i){selected=cars[i];},
      steer(direction){steering=direction;},
      release(){steering=0;pedal(false);}
    };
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
          done=true;env.finish('Рейс окончен','Астероид задел корабль.',Math.floor(time),false);return;
        }
        if(a.y>h+15)rocks.splice(i,1);
      }
      if(time>=45) {done=true;env.finish('Орбита достигнута!','Корабль миновал пояс астероидов.',45,true);return;}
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
