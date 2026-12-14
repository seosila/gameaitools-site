import {integer,canvas,png,download,json,picture,pack,split,zip,decodeGif,pixelate,scaled} from './free-tools-core.js';
const $=id=>document.getElementById(id),root=$('free-workspace'),status=$('status');
const report=(message,error=false)=>{status.textContent=message;status.dataset.error=String(error);};
const run=fn=>async(...args)=>{try{await fn(...args);}catch(e){report(e.message||'Something went wrong.',true);}};
const on=(id,event,fn)=>$(id).addEventListener(event,run(fn));
const num=(id,min,max,label)=>integer($(id).value,min,max,label);
function show(id,element){$(id).replaceChildren(element);}
function button(id,enabled){$(id).disabled=!enabled;}
async function copy(text){if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(text);const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok)throw Error('Copy unavailable. Select the text manually.');}
if(root){
 const mode=root.dataset.tool;
 if(mode==='sheet'||mode==='gif'){
  let frames=[],result=null,loading=false;
  const invalidate=()=>{result=null;button('download-png',false);button('download-json',false);$('preview').replaceChildren();};
  function renderList(){const list=$('frames');list.replaceChildren();if(mode==='gif')return;frames.forEach((f,i)=>{const item=document.createElement('div');item.className='free-frame';const thumb=canvas(f.image.width,f.image.height);thumb.getContext('2d').drawImage(f.image,0,0);item.append(thumb);const text=document.createElement('span');text.textContent=f.name;item.append(text);const actions=document.createElement('div');actions.className='free-actions';for(const [label,action,off] of [['↑',()=>{[frames[i-1],frames[i]]=[frames[i],frames[i-1]];refresh();},i===0],['↓',()=>{[frames[i+1],frames[i]]=[frames[i],frames[i+1]];refresh();},i===frames.length-1],['×',()=>{frames.splice(i,1);refresh();},false]]){const b=document.createElement('button');b.type='button';b.className='free-btn secondary';b.textContent=label;b.disabled=off;b.setAttribute('aria-label',(label==='↑'?'Move earlier ':label==='↓'?'Move later ':'Remove ')+f.name);b.onclick=action;actions.append(b);}item.append(actions);list.append(item);});}
  function refresh(){invalidate();renderList();button('build',frames.length>0&&!loading);report(frames.length+' frame'+(frames.length===1?'':'s')+' ready.');}
  on('files','change',async()=>{if(loading)return;loading=true;button('build',false);const files=[...$('files').files];try{if(mode==='gif'){if(!files.length)return;if(files[0].size>32*1024*1024)throw Error('GIF must be under 32 MB.');frames=decodeGif(await files[0].arrayBuffer());$('columns').value=Math.ceil(Math.sqrt(frames.length));}else{if(frames.length+files.length>64)throw Error('Maximum 64 images.');const next=[];let total=frames.reduce((s,f)=>s+f.image.width*f.image.height,0);for(const file of files){const image=await picture(file);total+=image.width*image.height;if(total>16777216)throw Error('Combined frames exceed 16 megapixels.');next.push({image,name:file.name});}frames.push(...next);}refresh();}finally{loading=false;button('build',frames.length>0);$('files').value='';}});
  for(const id of ['columns','gap'])on(id,'input',()=>{invalidate();report('Settings changed. Build the sheet again.');});
  on('build','click',()=>{result=pack(frames,num('columns',1,64,'Columns'),num('gap',0,64,'Gap'));result.data.meta.image='sprite-sheet.png';show('preview',result.canvas);button('download-png',true);button('download-json',true);report(result.canvas.width+' × '+result.canvas.height+' px · '+frames.length+' frames.');});
  on('download-png','click',async()=>download(await png(result.canvas),'sprite-sheet.png'));
  on('download-json','click',()=>download(json(result.data),'sprite-sheet.json'));
  on('reset','click',()=>{frames=[];refresh();});
 }else if(mode==='split'){
  let source=null,frames=[];
  function invalidate(){frames=[];$('frames').replaceChildren();button('download-zip',false);}
  on('files','change',async()=>{source=await picture($('files').files[0]);invalidate();show('preview',source);button('build',true);report(source.width+' × '+source.height+' px. Set the frame size.');});
  for(const id of ['width','height','gap','margin'])on(id,'input',invalidate);
  on('build','click',()=>{invalidate();frames=split(source,num('width',1,4096,'Width'),num('height',1,4096,'Height'),num('gap',0,256,'Gap'),num('margin',0,256,'Margin'));const list=$('frames');frames.forEach((frame,i)=>{const item=document.createElement('div');item.className='free-frame';item.append(frame);const b=document.createElement('button');b.className='free-btn secondary';b.textContent='PNG '+(i+1);b.onclick=run(async()=>download(await png(frame),'frame-'+String(i+1).padStart(3,'0')+'.png'));item.append(b);list.append(item);});button('download-zip',true);report(frames.length+' complete frames extracted. Partial edge cells are ignored.');});
  on('download-zip','click',async()=>{button('download-zip',false);try{const files=await Promise.all(frames.map(async(c,i)=>({name:'frame-'+String(i+1).padStart(3,'0')+'.png',blob:await png(c)})));download(await zip(files),'sprite-frames.zip');}finally{button('download-zip',frames.length>0);}});
 }else if(mode==='convert'){
  let source=null,result=null;
  function invalidate(){result=null;$('after').replaceChildren();button('download-png',false);}
  on('files','change',async()=>{source=await picture($('files').files[0]);invalidate();show('before',source);button('build',true);report('Image ready. Choose resolution and palette size.');});
  for(const id of ['width','colors','dither'])on(id,'change',invalidate);
  on('build','click',()=>{result=pixelate(source,num('width',8,256,'Pixel width'),num('colors',2,64,'Colors'),$('dither').checked);const preview=scaled(result,Math.max(1,Math.min(16,Math.floor(480/Math.max(result.width,result.height)))));show('after',preview);button('download-png',true);report(result.width+' × '+result.height+' px · export can be enlarged without smoothing.');});
  on('download-png','click',async()=>download(await png(scaled(result,num('scale',1,16,'Scale'))),'pixel-art.png'));
 }else if(mode==='draw'){
  const c=$('drawing'),ctx=c.getContext('2d',{willReadFrequently:true});let tool='pen',history=[],redo=[],drawing=false,last=null;
  function snapshot(){return ctx.getImageData(0,0,c.width,c.height);}
  function push(){history.push(snapshot());if(history.length>35)history.shift();redo=[];sync();}
  function sync(){button('undo',history.length>0);button('redo',redo.length>0);}
  function resize(){const n=num('size',16,128,'Canvas size'),old=canvas(c.width,c.height);old.getContext('2d').drawImage(c,0,0);c.width=c.height=n;ctx.imageSmoothingEnabled=false;ctx.drawImage(old,0,0);history=[];redo=[];sync();report(n+' × '+n+' canvas. Existing pixels are preserved where they fit.');}
  c.width=c.height=32;sync();
  on('size','change',resize);
  for(const id of ['pen','eraser','fill'])on(id,'click',()=>{tool=id;for(const t of ['pen','eraser','fill'])$(t).setAttribute('aria-pressed',String(t===id));});
  function paint(x,y){if(tool==='eraser')ctx.clearRect(x,y,1,1);else{ctx.fillStyle=$('color').value;ctx.fillRect(x,y,1,1);}}
  function fill(x,y){const im=snapshot(),a=im.data,i=(y*c.width+x)*4,target=Array.from(a.slice(i,i+4)),hex=$('color').value,col=[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16),255];if(target.every((v,k)=>v===col[k]))return;const queue=[y*c.width+x];while(queue.length){const j=queue.pop(),o=j*4;if(!target.every((v,k)=>a[o+k]===v))continue;a.set(col,o);if(j%c.width>0)queue.push(j-1);if(j%c.width<c.width-1)queue.push(j+1);if(j>=c.width)queue.push(j-c.width);if(j<c.width*(c.height-1))queue.push(j+c.width);}ctx.putImageData(im,0,0);}
  function coords(e){const r=c.getBoundingClientRect();return [Math.max(0,Math.min(c.width-1,Math.floor((e.clientX-r.left)*c.width/r.width))),Math.max(0,Math.min(c.height-1,Math.floor((e.clientY-r.top)*c.height/r.height)))];}
  function line(a,b){let [x,y]=a,[x2,y2]=b,dx=Math.abs(x2-x),dy=-Math.abs(y2-y),sx=x<x2?1:-1,sy=y<y2?1:-1,err=dx+dy;while(true){paint(x,y);if(x===x2&&y===y2)break;const e=2*err;if(e>=dy){err+=dy;x+=sx;}if(e<=dx){err+=dx;y+=sy;}}}
  c.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;e.preventDefault();push();last=coords(e);if(tool==='fill'){fill(...last);return;}drawing=true;c.setPointerCapture(e.pointerId);paint(...last);});
  c.addEventListener('pointermove',e=>{if(drawing){const at=coords(e);line(last,at);last=at;}});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(event,()=>{drawing=false;last=null;});
  let cursor=[0,0];c.addEventListener('keydown',e=>{const movement={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(movement){e.preventDefault();cursor=cursor.map((n,i)=>Math.max(0,Math.min(c.width-1,n+movement[i])));report('Keyboard cursor: '+(cursor[0]+1)+', '+(cursor[1]+1));}else if(e.key===' '||e.key==='Enter'){e.preventDefault();push();if(tool==='fill')fill(...cursor);else paint(...cursor);}});
  on('undo','click',()=>{if(history.length){redo.push(snapshot());ctx.putImageData(history.pop(),0,0);sync();}});
  on('redo','click',()=>{if(redo.length){history.push(snapshot());ctx.putImageData(redo.pop(),0,0);sync();}});
  on('clear','click',()=>{push();ctx.clearRect(0,0,c.width,c.height);report('Canvas cleared. Undo to restore.');});
  on('download-png','click',async()=>download(await png(scaled(c,num('scale',1,16,'Scale'))),'pixel-art.png'));
 }else if(mode==='names'){
  const words={
   fantasy:[['Ember','Aether','Moon','Rune','Silver','Thorn','Wild','Star','Dawn','Frost','Hollow','Iron'],['Quest','Realm','Keep','Saga','Crown','Vale','Tales','Oath','Forge','Legacy','Guard','Spire']],
   scifi:[['Neon','Nova','Quantum','Orbit','Void','Pulse','Solar','Echo','Cosmic','Vector','Ion','Signal'],['Frontier','Protocol','Drift','Station','Horizon','Nexus','Sector','Odyssey','Core','Circuit','Void','Run']],
   horror:[['Silent','Ashen','Broken','Pale','Dark','Bleak','Haunted','Crimson','Lost','Midnight','Shiver','Shadow'],['House','Whisper','Hollow','Depths','Signal','Wake','Dread','Veil','Door','Night','Static','Ritual']],
   cozy:[['Sunny','Honey','Little','Bloom','Meadow','Clover','Mellow','Peach','Moss','River','Cloud','Sprout'],['Garden','Village','Cafe','Farm','Tales','Nook','Trail','Haven','Market','Cottage','Isle','Days']],
   action:[['Iron','Storm','Blaze','Rogue','Rapid','Turbo','Steel','Thunder','Viper','Phantom','Strike','Shock'],['Rush','Arena','Raid','Run','Impact','Clash','Strike','Drive','Front','Dash','Core','Force']],
   puzzle:[['Logic','Prism','Tangle','Twist','Mind','Crystal','Orbit','Pattern','Glass','Color','Loop','Switch'],['Lab','Maze','Shift','Blocks','Grid','Paths','Tile','Cube','Key','Flux','Puzzle','Circuit']]
  };
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  function generate(){const [a,b]=words[$('genre').value],mood=$('mood').value,custom=$('keyword').value.trim().slice(0,32),names=new Set(),styles={epic:['Chronicles','Legend','Rise','Kingdom'],mystery:['Echoes','Secrets','Beyond','Hidden'],playful:['Party','Pop','Adventure','Dash'],neutral:[]};let attempts=0;while(names.size<12&&attempts++<300){const prefix=custom||pick(a),suffix=pick(b),style=styles[mood],n=style.length&&attempts%3===0?pick(style)+' of '+prefix+' '+suffix:attempts%4===0&&!custom?suffix+' of '+prefix:prefix+' '+suffix;names.add(n);}
    const list=$('names');list.replaceChildren();for(const n of names){const li=document.createElement('li'),s=document.createElement('span'),b=document.createElement('button');s.textContent=n;b.className='free-btn secondary';b.textContent='Copy';b.onclick=run(async()=>{await copy(n);report('Copied: '+n);});li.append(s,b);list.append(li);}report(names.size+' suggestions. Check title availability before publishing.');}
  on('build','click',generate);on('copy-all','click',async()=>{const all=[...$('names').querySelectorAll('span')].map(e=>e.textContent).join('\n');if(!all)throw Error('Generate names first.');await copy(all);report('Copied all suggestions.');});generate();
 }
}
