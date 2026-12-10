import {useMemo,useState,useEffect} from "react";
import {seatIds,sections} from "./lib/domain/seat-plan.mjs";
import {SEATS_PER_ROW,rowLabel,seatPosition,seatLevel} from "./lib/domain/discovery-layout.mjs";
const names=["North","North East","East","South East","South","South West","West","Pavilion"];
export function SeatPicker({capacity,section,occupied,held=[],selected,onChange,preview}:{capacity:number;section:number;occupied:string[];held?:string[];selected:string[];onChange:(s:string[])=>void;preview:boolean}){
 const [page,setPage]=useState(0),[focus,setFocus]=useState<string|null>(null);
 useEffect(()=>{setPage(0);setFocus(null)},[section]);
 const ids=useMemo(()=>seatIds(capacity).filter(id=>id.startsWith(sections[section]+"-")),[capacity,section]);
 const blocked=new Set(occupied),waiting=new Set(held),chosen=new Set(selected);
 const totalRows=Math.ceil(ids.length/SEATS_PER_ROW),pageSize=12,pages=Math.max(1,Math.ceil(totalRows/pageSize)),currentPage=Math.min(page,pages-1),first=currentPage*pageSize,last=Math.min(totalRows,first+pageSize);
 const rows=Array.from({length:last-first},(_,i)=>first+i);
 const status=(id:string)=>blocked.has(id)?"Booked":waiting.has(id)?"Held":chosen.has(id)?"Selected":"Available";
 const describe=(id:string)=>{const p=seatPosition(id);return seatLevel(p.row,totalRows)+" · Row "+rowLabel(p.row)+" · Seat "+String(p.seat).padStart(2,"0")};
 const selectedHere=selected.filter(id=>id.startsWith(sections[section]+"-"));
 return <div className="seat-picker tiered-picker"><div className="section-top"><div><p className="eyebrow">SECTION {sections[section]} / STADIUM SEATING</p><h3>{names[section]} stand</h3></div><span>{ids.filter(id=>!blocked.has(id)&&!waiting.has(id)).length} available</span></div>
 <div className="orientation-guide"><svg viewBox="0 0 260 88" role="img" aria-label="Side profile of seating rising from the pitch to the upper rows"><path d="M4 72H65L65 57H125V42H185V24H250" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M4 72H55" stroke="#4d9a67" strokeWidth="7"/><g fill="currentColor" fontSize="10"><text x="5" y="61">PITCH</text><text x="70" y="49">LOWER</text><text x="128" y="34">MIDDLE</text><text x="188" y="16">UPPER</text></g></svg><p><strong>Know your view</strong><br/>Row A is nearest the pitch. Each row behind it is higher and farther away. This is a schematic seating arrangement.</p></div>
 <div className="pitch-direction"><span>↑ CRICKET PITCH ↑</span><small>Front / lowest seating</small></div>
 <div className="seat-key"><span><i className="key-available"/>Available</span><span><i className="key-selected"/>Selected</span><span><i className="key-held"/>Held</span><span><i className="key-booked"/>Booked</span></div>
 <div className="seat-matrix-scroll" aria-label="Seat map, front rows first"><div className="seat-matrix"><div className="seat-row seat-column-labels"><span>ROW</span>{Array.from({length:SEATS_PER_ROW},(_,i)=><span key={i}>{String(i+1).padStart(2,"0")}</span>)}</div>{rows.map(row=><div key={row} className="seat-row-group">{(row===first||seatLevel(row,totalRows)!==seatLevel(row-1,totalRows))&&<div className="tier-label">{seatLevel(row,totalRows)} level <span>{row===0?"Closest to pitch":row===totalRows-1?"Highest row":"Elevated view"}</span></div>}<div className="seat-row"><strong className="row-name">{rowLabel(row)}</strong>{Array.from({length:SEATS_PER_ROW},(_,col)=>{const id=ids[row*SEATS_PER_ROW+col];if(!id)return <span key={col} className="seat-empty"/>;const s=status(id);return <button key={id} className={"seat "+(s==="Booked"?"taken":s==="Held"?"held":s==="Selected"?"chosen":"")} disabled={s==="Booked"||s==="Held"} aria-pressed={s==="Selected"} aria-label={names[section]+", "+describe(id)+", "+s} title={describe(id)+" · "+s} onPointerEnter={()=>setFocus(id)} onFocus={()=>setFocus(id)} onClick={()=>{setFocus(id);onChange(chosen.has(id)?selected.filter(v=>v!==id):[...selected,id])}}>{s==="Booked"?"×":s==="Held"?"H":String(col+1).padStart(2,"0")}</button>})}</div></div>)}</div></div>
 <div className="seat-back">{last===totalRows?"↓ Back / highest seating ↓":"↓ Higher rows continue on the next page ↓"}</div>
 {pages>1&&<div className="seat-pages"><button className="button secondary small" disabled={!currentPage} onClick={()=>setPage(p=>p-1)}>Previous rows</button><span>Rows {rowLabel(first)}–{rowLabel(last-1)} · {currentPage+1}/{pages}</span><button className="button secondary small" disabled={currentPage+1>=pages} onClick={()=>setPage(p=>p+1)}>Next rows</button></div>}
 {!ids.length&&<p>No seats in this section.</p>}
 <div className="seat-inspection" aria-live="polite">{focus?<><strong>{describe(focus)}</strong><span>{status(focus)} · {focus}</span></>:<span>Hover, focus or select a seat to see its row and level.</span>}</div>
 <p className="muted">{selected.length} selected across all stands</p>{selectedHere.length>0&&<div className="chosen-positions">{selectedHere.map(id=><span key={id}>{describe(id)}</span>)}</div>}
 {preview&&<p className="muted">Sample seat inventory. Reservations are saved in this browser, not at the venue.</p>}</div>
}
