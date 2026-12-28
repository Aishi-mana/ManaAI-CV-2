const fs=require('node:fs'),path=require('node:path');
const {loader}=require('./manaverse-balance-audit.cjs');
const ROOT=path.resolve(__dirname,'..');

function buildReport(){
 const load=loader(),{wardrobeCatalog,wardrobeAssets,wearableArt}=load('src/core/wardrobeCatalog.ts');
 const {coastResidentIds}=load('src/core/coastResidents.ts');
 const {candidates,installedPackages=[]}=JSON.parse(fs.readFileSync(path.join(ROOT,'docs/manaverse/wardrobe-review-candidates.json'),'utf8'));
 for(const installed of installedPackages){
  if(!wearableArt(wardrobeCatalog.find(item=>item.id===installed.item)))throw new Error(`Recorded installation is not usable: ${installed.item}`);
  for(const key of ['path','reviewImage','installation','verification','plan'])if(!fs.existsSync(path.resolve(ROOT,installed[key])))throw new Error(`Missing installed package evidence: ${installed[key]}`);
 }
 const candidateKeys=new Set();
 for(const candidate of candidates){
  const key=`${candidate.item}:v${candidate.version}`;
  if(candidateKeys.has(key))throw new Error(`Duplicate review candidate: ${key}`);
  candidateKeys.add(key);
  const files=[candidate.path,...(candidate.walkAlternatives??[]).map(strip=>strip.path),...(candidate.poseAlternatives??[]).map(strip=>strip.path),...(candidate.supersededSources??[]).map(source=>source.path),candidate.registrationPlan,candidate.registeredPreview].filter(Boolean);
  for(const file of files)if(!fs.existsSync(path.resolve(ROOT,file)))throw new Error(`Missing review candidate: ${file}`);
 }
 const currentCandidates=candidates.filter(c=>!['rejected','superseded'].includes(c.status));
 const reviewSummary={currentCandidates:currentCandidates.length,archivedCandidates:candidates.length-currentCandidates.length,coveredMissingSets:new Set(currentCandidates.map(c=>c.item)).size,characterOnlyPassed:currentCandidates.filter(c=>c.review?.characterOnly==='pass').length,installedPackages:installedPackages.length,approved:currentCandidates.filter(c=>c.status==='approved').length};
 const missing=[];
 for(const owner of coastResidentIds)for(const [kind,count] of [['outfit',5],['swimsuit',3]])for(let index=1;index<=count;index++){
  const id=`${owner}:${kind}-${index}`;
  if(wardrobeCatalog.some(item=>item.id===id))continue;
  missing.push({id,owner,kind,requiredFrames:kind==='swimsuit'?28:20,status:'missing from installed catalog',candidates:candidates.filter(c=>c.item===id)});
 }
 const missingFiles=[],unavailable=[];
 for(const item of wardrobeCatalog){
  if(!wearableArt(item))unavailable.push(item.id);
  const art=wardrobeAssets[item.id];if(!art)continue;
  const files=[art.idle,art.blink,...(art.walk??[]),...(art.swim??[]),...Object.values(art.poses??{})].filter(Boolean);
  for(const file of new Set(files))if(!fs.existsSync(path.resolve(ROOT,'public',file.replace(/^\.\//,''))))missingFiles.push({item:item.id,path:file});
 }
 return {scope:'Read-only catalog and file audit; review candidates do not unlock shop items',reviewSummary,owners:new Set(wardrobeCatalog.map(i=>i.owner)).size,installedItems:wardrobeCatalog.length,assetRecords:Object.keys(wardrobeAssets).length,unavailable,missingFiles,missingSetCount:missing.length,missingFrameCount:missing.reduce((sum,row)=>sum+row.requiredFrames,0),missing};
}
if(require.main===module){
 const report=buildReport(),dest=path.join(ROOT,'work/town-events/wardrobe-expansion-v1/gap-audit-20261218.json');
 fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({report:dest,installedItems:report.installedItems,missingSets:report.missingSetCount,missingFrames:report.missingFrameCount,unavailable:report.unavailable.length,missingFiles:report.missingFiles.length}));
 if(report.unavailable.length||report.missingFiles.length)process.exitCode=1;
}
module.exports={buildReport};
