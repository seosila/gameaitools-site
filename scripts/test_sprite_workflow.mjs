import assert from 'node:assert/strict';
import {upscale,palette,swap,outline,frames,gif} from '../assets/js/sprite-workflow-core.mjs';
let n=0;function test(name,fn){fn();n++;console.log('PASS', name);}
let src=Uint8ClampedArray.from([255,0,0,255,0,255,0,0,0,0,255,128,255,0,0,255]);
test('nearest-neighbor and alpha',()=>{let x=upscale(src,2,2,2);assert.equal(x.w,4);assert.deepEqual([...x.data.slice(0,8)],[255,0,0,255,255,0,0,255]);assert.equal(x.data[11],0);assert.equal(x.data[35],128);});
test('palette exact transparent exclusion',()=>assert.deepEqual(palette(src,8),['#ff0000','#0000ff']));
test('simultaneous palette swap and alpha',()=>assert.deepEqual([...swap(src,[['#ff0000','#0000ff'],['#0000ff','#ffffff']])],[0,0,255,255,0,255,0,0,255,255,255,128,0,0,255,255]));
test('expanded outline and diagonal toggle',()=>{const p=Uint8ClampedArray.from([255,0,0,255]);const a=outline(p,1,1,1,[0,0,0],true,true),b=outline(p,1,1,1,[0,0,0],false,true);assert.equal(a.w,3);assert.equal(a.data[3],255);assert.equal(b.data[3],0);assert.equal(b.data[7],255);assert.deepEqual([...a.data.slice(16,20)],[255,0,0,255]);});
test('frame order and dimensions',()=>{const row=frames(src,2,2,1,1,0,0,false,1,4),col=frames(src,2,2,1,1,0,0,true,1,4);assert.deepEqual([...row[1]],[0,255,0,0]);assert.deepEqual([...col[1]],[0,0,255,128]);assert.deepEqual([...frames(src,2,2,1,1,0,0,false,3,1)[0]],[0,0,255,128]);});
test('oversize and invalid frames rejected',()=>{assert.throws(()=>upscale(src,4096,4096,8));assert.throws(()=>frames(src,2,2,3,1,0,0,false,1,0));});
test('GIF metadata, trailer and loop',()=>{const bytes=gif(frames(src,2,2,1,1,0,0,false,1,4),1,1,10,true);assert.equal(Buffer.from(bytes.slice(0,6)).toString(),'GIF89a');assert.equal(bytes.at(-1),0x3b);assert.ok(Buffer.from(bytes).includes('NETSCAPE2.0'));assert.ok(!Buffer.from(gif([src],2,2,8,false)).includes('NETSCAPE2.0'));});
console.log(n+' tests passed.');
