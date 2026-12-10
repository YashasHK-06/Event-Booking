import {useEffect,useRef,useState} from "react";
import {Music2,Trophy,Drama,Film,Mic2,CalendarDays} from "lucide-react";
import type {ApiEvent} from "./lib/api/contract";
import {findEventPhoto,type EventPhoto} from "./lib/event-images";
import {randomQuote} from "./lib/quotes";
function symbol(category:string){return ["Cricket","Sports","Football","Hockey","Marathons","Racing","Go-karting"].includes(category)?Trophy:category==="Theatre"?Drama:category==="Movies"?Film:category==="Comedy"?Mic2:category==="Music"?Music2:CalendarDays}
export function EventArtwork({event,detail=false}:{event:ApiEvent;detail?:boolean}){
 const ref=useRef<HTMLDivElement>(null),[photo,setPhoto]=useState<EventPhoto|null>(null),[bad,setBad]=useState(false);const identity=[event.id,event.title,event.category,event.city,event.startsAt,event.imageUrl].join("|");
 useEffect(()=>{setBad(false);setPhoto(null);let live=true;let observer:IntersectionObserver|undefined;const run=()=>{if(event.imageUrl)return;void findEventPhoto(event).then(p=>{if(live)setPhoto(p)})};if(detail||!("IntersectionObserver" in window))run();else if(ref.current){observer=new IntersectionObserver(items=>{if(items.some(i=>i.isIntersecting)){observer?.disconnect();run()}},{rootMargin:"220px"});observer.observe(ref.current)}return()=>{live=false;observer?.disconnect()}},[identity,detail]);
 const Icon=symbol(event.category);const url=event.imageUrl||photo?.url;
 return <div ref={ref} className={"photo event-artwork"+(detail?" detail-artwork":"")}>{url&&!bad?<img src={url} alt={photo?"Representative "+event.category.toLowerCase()+" photograph":event.title} loading={detail?"eager":"lazy"} decoding="async" onError={()=>{if(event.imageUrl&&!photo){void findEventPhoto(event).then(p=>{if(p){setPhoto(p);setBad(false)}else setBad(true)})}setBad(true)}}/>:<div className="artwork-fallback" aria-hidden="true"><Icon size={detail?100:48}/><span>{event.category}</span></div>}{photo&&!bad&&<div className="event-art-credit"><span>Representative photo · </span><a href={photo.source} target="_blank" rel="noreferrer">{photo.author}</a> · {photo.licenseUrl?<a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a>:photo.license}</div>}</div>
}
export function EventQuote({event}:{event:ApiEvent}){const [q]=useState(()=>randomQuote(event.category));return <figure className="event-quote"><span className="eyebrow">A MOMENT OF INSPIRATION</span><blockquote>“{q.text}”</blockquote><figcaption>— {q.source?<a href={q.source} target="_blank" rel="noreferrer">{q.author}</a>:q.author}</figcaption></figure>}
