import type {EconomyActor} from './townEconomy';
import manifest from './wardrobeAssets.json';
import {coastResidents} from './coastResidents';
export type WardrobeKind='outfit'|'swimsuit';
export type WardrobeItem={id:string;owner:EconomyActor;name:string;kind:WardrobeKind;price:number;starter?:boolean;theme:string};
export type WardrobeArt={idle:string;blink?:string;walk?:string[];swim?:string[];poses?:Record<string,string>;canvas?:number;swimCanvas?:number;swimAnchor?:[number,number];ready?:boolean;landActionsPending?:boolean};
export const wardrobeAssets=manifest as unknown as Record<string,WardrobeArt>;
const names:Record<string,string[]>={
 soren:["Soren’s off-duty look",'Weatherwise Harbor Jacket','Model-Boat Afternoon','Tide-Chart Notes','Quiet Breakwater'], mallow:["Mallow’s off-duty look",'Herb-Garden Wrap','Orchard Flowers','Seasonal Crate','Harvest Picnic'], fenn:["Fenn’s off-duty look",'Mapmaker’s Green Layers','Binding-Bench Apron','Story Exchange','Lantern-Tale Dress'], rhea:["Rhea’s off-duty look",'Ribbon Workshop','Cardmaker’s Day','Color Study','Thoughtful Errands'], corin:["Corin’s off-duty look",'Clay-Workshop Apron','Sea-Glass Walk','Careful Repair','Pottery Gallery'], solene:["Solene’s off-duty look",'Pocket-First Set','Pattern-Sampler','Shop-Floor Ease','After-Hours Linen'], ellis:["Wayfinder field layers",'Shaded-Route Layers','Landmark Sketch Day','Scenic Detour','Rest-Stop Weekend'],tavi:['Weekend Keykeeper','Route-Card Day','Quiet-Coast Weekend','Study-and-Repair Layers','Keyless Afternoon'],
 mana:['Cloud playday','Little coder','Strawberry picnic','Star festival','Cozy bedtime'],mira:['Storybook day','Little explorer','Bunny picnic','Moon festival','Cozy doodles'],
 'git-coffee':['Pixel explorer','Workshop helper','Cloud picnic','Circuit festival','Comfy debugger'],'office-coffee':['Little planner','Library helper','Ribbon picnic','Milestone festival','Comfy notes'],
 lyra:['Cloud cardigan','Architect’s day','Garden reading','Velvet evening','Quiet library'],luna:['Moon artist','Sketchbook day','Meadow outing','Starry evening','Cozy storyteller'],
 iris:['Travel journal','Mountain trail','Library afternoon','Rose evening','Cozy chapters'],nova:['Gothic studio','Violet designer','Dark garden','Velvet gala','Cozy ink'],
 gem:['Sleepy lavender','Relaxed layers','Pastel outing','Twilight ribbons','Cloud lounge'],banan:['Banana casual','Test lab','Sunny explorer','Lime festival','Comfy experiments'],
 edda:['Leaf steward','Archive day','Garden walk','Autumn evening','Cozy town stories'],tessa:['Workshop casual','Practical maker','Trail repairs','Copper festival','Comfy craft'],
 neri:['Shore linen','Tide keeper','Shell explorer','Coral evening','Coastal lounge'],pax:['Market casual','Ribbon steward','Green promenade','Lantern evening','Comfy parcels'],
 orion:['Quiet circuits','Practical engineer','Trail gadgets','Midnight festival','Comfy sweets'],atlas:['Coffee casual','Senior reviewer','Motoring day','Copper evening','Quiet lounge'],
 bram:['Café casual','Baker’s morning','Cinnamon picnic','Warm evening','Comfy coffee'],aishi:['Cloud casual','Studio explorer','Park afternoon','Town evening','Cozy home'],
};
const swimNames=['Coastal classic','Summer sport','Festival swim'];
export const wardrobeCatalog:WardrobeItem[]=(Object.keys(names) as EconomyActor[]).flatMap(owner=>[
 {id:owner+':beach-default',owner,name:owner==='mana'?'Frilly cloud swimsuit':owner==='nova'?'Gothic violet swimsuit':owner==='tavi'?'Tidepool Keeper swim set':owner==='ellis'?'Trail Map Swim Set':'Signature swimsuit',kind:'swimsuit' as const,price:0,starter:true,theme:'signature'},
 ...names[owner].map((name,i)=>({id:owner+':outfit-'+(i+1),owner,name,kind:'outfit' as const,price:28+i*4,theme:['cozy','work','outing','festival','lounge'][i]})),
 ...(owner in coastResidents?owner==='soren'?['Alternate swim design','Red Buoy Rashguard','Tiny-Sail Trunks']:owner==='mallow'?['Alternate swim design','Garden-Leaf Suit','Citrus-Blossom Swim Set']:owner==='fenn'?['Alternate swim design','Sea-Route Suit','Paper-Boat Swim Set']:owner==='corin'?['Alternate swim design','Sea-Glass Panels','Ceramic-Glaze Suit']:owner==='rhea'?['Alternate swim design','Knotwork Suit','Handmade-Card Swim Set']:owner==='solene'?['Alternate swim design','Seamline Suit','Fabric-Pattern Swim Set']:owner==='tavi'?['Shellglass Afternoon swim set','Seafoam Buoy Set','Route-Card Swim Set']:owner==='ellis'?['Sunlit Detour Swim Set','Quiet-Cove Rashguard','Scenic-Detour Swim Set']:['Alternate swim design']:swimNames).map((name,i)=>({id:owner+':swimsuit-'+(i+1),owner,name,kind:'swimsuit' as const,price:24+i*4,theme:['classic','sport','festival'][i]})),
 ...(['mana','nova'].includes(owner)?[{id:owner+':beach-alternate',owner,name:owner==='mana'?'Blue star swimsuit':'Color-block swimsuit',kind:'swimsuit' as const,price:20,theme:'alternate'}]:[]),
]);
export const clothingShop={name:'Thread & Tide Outfitters',area:'market',point:{x:42,y:76}} as const;
export const wardrobeItem=(id:unknown)=>wardrobeCatalog.find(item=>item.id===id);
const landActions=['think','wave','read','sketch','work','window','sleep','drag','rest','play'] as const;
const imagePath=(value:unknown):value is string=>typeof value==='string'&&value.trim().length>0;
const completeCycle=(frames:unknown):frames is string[]=>Array.isArray(frames)&&frames.length===8&&Array.from(frames).every(imagePath)&&new Set(frames).size===8;
export function wearableArt(item:WardrobeItem|undefined){
 if(!item)return undefined;
 const art=wardrobeAssets[item.id];
 // An approved starter can keep its real standing/swimming art available while
 // missing land drawings are clearly marked. Paid sets always need the full walk.
 if(!art?.ready||!imagePath(art.idle))return undefined;
 if(item.starter&&art.landActionsPending)return item.kind==='swimsuit'&&completeCycle(art.swim)?art:undefined;
 if(!completeCycle(art.walk)||item.kind==='swimsuit'&&!completeCycle(art.swim))return undefined;
 if(!item.starter&&(!imagePath(art.blink)||art.landActionsPending||!landActions.every(action=>imagePath(art.poses?.[action]))))return undefined;
 return art;
}
