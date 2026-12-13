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

  function open(panel,read,write) {
    panel.innerHTML=`
      <canvas class="sheet" aria-label="Лист для раскрашивания"></canvas>
      <button class="palette-toggle" aria-controls="paint-settings" aria-expanded="false">Палитра</button>
      <div id="paint-settings" hidden>
        <div class="paint-top"><label>Рисунок <select aria-label="Рисунок"></select></label><button class="undo">Отменить мазок</button></div>
        <div class="swatches" aria-label="Палитра"></div>
        <div class="paint-tools"><select aria-label="Инструмент"><option>Кисть</option><option>Заливка</option></select><label><input type="checkbox"> За контур</label></div>
      </div>`;
    const toggle=panel.querySelector('.palette-toggle'),settings=panel.querySelector('#paint-settings');
    function showPalette(open) {
      settings.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
    }
    toggle.onclick=()=>showPalette(settings.hidden);
    const [pageSelect,tool]=panel.querySelectorAll('select');
    const free=panel.querySelector('input'),undo=panel.querySelector('.undo');
    const sheet=panel.querySelector('canvas'),view=sheet.getContext('2d');
    const pigment=document.createElement('canvas');
    pigment.width=size;pigment.height=size;
    const ink=pigment.getContext('2d',{willReadFrequently:true});
    const outline=pigment.cloneNode(),line=outline.getContext('2d');
    let regions, exclusions,page,history=[],stroke=null,revision=0,loading=false,color=colors[0][1],hue=10;
    let scale=0,originX=0,originY=0;
    const swatches=panel.querySelector('.swatches');
    for(const [name,value] of colors) {
      const b=document.createElement('button');
      b.title=name;b.setAttribute('aria-label',name);
      b.style.background=value==='rainbow'?'conic-gradient(#fc8c83,#ffdc76,#85d3ae,#89bdeb,#cb9ae1,#fc8c83)':value;
      b.setAttribute('aria-pressed',String(color===value));
      b.onclick=()=>{color=value;for(const item of swatches.children)item.setAttribute('aria-pressed',String(item===b));};
      swatches.appendChild(b);
    }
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
    function save() {write('paint.sheet.'+page,pigment.toDataURL());}
    function release() {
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
      history=[];undo.disabled=true;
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
          ink.drawImage(img,legacy?offsetX:0,legacy?offsetY:0);loading=false;render();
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
      ink.beginPath();ink.arc(p.x,p.y,8,0,Math.PI*2);ink.fill();
      stroke.x=p.x;stroke.y=p.y;render();
    }
    sheet.onpointerdown=e=>{
      if(stroke || loading || e.button!==0)return;
      showPalette(false);
      const p=position(e);
      // Only this viewport can change during a stroke. Rotation ends the stroke.
      const x=Math.max(0,Math.floor(originX)-10),y=Math.max(0,Math.floor(originY)-10);
      const full=tool.selectedIndex===1;
      history.push(full?{x:0,y:0,image:ink.getImageData(0,0,size,size)}:
        {x,y,image:ink.getImageData(x,y,Math.min(size-x,Math.ceil(sheet.width/scale)+22),Math.min(size-y,Math.ceil(sheet.height/scale)+22))});
      if(history.length>8)history.shift();undo.disabled=false;
      ink.save();
      if(!full) {
        ink.beginPath();ink.rect(originX,originY,sheet.width/scale,sheet.height/scale);ink.clip();
      }
      if(!free.checked || tool.selectedIndex===1) {
        let i=regions.length-1;
        while(i>0 && !ink.isPointInPath(regions[i],p.x,p.y))i--;
        ink.clip(regions[i]);
        for(let j=i+1;j<regions.length;j++)ink.clip(exclusions[j],'evenodd');
      }
      stroke={...p,id:e.pointerId};
      sheet.setPointerCapture(e.pointerId);
      if(tool.selectedIndex===1) {
        let fill=color;
        if(color==='rainbow'){
          fill=ink.createLinearGradient(offsetX,offsetY,offsetX+W,offsetY+H);
          colors.slice(0,7).forEach((entry,i)=>fill.addColorStop(i/6,entry[1]));
        }
        ink.fillStyle=fill;ink.fillRect(0,0,size,size);release();render();
      } else {
        ink.lineWidth=16;ink.lineCap='round';dab(p);
      }
    };
    sheet.onpointermove=e=>{if(stroke && stroke.id===e.pointerId)dab(position(e));};
    sheet.onpointerup=sheet.onpointercancel=sheet.onlostpointercapture=e=>{if(stroke && stroke.id===e.pointerId)release();};
    undo.onclick=()=>{release();if(history.length){const step=history.pop();ink.putImageData(step.image,step.x,step.y);render();save();}undo.disabled=!history.length;};
    pageSelect.onchange=()=>select(pageSelect.selectedIndex);
    select(Math.max(0,Math.min(pages.length-1,Number(read('paint.page',0))||0)));
    layout();
    return {release,layout};
  }
  return {open};
})();
