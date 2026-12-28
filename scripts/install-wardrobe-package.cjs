const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function installPackage(root,owner){
const work=path.join(root,'work/town-events/wardrobe-expansion-v1');
const jobs=JSON.parse(fs.readFileSync(path.join(root,'docs/manaverse/wardrobe-runtime-jobs.json'),'utf8'));
if(!Object.hasOwn(jobs,owner))throw new Error('Unknown reviewed package');
const job=jobs[owner];
const directory=path.join(work,job.runtimeDirectory??owner+'-outfit-2-runtime-v1'),target=path.join(root,'public/companion-room/wardrobe-v1',job.slug);
const record=JSON.parse(fs.readFileSync(path.join(directory,'packaging.json'),'utf8'));
const {frameNamesFor,isSwimsuit,jobItem}=require('./wardrobe-stage-validation.cjs');
if(record.item!==jobItem(job,owner))throw new Error('Mismatched package owner');
if(record.frames.length!==frameNamesFor(record.item).length||record.frames.some(frame=>!frame.pngPath))throw new Error('Incomplete raster package');
const verification=JSON.parse(fs.readFileSync(path.join(directory,'staged-verification.json'),'utf8'));
require('./wardrobe-stage-validation.cjs').validateStage(record,verification);
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const urls={},installed=[],copies=[];
for(const frame of record.frames){
 const source=path.join(root,frame.pngPath),file=path.join(target,frame.name+'.png');
 if(hash(source)!==frame.pngSha256)throw new Error('Source changed '+frame.name);
 if(fs.existsSync(file)&&hash(file)!==frame.pngSha256)throw new Error('Refusing to replace a different installed asset '+file);
 copies.push({source,file});
 urls[frame.name]='./companion-room/wardrobe-v1/'+job.slug+'/'+frame.name+'.png';
 installed.push({pose:frame.name,path:path.relative(root,file).split(path.sep).join('/'),sha256:frame.pngSha256,source:frame.pngPath});
}
const file=path.join(root,'src/core/wardrobeAssets.json'),assets=JSON.parse(fs.readFileSync(file,'utf8'));
const art={canvas:512,idle:urls.idle,blink:urls.blink,walk:Array.from({length:8},(_,i)=>urls['walk-'+(i+1)]),poses:Object.fromEntries(['think','wave','read','sketch','work','window','sleep','drag','rest','play'].map(name=>[name,urls[name]])),ready:true,...(isSwimsuit(record.item)?{swim:Array.from({length:8},(_,i)=>urls['swim-'+(i+1)]),swimCanvas:640,swimAnchor:[440,220]}:{})};
if(assets[record.item]&&JSON.stringify(assets[record.item])!==JSON.stringify(art)){
 if(!job.replacesInstallation)throw new Error('Refusing to replace another manifest entry');
 const previous=JSON.parse(fs.readFileSync(path.join(root,job.replacesInstallation),'utf8'));
 if(previous.item!==record.item||JSON.stringify(previous.art)!==JSON.stringify(assets[record.item]))throw new Error('Replacement manifest no longer matches prior installation');
 const names=frameNamesFor(record.item);
 if(previous.installed.length!==names.length||new Set(previous.installed.map(f=>f.pose)).size!==names.length||names.some(n=>!previous.installed.some(f=>f.pose===n)))throw new Error('Incomplete prior installation');
 for(const old of previous.installed){
  const oldFile=path.resolve(root,old.path);
  if(path.dirname(oldFile)===path.resolve(target))throw new Error('Replacement requires a new versioned destination');
  if(hash(oldFile)!==old.sha256)throw new Error('Prior installed source changed '+old.pose);
 }
}
// Check every source, destination and manifest conflict before the first write.
fs.mkdirSync(target,{recursive:true});
for(const {source,file}of copies)fs.copyFileSync(source,file);
assets[record.item]=art;
fs.writeFileSync(file,JSON.stringify(assets,null,2)+'\n');
fs.writeFileSync(path.join(directory,'installation.json'),JSON.stringify({item:record.item,name:job.name,art,installed,review:'Static normal-alpha runtime raster review: complete character-only poses, clothing continuity, eight source-guided walk frames and 512px/495-floor land registration.'+(isSwimsuit(record.item)?' Eight swimming frames use a 640px canvas with [440,220] anchor.':'')+' Native live acceptance remains open.'},null,2)+'\n');
return {item:record.item,frames:installed.length};
}
if(require.main===module){
 const result=installPackage(path.resolve(__dirname,'..'),process.argv[2]??'tavi');
 console.log('Installed '+result.item+' with '+result.frames+' reviewed runtime PNGs.');
}
module.exports={installPackage};
