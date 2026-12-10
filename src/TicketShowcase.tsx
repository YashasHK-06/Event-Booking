import {useEffect,useRef} from "react";
import {ArrowUpRight} from "lucide-react";
function PrintedTicket({sport=false}:{sport?:boolean}){
 return <div className={"print-ticket "+(sport?"print-sport":"print-music")} aria-hidden="true">
 <div className="print-main"><span className="print-brand">AfterHours</span><svg className="print-art" viewBox="0 0 240 130" preserveAspectRatio="none"><path d="M-30 130Q50 -45 130 75T260 5M-25 146Q55 -30 137 90T260 20M-20 162Q60 -15 144 105T260 35" fill="none" stroke="currentColor" strokeWidth="11" opacity=".22"/><circle cx="200" cy="22" r="25" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg><strong>{sport?<>GAME<br/>DAY</>:<>LIVE<br/>SESSIONS</>}</strong><span className="print-note">LIVE EXPERIENCES / ADMISSION DESIGN</span></div>
 <div className="print-stub"><span>{sport?"ACCESS PASS":"GENERAL ADMISSION"}</span><div className="print-barcode"/><small>SPECIMEN</small></div>
 </div>
}
export function TicketShowcase({onExplore}:{onExplore:()=>void}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{const el=ref.current;if(!el||!("IntersectionObserver" in window)||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){el.classList.add("tickets-enter");observer.disconnect()}},{threshold:.15});observer.observe(el);return()=>observer.disconnect()},[]);
 return <section className="immersive ticket-showcase"><div><p className="eyebrow">YOUR NEXT EXPERIENCE / 01</p><h2>YOUR TICKET.<br/>YOUR EXPERIENCE.</h2><p>From electrifying concerts to unforgettable sporting moments. Discover experiences worth stepping out for.</p><button className="button light" onClick={onExplore}>Explore events <ArrowUpRight size={18}/></button></div><div ref={ref} className="ticket-composition" aria-label="Decorative printed music and sports admission tickets"><svg className="ticket-lines" viewBox="0 0 500 330" preserveAspectRatio="none" aria-hidden="true"><path d="M-20 270C180 0 370 410 520 75M-20 290C180 20 370 430 520 95M-20 310C180 40 370 450 520 115" fill="none" stroke="currentColor" strokeWidth=".6" opacity=".2"/><path d="M0 0H110Q28 80 0 180Z M500 330H390Q470 250 500 150Z" fill="#781321" opacity=".22"/></svg><PrintedTicket/><PrintedTicket sport/></div></section>
}
