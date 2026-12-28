const {test}=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../scripts/manaverse-balance-audit.cjs');
const load=loader(),{manaverseDoorways,manaversePassage}=load('src/core/manaversePassage.ts'),{manaverseWalkRoute,planManaverseTransfer}=load('src/core/manaverseNavigation.ts');

test('every threshold and arrival can reach every other exit in its scene',()=>{
 const scenes=new Map();
 for(const[a,at,b,bt]of manaverseDoorways)for(const[area,to,point]of[[a,b,at],[b,a,bt]]){if(!scenes.has(area))scenes.set(area,[]);scenes.get(area).push({to,point});}
 assert.equal(scenes.size,50);assert.equal(manaverseDoorways.length,52);
 for(const[area,doors]of scenes)for(const a of doors){
  assert.ok(manaverseWalkRoute(area,a.point,a.point).length,`${area}: invalid threshold for ${a.to}`);
  for(const b of doors){const trip=planManaverseTransfer(area,b.to,a.point);assert.ok(trip?.route.length,`${area}: ${a.to} arrival cannot reach ${b.to}`);assert.equal(JSON.stringify(trip.entry),JSON.stringify(manaversePassage(area,b.to).entry));}
 }
});

test('the revised cove boardwalk is reachable without allowing sea, boulders or shortcut segments',()=>{
 const{isBeachFloor}=load('src/core/beachPaths.ts'),from=manaversePassage('beach','park').exit,to=manaversePassage('beach','swimming-cove').exit;
 assert.ok(to.y<60,'cove arrow belongs on the headland boardwalk');
 const path=manaverseWalkRoute('beach',from,to);assert.ok(path.length>2,'walk must bend along boardwalk');
 for(let i=1;i<path.length;i++)for(let n=0;n<=100;n++){const a=path[i-1],b=path[i],t=n/100;assert.ok(isBeachFloor({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}),'route cut across water/rocks');}
 for(const point of [{x:50,y:50},{x:73,y:53},{x:96,y:42},{x:84,y:68}])assert.equal(isBeachFloor(point),false,JSON.stringify(point));
 assert.equal(isBeachFloor({x:NaN,y:80}),false);
});

test('door highlights are measured independently from the walkable doorstep and have valid links',()=>{
 const{manaverseDoors}=load('src/core/manaverseDoors.ts');
 for(const[from,doors]of Object.entries(manaverseDoors))for(const[to,bounds]of Object.entries(doors)){
  assert.ok(manaversePassage(from,to),`${from} -> ${to} has no passage`);
  assert.ok(bounds.x-bounds.width/2>=0&&bounds.x+bounds.width/2<=100&&bounds.y-bounds.height>=0&&bounds.y<=100,`${from} -> ${to} off canvas`);
 }
 for(const[from,to,x]of[['beach','neri-home',18],['market','pax-home',28.4]]){const bounds=manaverseDoors[from][to],step=manaversePassage(from,to).exit;assert.equal(bounds.x,x);assert.equal(step.x,x);assert.ok(step.y>bounds.y,'feet belong on the doorstep, not in door image');}
});

test('shared door renderer anchors highlights by the bottom edge and preserves activation/disabled state',()=>{
 const jsx=(type,props)=>({type,props});
 const Door=loader({'react/jsx-runtime':{jsx,jsxs:jsx}})('src/components/ManaverseDoor.tsx').default;
 let clicks=0;const tree=Door({from:'beach',to:'neri-home',label:'Neri',onClick:()=>clicks++,disabled:true});
 assert.equal(tree.props.style.left,'18%');assert.equal(tree.props.style.top,'66%');assert.equal(tree.props.style.translate,'-50% -100%');assert.equal(tree.props.disabled,true);assert.equal(tree.props['data-to'],'neri-home');tree.props.onClick();assert.equal(clicks,1);
 assert.equal(Door({from:'beach',to:'office',label:'Invalid'}),null);
});
