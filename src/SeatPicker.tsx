import {useMemo,useState,useEffect,useRef} from "react";
import {X,Plus,Minus} from "lucide-react";
import {seatIds,sections} from "./lib/domain/seat-plan.mjs";
import {SEATS_PER_ROW,rowLabel,seatPosition,seatLevel} from "./lib/domain/discovery-layout.mjs";
const names=["North","North East","East","South East","South","South West","West","Pavilion"];
const currency=(minor:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2,minimumFractionDigits:0}).format(minor/100);
export function SeatPicker({capacity,section,occupied,held=[],retired=[],selected,onChange,preview,priceMinor=0,busy=false}:{capacity:number;section:number;occupied:string[];held?:string[];retired?:string[];selected:string[];onChange:(s:string[])=>void;preview:boolean;priceMinor?:number;busy?:boolean}){
 const [page,setPage]=useState(0),[focus,setFocus]=useState<string|null>(null),[active,setActive]=useState<string|null>(null),[zoom,setZoom]=useState(1);
 const panel=useRef<HTMLDivElement>(null);
 useEffect(()=>{setPage(0);setFocus(null);setActive(null)},[section]);
 const ids=useMemo(()=>seatIds(capacity).filter(id=>id.startsWith(sections[section]+"-")),[capacity,section]);
 const removed=new Set(retired),blocked=new Set(occupied),waiting=new Set(held),chosen=new Set(selected);
 const totalRows=Math.ceil(ids.length/SEATS_PER_ROW),pageSize=18,pages=Math.max(1,Math.ceil(totalRows/pageSize)),currentPage=Math.min(page,pages-1),first=currentPage*pageSize,last=Math.min(totalRows,first+pageSize);
 const rows=Array.from({length:last-first},(_,i)=>first+i);
 const status=(id:string)=>blocked.has(id)?"Booked":waiting.has(id)?"Held":chosen.has(id)?"Selected":"Available";
 const describe=(id:string)=>{const p=seatPosition(id);return seatLevel(p.row,totalRows)+" · Row "+rowLabel(p.row)+" · Seat "+String(p.seat).padStart(2,"0")};
 const selectedHere=selected.filter(id=>id.startsWith(sections[section]+"-"));
 function changePage(p:number){setPage(p);setActive(null);setFocus(null)}
 function openSeat(id:string){setFocus(id);setActive(id)}
 function toggleSeat(id:string){const s=status(id);if(busy||s==="Booked"||s==="Held")return;onChange(chosen.has(id)?selected.filter(v=>v!==id):[...selected,id])}
 const display=active||focus;
 return <div className="seat-picker tiered-picker arena-picker"><div className="section-top"><div><p className="eyebrow">SECTION {sections[section]} / STADIUM SEATING</p><h3>{names[section]} stand</h3></div><span>{ids.filter(id=>!blocked.has(id)&&!waiting.has(id)&&!removed.has(id)).length} available</span></div>
 <div className="arena-toolbar"><div><strong>Choose your exact seat</strong><p>Row A is nearest the pitch; the back rows are higher. Select a chair to inspect it, then add it to your booking. Empty spaces are not bookable.</p></div><div className="arena-zoom" aria-label="Seat map zoom"><button aria-label="Zoom out" disabled={zoom<=.85} onClick={()=>setZoom(v=>Math.max(.85,v-.15))}><Minus size={15}/></button><span>{Math.round(zoom*100)}%</span><button aria-label="Zoom in" disabled={zoom>=1.6} onClick={()=>setZoom(v=>Math.min(1.6,v+.15))}><Plus size={15}/></button></div></div>
 <div className="pitch-direction"><span>↑ CRICKET PITCH ↑</span><small>Front / lowest seating · Row A</small></div>
 <div className="seat-key arena-key"><span><i className="key-available"/>Available</span><span><i className="key-selected"/>Selected</span><span><i className="key-held"/>Held</span><span><i className="key-booked"/>Booked</span></div>
 <div className="arena-shell" ref={panel} onKeyDown={e=>{if(e.key==="Escape")setActive(null)}}><div className="arena-scroll" aria-label="Stadium seats, scroll horizontally to explore"><div className="arena-deck" style={{width:Math.round(100*zoom)+"%",minWidth:Math.round(455*zoom)}}>
 <div className="arena-row arena-numbers"><span>ROW</span>{[0,1,2,3,4,5,6,7,8,9].map(col=><span key={col} style={{gridColumn:col+2+(col>=3?1:0)+(col>=7?1:0)}}>{String(col+1).padStart(2,"0")}</span>)}</div>
 {rows.map(row=><div key={row} className="arena-row-block">{(row===first||seatLevel(row,totalRows)!==seatLevel(row-1,totalRows))&&<div className="arena-tier">{seatLevel(row,totalRows)} level <span>{row===0?"Closest to pitch":seatLevel(row,totalRows)==="Upper"?"Highest seating":"Elevated view"}</span></div>}
 <div className="arena-row"><span className="arena-row-name">{rowLabel(row)}</span><span className="arena-aisle aisle-one" aria-hidden="true"/><span className="arena-aisle aisle-two" aria-hidden="true"/>
 {Array.from({length:SEATS_PER_ROW},(_,col)=>{const id=ids[row*SEATS_PER_ROW+col],gridColumn=col+2+(col>=3?1:0)+(col>=7?1:0);if(!id||removed.has(id))return <span key={col} className="arena-empty" style={{gridColumn}} aria-hidden="true"/>;const s=status(id);return <button key={id} type="button" style={{gridColumn}} className={"arena-chair "+s.toLowerCase()+(active===id?" inspected":"")} aria-label={names[section]+", "+describe(id)+", "+s} aria-pressed={s==="Selected"} title={describe(id)+" · "+s} onPointerEnter={()=>{if(!active)setFocus(id)}} onFocus={()=>{if(!active)setFocus(id)}} onClick={()=>openSeat(id)}><span className="chair-back"/><span className="chair-base"/><span className="chair-arms"/><span className="chair-number">{s==="Booked"?"×":s==="Held"?"H":String(col+1).padStart(2,"0")}</span></button>})}</div></div>)}
 </div></div>
 {active&&<div className="arena-popover" role="group" aria-label="Selected seat details"><button className="arena-close" aria-label="Close seat details" onClick={()=>setActive(null)}><X size={16}/></button><div className="arena-popover-label"><strong>{names[section]} stand</strong><span> · Row {rowLabel(seatPosition(active).row)} · Seat {String(seatPosition(active).seat).padStart(2,"0")}</span></div><p>{seatLevel(seatPosition(active).row,totalRows)} level · {status(active)}</p><div className="arena-popover-bottom"><strong>{currency(priceMinor)}</strong><button className="button primary small" disabled={busy||status(active)==="Booked"||status(active)==="Held"} onClick={()=>toggleSeat(active)}>{busy?"Updating…":status(active)==="Booked"?"Taken":status(active)==="Held"?"Held":status(active)==="Selected"?"Remove seat":"Add to cart"}</button></div></div>}
 </div>
 <div className="seat-back">{last===totalRows?"↓ Back / highest seating ↓":"↓ Higher rows continue on the next page ↓"}</div>
 {pages>1&&<div className="seat-pages"><button className="button secondary small" disabled={!currentPage} onClick={()=>changePage(currentPage-1)}>Previous rows</button><span>Rows {rowLabel(first)}–{rowLabel(last-1)} · {currentPage+1}/{pages}</span><button className="button secondary small" disabled={currentPage+1>=pages} onClick={()=>changePage(currentPage+1)}>Next rows</button></div>}
 {!ids.length&&<p>No seats in this section.</p>}
 <div className="seat-inspection" aria-live="polite">{display?<><strong>{describe(display)}</strong><span>{status(display)} · {currency(priceMinor)}</span></>:<span>Choose any chair to see its price, row, level and availability.</span>}</div>
 <p className="muted">{selected.length} selected across all stands</p>{selectedHere.length>0&&<div className="chosen-positions">{selectedHere.map(id=><span key={id}>{describe(id)}</span>)}</div>}
 {preview&&<p className="muted">Sample seat inventory. Reservations are saved in this browser, not at the venue.</p>}</div>
}
