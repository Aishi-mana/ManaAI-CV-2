export interface CharacterProfile {
 form?:string; face?:string; hair?:string; outfit?:string; accessory?:string; designReason?:string;
 name:string; world:string; personality:string; lore:string; goal:string; signature:string;
}
export function readCharacterProfile(value:unknown):CharacterProfile|undefined {
 if(!isRecord(value))return;
 const profile={} as CharacterProfile;
 const limits={name:80,world:160,personality:300,lore:700,goal:240,signature:160};
 for(const key of Object.keys(limits) as (keyof typeof limits)[]){
  const field=value[key];
  if(typeof field!=='string'||!field.trim()||field.length>limits[key])return;
  profile[key]=field.trim();
 }
 // Older artwork has the original six fields only.
 for(const key of ['form','face','hair','outfit','accessory','designReason'] as const){
  const valueAtKey=value[key];
  if(typeof valueAtKey==='string'&&valueAtKey.trim()&&valueAtKey.length<=300)profile[key]=valueAtKey.trim();
 }
 return profile;
}

/** JSON objects only; arrays and null are not records. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export const nonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

export const integerInRange = (value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;

export const safeKey = (value: string) => !["__proto__", "constructor", "prototype"].includes(value);

export function stringList(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter(nonEmptyString))] : [];
}

export function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}
