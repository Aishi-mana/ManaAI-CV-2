const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{loader}=require('./manaverse-balance-audit.cjs');
const root=path.resolve(__dirname,'..'),read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8')),load=loader();
const {townActorIds,townActors}=load('src/core/townCharacters.ts'),{avatarProportions}=load('src/core/characterProportions.ts'),{townArt}=load('src/core/townArt.ts');
const jobs=[...read('work/town-events/age-art/results.json'),...read('work/town-events/age-art/rest-results.json')];
for(const job of jobs){const actor=job.id.startsWith('mana-')?'mana':job.id==='office-walk'?'office-coffee':job.id;job.age=avatarProportions(actor);}
if(new Set(jobs.map(job=>job.id)).size!==19)throw Error('Cannot record a partial cast.');
const aliases=read('src/core/ageArtManifest.json'),metrics=read('src/core/ageArtMetrics.json');
const assets=[...new Set(Object.values(aliases))].sort().map(target=>({path:target,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'public',target))).digest('hex')}));
const actors=townActorIds.filter(id=>id!=='pet-bot').map(id=>({id,name:townActors[id].name,...avatarProportions(id),idleArt:townArt(townActors[id].mapImage),metrics:metrics[id]}));
const manifest={version:1,method:'Built-in ImageGen anatomical redraws of existing pose sheets. Only cropping, common-scale registration, padding and lossless WebP encoding follow generation.',actors,jobs,assets};
fs.writeFileSync(path.join(root,'docs/manaverse/age-proportions-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(`Recorded ${actors.length} age-aware avatars, ${jobs.length} sheets and ${assets.length} assets.`);
