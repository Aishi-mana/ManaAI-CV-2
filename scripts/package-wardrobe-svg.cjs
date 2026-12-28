// Lossless raster packaging: SVG supplies only a canvas, crop and registration.
// No generated PNG pixels or independently selected body parts are modified.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const work=path.join(root,'work/town-events/wardrobe-expansion-v1');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function packagePlan(plan,output,Renderer){
 const {frameNamesFor,isSwimsuit}=require('./wardrobe-stage-validation.cjs');
 const required=frameNamesFor(plan.item);
 if(plan.frames.length!==required.length)throw new Error('A paid set requires '+required.length+' complete frames');
 const names=new Set(plan.frames.map(frame=>frame.name));
 for(const name of required)if(!names.has(name))throw new Error('Missing '+name);
 if(names.size!==required.length)throw new Error('Duplicate frame names');
 if(isSwimsuit(plan.item)&&(plan.swimCanvas!==640||JSON.stringify(plan.swimAnchor)!=='[440,220]'))throw new Error('Invalid swimming registration');
 const records=[],outputs=[];
 for(const frame of plan.frames){
  const source=fs.readFileSync(path.join(root,frame.source));
  const scale=frame.scale; // shared base-avatar scale; keeps ~417px standing height
  const swimming=frame.name.startsWith('swim-'),canvas=swimming?640:512;
  const x=swimming?frame.x:frame.x+(256-plan.canvas/2);
  const y=swimming?frame.y:frame.y+(frame.name==='sleep'?256-plan.canvas/2:495-plan.floor);
  const [left,top,right,bottom]=frame.clip;
  const bounds=frame.figureBounds.map((value,index)=>value*scale+(index%2===0?x:y));
  if(bounds.some(value=>!Number.isFinite(value)||value<0||value>canvas))throw new Error('Clipped runtime frame '+frame.name);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${canvas}" height="${canvas}" viewBox="0 0 ${canvas} ${canvas}"><title>${escape(plan.item+' '+frame.name)}</title><defs><clipPath id="figure" clipPathUnits="userSpaceOnUse"><rect x="${left}" y="${top}" width="${right-left}" height="${bottom-top}"/></clipPath></defs><g transform="translate(${x} ${y}) scale(${scale})"><image width="${frame.sourceSize[0]}" height="${frame.sourceSize[1]}" clip-path="url(#figure)" href="data:image/png;base64,${source.toString('base64')}"/></g></svg>\n`;
  const file=path.join(output,frame.name+'.svg');
  outputs.push({file,bytes:svg});
  const record={name:frame.name,path:path.relative(root,file).split(path.sep).join('/'),source:frame.source,sourceSha256:hash(source),sha256:hash(svg),scale,x,y,bounds,canvas,floor:swimming||frame.name==='sleep'?undefined:495};
  if(Renderer){
   const png=new Renderer(svg).render().asPng(),pngFile=path.join(output,frame.name+'.png');
   outputs.push({file:pngFile,bytes:png});
   Object.assign(record,{pngPath:path.relative(root,pngFile).split(path.sep).join('/'),pngSha256:hash(png),pngBytes:png.length});
  }
  records.push(record);
 }
 // A missing source, invalid late frame or renderer failure must leave prior
 // staging artifacts intact. Finish preparation before the first write.
 fs.mkdirSync(output,{recursive:true});
 for(const {file,bytes}of outputs)fs.writeFileSync(file,bytes);
 return {item:plan.item,method:'Original built-in-generated PNG bytes embedded unchanged in self-contained SVG image wrappers; only whole-figure clipping/uniform registration. Optional PNGs are mechanical SVG-renderer exports.',canvas:512,landFloor:495,...(isSwimsuit(plan.item)?{swimCanvas:640,swimAnchor:[440,220]}:{}),frames:records,totalBytes:records.reduce((sum,frame)=>sum+fs.statSync(path.join(root,frame.path)).size,0),pngBytes:records.reduce((sum,frame)=>sum+(frame.pngBytes??0),0)};
}
if(require.main===module){
 const index=process.argv.indexOf('--owner'),owner=index<0?'tavi':process.argv[index+1];
 const jobs=require('../docs/manaverse/wardrobe-runtime-jobs.json');
 if(!Object.hasOwn(jobs,owner))throw new Error('Unknown package owner');
 const job=jobs[owner];
 const plan=JSON.parse(fs.readFileSync(path.join(work,owner+'-continuity-registration-plan-20261218.json'),'utf8'));
 if(plan.item!==require('./wardrobe-stage-validation.cjs').jobItem(job,owner))throw new Error('Plan does not match selected wardrobe job');
 const directory=path.join(work,job.runtimeDirectory??owner+'-outfit-2-runtime-v1');
 const Renderer=process.argv.includes('--rasterize')?require('../work/wardrobe-render-tools/node_modules/@resvg/resvg-js').Resvg:undefined;
 const report=packagePlan(plan,directory,Renderer);
 fs.writeFileSync(path.join(directory,'packaging.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({frames:report.frames.length,svgBytes:report.totalBytes,pngBytes:report.pngBytes,directory}));
}
module.exports={packagePlan};
