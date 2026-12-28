import type {AllResidentId} from './residentProfiles';
import type {ManaverseArea} from '../components/ManaverseMap';
import sleepMetrics from './residentSleepMetrics.json';
import {avatarProportions} from './characterProportions';

/** A wide sleep drawing has a different opaque extent from its standing drawing.
 * Length alone left the broad sleeping heads visibly oversized beside Aishi.
 * Apply the reviewed adult sleeping fit after length registration; preserve child art.
 */
export function residentSleepScale(id:AllResidentId){
 const measured=(sleepMetrics as Partial<Record<AllResidentId,{canvas:number;sleepLength:number}>>)[id];
 const standing=avatarProportions(id);
 return measured ? .85*standing.standingHeight*measured.canvas/(standing.canvas*measured.sleepLength) : 1;
}

/** Mattress centers and pillow-to-foot angles measured on the actual bedroom artwork.
 * These are display anchors, never navigation destinations or claims of arrival.
 */
const beds:Record<AllResidentId,{area:ManaverseArea;x:number;y:number;angle:number;facing:1|-1}>={
 soren:{area:'soren-home',x:71.5,y:37.5,angle:16,facing:1},
 mallow:{area:'mallow-home',x:71.5,y:37.5,angle:16,facing:1},
 fenn:{area:'fenn-home',x:71.5,y:37.5,angle:16,facing:1},
 rhea:{area:'rhea-home',x:71.5,y:37.5,angle:16,facing:1},
 corin:{area:'corin-home',x:71.5,y:37.5,angle:16,facing:1},
 solene:{area:'solene-home',x:71.5,y:37.5,angle:16,facing:1},
 ellis:{area:'ellis-home',x:71.5,y:37.5,angle:16,facing:1},
 tavi:{area:'tavi-home',x:76,y:45,angle:16,facing:1},
 neri:{area:'neri-home',x:71.5,y:37.5,angle:16,facing:1},
 pax:{area:'pax-home',x:71.5,y:37.5,angle:16,facing:1},
 luna:{area:'luna-home',x:65.5,y:39,angle:16,facing:1},
 lyra:{area:'lyra-room',x:25,y:48,angle:17,facing:1},
 orion:{area:'orion-home',x:71,y:37.5,angle:16,facing:1},
 atlas:{area:'atlas-home',x:71,y:37.5,angle:16,facing:1},
 iris:{area:'iris-home',x:71,y:37.5,angle:16,facing:1},
 nova:{area:'nova-home',x:71,y:37.5,angle:16,facing:1},
 edda:{area:'edda-home',x:71.5,y:37.5,angle:16,facing:1},
 bram:{area:'bram-home',x:71.5,y:37.5,angle:16,facing:1},
 tessa:{area:'tessa-home',x:71.5,y:37.5,angle:16,facing:1},
 mira:{area:'mira-home',x:72.5,y:44.5,angle:-14,facing:-1},
 'git-coffee':{area:'git-coffee-room',x:69.5,y:36.5,angle:16,facing:1},
 'office-coffee':{area:'office-coffee-room',x:71,y:37.5,angle:16,facing:1},
 gem:{area:'gem-home',x:74,y:38,angle:16,facing:1},
 banan:{area:'banan-home',x:71,y:37.5,angle:16,facing:1},
};
export function residentBedPose(id:AllResidentId,area:ManaverseArea){
 const bed=beds[id],adult=id in sleepMetrics;
 // Keep the head near its pillow when the whole sleep figure is reduced.
 return bed.area===area?{point:{x:bed.x-(adult?1.2:0),y:bed.y-(adult ? .4 : 0)},facing:bed.facing,transform:`translate(-50%, -50%) rotate(${bed.angle}deg) scale(${residentSleepScale(id)})`}:undefined;
}
