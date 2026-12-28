import type {ManaverseArea} from '../components/ManaverseMap';
type Point={x:number;y:number};
export const COVE_SHORE={x:50,y:92};
export const COVE_SWIM={x:55,y:66};
export function coveShoreline(x:number){return 80+4*Math.sin(Math.max(0,Math.min(1,(x-10)/85))*Math.PI);}
export function isCoveFloor(p:Point){
 if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<4||p.x>96||p.y>96)return false;
 if(p.y>=coveShoreline(p.x))return true;
 return p.x>=15&&p.x<=90&&p.y>=Math.max(35,55-(p.x-15)*1.3334);
}
export function isSwimmingAt(area:ManaverseArea,p:Point|undefined){return area==='swimming-cove'&&!!p&&isCoveFloor(p)&&p.y<coveShoreline(p.x);}
