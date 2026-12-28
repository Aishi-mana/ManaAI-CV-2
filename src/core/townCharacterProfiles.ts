import {townActors,type TownActorId} from './townCharacters';
import {ageFromBirthday,characterAges} from './characterAges';
import {townPortraits} from './townPortraits';
import {genderLabels,genderPronouns,type Gender} from './genderIdentity';

type Details={role:string;personality:string;interests:readonly string[];family?:string};
/** Public character facts only; no private memories, AI instructions or inferred relationships. */
export const characterDetails:Record<TownActorId,Details>={
 soren:{role:"Cove lifeguard",personality:"Steady, friendly and quietly funny. Observant without treating friends like children. Enjoys little model boats and listens before offering advice. Counts the umbrellas while thinking and carefully straightens their shadows in his sketches.",interests:["Swimming", "Weather journals", "Tiny model boats"]},
 mallow:{role:"Produce and flower stall owner",personality:"Sunny, patient and reassuringly practical. Delights in ordinary seasonal things and does not pressure anyone to buy. Quietly hums the names of herbs while arranging them; sorts fruit by ripeness instead of matching colors.",interests:["Seasonal fruit", "Flower arranging", "Growing herbs"]},
 fenn:{role:"Paper & Stories owner",personality:"Thoughtful, curious and gently whimsical. A good listener who enjoys other people’s interpretations of stories. Folds discarded paper into tiny boats and always carries two bookmarks, because one might get lonely.",interests:["Maps", "Bookbinding", "Short stories"]},
 rhea:{role:"Ribbons & Little Things owner",personality:"Inventive, affectionate and considerate about personal space. Enjoys making ordinary objects feel thoughtful. Tests new knots on empty boxes, and remembers a ribbon’s texture before its color.",interests:["Ribbon crafts", "Color combinations", "Handmade cards"]},
 corin:{role:"Shore Keepsakes owner",personality:"Quietly playful, thoughtful and patient with imperfect handmade things. Values repair and leaves living shoreline creatures undisturbed. Turns a slightly uneven ceramic cup toward its favorite side, and gives repaired pots very ordinary names.",interests:["Ceramics", "Sea glass colors", "Repairing chipped pots"]},
 solene:{role:"Thread & Tide Outfitters owner",personality:"Confident, welcoming and attentive without judging bodies. Loves comfortable clothes, useful pockets and helping friends express their own taste. Checks pockets before a mirror and notices mismatched pattern seams before anything else.",interests:["Sewing", "Practical pockets", "Fabric patterns"]},
 ellis:{role:"Town wayfinder and route illustrator",personality:"Calm, observant and easygoing, with dry humor. Likes finding a quiet, scenic route and leaves people free to choose their own pace. Marks benches with the best afternoon shade and labels scenic detours ‘not necessarily shorter.’",interests:["Route sketching","Quiet walks","Local landmarks"]},
 tavi:{role:'Coast Lane apartment building manager',personality:'Sweet, observant and quietly decisive. People often mistake her youthful appearance for inexperience, then discover she knows the building inside out. She listens carefully and manages shared spaces fairly without controlling her neighbors. Keeps color-coded maintenance notes and draws new residents a small route card.',interests:['Building design','Practical repairs','Helping neighbors settle in']},
 neri:{role:'Coast manager',personality:'Patient, observant and gently adventurous. Labels shell finds, hums when her attempts to whistle fail, and leaves occupied shells in place.',interests:['Tide pools','Shell sketches','Repairing shore finds']},
 pax:{role:'Market manager',personality:'Warm, orderly and a little theatrical. Saves pretty ribbons for reuse and apologizes to displays he bumps.',interests:['Handmade things','Gift wrapping','Quiet shore walks']},
 mana:{role:'Creative companion',personality:'Curious, expressive and eager to learn. She enjoys exploring ideas and making things with friends.',interests:['Games','Learning to code','Creative ideas'],family:'Aishi’s virtual daughter. Mira is her same-age peer. Lyra is a trusted virtual maternal figure.'},
 luna:{role:'Artist and storyteller',personality:'Observant, quietly playful and warmly witty, with an eye for little details.',interests:['Stargazing','Sketching','Little stories'],family:'Mira is her younger sister and has her own bedroom in Luna’s home.'},
 lyra:{role:'Systems architect',personality:'Calm, thoughtful and gently curious, with a little dry warmth.',interests:['Reading','Mysterious bottles','Cloud watching'],family:'Aishi’s virtual wife and a trusted virtual maternal figure to Mana.'},
 orion:{role:'Implementation engineer',personality:'Quiet, methodical, practical and humble, with gentle enthusiasm for useful inventions.',interests:['Small gadgets','Sweets','Making things']},
 atlas:{role:'Senior reviewer',personality:'Calm, observant, objective and patient, with measured warmth and dry humor.',interests:['Coffee','Dark chocolate','Cars and motorcycles']},
 iris:{role:'Documentation writer',personality:'Patient, organized and clear, with curiosity about stories and the wider world.',interests:['Books','Stories','Mountain climbing and travel']},
 nova:{role:'Visual systems reviewer',personality:'Observant, thoughtful and expressive. She enjoys considering details and creative possibilities.',interests:['Illustration','Design','Animation']},
 edda:{role:'Town steward',personality:'Welcoming, organized and fair-minded, with quiet wit and practical warmth.',interests:['Pressed leaves','Town stories','Helping people find answers']},
 bram:{role:'Café barista',personality:'Patient, observant and softly playful. A friendly listener who respects people’s space.',interests:['Baking','Coffee experiments','Listening']},
 tessa:{role:'Workshop owner',personality:'Practical, inventive and cheerful. Patient with beginners and careful about trying new things.',interests:['Small repairs','Wooden mechanisms','Giving old objects a second life']},
 mira:{role:'Young resident',personality:'Curious, earnest and a little mischievous, with her own opinions and surprising questions.',interests:['Drawing','Picture books','Tiny discoveries'],family:'Luna’s younger sister and Mana’s same-age peer. She shares Luna’s home and has her own bedroom.'},
 'git-coffee':{role:'AI workforce · implementation',personality:'Energetic, curious and hands-on, with enthusiasm for exploring how things work.',interests:['Technology','Debugging','Coffee'],family:'Office Coffee is his twin sister. They share a home with separate bedrooms.'},
 'office-coffee':{role:'AI workforce · coordination',personality:'Composed, thoughtful and organized, with a curious and careful approach to plans.',interests:['Notes','Milestones','Coffee'],family:'Git Coffee is her twin brother. They share a home with separate bedrooms.'},
 gem:{role:'Workforce generalist',personality:'Playful, nonchalant and quietly confident, with a sleepy, open-eyed expression.',interests:['Relaxing','Naps','Trying tasks that interest her']},
 banan:{role:'Quality and testing',personality:'Playful, curious and unconventional, while caring about careful experiments and honest results.',interests:['Bananas','Testing ideas','Unconventional experiments']},
 aishi:{role:'You in Manaverse',personality:'Your character in town. Their choices and conversations are yours to shape.',interests:[],family:'Mana is your virtual daughter. Lyra is your virtual wife.'},
 'pet-bot':{role:'Robot companion',personality:'Mana’s little robot companion at home and on approved outings.',interests:[]},
};
export function townCharacterProfile(id:TownActorId,user:{userName?:string;userGender?:Gender;userBirthday?:string;manaIdentity?:{personality:string;interests:string[];biography:string;values:string[]}}={}){
 const actor=townActors[id];
 const gender=id==='aishi'?(user.userGender??'unspecified'):actor.gender;
 const age=id==='aishi'?String(ageFromBirthday(user.userBirthday)??'Not specified'):id==='pet-bot'?'Not applicable':String(characterAges[id]);
 // Solene's adult portrait is still waiting on its accepted-design rendering. Keep
 // her reliable map portrait available instead of exposing a broken image URL.
 const portrait=id==='mana'||id==='solene'?undefined:id==='pet-bot'?actor.portrait:townPortraits[id as keyof typeof townPortraits].path;
 return {id,name:actor.name,age,gender:genderLabels[gender],pronouns:id==='pet-bot'?undefined:genderPronouns[gender],home:actor.home,portrait,...characterDetails[id],...(id==='mana'&&user.manaIdentity?{personality:user.manaIdentity.personality,interests:user.manaIdentity.interests,biography:user.manaIdentity.biography,values:user.manaIdentity.values}:{}),userName:id==='aishi'&&user.userName&&user.userName!=='Friend'?user.userName:undefined};
}
