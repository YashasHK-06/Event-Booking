import {useState} from "react";
import {Music2,Trophy,Drama,Film,Mic2,CalendarDays} from "lucide-react";
import type {ApiEvent} from "./lib/api/contract";
import {artworkPool,artworkVariant} from "./lib/domain/artwork-pool.mjs";
import {randomQuote} from "./lib/quotes";
const picks=new Map<string,number>();
function variation(id:string,pool:string){if(!picks.has(id))picks.set(id,artworkVariant(pool));return picks.get(id)!}
function symbol(category:string){return ["Cricket","Sports","Football","Hockey","Marathons","Racing","Go-karting"].includes(category)?Trophy:category==="Theatre"?Drama:category==="Movies"?Film:category==="Comedy"?Mic2:category==="Music"?Music2:CalendarDays}
export function EventArtwork({event,detail=false}:{event:ApiEvent;detail?:boolean}){
 const pool=artworkPool(event);const provider=!event.isDemo&&event.imageUrl?.startsWith("/api/media/")?event.imageUrl:null;
 const url=provider||(pool?"/events/"+pool+"-"+variation(event.id+"|"+pool,pool)+".jpg":null);
 const [failed,setFailed]=useState<string|null>(null);const Icon=symbol(event.category);
 return <div className={"photo event-artwork"+(detail?" detail-artwork":"")}>{url&&failed!==url?<img key={url} src={url} alt={provider?event.title:"Representative "+event.category.toLowerCase()+" photograph"} loading={detail?"eager":"lazy"} decoding="async" onError={()=>setFailed(url)}/>:<div className="artwork-fallback" aria-hidden="true"><Icon size={detail?100:48}/><span>{event.category}</span></div>}</div>
}
export function EventQuote({event}:{event:ApiEvent}){const [q]=useState(()=>randomQuote(event.category));return <figure className="event-quote"><span className="eyebrow">A MOMENT OF INSPIRATION</span><blockquote>“{q.text}”</blockquote><figcaption>— {q.source?<a href={q.source} target="_blank" rel="noreferrer">{q.author}</a>:q.author}</figcaption></figure>}
