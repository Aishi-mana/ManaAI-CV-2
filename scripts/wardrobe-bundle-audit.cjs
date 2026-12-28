// Read-only verification of the reviewed runtime PNGs shipped by a real build.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {isDeepStrictEqual}=require('node:util');
function auditBundle(root,bundle){
 const registry=JSON.parse(fs.readFileSync(path.join(root,'docs/manaverse/wardrobe-review-candidates.json'),'utf8'));
 const assets=JSON.parse(fs.readFileSync(path.join(root,'src/core/wardrobeAssets.json'),'utf8'));
 const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
 const packages=[];
 for(const entry of registry.installedPackages){
  const record=JSON.parse(fs.readFileSync(path.join(root,entry.installation),'utf8'));
  if(record.item!==entry.item||!isDeepStrictEqual(assets[entry.item],record.art))throw new Error('Installed manifest differs '+entry.item);
  const expected=require('./wardrobe-stage-validation.cjs').frameNamesFor(record.item);
  if(record.installed.length!==expected.length||new Set(record.installed.map(f=>f.pose)).size!==expected.length||expected.some(n=>!record.installed.some(f=>f.pose===n)))throw new Error('Incomplete installed package '+entry.item);
  for(const frame of record.installed){
   const source=path.resolve(root,frame.path),publicRoot=path.resolve(root,'public');
   const relative=path.relative(publicRoot,source);
   if(relative.startsWith('..')||path.isAbsolute(relative))throw new Error('Expected public runtime asset '+frame.path);
   const url=frame.pose.startsWith('swim-')?record.art.swim?.[Number(frame.pose.slice(5))-1]:frame.pose.startsWith('walk-')?record.art.walk[Number(frame.pose.slice(5))-1]:['idle','blink'].includes(frame.pose)?record.art[frame.pose]:record.art.poses[frame.pose];
   if(url!=='./'+relative.split(path.sep).join('/'))throw new Error('Manifest does not select installed frame '+entry.item+' '+frame.pose);
   const shipped=fs.readFileSync(path.join(bundle,relative));
   if(hash(fs.readFileSync(source))!==frame.sha256||hash(shipped)!==frame.sha256)throw new Error('Missing/stale runtime bundle '+entry.item+' '+frame.pose);
  }
  packages.push({item:entry.item,frames:record.installed.length});
 }
 return {packages:packages.length,frames:packages.reduce((sum,item)=>sum+item.frames,0),manifestMatches:true,publicAndBundleHashesMatch:true,checked:packages};
}
if(require.main===module){
 const root=path.resolve(__dirname,'..'),bundle=path.resolve(root,process.argv[2]??'dist');
 const result=auditBundle(root,bundle);
 const output=path.join(root,'work/town-events/wardrobe-expansion-v1/bundle-verification-20261218.json');
 fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}
module.exports={auditBundle};
