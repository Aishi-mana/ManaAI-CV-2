type Rect={left:number;right:number;top:number;bottom:number};
/** Keep speech above its actor and entirely within the visible map. No room means no bubble. */
export function placeSceneSpeech(actor:Rect,view:Rect,width:number,height:number){
 if(width<80||height<=0||actor.top-height-12<view.top+8)return;
 const center=(actor.left+actor.right)/2;
 const left=Math.max(view.left+12,Math.min(view.right-width-12,center-width/2));
 return {left,top:actor.top-height-12,tail:Math.max(12,Math.min(width-12,center-left))};
}
