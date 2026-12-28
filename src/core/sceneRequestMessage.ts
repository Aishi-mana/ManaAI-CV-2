/** The final user message must agree with the structured decision's system prompt. */
export function sceneRequestMessage(channel:'scene'|'phone'|'invitation'|'creation',privateScene:boolean,message?:string){
 return message??(channel==='creation'?'Create the digital page as the requested JSON only.':channel==='invitation'?'Return only the requested JSON decision.':channel==='phone'?'Write the phone text for this event.':privateScene?'Write the next spoken line to the named character.':'Say one short line for your in-world speech bubble.');
}
