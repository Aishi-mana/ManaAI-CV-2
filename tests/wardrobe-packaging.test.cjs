const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {packagePlan}=require('../scripts/package-wardrobe-svg.cjs'),{frameNames}=require('../scripts/wardrobe-stage-validation.cjs');
function fixture(t){
 const temp=path.resolve(os.tmpdir()),directory=fs.mkdtempSync(path.join(temp,'mana-wardrobe-stage-'));
 t.after(()=>{if(path.dirname(directory)!==temp||!path.basename(directory).startsWith('mana-wardrobe-stage-'))throw new Error('Unexpected fixture root');fs.rmSync(directory,{recursive:true,force:true});});
 const output=path.join(directory,'runtime');
 const frames=frameNames.map(name=>({name,source:'public/companion-room/wardrobe-v1/tavi-route-card-day/idle.png',sourceSize:[512,512],scale:1,x:0,y:0,clip:[0,0,512,512],figureBounds:[90,20,400,495]}));
 return {output,plan:{item:'tavi:outfit-3',canvas:512,floor:495,frames}};
}
test('packager prepares and writes all twenty complete SVG wrappers',t=>{
 const f=fixture(t),report=packagePlan(f.plan,f.output);assert.equal(report.frames.length,20);assert.equal(fs.readdirSync(f.output).length,20);
 assert.match(fs.readFileSync(path.join(f.output,'walk-8.svg'),'utf8'),/data:image\/png;base64,/);assert.ok(report.totalBytes>0);
});
test('a missing final source leaves prior staging files untouched',t=>{
 const f=fixture(t);fs.mkdirSync(f.output);fs.writeFileSync(path.join(f.output,'idle.svg'),'prior reviewed wrapper');f.plan.frames[19].source='missing-final-source.png';
 assert.throws(()=>packagePlan(f.plan,f.output),/ENOENT/);assert.deepEqual(fs.readdirSync(f.output),['idle.svg']);assert.equal(fs.readFileSync(path.join(f.output,'idle.svg'),'utf8'),'prior reviewed wrapper');
});
test('clipping in the final frame is rejected before creating output',t=>{
 const f=fixture(t);f.plan.frames[19].figureBounds=[90,20,513,495];assert.throws(()=>packagePlan(f.plan,f.output),/Clipped runtime frame walk-8/);assert.equal(fs.existsSync(f.output),false);
});
test('a renderer error on frame twenty leaves prior staging files untouched',t=>{
 const f=fixture(t);fs.mkdirSync(f.output);fs.writeFileSync(path.join(f.output,'idle.png'),'prior reviewed raster');let count=0;
 class Renderer {render(){if(++count===20)throw new Error('late renderer failure');return {asPng:()=>Buffer.from('test rendered frame')};}}
 assert.throws(()=>packagePlan(f.plan,f.output,Renderer),/late renderer failure/);assert.equal(count,20);assert.deepEqual(fs.readdirSync(f.output),['idle.png']);assert.equal(fs.readFileSync(path.join(f.output,'idle.png'),'utf8'),'prior reviewed raster');
});
