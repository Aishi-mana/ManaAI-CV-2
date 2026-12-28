import {isRecord} from './validation';
import {coastResidents,marketShopOwners} from './coastResidents';
import {chargeActor,economyActors,economyPatch,postCoins,roomEconomy,type EconomyActor,type EconomyRoom,type TownEconomy} from './townEconomy';
import {characterAges,INDEPENDENT_MINOR_AGE} from './characterAges';
import type {CommunityGardenState,GardenCrop} from './communityGarden';

export const marketStalls=[
 {id:'produce',name:'Fruit & Flowers',point:{x:17,y:76}},
 {id:'paper',name:'Paper & Stories',point:{x:64,y:76}},
 {id:'ribbons',name:'Ribbons & Little Things',point:{x:55,y:76}},
 {id:'shore',name:'Shore Keepsakes',point:{x:82,y:76}},
] as const;
export type MarketStall=typeof marketStalls[number]['id'];
export const marketCatalog=[
 {id:'seasonal-fruit',stall:'produce',name:'Seasonal fruit',description:'A piece of ripe seasonal fruit.',price:5,stock:6},
 {id:'berry-bun',stall:'produce',name:'Berry bun',description:'A small freshly baked bun filled with local berries.',price:4,stock:10},
 {id:'honey-oat-biscuit',stall:'produce',name:'Honey oat biscuit',description:'A crisp, lightly sweet biscuit for a little afternoon treat.',price:3,stock:10},
 {id:'apple-slices',stall:'produce',name:'Apple slices',description:'A small paper cup of crisp orchard apple slices.',price:3,stock:10},
 {id:'spring-water',stall:'produce',name:'Spring water',description:'A small reusable bottle of clear spring water.',price:2,stock:12},
 {id:'berry-infusion',stall:'produce',name:'Berry infusion',description:'A caffeine-free berry drink in a little sealed bottle.',price:3,stock:8},
 {id:'lemonade',stall:'produce',name:'Garden lemonade',description:'A small bottle of gently sweet lemon water.',price:4,stock:8},
 {id:'pantry-basket',stall:'produce',name:'Pantry groceries',description:'A small basket of ingredients for two simple meals at home.',price:8,stock:12},
 {id:'herb-seeds',stall:'produce',name:'Herb seeds',description:'A small packet of kitchen herb seeds.',price:8,stock:4},
 {id:'small-bouquet',stall:'produce',name:'Small bouquet',description:'A little bunch of cultivated flowers.',price:12,stock:4},
 {id:'pocket-notebook',stall:'paper',name:'Pocket notebook',description:'A small blank notebook for your own notes.',price:12,stock:4},
 {id:'pressed-leaf-bookmark',stall:'paper',name:'Leaf bookmark',description:'A leaf-patterned paper bookmark.',price:6,stock:4},
 {id:'reusable-ribbon',stall:'ribbons',name:'Reusable ribbon',description:'A neat length of ribbon to keep for a future gift.',price:4,stock:4},
 {id:'floral-paper',stall:'ribbons',name:'Floral wrapping paper',description:'A folded sheet of flower-patterned paper.',price:8,stock:4},
 {id:'small-picture-frame',stall:'ribbons',name:'Small picture frame',description:'A simple wooden frame ready for a favorite saved page.',price:16,stock:4},
 {id:'shore-postcard',stall:'shore',name:'Shore postcard',description:'An illustrated view of Shellglass Beach.',price:6,stock:4},
 {id:'ceramic-shell',stall:'shore',name:'Ceramic shell ornament',description:'A little handmade ornament; no living shells collected.',price:18,stock:4},
] as const;
export type MarketItem=typeof marketCatalog[number]['id'];
export type MarketSellerStall=keyof typeof marketShopOwners;
export const SNACK_ITEM_IDS=['seasonal-fruit','berry-bun','honey-oat-biscuit','apple-slices'] as const satisfies readonly MarketItem[];
export const DRINK_ITEM_IDS=['spring-water','berry-infusion','lemonade'] as const satisfies readonly MarketItem[];
export type MarketPurchase={id:string;item:MarketItem;buyer:EconomyActor;price:number;at:string};
export type MarketDelivery={id:string;stall:MarketStall;item:MarketItem;quantity:number;source:'garden'|'local-supplier'|'maker';supplier:string;week:string;at:string;cost?:number;paymentId?:string};
export type MarketState={version:2;purchases:MarketPurchase[];shoppingDay:Partial<Record<EconomyActor,string>>;stock:Record<MarketItem,number>;restockedWeeks:Partial<Record<MarketSellerStall,string>>;deliveries:MarketDelivery[];settledSales:string[]};
export type MarketRoom=EconomyRoom&{market?:MarketState;garden?:CommunityGardenState;wardrobe?:{purchases?:{id:string;owner:EconomyActor;buyer:EconomyActor;price:number;at:string}[]}};
export type MarketPresence={active:boolean;area:string;point?:{x:number;y:number};walking:boolean};
export type MarketPurchaseOptions={buyer?:EconomyActor;ownerPresence?:MarketPresence;people?:Partial<Record<EconomyActor,MarketPresence>>};
export const MARKET_GARDEN_RESTOCK_PRICE=6;
export const MARKET_WHOLESALE_RATE=0.5;
export const marketWholesalePrice=(item:MarketItem)=>Math.max(1,Math.floor(marketCatalog.find(entry=>entry.id===item)!.price*MARKET_WHOLESALE_RATE));
const stockByItem=()=>Object.fromEntries(marketCatalog.map(item=>[item.id,item.stock])) as Record<MarketItem,number>;
const validDay=(value:unknown):value is string=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T12:00:00Z'));
export function marketWeekStart(day:string){
 if(!validDay(day))return;
 const date=new Date(day+'T12:00:00Z'),weekday=date.getUTCDay();date.setUTCDate(date.getUTCDate()-(weekday===0?6:weekday-1));return date.toISOString().slice(0,10);
}
export function marketOwnerPresent(stall:keyof typeof marketShopOwners,presence:MarketPresence|undefined){
 const target=coastResidents[marketShopOwners[stall]].point,p=presence?.point;
 return !!presence&&presence.active&&presence.area==='market'&&!presence.walking&&!!p&&Math.hypot(p.x-target.x,p.y-target.y)<=3;
}
export function marketBuyerHasGuardian(buyer:EconomyActor,presence:Partial<Record<EconomyActor,MarketPresence>>){
 if(buyer==='aishi'||characterAges[buyer]>=INDEPENDENT_MINOR_AGE)return true;
 const shopper=presence[buyer],shopperPoint=shopper?.point;if(!shopper?.active||shopper.area!=='market'||shopper.walking||!shopperPoint)return false;
 // Mira's food stop is supervised by Mallow only while he is physically at his produce stall.
 const vendor=presence.mallow;
 if(buyer==='mira'&&marketOwnerPresent('produce',vendor)&&!!vendor?.point&&Math.hypot(vendor.point.x-shopperPoint.x,vendor.point.y-shopperPoint.y)<=12)return true;
 const guardians=buyer==='mira'?['luna'] as const:buyer==='mana'?['aishi','lyra'] as const:economyActors.filter(id=>id!=='aishi'&&characterAges[id]>=18);
 return guardians.some(id=>{const p=presence[id];return !!p?.active&&p.area==='market'&&!p.walking&&!!p.point&&Math.hypot(p.point.x-shopperPoint.x,p.point.y-shopperPoint.y)<=12;});
}
/** A food route may be planned only when a supervising adult is waiting near the staffed produce stall. */
export function marketGuardianAtProduce(buyer:EconomyActor,presence:Partial<Record<EconomyActor,MarketPresence>>){
 if(buyer==='aishi'||characterAges[buyer]>=INDEPENDENT_MINOR_AGE)return true;
 const guardians=buyer==='mira'?['luna','mallow'] as const:buyer==='mana'?['aishi','lyra'] as const:economyActors.filter(id=>id!=='aishi'&&characterAges[id]>=18),produce=marketStalls[0].point;
 return guardians.some(id=>{const p=presence[id];return !!p?.active&&p.area==='market'&&!p.walking&&!!p.point&&Math.hypot(p.point.x-produce.x,p.point.y-produce.y)<=12;});
}
const itemFor=(id:unknown)=>marketCatalog.find(item=>item.id===id);
const validId=(id:unknown):id is string=>typeof id==='string'&&/^market:[a-zA-Z0-9-]{1,80}$/.test(id);
export function validateMarket(raw:unknown,economy:TownEconomy):MarketState{
 const value=isRecord(raw)?raw:{},purchases:MarketPurchase[]=[],seen=new Set<string>(),shoppingDay:Partial<Record<EconomyActor,string>>={},restockedWeeks:Partial<Record<MarketSellerStall,string>>={},stock=stockByItem(),deliveries:MarketDelivery[]=[],settledSales:string[]=[];
 if(value.version!==1&&value.version!==2||!Array.isArray(value.purchases))return {version:2,purchases,shoppingDay,stock,restockedWeeks,deliveries,settledSales};
 for(const p of value.purchases.slice(-2048)){
  if(!isRecord(p)||!validId(p.id)||seen.has(p.id)||!economyActors.includes(p.buyer as EconomyActor)||typeof p.at!=='string'||!Number.isFinite(Date.parse(p.at)))continue;
  const item=itemFor(p.item),receipt=economy.receipts.find(r=>r.id===p.id);
  const seller=item&&marketShopOwners[item.stall];
  if(!item||p.price!==item.price||!economy.processed.includes(p.id)||receipt&&(receipt.from!==p.buyer||receipt.to!=='market-till'&&receipt.to!==seller||receipt.amount!==item.price||receipt.at!==p.at)||value.version===1&&purchases.filter(r=>r.item===item.id).length>=item.stock)continue;
  seen.add(p.id);purchases.push({id:p.id,item:item.id,buyer:p.buyer as EconomyActor,price:item.price,at:p.at});
 }
 if(isRecord(value.shoppingDay))for(const id of economyActors){const day=value.shoppingDay[id];if(validDay(day))shoppingDay[id]=day;}
 if(value.version===1){for(const item of marketCatalog)stock[item.id]=Math.max(0,item.stock-purchases.filter(purchase=>purchase.item===item.id).length);}
 else if(isRecord(value.stock))for(const item of marketCatalog){const count=value.stock[item.id];if(typeof count==='number'&&Number.isInteger(count)&&count>=0&&count<=item.stock)stock[item.id]=count;}
 if(value.version===2&&isRecord(value.restockedWeeks))for(const stall of Object.keys(marketShopOwners) as MarketSellerStall[]){const week=value.restockedWeeks[stall];if(validDay(week))restockedWeeks[stall]=week;}
 if(value.version===2&&Array.isArray(value.deliveries))for(const delivery of value.deliveries.slice(-512)){
  if(!isRecord(delivery)||typeof delivery.id!=='string'||!delivery.id||delivery.id.length>240||deliveries.some(entry=>entry.id===delivery.id)||!['garden','local-supplier','maker'].includes(String(delivery.source))||typeof delivery.stall!=='string'||!marketStalls.some(stall=>stall.id===delivery.stall)||typeof delivery.item!=='string'||!itemFor(delivery.item)||itemFor(delivery.item)!.stall!==delivery.stall||!Number.isInteger(delivery.quantity)||Number(delivery.quantity)<1||Number(delivery.quantity)>100||typeof delivery.supplier!=='string'||!delivery.supplier||delivery.supplier.length>100||!validDay(delivery.week)||typeof delivery.at!=='string'||!Number.isFinite(Date.parse(delivery.at))||delivery.cost!==undefined&&(!Number.isSafeInteger(delivery.cost)||Number(delivery.cost)<0||Number(delivery.cost)>1_000_000)||delivery.paymentId!==undefined&&(typeof delivery.paymentId!=='string'||delivery.paymentId.length>240||!economy.processed.includes(delivery.paymentId))||typeof delivery.cost==='number'&&delivery.cost>0&&!delivery.paymentId)continue;
  if(delivery.source==='garden'&&delivery.stall!=='produce')continue;
  deliveries.push({id:delivery.id,stall:delivery.stall as MarketStall,item:delivery.item as MarketItem,quantity:Number(delivery.quantity),source:delivery.source as MarketDelivery['source'],supplier:delivery.supplier,week:delivery.week,at:delivery.at,...(typeof delivery.cost==='number'?{cost:delivery.cost}:{}),...(typeof delivery.paymentId==='string'?{paymentId:delivery.paymentId}:{})});
 }
 if(value.version===2&&Array.isArray(value.settledSales))for(const id of value.settledSales.slice(-4096))if(typeof id==='string'&&id.length>0&&id.length<=240&&!settledSales.includes(id))settledSales.push(id);
 return {version:2,purchases,shoppingDay,stock,restockedWeeks,deliveries,settledSales};
}
export const marketStock=(state:MarketState,item:MarketItem)=>Math.max(0,state.stock[item]??0);
export function atMarketStall(presence:MarketPresence,stall:MarketStall){
 const target=marketStalls.find(s=>s.id===stall)!.point,p=presence.point;
 return presence.active&&presence.area==='market'&&!presence.walking&&!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.hypot(p.x-target.x,p.y-target.y)<=6;
}
/** One synchronous patch saves the payment, stock deduction and bag together. */
export function purchaseMarketItem<T extends MarketRoom>(room:T,itemId:MarketItem,id:string,presence:MarketPresence,at=new Date().toISOString(),options:MarketPurchaseOptions={}):{room:T;error?:string}{
 const item=itemFor(itemId),wallet=roomEconomy(room),market=validateMarket(room.market,wallet);
 const buyer=options.buyer??'aishi';
 if(!item||!validId(id)||!Number.isFinite(Date.parse(at)))return {room,error:'This item could not be purchased.'};
 if(!atMarketStall(presence,item.stall))return {room,error:'Walk to this stall before buying.'};
 if(!marketOwnerPresent(item.stall,options.ownerPresence))return {room,error:'The stall owner is away right now.'};
 if(!marketBuyerHasGuardian(buyer,{...options.people,[buyer]:presence}))return {room,error:'A guardian needs to be with this young shopper at the market.'};
 if(market.purchases.some(p=>p.id===id))return {room};
 if(wallet.processed.includes(id))return {room,error:'That purchase has already been recorded.'};
 if(marketStock(market,item.id)===0)return {room,error:'This item is sold out.'};
 const economy=chargeActor(room,buyer,'market-till',item.price,id,`Lantern Market: ${item.name}`,at);
 if(!economy)return {room,error:'You do not have enough available coins.'};
 return {room:{...room,...economyPatch(room,economy),market:{...market,stock:{...market.stock,[item.id]:marketStock(market,item.id)-1},purchases:[...market.purchases,{id,item:item.id,buyer,price:item.price,at}].slice(-2048)}}};
}

const gardenProducts:Partial<Record<GardenCrop,MarketItem>>={strawberry:'seasonal-fruit',carrot:'pantry-basket',lavender:'small-bouquet'};
const supplierNames:Record<MarketStall,string>={produce:'Mallow’s local growers and bakery partners',paper:'fenn',ribbons:'rhea',shore:'corin'};
function settleSellerSales<T extends MarketRoom>(room:T,market:MarketState,seller:EconomyActor,sales:{id:string;amount:number;note:string}[],at:string){
 let next=room,wallet=roomEconomy(room),changed=false;const settled=new Set(market.settledSales);
 const sellerName=coastResidents[seller as keyof typeof coastResidents]?.name??seller;
 for(const sale of sales){
  if(settled.has(sale.id))continue;
  // Older purchase receipts may already have credited the seller directly.
  // Mark those paid so they cannot be paid a second time from the market till.
  if(wallet.receipts.some(receipt=>receipt.id===sale.id&&receipt.to===seller)){settled.add(sale.id);changed=true;continue;}
  const id=`market:settlement:${sale.id}`;
  if(wallet.processed.includes(id)){settled.add(sale.id);changed=true;continue;}
  if(wallet.balances['market-till']<sale.amount)break;
  const paid=postCoins(wallet,{id,from:'market-till',to:seller,amount:sale.amount,note:`Shop sales paid to ${sellerName}: ${sale.note}`,at});if(!paid)break;
  wallet=paid;next={...next,...economyPatch(next,wallet)};settled.add(sale.id);changed=true;
 }
 return {room:next,settledSales:changed?[...settled].slice(-4096):market.settledSales,changed};
}
/** Staffed shopkeepers settle sales and pay for weekly wholesale deliveries from available funds. */
export function restockMarket<T extends MarketRoom>(room:T,presence:Partial<Record<EconomyActor,MarketPresence>>,day:string,at:string):T{
 const week=marketWeekStart(day);if(!week||!Number.isFinite(Date.parse(at)))return room;
 let next=room,market=validateMarket(room.market,roomEconomy(room)),gardenLots=[...(room.garden?.stock??[])],gardenChanged=false,changed=false;
 const deliveries=[...market.deliveries],stock={...market.stock},restockedWeeks={...market.restockedWeeks};let settledSales=[...market.settledSales];
 for(const stall of marketStalls){
  const seller=marketShopOwners[stall.id],ownerPresent=marketOwnerPresent(stall.id,presence[seller]);if(!ownerPresent)continue;
  const unsettled=market.purchases.filter(purchase=>marketCatalog.find(item=>item.id===purchase.item)?.stall===stall.id&&!settledSales.includes(purchase.id)).map(purchase=>({id:purchase.id,amount:purchase.price,note:marketCatalog.find(item=>item.id===purchase.item)!.name}));
  if(unsettled.length){const payout=settleSellerSales(next,{...market,settledSales},seller,unsettled,at);next=payout.room;settledSales=payout.settledSales;changed=changed||payout.changed;}
  if((restockedWeeks[stall.id]??'')>=week)continue;
  const items=marketCatalog.filter(item=>item.stall===stall.id);
  for(const item of items){
   let missing=Math.max(0,item.stock-stock[item.id]);if(!missing)continue;
   if(stall.id==='produce'){
    const matching=gardenLots.filter(lot=>gardenProducts[lot.crop]===item.id).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
    for(const lot of matching){
     if(missing<=0)break;
     const produceSeller=marketShopOwners.produce,paymentId=`market:supply-${week.replace(/-/g,'')}-${lot.id.replace(/[^a-zA-Z0-9-]/g,'-').slice(-40)}`;
     if(!roomEconomy(next).processed.includes(paymentId)&&lot.grower!==produceSeller){
      const payment=chargeActor(next,produceSeller,lot.grower,MARKET_GARDEN_RESTOCK_PRICE,paymentId,`Garden harvest supplied to Mallow: ${item.name}`,at);if(!payment)continue;
      next={...next,...economyPatch(next,payment)};
     }
     gardenLots=gardenLots.filter(entry=>entry.id!==lot.id);gardenChanged=true;stock[item.id]++;missing--;
     const cost=lot.grower===produceSeller?0:MARKET_GARDEN_RESTOCK_PRICE;
     deliveries.push({id:`${paymentId}-delivery`,stall:'produce',item:item.id,quantity:1,source:'garden',supplier:lot.grower,week,at,cost,...(cost?{paymentId}:{})});changed=true;
    }
   }
  }
  const orders=items.map(item=>({item,quantity:Math.max(0,item.stock-stock[item.id])})).filter(order=>order.quantity>0);
  const orderTotal=orders.reduce((total,order)=>total+marketWholesalePrice(order.item.id)*order.quantity,0);
  if(orderTotal>0){
   const paymentId=`market:wholesale-${week.replace(/-/g,'')}-${stall.id}`;
   const paid=chargeActor(next,seller,'supplies',orderTotal,paymentId,`Wholesale restock: ${stall.id} stall`,at);
   if(!paid)continue;
   next={...next,...economyPatch(next,paid)};
   for(const order of orders){
    const cost=marketWholesalePrice(order.item.id)*order.quantity;
    stock[order.item.id]+=order.quantity;
    deliveries.push({id:`market-delivery-${stall.id}-${week.replace(/-/g,'')}-${order.item.id}`,stall:stall.id,item:order.item.id,quantity:order.quantity,source:stall.id==='produce'?'local-supplier':'maker',supplier:supplierNames[stall.id],week,at,cost,paymentId});
   }
   changed=true;
  }
  restockedWeeks[stall.id]=week;changed=true;
 }
 const clothingSeller=marketShopOwners.clothing;
 if(marketOwnerPresent('clothing',presence[clothingSeller])){
  const clothingSales=(room.wardrobe?.purchases??[]).filter(purchase=>!settledSales.includes(purchase.id)).map(purchase=>({id:purchase.id,amount:purchase.price,note:`Thread & Tide clothing for ${purchase.owner}`}));
  if(clothingSales.length){const payout=settleSellerSales(next,{...market,settledSales},clothingSeller,clothingSales,at);next=payout.room;settledSales=payout.settledSales;changed=changed||payout.changed;}
  if((restockedWeeks.clothing??'')<week){restockedWeeks.clothing=week;changed=true;}
 }
 if(!changed)return room;
 const updatedMarket:MarketState={...market,stock,restockedWeeks,deliveries:deliveries.slice(-512),settledSales};
 return {...next,market:updatedMarket,...(gardenChanged&&next.garden?{garden:{...next.garden,stock:gardenLots}}:{})};
}
