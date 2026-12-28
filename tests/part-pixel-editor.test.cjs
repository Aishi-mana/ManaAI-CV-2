const {test}=require('node:test'),assert=require('node:assert/strict'),{loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),p=load('src/core/partPixelEditor.ts'),b=load('src/core/characterBuilder.ts');
const pixel=(r,g,blue,a=255)=>[r,g,blue,a];
test('magic wand is contiguous, alpha aware, bounded and does not select matching disconnected islands',()=>{
 const data=new Uint8ClampedArray([...pixel(255,255,255),...pixel(0,0,0),...pixel(255,255,255),...pixel(253,253,253),...pixel(0,0,0),...pixel(255,255,255)]);
 const selected=p.contiguousPixelSelection(data,3,2,0,0,4);assert.deepEqual([...selected],[255,0,0,255,0,0]);
 const transparent=new Uint8ClampedArray([...pixel(123,4,55,0),...pixel(0,220,0,0)]);assert.deepEqual([...p.contiguousPixelSelection(transparent,2,1,0,0,0)],[255,255]);
});
test('selection combination and bounds support addition subtraction intersection and empty masks',()=>{
 const a=new Uint8Array([255,0,255,0]),c=new Uint8Array([0,255,255,0]);
 assert.deepEqual([...p.combinePixelSelection(a,c,'add')],[255,255,255,0]);assert.deepEqual([...p.combinePixelSelection(a,c,'subtract')],[255,0,0,0]);assert.deepEqual([...p.combinePixelSelection(a,c,'intersect')],[0,0,255,0]);
 assert.deepEqual({...p.selectionBounds(a,2,2)},{x:0,y:0,width:1,height:2});assert.equal(p.selectionBounds(new Uint8Array(4),2,2),undefined);
});
test('faint cleanup and isolated-speck cleanup preserve the main cutout and unselected pixels',()=>{
 const data=new Uint8ClampedArray(5*3*4);for(const i of [0,1,5,6,14])data.set(pixel(80,20,90),i*4);data.set(pixel(255,255,255,4),12*4);
 const cleaned=p.removePixelSpecks(data,5,3,1);assert.equal(cleaned[14*4+3],0);assert.equal(cleaned[0*4+3],255);assert.equal(data[14*4+3],255,'cleanup does not mutate the original');
 const onlyMain=new Uint8Array(15);onlyMain[0]=255;assert.equal(p.removePixelSpecks(data,5,3,1,onlyMain)[14*4+3],255);
 const faint=p.removeFaintPixels(data,8);assert.equal(faint[12*4+3],0);assert.equal(faint[0*4+3],255);
});
test('color adjustments preserve alpha and transparent source pixels',()=>{
 const data=new Uint8ClampedArray([...pixel(20,50,100,150),...pixel(80,90,100,0)]),next=p.adjustPixelColors(data,20,0,-100);
 assert.equal(next[3],150);assert.deepEqual([...next.slice(4)],[80,90,100,0]);assert.equal(next[0],next[1]);assert.equal(next[1],next[2]);
});
test('crop registration retains world placement under scaling and rotation',()=>{
 const a={x:10,y:20,width:100,height:80,angle:0},cropped=p.croppedPartAttachment(a,{x:20,y:10,scaleX:1,scaleY:1},100,80,60,40);
 assert.deepEqual({...cropped},{...a,x:30,y:30,width:60,height:40});
 const resized=p.croppedPartAttachment(a,{x:0,y:0,scaleX:.5,scaleY:.5},100,80,200,160);assert.deepEqual({...resized},{...a});
 const rotated=p.croppedPartAttachment({...a,angle:90},{x:20,y:10,scaleX:1,scaleY:1},100,80,60,40);
 assert.ok(Math.abs(rotated.x-40)<.001);assert.ok(Math.abs(rotated.y-40)<.001);assert.equal(rotated.width,60);assert.equal(rotated.height,40);
});

test('crop registration follows mirrored local axes before part rotation',()=>{
 const a={x:10,y:20,width:100,height:80,flipX:true,flipY:true},frame={x:0,y:0,scaleX:1,scaleY:1};
 const cropped=p.croppedPartAttachment(a,frame,100,80,40,20);
 assert.equal(cropped.x,70);assert.equal(cropped.y,80);assert.equal(cropped.flipX,true);assert.equal(cropped.flipY,true);
 const rotated=p.croppedPartAttachment({...a,angle:90},frame,100,80,40,20);
 assert.ok(Math.abs(rotated.x-10)<.001);assert.ok(Math.abs(rotated.y-80)<.001);
});
test('layered cleanup documents are portable but reject invalid sources and unsafe limits',()=>{
 const doc={version:1,width:100,height:80,original:'./companion-room/modular-v1/luna/head.webp',active:'a',frame:p.identityPixelFrame(),layers:[{id:'a',name:'Art',image:'./companion-room/modular-v1/luna/head.webp',visible:true,locked:false,opacity:1,blend:'source-over',x:0,y:0,rotation:0,scaleX:1,scaleY:1}]};
 assert.ok(p.validPartPixelDocument(doc));const project=b.newCharacterProject();project.character.identity.find(l=>l.slot==='head').pixelDocument=doc;assert.ok(b.validCharacterProject(project));
 for(const change of [{width:8192},{active:'missing'},{layers:[...doc.layers,...doc.layers]},{layers:[{...doc.layers[0],image:'https://example.com/tracker.png'}]},{layers:[{...doc.layers[0],scaleX:0}]}])assert.equal(p.validPartPixelDocument({...doc,...change}),false);
});
