const fs=require('node:fs'),path=require('node:path');
const {loader}=require('./manaverse-balance-audit.cjs');
const ts=require('typescript');
function manaActivitySource(source){
 const ast=ts.createSourceFile('room.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),selected=[];
 for(const node of ast.statements){
  if(ts.isVariableStatement(node)&&node.declarationList.declarations.some(d=>d.name.getText(ast)==='activities'))selected.push(node.getText(ast));
  if(ts.isFunctionDeclaration(node)&&node.name?.text==='activityTarget')selected.push(node.getText(ast));
 }
 return `import {PLANT_POSITION,roomPosition,roomPoint,ROOM_OBJECTS,plantCareApproach} from '../core/companionRoom';\n${selected.join('\n')}\nexport {activities,activityTarget};`;
}
function audit(){
 const load=loader(),{mobileResidentIds,residentProfiles}=load('src/core/residentProfiles.ts'),{workforcePlan,initialStaff}=load('src/core/workforce.ts'),{manaverseWalkRoute}=load('src/core/manaverseNavigation.ts');
 const plans=new Map(),unreachable=[];
 for(const id of mobileResidentIds)for(let day=1;day<=7;day++)for(let hour=0;hour<24;hour++)for(let session=0;session<residentProfiles[id].activities.length;session++){
  const now=new Date(`2026-12-${String(day).padStart(2,'0')}T${String(hour).padStart(2,'0')}:00:00+08:00`),plan=workforcePlan(id,now,'Asia/Singapore',false,undefined,session),key=JSON.stringify([id,plan.area,plan.point,plan.pose]);
  if(plans.has(key))continue;plans.set(key,{id,...plan});
  const start=initialStaff(id,now,'Asia/Singapore');
  if(plan.pose!=='sleep'&&!manaverseWalkRoute(plan.area,start.point,plan.point).length)unreachable.push({id,area:plan.area,point:plan.point,pose:plan.pose,status:plan.status});
 }
 const {residentIds}=load('src/core/residentProfiles.ts'),{manaverseDoorways,manaversePassage}=load('src/core/manaversePassage.ts');
 for(const id of residentIds){const p=residentProfiles[id],entry=manaversePassage('street',p.home).entry;for(const activity of [...p.activities,...(p.sleep.beforeBed?[p.sleep.beforeBed]:[])]){
  const plan={id,area:p.home,point:activity.position,pose:activity.pose,status:activity.status,busy:false};plans.set(JSON.stringify([id,plan.area,plan.point,plan.pose]),plan);
  if(!manaverseWalkRoute(p.home,entry,activity.position).length)unreachable.push(plan);
 }}
 const room=load('src/core/companionRoom.ts'),mana=loader({}, {},(source,file)=>file.endsWith('CompanionRoom.tsx')?manaActivitySource(source):source)('src/components/CompanionRoom.tsx');
 for(const activity of mana.activities){const p=room.roomPoint(mana.activityTarget(activity,room.ROOM_OBJECTS)),point={x:p.x/7.99,y:p.y/6.98},plan={id:'mana',area:'bedroom',point,pose:activity.id,status:activity.doing,busy:false};plans.set(`mana:${activity.id}`,plan);if(!manaverseWalkRoute('bedroom',manaversePassage('living','bedroom').entry,point).length)unreachable.push(plan);}
 const {residentActivityArt}=load('src/core/residentActivityArt.ts'),missingArt=[];
 for(const id of [...mobileResidentIds,...residentIds])for(const pose of ['idle','think','read','write','sketch','play','window','sleep','water','bottle'])for(const walking of [false,true]){
  const asset=residentActivityArt(id,pose,walking);if(!fs.existsSync(path.resolve(__dirname,'../public',asset)))missingArt.push({id,pose,walking,asset});
 }
 const areas=[...new Set(manaverseDoorways.flatMap(([a,,b])=>[a,b]))],blockedMapConnections=[];
 for(const area of areas){const exits=manaverseDoorways.flatMap(([a,ap,b,bp])=>a===area?[ap]:b===area?[bp]:[]);for(const exit of exits)if(!manaverseWalkRoute(area,exits[0],exit).length)blockedMapConnections.push({area,from:exits[0],to:exit});}
 return {residents:1+mobileResidentIds.length+residentIds.length,uniqueRoutinePlans:plans.size,areas,unreachable,missingArt,blockedMapConnections,plans:[...plans.values()]};
}
module.exports={audit,manaActivitySource};
if(require.main===module){const report=audit();fs.writeFileSync(path.resolve(__dirname,'../work/town-events/activity-visual-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({...report,plans:undefined},null,2));}
