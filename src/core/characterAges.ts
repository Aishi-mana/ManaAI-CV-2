/** Authored character ages; independent of sprite scale and player identity. */
export const characterAges = {
 mana:7,mira:7,'git-coffee':9,'office-coffee':9,
 luna:24,lyra:32,orion:26,atlas:35,iris:23,nova:25,
 edda:38,bram:30,tessa:28,gem:22,banan:21,neri:27,pax:31,soren:27,mallow:31,fenn:26,rhea:29,corin:30,solene:32,ellis:28,tavi:17,
} as const;

/** Under-13 residents need an adult nearby for purchases and café orders. */
export const INDEPENDENT_MINOR_AGE=13;

/** Residents this age can assemble a simple meal from pantry groceries at home. */
export const SIMPLE_HOME_MEAL_AGE=9;

export function localDateString(now=new Date()):string {
 return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
}
/** Calendar-only parsing avoids UTC date shifts. Feb 29 birthdays advance March 1 in non-leap years. */
export function ageFromBirthday(value:unknown,now=new Date()):number|undefined {
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return undefined;
 const [year,month,day]=value.split('-').map(Number),date=new Date(0);
 date.setFullYear(year,month-1,day);date.setHours(0,0,0,0);
 if(year<1||date.getFullYear()!==year||date.getMonth()!==month-1||date.getDate()!==day||value>localDateString(now))return undefined;
 return now.getFullYear()-year-((now.getMonth()+1<month||(now.getMonth()+1===month&&now.getDate()<day))?1:0);
}
