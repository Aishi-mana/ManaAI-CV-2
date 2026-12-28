import type {ManaverseArea} from '../components/ManaverseMap';

export const coffeeLiving='git-coffee-home' as const;
export const coffeeBedrooms={
 'git-coffee':{area:'git-coffee-room',name:'Git Coffee’s Bedroom',door:{x:63.5,y:55.5}},
 'office-coffee':{area:'office-coffee-room',name:'Office Coffee’s Bedroom',door:{x:82.5,y:64}},
} as const;
export const coffeeBedroomEntry={x:35,y:86};
export const coffeeBedroomOwner=(area:ManaverseArea):'git-coffee'|'office-coffee'|undefined=>area===coffeeBedrooms['git-coffee'].area?'git-coffee':area===coffeeBedrooms['office-coffee'].area?'office-coffee':undefined;
export const isCoffeeBedroom=(area:ManaverseArea)=>coffeeBedroomOwner(area)!==undefined;
