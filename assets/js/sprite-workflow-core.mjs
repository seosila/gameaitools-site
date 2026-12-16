export const limit = (w,h) => {
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>8192||h>8192||w*h>16000000) throw Error('Output is too large (maximum 8,192 px per side and 16 million pixels).');
};
export function upscale(src,w,h,n){
  if(![2,3,4,8].includes(n))throw Error('Choose a supported scale.');
  limit(w*n,h*n);const out=new Uint8ClampedArray(w*h*n*n*4);
  for(let y=0;y<h*n;y++)for(let x=0;x<w*n;x++){const i=(Math.floor(y/n)*w+Math.floor(x/n))*4;out.set(src.subarray(i,i+4),(y*w*n+x)*4);}
  return {data:out,w:w*n,h:h*n};
}
const rgb=(r,g,b)=>(r<<16)|(g<<8)|b;
export const hex=n=>'#'+n.toString(16).padStart(6,'0');
export function palette(src,count=16){
  function collect(quantized){const map=new Map();for(let i=0;i<src.length;i+=4){if(!src[i+3])continue;const r=src[i],g=src[i+1],b=src[i+2],k=quantized?rgb(r>>3,g>>3,b>>3):rgb(r,g,b);let v=map.get(k);if(!v){v=[0,0,0,0];map.set(k,v);}v[0]++;v[1]+=r;v[2]+=g;v[3]+=b;if(!quantized&&map.size>4096)return null;}return map;}
  return [...(collect(false)||collect(true)).entries()].sort((a,b)=>b[1][0]-a[1][0]||a[0]-b[0]).slice(0,count).map(([,v])=>hex(rgb(...v.slice(1).map(n=>Math.round(n/v[0])))));
}
export function swap(src,rules){
  const map=new Map(rules.map(([a,b])=>[parseInt(a.slice(1),16),parseInt(b.slice(1),16)]));const data=new Uint8ClampedArray(src);
  for(let i=0;i<data.length;i+=4){if(!data[i+3])continue;const v=map.get(rgb(data[i],data[i+1],data[i+2]));if(v!==undefined){data[i]=v>>16;data[i+1]=(v>>8)&255;data[i+2]=v&255;}}
  return data;
}
export function outline(src,w,h,t,color,diagonal,expand){
  if(!Number.isInteger(t)||t<1||t>16)throw Error('Thickness must be 1–16 pixels.');
  const pad=expand?t:0,W=w+2*pad,H=h+2*pad;limit(W,H);
  const data=new Uint8ClampedArray(W*H*4),d=new Uint16Array(W*H);d.fill(65535);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=(y*w+x)*4,j=(y+pad)*W+x+pad;data.set(src.subarray(i,i+4),j*4);if(src[i+3])d[j]=0;}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let i=y*W+x,v=d[i];if(x)v=Math.min(v,d[i-1]+1);if(y){v=Math.min(v,d[i-W]+1);if(diagonal&&x)v=Math.min(v,d[i-W-1]+1);if(diagonal&&x<W-1)v=Math.min(v,d[i-W+1]+1);}d[i]=v;}
  for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){let i=y*W+x,v=d[i];if(x<W-1)v=Math.min(v,d[i+1]+1);if(y<H-1){v=Math.min(v,d[i+W]+1);if(diagonal&&x)v=Math.min(v,d[i+W-1]+1);if(diagonal&&x<W-1)v=Math.min(v,d[i+W+1]+1);}d[i]=v;if(v>0&&v<=t){data.set([...color,255],i*4);}}
  return {data,w:W,h:H};
}
export function frames(src,w,h,fw,fh,gap,margin,column,start,count){
  if(![fw,fh,gap,margin,start,count].every(Number.isInteger)||fw<1||fh<1||gap<0||margin<0||start<1||count<0)throw Error('Enter valid whole-number frame settings.');
  const cols=Math.floor((w-2*margin+gap)/(fw+gap)),rows=Math.floor((h-2*margin+gap)/(fh+gap));
  if(cols<1||rows<1||start>cols*rows)throw Error('No complete frames fit these settings.');
  const n=Math.min(count||cols*rows,cols*rows-start+1);if(n>120||fw*fh*n>8000000)throw Error('Choose at most 120 frames and 8 million total frame pixels.');
  const out=[];for(let i=start-1;i<start-1+n;i++){const x=margin+(column?Math.floor(i/rows):i%cols)*(fw+gap),y=margin+(column?i%rows:Math.floor(i/cols))*(fh+gap);const data=new Uint8ClampedArray(fw*fh*4);for(let r=0;r<fh;r++)data.set(src.subarray(((y+r)*w+x)*4,((y+r)*w+x+fw)*4),r*fw*4);out.push(data);}return out;
}
export function gif(frames,w,h,fps,loop){
  if(!frames.length||!Number.isFinite(fps)||fps<1||fps>30)throw Error('Choose 1–30 FPS.');
  let map=new Map(),overflow=false;
  outer:for(const f of frames)for(let i=0;i<f.length;i+=4){if(f[i+3]<128)continue;const k=rgb(f[i],f[i+1],f[i+2]);if(!map.has(k)){if(map.size===255){overflow=true;break outer;}map.set(k,map.size+1);}}
  const colors=new Uint8Array(768);
  if(overflow){for(let r=0;r<6;r++)for(let g=0;g<7;g++)for(let b=0;b<6;b++){const i=(1+(r*7+g)*6+b)*3;colors.set([Math.round(r*255/5),Math.round(g*255/6),Math.round(b*255/5)],i);}}
  else for(const [k,i] of map)colors.set([k>>16,(k>>8)&255,k&255],i*3);
  const bytes=[],word=n=>bytes.push(n&255,n>>8),str=s=>bytes.push(...[...s].map(c=>c.charCodeAt(0)));
  str('GIF89a');word(w);word(h);bytes.push(0xf7,0,0,...colors);
  if(loop){bytes.push(0x21,0xff,11);str('NETSCAPE2.0');bytes.push(3,1,0,0,0);}
  for(const f of frames){bytes.push(0x21,0xf9,4,9);word(Math.round(100/fps));bytes.push(0,0,0x2c,0,0,0,0);word(w);word(h);bytes.push(0,8);
    let bits=0,acc=0,block=[];const emit=v=>{acc|=v<<bits;bits+=9;while(bits>=8){block.push(acc&255);acc>>>=8;bits-=8;if(block.length===255){bytes.push(255,...block);block=[];}}};
    emit(256);for(let i=0;i<f.length;i+=4){if(i&&i/4%200===0)emit(256);const r=f[i],g=f[i+1],b=f[i+2];emit(f[i+3]<128?0:overflow?1+(Math.round(r*5/255)*7+Math.round(g*6/255))*6+Math.round(b*5/255):map.get(rgb(r,g,b)));}emit(257);if(bits)block.push(acc&255);if(block.length)bytes.push(block.length,...block);bytes.push(0);
  }bytes.push(0x3b);return Uint8Array.from(bytes);
}
