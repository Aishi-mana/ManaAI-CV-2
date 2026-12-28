// Offline raster animation export. Town still plays complete generated sprite frames.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('C:/Users/Admin/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {sampleFixedChildGait}=require('./fixed-child-gait.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'work/town-events/child-walk-v3');
const parts=JSON.parse(fs.readFileSync(path.join(out,'parts.json')));
const uri=p=>'data:image/png;base64,'+fs.readFileSync(p).toString('base64');
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage();
for(const who of ['mana','mira']){
 const data={who,body:uri(path.join(root,`public/companion-room/${who}-template-v2/${who}-idle.webp`)),parts:Object.fromEntries(Object.entries(parts[who]).map(([k,v])=>[k,{...v,src:uri(v.path)}])),gaits:Array.from({length:8},(_,i)=>sampleFixedChildGait(i))};
 const frames=await page.evaluate(async d=>{
  const load=src=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.src=src});
  const body=await load(d.body),art={};for(const [k,v]of Object.entries(d.parts))art[k]=await load(v.src);
  const result=[];for(const gait of d.gaits){
   const c=document.createElement('canvas');c.width=c.height=443;const x=c.getContext('2d');
   for(const side of ['left','right']){
    const g=gait[side],key=side+(g.bent?'-bent':''),p=d.parts[key],straight=d.parts[side];
    const length=d.who==='mana'?78:75,scale=length/straight.height,hip=d.who==='mana'?357:360;
    x.save();x.translate(side==='right'?222:232,hip-g.lift+length*(1-Math.cos(g.angle*Math.PI/180)));
    x.rotate(g.angle*Math.PI/180);x.drawImage(art[key],-p.pivot*scale,0,p.width*scale,p.height*scale);x.restore();
   }
   x.save();x.beginPath();
   if(d.who==='mana')x.rect(0,0,443,366);
   else {x.moveTo(0,0);x.lineTo(443,0);x.lineTo(443,360);x.lineTo(274,360);x.lineTo(260,368);x.lineTo(239,372);x.lineTo(205,372);x.lineTo(191,368);x.lineTo(181,360);x.lineTo(0,360);x.closePath();}
   x.clip();x.drawImage(body,0,0);x.restore();result.push(c.toDataURL('image/png').split(',')[1]);
  }return result;
 },data);
 for(let i=0;i<frames.length;i++)fs.writeFileSync(path.join(out,`${who}-fixed-${i}.png`),Buffer.from(frames[i],'base64'));
}
await browser.close();})();
