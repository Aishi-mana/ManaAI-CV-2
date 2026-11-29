import type {StreetPoint} from './manaverseStreet';
/** Use rendered coordinates: offsetLeft may belong to an ancestor outside the viewport. */
export function frameScenePoint(viewport:HTMLElement,stage:Element,point:StreetPoint){
 const scene=stage.getBoundingClientRect(),view=viewport.getBoundingClientRect();
 if(!scene.width||!scene.height||!viewport.clientWidth||!viewport.clientHeight)return;
 viewport.scrollLeft+=scene.left-view.left-(viewport.clientLeft||0)+scene.width*point.x/100-viewport.clientWidth/2;
 viewport.scrollTop+=scene.top-view.top-(viewport.clientTop||0)+scene.height*point.y/100-viewport.clientHeight*.7;
}
export const sceneSelector='.companion-room-scene,.manaverse-street,.manaverse-park-map,.district-interior';
export function visibleScene(root:HTMLElement|null){
 const bodies=root?.querySelectorAll('.companion-room-body:not([hidden])')??[];
 return Array.from(bodies).map(body=>body.querySelector(sceneSelector)).find(Boolean)??undefined;
}
