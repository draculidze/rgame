const Coloring = (() => {
  const W=480,H=360;
  const size=1120, offsetX=(size-W)/2, offsetY=(size-H)/2;
  const paper=new Path2D();
  paper.rect(0,0,size,size);
  const circle=(x,y,r)=>{
    const path=new Path2D();
    path.arc(x,y,r,0,Math.PI*2);
    return path;
  };
  const wing=new Path2D('M236 158 Q163 44 90 55 Q57 57 77 125 Q92 185 217 192 Q135 165 118 222 Q104 278 151 285 Q199 291 237 210 Z');
  const butterfly=[];
  for(const mirrored of [false,true]) {
    const transform=new DOMMatrix(mirrored?[-1,0,0,1,W,0]:[1,0,0,1,0,0]);
    for(const shape of [wing,circle(125,103,23),circle(166,142,12),circle(165,240,18)]) {
      const path=new Path2D();path.addPath(shape,transform);butterfly.push(path);
    }
  }
  const pages=[
    {name:'Бабочка',regions:[...butterfly,new Path2D('M236 138 Q220 108 207 106 Q223 98 239 132 Q250 98 270 101 Q250 114 245 139 Q262 159 245 226 Q239 247 233 224 Q218 161 236 138 Z')]},
    {name:'Под парусом',regions:[circle(374,79,33),new Path2D('M-325 245 Q-270 215 -216 241 T-108 241 T0 245 Q68 213 135 241 T270 241 T405 241 Q447 225 480 239 T600 239 T720 239 T840 239 V750 H-325Z'),
      new Path2D('M-360 291 Q-300 265 -240 291 T-120 291 T0 294 Q61 265 120 291 T240 291 T360 291 T480 291 T600 291 T720 291 T840 291 V750 H-360Z'),
      new Path2D('M88 206 H371 L327 254 H128 Z'),new Path2D('M105 223 H355 L347 232 H111 Z'),
      new Path2D('M224 53 H230 V206 H224Z'),new Path2D('M219 69 V194 H108 Z'),new Path2D('M237 71 Q313 121 328 194 H237Z'),
      new Path2D('M229 49 L278 63 L229 76Z'),circle(164,239,7),circle(209,239,7),circle(254,239,7)]},
    {name:'В космосе',regions:[circle(80,77,34),circle(71,67,8),circle(93,84,6),circle(395,257,26),
      new Path2D('M205 245 Q192 284 232 325 Q260 299 260 247 Z'),
      new Path2D('M214 246 Q209 276 232 295 Q248 274 248 246Z'),
      new Path2D('M207 157 Q157 186 157 259 L211 229Z'),new Path2D('M257 157 Q306 186 306 259 L253 230Z'),
      new Path2D('M232 35 Q171 100 202 246 H262 Q290 99 232 35Z'),
      new Path2D('M232 35 Q211 59 203 86 H261 Q250 55 232 35Z'),circle(232,142,29),circle(232,142,20),
      new Path2D('M348 57 L353 71 L369 76 L353 82 L348 98 L342 82 L327 76 L342 71Z')]}
  ];
  const colors=[['Коралл','#ef796d'],['Янтарь','#ffbd53'],['Лимон','#fae585'],['Мята','#6fc6a3'],['Лазурь','#65bfea'],['Сирень','#a78be2'],['Роза','#eb91bd'],['Радуга','rainbow']];

  function open(panel,read,write,rinseSound) {
    panel.innerHTML=`
      <canvas class="sheet" aria-label="Лист для раскрашивания"></canvas>
      <div class="paint-top">
        <select aria-label="Рисунок"></select>
        <button class="wash" aria-label="Смыть рисунок пузырями" disabled>
          <svg viewBox="0 0 32 32" width="30" height="30" fill="#eaffff" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
            <circle cx="23" cy="7" r="5"/><circle cx="25" cy="23" r="4"/><circle cx="11" cy="17" r="9"/>
            <path d="M6 17q0-4 4-5M21 7q0-2 2-2" fill="none" stroke="#40b3dd" stroke-linecap="round"/>
          </svg>Смыть
        </button>
      </div>
      <div class="paint-dock">
        <button class="undo" aria-label="Отменить последнее действие">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" aria-hidden="true"><path d="M8 4 3 9l5 5M4 9h10a5.5 5.5 0 1 1 0 11h-4"/></svg>
        </button>
        <button class="palette-toggle" aria-controls="paint-settings" aria-expanded="false"><span class="sample"></span>Палитра</button>
      </div>
      <div id="paint-settings" hidden>
        <div class="swatches" role="group" aria-label="Палитра"></div>
        <div class="paint-tools">
          <button class="brush" aria-pressed="true">
            <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><path d="M3 17q2-7 7-3t-3 7H1q2-1 2-4M9 10 20 1q4-1 2 3l-9 10Z"/></svg>Кисть
          </button>
          <button class="fill" aria-pressed="false">
            <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><path d="M3 1l2-1 4 4 1-1 9 9-9 9-9-9 6-6Zm6 6-5 5h12l-6-6-1 1 2 2-1 1Z M21 14q-6 8 0 8t0-8"/></svg>Заливка
          </button>
          <label><input type="checkbox"> За контур</label>
        </div>
        <div class="brush-sizes" role="group" aria-label="Размер кисти"><span>Размер кисти</span></div>
      </div>`;
    const toggle=panel.querySelector('.palette-toggle'),settings=panel.querySelector('#paint-settings');
    function showPalette(open) {
      settings.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
    }
    toggle.onclick=()=>showPalette(settings.hidden);
    const pageSelect=panel.querySelector('select'),wash=panel.querySelector('.wash');
    const brush=panel.querySelector('.brush'),bucket=panel.querySelector('.fill'),sizes=panel.querySelector('.brush-sizes');
    const free=panel.querySelector('input'),undo=panel.querySelector('.undo');
    const sheet=panel.querySelector('canvas'),view=sheet.getContext('2d');
    const pigment=document.createElement('canvas');
    pigment.width=size;pigment.height=size;
    const ink=pigment.getContext('2d',{willReadFrequently:true});
    const outline=pigment.cloneNode(),line=outline.getContext('2d');
    let regions, exclusions,page,history=[],stroke=null,revision=0,loading=false,color=colors[0][1],hue=10;
    let washFrame=0,stopRinseSound=null;
    let scale=0,originX=0,originY=0;
    const swatches=panel.querySelector('.swatches');
    for(const [name,value] of colors) {
      const b=document.createElement('button');
      b.title=name;b.setAttribute('aria-label',name);
      b.style.setProperty('--paint-color',value==='rainbow'?'conic-gradient(#fc8c83,#ffdc76,#85d3ae,#89bdeb,#cb9ae1,#fc8c83)':value);
      b.setAttribute('aria-pressed',String(color===value));
      b.onclick=()=>{color=value;for(const item of swatches.children)item.setAttribute('aria-pressed',String(item===b));preview();};
      swatches.appendChild(b);
    }
    const widths=[6,16,32,54];
    const sample=panel.querySelector('.sample');
    let diameter=Number(read('paint.width','16')),filling=false;
    if(!widths.includes(diameter))diameter=16;
    function preview() {
      const current=swatches.querySelector('[aria-pressed=true]');
      sample.style.background=current.style.getPropertyValue('--paint-color');
      sample.style.setProperty('--diameter',filling?'19px':(6+diameter*.35)+'px');
      sample.classList.toggle('filled',filling);
      toggle.setAttribute('aria-label','Палитра: '+current.title+', '+(filling?'заливка':'кисть '+diameter));
    }
    function chooseTool(fill) {
      filling=fill;
      brush.setAttribute('aria-pressed',String(!fill));
      bucket.setAttribute('aria-pressed',String(fill));
      free.disabled=fill;
      preview();
    }
    brush.onclick=()=>chooseTool(false);
    bucket.onclick=()=>chooseTool(true);
    widths.forEach((width,i)=>{
      const b=document.createElement('button');
      b.title=['Тонкая','Средняя','Толстая','Широкая'][i]+' кисть';
      b.setAttribute('aria-label',b.title);
      b.setAttribute('aria-pressed',String(width===diameter));
      b.style.setProperty('--diameter',(6+width*.35)+'px');
      b.onclick=()=>{
        diameter=width;write('paint.width',String(width));chooseTool(false);
        for(const item of sizes.querySelectorAll('button'))item.setAttribute('aria-pressed',String(item===b));
      };
      sizes.appendChild(b);
    });
    preview();
    pages.forEach(({name},i)=>pageSelect.add(new Option(name,i)));
    free.checked=read('paint.free','off')==='on';
    free.onchange=()=>write('paint.free',free.checked?'on':'off');
    function render() {
      view.setTransform(scale,0,0,scale,-originX*scale,-originY*scale);
      view.fillStyle='#fffaeb';view.fillRect(0,0,size,size);
      view.drawImage(pigment,0,0);view.drawImage(outline,0,0);
    }
    function layout() {
      const bounds=sheet.getBoundingClientRect();
      if(!bounds.width||!bounds.height)return;
      const density=Math.min(window.devicePixelRatio||1,2,2048/Math.max(bounds.width,bounds.height));
      const width=Math.max(1,Math.round(bounds.width*density)),height=Math.max(1,Math.round(bounds.height*density));
      if(sheet.width===width && sheet.height===height && scale>0)return;
      release();
      sheet.width=width;sheet.height=height;
      scale=Math.max(width/size,height/size,Math.min(width/410,height/330));
      originX=(size-width/scale)/2;originY=(size-height/scale)/2;
      render();
    }
    function save() {write('paint.sheet.'+page,wash.disabled?'':pigment.toDataURL());}
    function release() {
      if(stopRinseSound){stopRinseSound();stopRinseSound=null;}
      if(washFrame){cancelAnimationFrame(washFrame);washFrame=0;render();}
      if(!stroke)return;
      stroke=null;ink.restore();save();
    }
    function select(index) {
      release();page=index;write('paint.page',String(index));
      pageSelect.value=String(index);
      const translate=new DOMMatrix().translate(offsetX,offsetY);
      regions=[paper,...pages[index].regions.map(shape=>{
        const path=new Path2D();path.addPath(shape,translate);return path;
      })];
      exclusions=regions.map(shape=>{const p=new Path2D(paper);p.addPath(shape);return p;});
      history=[];undo.disabled=wash.disabled=true;
      ink.clearRect(0,0,size,size);line.clearRect(0,0,size,size);
      for(const path of regions.slice(1)) {
        line.globalCompositeOperation='destination-out';line.fill(path);
        line.globalCompositeOperation='source-over';line.strokeStyle='#4b4053';line.lineWidth=3.5;line.lineJoin='round';line.stroke(path);
      }
      render();
      const data=read('paint.sheet.'+page,''),token=++revision;
      loading=Boolean(data);
      if(data) {
        const img=new Image();
        img.onload=()=>{
          if(token!==revision)return;
          const legacy=img.naturalWidth===W && img.naturalHeight===H;
          ink.drawImage(img,legacy?offsetX:0,legacy?offsetY:0);wash.disabled=loading=false;render();
        };
        img.onerror=()=>{if(token===revision)loading=false;};img.src=data;
      }
    }
    function position(e) {
      const r=sheet.getBoundingClientRect();
      return {x:originX+(e.clientX-r.left)*sheet.width/(scale*r.width),y:originY+(e.clientY-r.top)*sheet.height/(scale*r.height)};
    }
    function dab(p) {
      const length=Math.hypot(p.x-stroke.x,p.y-stroke.y);
      if(color==='rainbow')hue=(hue+length*.9)%360;
      ink.fillStyle=ink.strokeStyle=color==='rainbow'?'hsl('+hue+',80%,69%)':color;
      ink.beginPath();ink.moveTo(stroke.x,stroke.y);ink.lineTo(p.x,p.y);ink.stroke();
      ink.beginPath();ink.arc(p.x,p.y,stroke.radius,0,Math.PI*2);ink.fill();
      stroke.x=p.x;stroke.y=p.y;render();
    }
    // The clear is saved immediately. Only the outgoing picture is animated.
    function rinse(before) {
      const w=sheet.width,h=sheet.height,unit=Math.min(w,h)/360,start=performance.now();
      function frame(now) {
        const t=Math.min(1,(now-start)/930);
        render();
        if(t>=1){washFrame=0;return;}
        const surface=x=>h+64*unit-(h+128*unit)*t+unit*10*Math.sin(x*11+t*9);
        view.save();view.resetTransform();
        view.beginPath();view.moveTo(0,0);view.lineTo(w,0);
        for(let i=48;i>=0;i--)view.lineTo(w*i/48,surface(i/48));
        view.closePath();view.clip();view.drawImage(before,0,0);view.restore();
        view.save();view.resetTransform();view.scale(unit,unit);
        for(let i=0;i<52;i++) {
          const u=(i*.618)%1,x=u*w/unit+6*Math.sin(t*8+i),y=surface(u)/unit+Math.cos(i*13+t*6)*23;
          const radius=5+(i*7%16)*(1+.12*Math.sin(i+t*20));
          view.fillStyle=['#7bdef396','#b29cfa88','#8ceecba6'][i%3];
          view.strokeStyle='#58b7d1';view.lineWidth=1.3;
          view.beginPath();view.arc(x,y,radius,0,Math.PI*2);view.fill();view.stroke();
          view.beginPath();view.arc(x,y,radius*.68,3.35,4.55);
          view.strokeStyle='#fff';view.lineWidth=2;view.stroke();
        }
        view.restore();washFrame=requestAnimationFrame(frame);
      }
      washFrame=requestAnimationFrame(frame);
    }
    function remember(full) {
      // Brush strokes are clipped to the viewport. Fills and washes affect the entire page.
      const x=full?0:Math.floor(originX),y=full?0:Math.floor(originY);
      const w=full?size:Math.ceil(sheet.width/scale)+2,h=full?size:Math.ceil(sheet.height/scale)+2;
      history.push({x,y,image:ink.getImageData(x,y,w,h),empty:wash.disabled});
      if(history.length>8)history.shift();undo.disabled=false;
    }
    wash.onclick=()=>{
      if(loading || wash.disabled)return;
      release();showPalette(false);remember(true);
      const before=sheet.cloneNode();
      const animate=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(animate)before.getContext('2d').drawImage(sheet,0,0);
      ink.clearRect(0,0,size,size);wash.disabled=true;save();
      if(animate)rinse(before);else render();
      stopRinseSound=rinseSound();
    };
    sheet.onpointerdown=e=>{
      if(stroke || loading || e.button!==0)return;
      release();showPalette(false);
      const p=position(e),full=filling;
      remember(full);wash.disabled=false;
      ink.save();
      if(!full) {
        ink.beginPath();ink.rect(originX,originY,sheet.width/scale,sheet.height/scale);ink.clip();
      }
      if(!free.checked || full) {
        let i=regions.length-1;
        while(i>0 && !ink.isPointInPath(regions[i],p.x,p.y))i--;
        ink.clip(regions[i]);
        for(let j=i+1;j<regions.length;j++)ink.clip(exclusions[j],'evenodd');
      }
      stroke={...p,id:e.pointerId,radius:diameter/2};
      sheet.setPointerCapture(e.pointerId);
      if(full) {
        let fill=color;
        if(color==='rainbow'){
          fill=ink.createLinearGradient(offsetX,offsetY,offsetX+W,offsetY+H);
          colors.slice(0,7).forEach((entry,i)=>fill.addColorStop(i/6,entry[1]));
        }
        ink.fillStyle=fill;ink.fillRect(0,0,size,size);release();render();
      } else {
        ink.lineWidth=diameter;ink.lineCap='round';dab(p);
      }
    };
    sheet.onpointermove=e=>{if(stroke && stroke.id===e.pointerId)dab(position(e));};
    sheet.onpointerup=sheet.onpointercancel=sheet.onlostpointercapture=e=>{if(stroke && stroke.id===e.pointerId)release();};
    undo.onclick=()=>{release();if(history.length){const step=history.pop();ink.putImageData(step.image,step.x,step.y);wash.disabled=step.empty;render();save();}undo.disabled=!history.length;};
    pageSelect.onchange=()=>select(pageSelect.selectedIndex);
    select(Math.max(0,Math.min(pages.length-1,Number(read('paint.page',0))||0)));
    layout();
    return {release,layout};
  }
  return {open};
})();
