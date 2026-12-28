import type {TownActorId} from './townCharacters';
import actions from './chibiActionsManifest.json';

export type HumanAvatar=Exclude<TownActorId,'pet-bot'>;
export type SpriteAction='idle'|'blink'|'read'|'think'|'sketch'|'work'|'wave'|'window'|'sleep'|'drag'|'rest'|'play'|'water'|'nap'|'bottle';
/** Same source layout and registration for every human; poses remain character-specific.
 * Reviewed raster poses must be complete whole-body drawings. Regenerate a bad
 * frame as a whole character; never splice or independently transform body parts.
 */
export const CHIBI_SPRITE_TEMPLATE={
 version:'chibi-v1',canvas:443,standingHeight:420,floor:435,columns:4,rows:4,
 slots:['idle','blink','read','think','walk-contact-a','walk-pass-a','walk-contact-b','walk-pass-b','sleep','drag','sketch','work','wave','window','rest','play'],
 actionSheet:{columns:2,rows:2,slots:['read','think','sketch','work']},
 proportions:{'young-child':{heads:2.75,visibleHeight:144},'older-child':{heads:3,visibleHeight:152},teen:{heads:3.125,visibleHeight:156},adult:{heads:3.25,visibleHeight:160}},
} as const;

/** Approved Luna layout; residents adopt it in reviewed batches. */
export const LUNA_SPRITE_TEMPLATE={
 version:'luna-full-v1',canvas:443,floor:435,columns:4,rows:5,walkFrameMs:90,
 slots:['idle','blink','think','wave','read','sketch','work','window','sleep','drag','rest','play',
  'walk-contact-a','walk-down-a','walk-pass-a','walk-up-a','walk-contact-b','walk-down-b','walk-pass-b','walk-up-b'],
} as const;

export const CHILD_SPRITE_TEMPLATE={...LUNA_SPRITE_TEMPLATE,version:'child-full-v2',age:'7–8',heads:2,
 standingHeight:300,adultStandingHeight:420,sharedCanvasWidth:160*443/420,
 optionalSlots:['water-a','water-b','nap-a','nap-b'],
} as const;

/** Rightmost anatomy reference: the coffee twins are older children, not adults. */
export const OLDER_CHILD_SPRITE_TEMPLATE={...LUNA_SPRITE_TEMPLATE,version:'older-child-full-v2',age:'9–10',heads:2.5,
 standingHeight:350,adultStandingHeight:420,sharedCanvasWidth:160*443/420,
} as const;

export const ADULT_SPRITE_TEMPLATE={...LUNA_SPRITE_TEMPLATE,version:'adult-full-v2',age:'adult',heads:3.25,
 standingHeight:420,sharedCanvasWidth:160*443/420,
} as const;

export const characterMannerisms:Record<HumanAvatar,{read:string;think:string;sketch:string;work:string}>={
 soren:{read:'reading a personal book',think:'a quiet thoughtful gesture',sketch:'sketching with a small notebook',work:"checking a small rescue float and its strap"},
 mallow:{read:'reading a personal book',think:'a quiet thoughtful gesture',sketch:'sketching with a small notebook',work:"arranging three fruits in a shallow market basket"},
 fenn:{read:'reading a personal book',think:'a quiet thoughtful gesture',sketch:'sketching with a small notebook',work:"folding a tiny paper boat beside an open notebook"},
 rhea:{read:'reading a personal book',think:'a quiet thoughtful gesture',sketch:'sketching with a small notebook',work:"tying a neat ribbon around a small empty practice box"},
 corin:{read:'reading a personal book',think:'a quiet thoughtful gesture',sketch:'sketching with a small notebook',work:"examining a small handmade ceramic shell ornament"},
 solene:{read:'reading a personal book',think:'a quiet thoughtful gesture',sketch:'sketching with a small notebook',work:"checking a folded fabric swatch with a small sewing notebook"},
 ellis:{read:'reading a small field guide',think:'quietly considering a route',sketch:'drawing a town route in a small notebook',work:'checking a hand-drawn town route on a clipboard'},
 tavi:{read:'reading a building-design guide',think:'quietly reviewing a color-coded list',sketch:'drawing a small apartment route card',work:'checking the apartment maintenance ledger'},
 neri:{read:'reading a shore field guide',think:'considering a tide-pool observation',sketch:'sketching a little shell in a shore notebook',work:'examining a shell with a magnifier'},
 pax:{read:'reading a stockbook',think:'considering a display arrangement',sketch:'sketching a stall display',work:'folding a reused ribbon around a little gift'},
 mana:{read:'curious reading, book held close with a little smile',think:'one fingertip at her chin, bright curious eyes',sketch:'earnestly drawing a tiny star in a sketchbook',work:'carefully adjusting a small gear toy with a tiny screwdriver'},
 mira:{read:'absorbed in a picture book, head tilted with wonder',think:'hands clasped behind her back, looking up curiously',sketch:'drawing a little leaf in her sketchbook with focused delight',work:'examining a small leaf with a child-sized magnifying glass'},
 luna:{read:'quietly reading with a thoughtful head tilt',think:'hands loosely clasped, gazing upward as if noticing a story',sketch:'standing with a sketchbook and pencil touching the page, drawing moon shapes',work:'writing a little story in a notebook with a gentle smile'},
 lyra:{read:'calmly reading an open book supported by one arm',think:'fingertips together, a gently questioning expression',sketch:'drawing a tidy little diagram with pencil and sketchbook',work:'studying a small rolled-out systems plan held in both hands'},
 orion:{read:'leaning attentively toward a little technical book',think:'rubbing his chin, quietly concentrating',sketch:'drawing a neat gear diagram in a sketchbook',work:'checking a small portable laptop, focused and practical'},
 atlas:{read:'reading carefully with a serious but kind expression',think:'adjusting his glasses with one hand, other arm relaxed',sketch:'carefully annotating a diagram with pencil and sketchbook',work:'reviewing a clipboard, pen poised beside a checklist'},
 iris:{read:'cradling a book with a warm absorbed smile',think:'one hand lightly against her cheek, thoughtful and patient',sketch:'drawing a small mountain scene in a sketchbook',work:'writing careful notes in an open notebook with a pen'},
 nova:{read:'reading a design book, studying its page closely',think:'one finger at her lips, eyebrows raised with an idea',sketch:'actively drawing with a stylus on a small drawing tablet',work:'reviewing a small drawing tablet, stylus hovering over a design'},
 edda:{read:'reading an open ledger with organized calm',think:'one arm folded, fingertip at her chin, quietly amused',sketch:'drawing a little town square plan in a sketchbook',work:'checking a town ledger with a pencil, patient and welcoming'},
 bram:{read:'reading a little recipe book with a relaxed smile',think:'one hand at his chin, softly playful curiosity',sketch:'drawing a simple cup-and-flower design with pencil and sketchbook',work:'gently pouring from a small coffee kettle into a cup held securely, no extra counter'},
 tessa:{read:'reading an illustrated repair book with practical interest',think:'one hand resting at her hip, other hand at her chin',sketch:'drawing a little wooden mechanism in a sketchbook',work:'adjusting a small wooden mechanism with a hand screwdriver'},
 'git-coffee':{read:'enthusiastically reading a little technology book',think:'one finger raised with a small eureka grin, no comic symbol',sketch:'drawing a playful robot idea with pencil and sketchbook',work:'working on a small portable laptop, cheerful and focused, no coffee cup'},
 'office-coffee':{read:'reading neatly held notes with composed childlike curiosity',think:'one finger at her chin, other hand resting on her satchel',sketch:'drawing a tidy little timeline in a sketchbook',work:'organizing a planner with a pencil, thoughtful and careful'},
 gem:{read:'reading with relaxed confidence, weight on one leg',think:'one hand on her hip, other hand lightly touching her cheek',sketch:'casually drawing a little outfit idea with pencil and sketchbook',work:'checking a small tablet with a relaxed knowing smile'},
 banan:{read:'peeking over a book with a cheeky curious grin',think:'one eyebrow raised, fingertip tapping her chin, no comic symbols',sketch:'drawing a curious little gadget with pencil and sketchbook',work:'examining a test checklist with a small magnifying glass, mischievous but careful'},
 aishi:{read:'reading an open book with relaxed interest',think:'one hand at his chin, considering quietly',sketch:'drawing ripples with a pencil touching a sketchbook',work:'holding a little gear mechanism steady while adjusting it with a small tool'},
};

export function chibiActionArt(id:TownActorId,pose:string){
 const action=pose==='write'?(id==='luna'||id==='iris'?'work':'sketch'):pose==='tinker'?'work':pose;
 const source=(actions as Partial<Record<TownActorId,Partial<Record<SpriteAction,string>>>>)[id]?.[action as SpriteAction];
 return typeof source==='string'?source:undefined;
}
export function chibiWalkArt(id:TownActorId){return (actions as Partial<Record<TownActorId,{walk?:string[]}>>)[id]?.walk;}
export function chibiWalkFrameMs(id:TownActorId){
 const timing=(actions as Partial<Record<TownActorId,{walkFrameMs?:number}>>)[id]?.walkFrameMs;
 return timing??((chibiWalkArt(id)?.length??0)>=8?90:160);
}
export function chibiActionFrames(id:TownActorId,pose:string){return (actions as Partial<Record<TownActorId,{cycles?:Record<string,string[]>}>>)[id]?.cycles?.[pose];}

const workEvidence:Partial<Record<HumanAvatar,readonly (readonly [string,string])[]>>={
 orion:[['office','Orion is implementing a small feature at the office.'],['workshop','Orion is working on a small gadget at the Workshop.']],
 atlas:[['office','Atlas is reviewing a design at the office.']],iris:[['office','Iris is writing documentation at the office.']],nova:[['office','Nova is reviewing a visual design at the office.']],
 'git-coffee':[['office','Git Coffee is thinking through an implementation at the office.']],
 'office-coffee':[['office','Office Coffee is organizing project notes at the office.']],
 gem:[['office','Gem is considering a generalist task at the office.']],banan:[['office','Banan is reviewing a test plan at the office.']],
 edda:[['town-hall','Edda is organizing the town ledger at Town Hall.']],bram:[['cafe','Bram is tending the coffee station at the café.']],tessa:[['workshop','Tessa is working on a small mechanism at the workshop.']],
};
/** Only show occupational props during an actual, stationary work plan. */
export function hasWorkPose(a:{id:TownActorId;area:string;status:string;pose:string;walking:boolean;companion?:unknown}){
 return !a.walking&&!a.companion&&['think','read','write','sketch'].includes(a.pose)&&!!workEvidence[a.id as HumanAvatar]?.some(([area,status])=>a.area===area&&a.status===status);
}
