import OutfitShop from './OutfitShop';
import PhonePortrait from './PhonePortrait';
import {coastResidents,marketShopOwners} from '../core/coastResidents';
import type {EconomyActor} from '../core/townEconomy';
import MarketBag from './MarketBag';
import {useEffect,useState,type RefObject} from 'react';
import {saveRoom,type RoomState} from '../core/companionRoom';
import {roomEconomy,spendableCoins} from '../core/townEconomy';
import {atMarketStall,marketOwnerPresent,marketCatalog,marketStalls,marketStock,purchaseMarketItem,validateMarket,type MarketPresence,type MarketStall} from '../core/marketShops';
import {validateResidentNeeds} from '../core/residentNeeds';
import {craftedBookmarksForRoom,craftedFramedPagesForRoom} from '../core/marketCrafting';
import {SceneInteractionDialog,SceneInteractionHotspot} from './SceneInteraction';

export default function MarketShops({room,presence,onMove,residentPresence}:{residentPresence?:(id:EconomyActor)=>MarketPresence|undefined;room:RefObject<RoomState>;presence:MarketPresence;onMove:(point:{x:number;y:number})=>void}){
 const [open,setOpen]=useState(false),[clothing,setClothing]=useState(false);
 const [stall,setStall]=useState<MarketStall>('paper'),[message,setMessage]=useState(''),[,refresh]=useState(0);
 useEffect(()=>{if(!open)return;const timer=window.setInterval(()=>refresh(n=>n+1),1000);return ()=>clearInterval(timer);},[open]);
 const show=(which:MarketStall|'clothing')=>{setClothing(which==='clothing');if(which!=='clothing')setStall(which);setMessage('');setOpen(true);};
 const walk=(point:{x:number;y:number})=>{onMove(point);setOpen(false);};
  const wallet=roomEconomy(room.current),market=validateMarket(room.current.market,wallet),needs=validateResidentNeeds(room.current.needs,market,wallet),crafts=craftedBookmarksForRoom(room.current),framedPages=craftedFramedPagesForRoom(room.current),available=spendableCoins(wallet,room.current.personalGoals??[],'aishi',room.current.homeImprovements?.goals),near=atMarketStall(presence,stall),selected=marketStalls.find(s=>s.id===stall)!,recentDeliveries=market.deliveries.filter(delivery=>delivery.stall===stall).slice(-4).reverse();
 const shopkeeper=coastResidents[marketShopOwners[stall]],ownerPresence=residentPresence?.(marketShopOwners[stall]),staffed=marketOwnerPresent(stall,ownerPresence);
 return <>
  <SceneInteractionHotspot label="Browse Fruit & Flowers" x={13} y={56} width={16} height={20} onClick={()=>show('produce')}/>
  <SceneInteractionHotspot label="Browse Thread & Tide Outfitters" x={40} y={49} width={14} height={15} onClick={()=>show('clothing')}/>
  <SceneInteractionHotspot label="Browse Ribbons & Little Things" x={41} y={63} width={14} height={10} onClick={()=>show('ribbons')}/>
  <SceneInteractionHotspot label="Browse Paper & Stories" x={63} y={55} width={17} height={24} onClick={()=>show('paper')}/>
  <SceneInteractionHotspot label="Browse Shore Keepsakes" x={81} y={55} width={16} height={24} onClick={()=>show('shore')}/>
  {open&&<SceneInteractionDialog title={clothing?'Thread & Tide Outfitters':'Lantern Market'} onClose={()=>setOpen(false)}>{clothing?<OutfitShop room={room} presence={presence} residentPresence={residentPresence} onMove={walk} onBack={()=>setClothing(false)}/>:<section className="market-shops" aria-label="Lantern Market shops">
  <header><div><h3>Lantern Market</h3><p>Browse the stalls and keep your purchases in your bag.</p></div><p aria-label="Aishi’s available coins"><strong>{available}</strong> coins available</p></header>
  <p><PhonePortrait character={marketShopOwners[stall]}/>{shopkeeper.name} · {shopkeeper.role}. {staffed?'Welcome to the stall.':'Away from the stall for now; please come back during their shift.'}</p>
  <p>Stock is replenished weekly while the shopkeeper is at work. Sales are paid to the shopkeeper’s wallet.</p>
  {recentDeliveries.length>0&&<details className="market-delivery-history"><summary>Recent deliveries · {recentDeliveries.length}</summary><ul>{recentDeliveries.map(delivery=>{const item=marketCatalog.find(entry=>entry.id===delivery.item),supplier=delivery.supplier==='aishi'?'Aishi':coastResidents[delivery.supplier as keyof typeof coastResidents]?.name??delivery.supplier;return <li key={delivery.id}>{delivery.quantity} × {item?.name??delivery.item} · {delivery.source==='garden'?'Community Garden harvest':delivery.source==='maker'?'local maker':'local supplier'} · {supplier}</li>;})}</ul></details>}
  <div className="market-stalls" role="group" aria-label="Choose a stall">{marketStalls.map(s=><button type="button" className="btn" key={s.id} aria-pressed={stall===s.id} onClick={()=>{setStall(s.id);setMessage('');}}>{s.name}</button>)}<button className="btn" type="button" onClick={()=>setClothing(true)}>Thread & Tide Outfitters</button></div>
  <p>Everyone keeps their own weekly allowance. Children under 13 need an adult nearby to buy snacks or drinks; teens can shop independently.</p>
  {!presence.active?<p>Dive in as Aishi to visit a stall and buy something.</p>:!near?<button type="button" className="btn" onClick={()=>{setMessage('');walk(selected.point);}}>{presence.walking?'Choose this stall as your destination':'Walk to '+selected.name}</button>:<p>You’re at {selected.name}.</p>}
  <div className="market-item-grid">{marketCatalog.filter(item=>item.stall===stall).map(item=>{const stock=marketStock(market,item.id);return <article key={item.id}><h4>{item.name}</h4><p>{item.description}</p><p>{item.price} coins · {stock?`${stock} left`:'Sold out'}</p><button type="button" className="btn" disabled={!staffed||!near||!stock||available<item.price} onClick={()=>{
   const currentOwner=residentPresence?.(marketShopOwners[stall]);if(!marketOwnerPresent(stall,currentOwner)){setMessage(shopkeeper.name+' has stepped away. Please come back later.');return;}
   const result=purchaseMarketItem(room.current,item.id,'market:'+crypto.randomUUID(),presence,new Date().toISOString(),{buyer:'aishi',ownerPresence:currentOwner});
   if(result.error){setMessage(result.error);return;}
   saveRoom(result.room);room.current=result.room;refresh(n=>n+1);setMessage(`${item.name} added to your bag.`);
  }}>Buy {item.name}</button></article>;})}</div>
  {message&&<p role="status">{message}</p>}
  <MarketBag room={room} compact/>
  {(market.purchases.some(p=>p.buyer!=='aishi')||crafts.some(craft=>!!craft.giftedTo)||framedPages.some(craft=>!!craft.giftedTo))&&<details className="market-resident-bags"><summary>Residents’ saved market bags</summary><p>Residents keep their own purchases until they use them. Accepted food and drink gifts stay in the recipient’s bag for later; handmade keepsakes and framed pages appear in their saved bag.</p>{[...new Set([...market.purchases.filter(p=>p.buyer!=='aishi').map(p=>p.buyer),...needs.foodGifts.map(gift=>gift.recipient),...needs.drinkGifts.map(gift=>gift.recipient),...crafts.flatMap(craft=>craft.giftedTo?[craft.giftedTo]:[]),...framedPages.flatMap(craft=>craft.giftedTo?[craft.giftedTo]:[])])].filter((buyer):buyer is Exclude<EconomyActor,'aishi'>=>buyer!=='aishi').map(buyer=><MarketBag key={buyer} room={room} buyer={buyer} compact/>)}</details>}
 </section>}</SceneInteractionDialog>}
 </>;
}
