import type {RoomState} from '../core/companionRoom';
import {validateSmallNews} from '../core/smallNews';
import {townCharacterName} from '../core/townCharacters';
export default function SmallNewsFeed({room}:{room:RoomState}){const news=validateSmallNews(room.smallNews).filter(r=>r.sharedAt&&r.lines).slice(-12).reverse();if(!news.length)return null;return <section aria-label="Small news"><h3>Small news among friends</h3>{news.map(r=><article key={r.id}><strong>{townCharacterName(r.source.owner)} → {townCharacterName(r.friend)}</strong><p><small>{r.channel==='phone'?'Phone exchange':'Nearby conversation'} · {new Date(r.sharedAt!).toLocaleString()}</small></p><p>{r.lines![0]}</p><p>{townCharacterName(r.friend)}: {r.lines![1]}</p></article>)}</section>;}
