/* The scenes are drawn at cartridge resolution, then enlarged with nearest-neighbour scaling. */
const Pixels = (() => {
  const palettes = {
    orange: {edge:'#813b43', back:'#dc663c', body:'#ff9c4c', light:'#ffd376', stripe:'#fff0c1'},
    gold: {edge:'#a2613a', back:'#e89a38', body:'#ffd661', light:'#fff1ab', stripe:'#eea94a'},
    mint: {edge:'#315478', back:'#4e89a9', body:'#83d7ca', light:'#c3f4dc', stripe:'#5199a2'},
    lilac: {edge:'#634c83', back:'#9472ab', body:'#d8a4d6', light:'#f7d8df', stripe:'#aa7caf'}
  };
  function random(seed) {
    return () => { seed = (Math.imul(seed,1664525) + 1013904223) >>> 0; return seed / 4294967296 };
  }
  function rect(c,x,y,w,h,color) {
    c.fillStyle=color; c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
  }
  function oval(c,x,y,rx,ry,color) {
    x=Math.round(x); y=Math.round(y); rx=Math.round(rx); ry=Math.max(1,Math.round(ry));
    for(let i=-ry;i<=ry;i++) {
      const span=Math.round(rx*Math.sqrt(Math.max(0,1-i*i/(ry*ry))));
      rect(c,x-span,y+i,span*2+1,1,color);
    }
  }
  function poly(c,points,color) {
    const ys=points.map(p=>p[1]), low=Math.floor(Math.min(...ys)), high=Math.ceil(Math.max(...ys));
    c.fillStyle=color;
    for(let y=low;y<high;y++) {
      const cross=[], scan=y+.5;
      for(let i=0,j=points.length-1;i<points.length;j=i++) {
        const [ax,ay]=points[j], [bx,by]=points[i];
        if((ay<=scan && by>scan)||(by<=scan && ay>scan)) cross.push(ax+(scan-ay)*(bx-ax)/(by-ay));
      }
      cross.sort((a,b)=>a-b);
      for(let i=0;i+1<cross.length;i+=2) c.fillRect(Math.round(cross[i]),y,Math.round(cross[i+1])-Math.round(cross[i]),1);
    }
  }
  function sprite(c,x,y,scale,flip,draw) {
    c.save(); c.translate(Math.round(x),Math.round(y)); c.scale(flip?-scale:scale,scale); draw(); c.restore();
  }
  function plus(c,x,y,s,col) {
    rect(c,x-s,y,2*s+1,1,col); rect(c,x,y-s,1,2*s+1,col);
  }
  const fishTiles=new Map();
  function fish(c,x,y,s,flip,type,beat=0) {
    const tail=Math.sin(beat)>.25?1:0, key=type+tail;
    if(!fishTiles.has(key)) {
      const tile=document.createElement('canvas');tile.width=32;tile.height=22;
      const pen=tile.getContext('2d');pen.translate(17,10);paintFish(pen,palettes[type],tail);
      fishTiles.set(key,tile);
    }
    sprite(c,x,y,s,flip,()=>{
      c.imageSmoothingEnabled=false;c.drawImage(fishTiles.get(key),-17,-10);
    });
  }
  function paintFish(c,p,tail) {
      poly(c,[[-8,-2],[-15,-6+tail],[-16,-4],[-15,5-tail],[-12,5],[-7,2]],p.edge);
      poly(c,[[-8,-1],[-14,-4+tail],[-13,3],[-8,1]],p.body);
      poly(c,[[-7,-4],[-5,-6],[-4,-9],[2,-9],[6,-5],[9,-4],[12,-1],[12,3],[8,6],[4,7],[1,10],[-3,9],[-3,7],[-7,5],[-10,2],[-10,-2]],p.edge);
      poly(c,[[-6,-4],[-3,-7],[-3,-8],[1,-8],[5,-4],[8,-3],[11,-1],[11,2],[8,5],[2,6],[-1,8],[-2,5],[-7,4],[-9,1],[-8,-2]],p.back);
      poly(c,[[-8,-2],[-5,-4],[6,-4],[10,-2],[11,0],[10,3],[6,5],[-3,5],[-8,2]],p.body);
      poly(c,[[-6,-3],[-2,-5],[5,-4],[6,-3],[-2,-3],[-6,-1]],p.light);
      poly(c,[[-6,-4],[-4,-4],[-5,-1],[-4,3],[-3,5],[-5,4],[-7,1]],p.stripe);
      poly(c,[[1,-4],[4,-4],[3,-1],[3,3],[4,5],[1,5],[0,2],[0,-1]],p.stripe);
      poly(c,[[-3,0],[0,1],[-2,4],[-5,4]],p.back);
      rect(c,7,-2,3,3,'#fffae7'); rect(c,8,-2,2,2,'#28293c'); rect(c,10,2,2,1,p.edge);
  }
  function bubble(c,x,y,r) {
    const col='#9cddd5';
    rect(c,x-r+1,y-r,r*2-1,1,col); rect(c,x-r+1,y+r,r*2-1,1,col);
    rect(c,x-r,y-r+1,1,r*2-1,col); rect(c,x+r,y-r+1,1,r*2-1,col); rect(c,x-r+1,y-r+1,1,1,'#e6f4ce');
  }
  function weed(c,x,y,len,col,light,phase) {
    for(let n=0;n<len;n+=2) {
      const dx=x+Math.sin(n*.18+phase)*3;
      rect(c,dx,y-n,3,3,col);
      if(n%8===0) { const side=n%16===0?1:-1; rect(c,dx+(side<0?-4:2),y-n-3,5,4,col); rect(c,dx+(side<0?-4:5),y-n-5,2,4,light); }
    }
  }
  function aquarium(c,w,h) {
    const rng=random(12);
    const bands=['#67c7c0','#60c1bd','#56b8b8','#4baeaf','#43a4a8','#38969f','#338b96'];
    bands.forEach((v,i)=>rect(c,0,h*i/bands.length,w,h/bands.length+1,v));
    for(let i=0;i<7;i++) {
      let x=(i*.215-.08)*w;
      poly(c,[[x,0],[x+w*.12,0],[x-w*.02,h*.52],[x-w*.095,h*.52]],'#ffffff12');
    }
    for(let i=0;i<68;i++) rect(c,rng()*w,rng()*h,2+rng()*7,1,'#b0e9ce48');
    for(let i=0;i<20;i++) weed(c,rng()*w,h-5,h*(.12+rng()*.23),'#308a88','#389995',i);
    poly(c,[[0,h*.87],[w*.12,h*.85],[w*.27,h*.93],[w*.42,h*.87],[w*.60,h*.92],[w*.79,h*.85],[w,h*.87],[w,h],[0,h]],'#b2ba8b');
    poly(c,[[0,h*.93],[w*.15,h*.90],[w*.33,h*.98],[w*.48,h*.92],[w*.65,h*.97],[w*.84,h*.9],[w,h*.92],[w,h],[0,h]],'#e4cf95');
    for(let i=0;i<28;i++) rect(c,rng()*w,h*(.96+rng()*.04),2+rng()*4,1,'#aeac7f');
    for(const [x,ht] of [[.025,.35],[.065,.50],[.10,.28],[.77,.22],[.91,.37],[.96,.51],[.99,.29]]) weed(c,x*w,h-3,h*ht,'#267e75','#64b789',x*40);
    for(const [x,size] of [[.16,1],[.85,.75]]) sprite(c,w*x,h*.94,Math.max(1,Math.round(h/100*size)),false,()=>{
      const coral='#d8796c', light='#f6b08a';
      for(const [a,b,l] of [[0,-16,16],[-6,-12,7],[-8,-17,8],[6,-10,6],[8,-19,12],[-2,-22,11]]) {
        rect(c,a,b,3,l,coral); rect(c,a,b,2,2,light);
      }
      rect(c,-6,-7,8,3,coral);rect(c,1,-6,9,3,coral);
    });
  }
  function skyline(c,w,h,rng,base,color,windowColor,size) {
    for(let x=-3;x<w;) {
      const bw=Math.round((8+rng()*17)*size), bh=Math.round((9+rng()*28)*size);
      rect(c,x,base-bh,bw,bh,color);
      if(rng()>.45) rect(c,x+3,base-bh-4,bw*.55,4,color);
      for(let yy=base-bh+4;yy<base-3;yy+=5)
        for(let xx=x+3;xx<x+bw-2;xx+=5) if(rng()>.42) rect(c,xx,yy,2,2,windowColor);
      x+=bw+2+Math.floor(rng()*4);
    }
  }
  function streetCover(c,w,h) {
    const rng=random(63);
    rect(c,0,0,w,h,'#eca06e'); rect(c,0,h*.25,w,h*.28,'#f3ac73'); rect(c,0,h*.5,w,h*.26,'#ffc586');
    oval(c,w*.73,h*.33,h*.215,h*.215,'#ffe19b');
    for(const [x,y] of [[.06,.20],[.33,.12],[.8,.24]]) { rect(c,x*w,y*h,w*.13,2,'#ffdaa0');rect(c,x*w+w*.03,y*h-2,w*.07,2,'#ffdaa0'); }
    skyline(c,w,h,rng,h*.68,'#cf8575','#e2a085',.81); skyline(c,w,h,rng,h*.78,'#a66568','#e6a079',1.05);
    for(let x=10;x<w;x+=66) {rect(c,x,h*.48,2,h*.33,'#674b5a');rect(c,x,h*.48,10,2,'#674b5a');rect(c,x+6,h*.5,4,2,'#ffdb8d');}
    rect(c,0,h*.75,w,3,'#755364');rect(c,0,h*.79,w,h*.21,'#514858');rect(c,0,h*.82,w,2,'#846572');
    for(let x=-9;x<w;x+=34) rect(c,x,h*.94,19,2,'#d7aa8a');
    sprite(c,w*.52,h*.80,Math.max(1,Math.round(h/56)),false,()=>{
      rect(c,-32,4,64,3,'#383342');
      poly(c,[[-32,-5],[-29,-8],[-16,-11],[-9,-18],[7,-18],[16,-12],[24,-10],[30,-7],[32,-2],[31,2],[27,4],[-29,4],[-33,0]],'#483c49');
      poly(c,[[-31,-5],[-27,-7],[-15,-9],[-9,-16],[6,-16],[15,-10],[25,-8],[29,-5],[30,-1],[27,2],[-29,2]],'#f6ba50');
      poly(c,[[-14,-10],[-8,-15],[0,-15],[0,-10]],'#425266');
      poly(c,[[2,-15],[6,-15],[12,-10],[2,-10]],'#607885');
      rect(c,-28,-7,11,2,'#ffdc7f');rect(c,14,-9,10,2,'#ffe3a2');rect(c,-31,-2,58,2,'#d48a45');
      rect(c,-6,-8,5,1,'#825548');rect(c,25,-6,5,2,'#fff0c1');rect(c,-32,-5,3,2,'#ed7957');
      for(const x of [-21,20]) {oval(c,x,2,5,5,'#37313e');oval(c,x,2,3,3,'#927d77');rect(c,x-1,1,3,2,'#f7d99a');}
    });
  }
  function stars(c,w,h,rng,count) {
    for(let i=0;i<count;i++) {let x=rng()*w,y=rng()*h; if(i%11===0) plus(c,x,y,2,'#fbdfb3'); else rect(c,x,y,i%4===0?2:1,1,i%3?'#ac9ac3':'#f3d9bd');}
  }
  function moon(c,x,y,s) {
    oval(c,x,y,s,s,'#d195ab'); oval(c,x-1,y-2,s-2,s-2,'#e9b5b2');
    for(const [dx,dy,r] of [[-.40,-.42,.19],[.48,.24,.18],[-.2,.30,.24],[.14,-.50,.11],[-.65,.04,.09]]) {
      oval(c,x+dx*s,y+dy*s,r*s,r*s*.75,'#cd95a9');rect(c,x+dx*s-r*s*.5,y+dy*s+r*s*.65,r*s,1,'#f4c9b9');
    }
  }
  function rocket(c,x,y,s,sideways=false,fire=true) {
    sprite(c,x,y,s,false,()=>{
      if(sideways) c.rotate(Math.PI/2);
      if(fire) {
        poly(c,[[-5,9],[5,9],[4,18],[2,17],[0,27],[-2,20],[-4,21]],'#f78967');
        poly(c,[[-3,10],[3,10],[2,17],[0,21],[-2,16]],'#ffdb87');
      }
      poly(c,[[-5,0],[-8,3],[-11,8],[-11,14],[-7,11],[-4,10],[4,10],[7,11],[11,14],[11,8],[8,3],[5,0]],'#935976');
      poly(c,[[-5,1],[-9,6],[-10,11],[-5,8],[5,8],[10,11],[9,6],[5,1]],'#e98a86');
      poly(c,[[0,-19],[3,-16],[6,-9],[7,-1],[6,7],[4,11],[-4,11],[-6,7],[-7,-1],[-6,-9],[-3,-16]],'#736582');
      poly(c,[[0,-18],[3,-14],[5,-8],[6,-2],[5,6],[3,9],[-4,9],[-5,6],[-6,-2],[-5,-9],[-3,-14]],'#f9e3ca');
      poly(c,[[0,-18],[3,-14],[5,-9],[-5,-9],[-3,-14]],'#fa9584');
      rect(c,-4,6,9,3,'#a297ae'); oval(c,0,-3,4,4,'#796782');oval(c,0,-3,3,3,'#77c9d2');rect(c,-2,-5,3,2,'#c7f5de');
    });
  }
  function spaceCover(c,w,h) {
    rect(c,0,0,w,h,'#44385f');
    poly(c,[[0,h*.45],[w*.42,h*.12],[w*.61,h*.06],[w,h*.05],[w,h*.27],[w*.60,h*.20],[w*.28,h*.48],[0,h*.69]],'#514169');
    stars(c,w,h,random(18),Math.floor(w*.32)); moon(c,w*.76,h*.29,h*.19);
    poly(c,[[0,h*.93],[w*.16,h*.81],[w*.24,h*.86],[w*.37,h*.78],[w*.49,h*.88],[w*.68,h*.80],[w*.81,h*.84],[w*.94,h*.72],[w,h*.74],[w,h],[0,h]],'#80678a');
    poly(c,[[0,h*.91],[w*.14,h*.95],[w*.30,h*.89],[w*.43,h*.99],[w*.63,h*.89],[w*.78,h*.95],[w*.94,h*.85],[w,h*.87],[w,h],[0,h]],'#ab89a6');
    const r=random(123); for(let i=0;i<18;i++)rect(c,r()*w,h*(.95+r()*.05),2+r()*5,1,'#75617d');
    rocket(c,w*.43,h*.51,2,true);
    for(let j=0;j<7;j++)rect(c,w*.43-53-j*3,h*.51+Math.sin(j)*4,2,1,j%2?'#e79b8f':'#ffce94');
  }
  function flower(c,x,y,s,color) {
    sprite(c,x,y,s,false,()=>{
      for(const [dx,dy] of [[0,-4],[4,-2],[4,2],[0,4],[-4,2],[-4,-2]]) oval(c,dx,dy,3,3,color);
      oval(c,0,0,3,3,'#b67843');oval(c,0,-1,2,2,'#ffcd53');
    });
  }
  function bee(c,x,y,s,flip=false,beat=0) {
    sprite(c,x,y,s,flip,()=>{
      const dy=Math.sin(beat)>.2?1:0;
      oval(c,-3,-5+dy,4,5,'#809e96');oval(c,-3,-6+dy,3,4,'#eef5ce');
      oval(c,2,-6+dy,3,4,'#a9c7aa');oval(c,2,-7+dy,2,3,'#fff4d5');
      rect(c,-11,0,4,2,'#443e41');oval(c,-1,1,8,6,'#60483e');oval(c,-1,0,7,5,'#ffcc55');
      rect(c,-6,-3,2,7,'#674b42');rect(c,-1,-4,3,9,'#674b42');rect(c,5,-2,2,2,'#382f3c');rect(c,6,1,2,1,'#f1a45c');
      rect(c,5,-6,1,3,'#60483e');rect(c,6,-7,2,1,'#60483e');rect(c,-4,6,2,2,'#60483e');rect(c,2,6,2,2,'#60483e');
    });
  }
  function meadow(c,w,h) {
    rect(c,0,0,w,h,'#a7c796');rect(c,0,h*.28,w,h*.4,'#c2d4a0');
    for(const [x,y,s] of [[.15,.17,.7],[.81,.12,1],[.49,.31,.52]]) {
      rect(c,x*w,y*h,26*s,3,'#e0e0b0');rect(c,x*w+6,y*h-3,13*s,4,'#e0e0b0');
    }
    poly(c,[[0,h*.45],[w*.15,h*.34],[w*.28,h*.49],[w*.47,h*.36],[w*.60,h*.43],[w*.78,h*.30],[w,h*.42],[w,h],[0,h]],'#8daf86');
    poly(c,[[0,h*.64],[w*.17,h*.48],[w*.35,h*.55],[w*.49,h*.46],[w*.69,h*.58],[w*.87,h*.44],[w,h*.54],[w,h],[0,h]],'#749c78');
    poly(c,[[0,h*.68],[w*.18,h*.63],[w*.4,h*.72],[w*.6,h*.65],[w*.8,h*.74],[w,h*.61],[w,h],[0,h]],'#558368');
    const rng=random(28);
    for(let i=0;i<w*.42;i++) {
      const x=rng()*w,y=(.76+rng()*.23)*h;
      rect(c,x,y,1,3,'#9bba81'); if(i%3===0) rect(c,x-1,y-1,3,2,i%2?'#e0ba82':'#bed397');
    }
  }
  function meadowCover(c,w,h) {
    meadow(c,w,h);
    for(const [x,y,s,col] of [[.07,.83,1,'#f8dda0'],[.19,.73,1,'#f4c9ba'],[.82,.73,1,'#ffeab8'],[.94,.61,2,'#f4cfb2'],[.7,.93,1,'#ffca99']]) {
      rect(c,x*w,y*h,2,h*(1-y),'#3f735e');rect(c,x*w-4,y*h+10,5,2,'#a4bf83');flower(c,x*w,y*h,s,col);
    }
    for(let i=0;i<18;i++) if(i%3!==0) rect(c,w*.24+i*1.6,h*.47+Math.sin(i*.32)*7,2,1,'#edf0b7');
    bee(c,w*.52,h*.43,2,false,.8);
  }
  function cover(c,w,h,id) {
    if(id==='mario'){Platform.cover(c,w,h);return;}
    if(id==='fruit'){Fruit.cover(c,w,h);return;}
    if(id==='reef') {
      aquarium(c,w,h);fish(c,w*.40,h*.48,2,false,'orange');fish(c,w*.71,h*.32,1,true,'gold');fish(c,w*.67,h*.68,1,true,'mint');
      for(const [x,y,r] of [[.59,.45,3],[.61,.32,2],[.60,.23,1],[.21,.56,2],[.20,.44,1],[.86,.19,2]]) bubble(c,x*w,y*h,r);
    } else if(id==='road') streetCover(c,w,h);
    else if(id==='orbit') spaceCover(c,w,h);
    else if(id==='paint') {
      rect(c,0,0,w,h,'#cc9d9a');
      const x=Math.round(w/2);
      rect(c,x-44,10,90,75,'#ad7f88');rect(c,x-46,7,90,75,'#fff1cf');
      for(const side of [-1,1]) {
        const wing=(points,color)=>poly(c,points.map(([a,b])=>[x+a*side,b]),color);
        wing([[0,44],[28,17],[35,22],[31,44],[8,52]],'#9088bc');
        wing([[2,49],[26,47],[23,66],[14,71]],'#e79683');
        oval(c,x+side*22,33,7,6,'#f8ce81');
      }
      rect(c,x-2,34,4,27,'#68546e');
    } else if(id==='piano') {
      rect(c,0,0,w,h,'#b77998');rect(c,0,h*.22,w,h*.53,'#c78ca5');
      const x=Math.round(w/2)-42;
      rect(c,x-4,17,92,62,'#805974');rect(c,x-3,14,90,61,'#60465f');
      rect(c,x,17,84,11,'#ebabb8');rect(c,x+3,20,20,3,'#9b6883');
      for(let i=0;i<7;i++)rect(c,x+i*12,32,11,38,'#ffefdc');
      for(const i of [1,2,4,5,6])rect(c,x+i*12-4,32,7,23,'#453a50');
      plus(c,x-11,28,2,'#ffdbbd');plus(c,x+96,61,3,'#ffe5cf');
    } else meadowCover(c,w,h);
  }
  function pad(c) {
    poly(c,[[4,4],[28,4],[28,6],[30,6],[30,9],[31,9],[31,18],[29,18],[29,21],[25,21],[25,19],[22,19],[22,16],[10,16],[10,19],[7,19],[7,21],[3,21],[3,18],[1,18],[1,9],[2,9],[2,6],[4,6]],'#bcabff');
    rect(c,7,7,3,8,'#393348');rect(c,4.5,9.5,8,3,'#393348');rect(c,23,7,3,3,'#574778');rect(c,19,11,3,3,'#574778');rect(c,23,7,2,2,'#fff2ac');rect(c,19,11,2,2,'#fff2ac');
  }
  function handheld(c) {
    for(let x=3;x<124;x+=5) for(let y=4;y<60;y+=5) if((x-68)**2/3600+(y-32)**2/630<1) rect(c,x,y,1,1,'#464052');
    c.save();c.translate(65,30);c.rotate(.14);
    rect(c,-20,-24,36,49,'#433652');rect(c,-22,-25,36,47,'#7961a5');rect(c,-22,-26,34,46,'#b49add');
    rect(c,-21,-25,32,1,'#deccf5');rect(c,-18,-21,26,20,'#55465f');rect(c,-16,-19,22,15,'#96bdaa');
    rect(c,-14,-7,18,1,'#72a095');rect(c,-13,-10,3,2,'#749e91');rect(c,-5,-14,2,5,'#4e736c');rect(c,-8,-12,8,2,'#4e736c');rect(c,0,-15,2,2,'#e4e6b5');
    rect(c,-15,2,4,12,'#51445e');rect(c,-19,6,12,4,'#51445e');
    rect(c,3,2,5,5,'#765771');rect(c,2,1,5,5,'#ffe39d');rect(c,-3,8,5,5,'#765771');rect(c,-4,7,5,5,'#f5b48e');rect(c,-7,15,7,2,'#756186');c.restore();
    plus(c,23,20,3,'#ae92d3');plus(c,98,36,3,'#e7c591');plus(c,32,46,2,'#82759c');plus(c,94,9,2,'#8e82ad');
  }
  return {rect,oval,poly,sprite,plus,random,fish,bubble,aquarium,stars,moon,rocket,flower,bee,meadow,cover,pad,handheld};
})();
