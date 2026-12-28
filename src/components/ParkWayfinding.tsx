import {townProjectStage,type ResidentTownProject} from '../core/residentTownProjects';

export default function ParkWayfinding({project}:{project?:ResidentTownProject}){
 if(!project)return null;
 const stage=townProjectStage(project),complete=!!project.completedAt,painting=stage>=2||complete;
 return <div className="park-wayfinding-site" role="img" aria-label={complete?'Completed park direction sign pointing toward the pond, reading pavilion and garden':stage===0?'Park sign project site, route planning stage':stage===1?'Park sign frame under construction':'Park sign ready for painted direction panels'}>
  <svg viewBox="0 0 180 220" aria-hidden="true">
   <ellipse cx="90" cy="205" rx="49" ry="9" fill="#6b7750" opacity=".28"/>
   {!complete&&stage===0&&<g stroke="#5c422c" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><path d="M90 198V128"/><path d="M59 156h62"/><path d="M77 150l13-15 13 15" fill="none"/><path d="M77 147l13-12 13 12" fill="#ddc995" strokeWidth="3"/><path d="M84 131l6-9 6 9" fill="#758565" strokeWidth="3"/></g>}
   {(!complete&&stage>=1||complete)&&<g stroke="#4c3828" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    <path d="M89 198V66" fill="none" stroke="#805735" strokeWidth="13"/>
    <path d="M89 77 132 72 128 102 89 107Z" fill={complete?'#71825d':painting?'#73805d':'#a47a4d'}/>
    <path d="M89 117 47 112 51 142 89 147Z" fill={complete?'#c38b59':painting?'#b48555':'#a47a4d'}/>
    <path d="M89 157 130 152 126 181 89 186Z" fill={complete?'#71825d':painting?'#73805d':'#a47a4d'}/>
    {painting&&<g fill="none" stroke="#f2e5c8" strokeWidth="3" strokeLinecap="round"><path d="M98 88h20m-6-7 8 7-8 7"/><path d="M77 128H58m6-7-8 7 8 7"/><path d="M98 166h17m-6-7 8 7-8 7"/></g>}
    <path d="M64 197h52l9 8H55Z" fill="#90714b"/>
   </g>}
   {painting&&<g fill="#f3e7cb" fontFamily="system-ui, sans-serif" fontWeight="700" textAnchor="middle"><text x="108" y="93" fontSize="10">{complete?'POND':'···'}</text><text x="68" y="133" fontSize="9">{complete?'READ':'···'}</text><text x="108" y="173" fontSize="9">{complete?'GARDEN':'···'}</text></g>}
  </svg>
 </div>;
}
