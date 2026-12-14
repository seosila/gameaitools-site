/* Local-only game asset utilities. No network requests or external APIs. */
export const MAX_PIXELS = 16_777_216;
export function integer(value, min, max, label) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw Error(label + ' must be a whole number from ' + min + ' to ' + max + '.');
  return n;
}
export function geometry(w,h){if(!w||!h||w>8192||h>8192||w*h>MAX_PIXELS)throw Error('Output is too large. Use smaller frames or fewer columns (maximum 16 megapixels and 8192 px per side).');}
export function canvas(w,h){geometry(w,h);const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
export function png(c){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('PNG export failed.')),'image/png'));}
export function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);}
export function json(data){return new Blob([JSON.stringify(data,null,2)],{type:'application/json'});}
export async function picture(file){
  if(!file)throw Error('Select an image first.');
  if(file.size>32*1024*1024)throw Error('Each image must be under 32 MB.');
  const url=URL.createObjectURL(file);
  try {const img=new Image();img.src=url;await img.decode();geometry(img.naturalWidth,img.naturalHeight);const c=canvas(img.naturalWidth,img.naturalHeight);c.getContext('2d').drawImage(img,0,0);return c;}catch(e){throw Error('Could not open '+file.name+': '+e.message);}finally{URL.revokeObjectURL(url);}
}
export function pack(frames,columns,gap=0) {
  if(!frames.length)throw Error('Add at least one frame.');
  const w=Math.max(...frames.map(f=>f.image.width)),h=Math.max(...frames.map(f=>f.image.height));
  const rows=Math.ceil(frames.length/columns),c=canvas(columns*w+(columns-1)*gap, rows*h+(rows-1)*gap),ctx=c.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  const data={frames:{},meta:{size:{w:c.width,h:c.height},scale:'1',format:'RGBA8888'}};
  frames.forEach((f,i)=>{const x=(i%columns)*(w+gap),y=Math.floor(i/columns)*(h+gap),im=f.image;ctx.drawImage(im,x,y);const key='frame_'+String(i+1).padStart(3,'0')+'.png';data.frames[key]={frame:{x,y,w,h},rotated:false,trimmed:false,spriteSourceSize:{x:0,y:0,w,h},sourceSize:{w,h},...(f.duration!=null?{duration:f.duration}: {})};});
  return {canvas:c,data};
}
export function split(source,w,h,gap,margin){
  const cols=Math.floor((source.width-margin*2+gap)/(w+gap)),rows=Math.floor((source.height-margin*2+gap)/(h+gap));
  if(cols<1||rows<1)throw Error('No complete frames fit these settings.');
  if(cols*rows>256||cols*rows*w*h>MAX_PIXELS)throw Error('Reduce the number or size of frames (maximum 256).');
  const frames=[];
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const c=canvas(w,h);c.getContext('2d').drawImage(source,margin+x*(w+gap),margin+y*(h+gap),w,h,0,0,w,h);frames.push(c);}
  return frames;
}
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
export function crc32(arr){let c=0xffffffff;for(const b of arr)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
export async function zip(files){
  let offset=0,central=[],local=[];
  for(const f of files){const name=new TextEncoder().encode(f.name),bytes=new Uint8Array(await f.blob.arrayBuffer()),crc=crc32(bytes);
    const a=new Uint8Array(30+name.length),v=new DataView(a.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(10,0,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,bytes.length,true);v.setUint32(22,bytes.length,true);v.setUint16(26,name.length,true);a.set(name,30);
    const b=new Uint8Array(46+name.length),d=new DataView(b.buffer);d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(14,33,true);d.setUint32(16,crc,true);d.setUint32(20,bytes.length,true);d.setUint32(24,bytes.length,true);d.setUint16(28,name.length,true);d.setUint32(42,offset,true);b.set(name,46);local.push(a,bytes);central.push(b);offset+=a.length+bytes.length;
  }
  const end=new Uint8Array(22),d=new DataView(end.buffer);d.setUint32(0,0x06054b50,true);d.setUint16(8,files.length,true);d.setUint16(10,files.length,true);d.setUint32(12,central.reduce((s,b)=>s+b.length,0),true);d.setUint32(16,offset,true);
  return new Blob([...local,...central,end],{type:'application/zip'});
}
// GIF87a/89a: sub-blocks, local/global palettes, LZW, interlace, transparency and disposal.
export function decodeGif(buffer){
  const b=new Uint8Array(buffer);let p=0;const get=()=>{if(p>=b.length)throw Error('Truncated GIF.');return b[p++];},word=()=>get()|(get()<<8);
  const sig=String.fromCharCode(...b.slice(0,6));if(!/^GIF8[79]a$/.test(sig))throw Error('Choose a valid GIF file.');p=6;
  const w=word(),h=word();geometry(w,h);const flags=get(),bg=get();get();
  const palette=n=>Array.from({length:n},()=>[get(),get(),get()]);const global=flags&128?palette(2**((flags&7)+1)):null;
  const blocks=()=>{const out=[];let n;while((n=get())!==0){if(p+n>b.length)throw Error('Truncated GIF block.');for(let i=0;i<n;i++)out.push(get());}return Uint8Array.from(out);};
  function lzw(min,bytes,count){
    if(min<2||min>8)throw Error('Invalid GIF code size.');
    const clear=1<<min,end=clear+1;let dict,width,next,prev=null,bit=0,pos=0;const out=new Uint8Array(count);
    function reset(){dict=Array.from({length:clear},(_,i)=>[i]);dict.push(null,null);width=min+1;next=end+1;prev=null;}reset();
    while(bit+width<=bytes.length*8&&pos<count){let code=0;for(let j=0;j<width;j++)code|=((bytes[(bit+j)>>3]>>((bit+j)&7))&1)<<j;bit+=width;
      if(code===clear){reset();continue;}if(code===end)break;const entry=dict[code]||(code===next&&prev?[...prev,prev[0]]:null);if(!entry)throw Error('Invalid GIF LZW data.');
      for(const value of entry){if(pos<count)out[pos++]=value;}
      if(prev&&next<4096){dict[next++]=[...prev,entry[0]];if(next===(1<<width)&&width<12)width++;}prev=entry;
    }if(pos!==count)throw Error('Incomplete GIF frame.');return out;
  }
  let gce={delay:100,transparent:-1,disposal:0},frames=[],screen=new Uint8ClampedArray(w*h*4),prior=null;
  function clearRect(rect,transparent){const col=transparent||!global?.[bg]?[0,0,0,0]:[...global[bg],255];for(let y=rect.y;y<rect.y+rect.h;y++)for(let x=rect.x;x<rect.x+rect.w;x++)screen.set(col,(y*w+x)*4);}
  while(p<b.length){const tag=get();if(tag===0x3b)break;if(tag===0x21){const label=get();if(label===0xf9){if(get()!==4)throw Error('Invalid GIF control block.');const f=get(),delay=word(),index=get();if(get()!==0)throw Error('Invalid GIF control terminator.');gce={delay:delay*10||100,transparent:f&1?index:-1,disposal:(f>>2)&7};}else blocks();continue;}
    if(tag!==0x2c)throw Error('Invalid GIF image block.');const x=word(),y=word(),fw=word(),fh=word(),f=get();if(!fw||!fh||x+fw>w||y+fh>h)throw Error('GIF frame outside canvas.');
    if(frames.length>=120||(frames.length+1)*w*h>MAX_PIXELS)throw Error('GIF exceeds 120 frames or 16 million decoded pixels. Trim it first.');
    const colors=f&128?palette(2**((f&7)+1)):global;if(!colors)throw Error('GIF has no palette.');const min=get(),raw=lzw(min,blocks(),fw*fh);
    if(!frames.length&&gce.transparent<0&&global?.[bg])clearRect({x:0,y:0,w,h},false);
    if(prior?.disposal===2)clearRect(prior,prior.transparent>=0);else if(prior?.disposal===3&&prior.snapshot)screen.set(prior.snapshot);
    const snapshot=gce.disposal===3?screen.slice():null;let rows=[];if(f&64){for(const [start,step] of [[0,8],[4,8],[2,4],[1,2]])for(let r=start;r<fh;r+=step)rows.push(r);}else rows=Array.from({length:fh},(_,i)=>i);
    for(let i=0;i<raw.length;i++){const ix=raw[i];if(ix===gce.transparent)continue;const col=colors[ix];if(!col)throw Error('GIF palette index is invalid.');const dest=((y+rows[Math.floor(i/fw)])*w+x+i%fw)*4;screen.set([...col,255],dest);}
    const c=canvas(w,h);c.getContext('2d').putImageData(new ImageData(screen.slice(),w,h),0,0);frames.push({image:c,duration:gce.delay});prior={x,y,w:fw,h:fh,disposal:gce.disposal,transparent:gce.transparent,snapshot};gce={delay:100,transparent:-1,disposal:0};
  }if(!frames.length)throw Error('GIF has no frames.');return frames;
}
export function pixelate(source,width,colors,dither=false) {
  const h=Math.max(1,Math.round(source.height*width/source.width)),c=canvas(width,h),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0,width,h);
  const im=ctx.getImageData(0,0,width,h),a=im.data,hist=new Map();
  for(let i=0;i<a.length;i+=4){if(a[i+3]<32){a[i+3]=0;continue;}const key=((a[i]>>3)<<10)|((a[i+1]>>3)<<5)|(a[i+2]>>3);let e=hist.get(key);if(!e)hist.set(key,e=[0,0,0,0]);e[0]+=a[i];e[1]+=a[i+1];e[2]+=a[i+2];e[3]++;}
  // Weighted median-cut quantization of the image's colors.
  let boxes=[Array.from(hist.values(),e=>[e[0]/e[3],e[1]/e[3],e[2]/e[3],e[3]])];
  while(boxes.length<colors){let best=-1,score=-1,axis=0;boxes.forEach((box,i)=>{if(box.length<2)return;let ranges=[0,1,2].map(k=>{let lo=255,hi=0;for(const e of box){lo=Math.min(lo,e[k]);hi=Math.max(hi,e[k]);}return hi-lo;});let m=Math.max(...ranges);if(m>score){best=i;score=m;axis=ranges.indexOf(m);}});if(best<0)break;const box=boxes[best].sort((a,b)=>a[axis]-b[axis]),total=box.reduce((s,e)=>s+e[3],0);let sum=0,j=0;while(j<box.length-1&&sum<total/2)sum+=box[j++][3];j=Math.max(1,j);boxes.splice(best,1,box.slice(0,j),box.slice(j));}
  const pal=boxes.filter(b=>b.length).map(b=>{const n=b.reduce((s,e)=>s+e[3],0);return [0,1,2].map(k=>Math.round(b.reduce((s,e)=>s+e[k]*e[3],0)/n));});
  if(pal.length){const work=Float32Array.from(a),spread=(x,y,k,error,f)=>{if(x>=0&&x<width&&y<h&&a[(y*width+x)*4+3])work[(y*width+x)*4+k]+=error*f;};for(let y=0;y<h;y++)for(let x=0;x<width;x++){const i=(y*width+x)*4;if(!a[i+3])continue;let best=pal[0],dist=Infinity;for(const col of pal){const d=[0,1,2].reduce((s,k)=>s+(work[i+k]-col[k])**2,0);if(d<dist){dist=d;best=col;}}for(let k=0;k<3;k++){const error=work[i+k]-best[k];a[i+k]=best[k];if(dither){spread(x+1,y,k,error,7/16);spread(x-1,y+1,k,error,3/16);spread(x,y+1,k,error,5/16);spread(x+1,y+1,k,error,1/16);}}}}
  ctx.putImageData(im,0,0);return c;
}
export function scaled(c,factor){const out=canvas(c.width*factor,c.height*factor),ctx=out.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(c,0,0,out.width,out.height);return out;}
