import {useEffect,useState,type RefObject} from 'react';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {chargeActor,economyActors,economyPatch,projectSavings,roomEconomy,spendableCoins,type EconomyActor} from '../core/townEconomy';
import {townCharacterName} from '../core/townCharacters';
import {townGoalChoice} from '../core/townPersonalGoals';
import PhonePortrait from './PhonePortrait';
const name=(id:EconomyActor)=>id==='aishi'?'Aishi':townCharacterName(id);
export default function TownWallet({room,owner}:{room:RefObject<RoomState>;owner:EconomyActor}){
 const [selected,setSelected]=useState(owner),[,refresh]=useState(0),[message,setMessage]=useState('');
 useEffect(()=>{const timer=window.setInterval(()=>refresh(n=>n+1),1000);return ()=>window.clearInterval(timer);},[]);
 const wallet=roomEconomy(room.current),goals=room.current.personalGoals??[],saving=projectSavings(wallet,goals,selected);
 function contribute(){const state=chargeActor(room.current,owner,'festival',10,`contribution:${owner}:${crypto.randomUUID()}`,'Contribution to the festival fund');if(!state){setMessage('Not enough available coins. Project savings stay protected.');return;}room.current={...room.current,...economyPatch(room.current,state)};saveRoom(room.current);setMessage('Added 10 coins to the festival fund.');refresh(n=>n+1);}
 return <div className="room-phone-list town-wallet"><p>Town coins · work, treats, supplies, and little dreams.</p><div className="town-wallet-people" role="group" aria-label="Whose wallet?">{economyActors.map(id=><button key={id} className="btn" aria-pressed={selected===id} onClick={()=>setSelected(id)}><PhonePortrait character={id}/>{name(id)}</button>)}</div>
 <h3>{name(selected)}’s wallet</h3><p><strong>{wallet.balances[selected]} coins</strong> · {spendableCoins(wallet,goals,selected)} available</p>
 {saving&&<section><h4>Saving for {townGoalChoice(saving.goal).title}</h4><progress value={saving.saved} max={saving.target}/><p>{saving.saved} / {saving.target} coins reserved for supplies. Supplies are charged when project work first advances.</p></section>}
 <details><summary>How coins work</summary><p>Everyone starts with 60 coins; Aishi starts with 100. Mana keeps her existing coins. Scheduled work earns 12 coins per five continuous minutes while the town runs visibly, up to four payments a day. Walking and breaks do not earn wages.</p><p>Café servings cost 4 coins. Garden produce sold to the café earns its grower 6 coins; lavender gifts cost the giver 2 coins for wrapping. Project supplies cost 4–12 coins, and a finished project earns a 20-coin town award. Existing work is preserved without back charges.</p></details>
 <h4>Festival fund · {wallet.balances.festival} coins</h4><p>Seeded with 120 town coins. Lantern frames cost 12, paint 8, and refreshments 10. Harvest supper costs: table 8, place cards 6, cooking supplies 12. Summer music costs: tuned chimes 12, programmes 4. Spring picnic costs: baskets and blankets 8, sketch cards 4, packing 8. Preparations wait if the fund cannot cover supplies.</p><button className="btn" disabled={spendableCoins(wallet,goals,owner)<10} onClick={contribute}>Contribute 10 from {name(owner)}’s wallet</button>{message&&<p role="status">{message}</p>}
 <h4>Recent transactions</h4>{wallet.receipts.filter(r=>r.from===selected||r.to===selected).slice(-20).reverse().map(r=><p key={r.id}>{r.to===selected?'+':'−'}{r.amount} · {r.note}<br/><small>{new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'Asia/Singapore'}).format(new Date(r.at))}</small></p>)}{!wallet.receipts.some(r=>r.from===selected||r.to===selected)&&<p>No transactions yet.</p>}
 </div>;
}
