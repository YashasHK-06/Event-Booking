import {useEffect,useMemo,useState} from "react";
import {ShieldCheck,ShieldAlert,LoaderCircle} from "lucide-react";
import type {ApiBooking} from "./lib/api/contract";
import {request} from "./lib/client";
import {ticketQr,ticketVerifyUrl} from "./lib/ticket-qr";

export function TicketQR({booking}:{booking:ApiBooking}){
 const url=ticketVerifyUrl(booking);
 const qr=useMemo(()=>url?ticketQr(url):null,[url]);
 if(!qr||!url)return null;
 return <a className="ticket-qr" href={url} aria-label="Verify ticket"><svg viewBox={`0 0 ${qr.size+8} ${qr.size+8}`} role="img" aria-label="Ticket verification QR code" shapeRendering="crispEdges"><rect width={qr.size+8} height={qr.size+8} fill="white"/><g fill="#111">{qr.runs.map(r=><rect key={r.y+":"+r.x} x={r.x+4} y={r.y+4} width={r.width} height="1"/>)}</g></svg><span>Scan to verify</span></a>
}
type Verification={status:"confirmed"|"cancelled";testOnly:true;ticketRef:string;eventTitle:string;quantity:number};
export function TicketVerification({path}:{path:string}){
 const [result,setResult]=useState<Verification|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(true);
 useEffect(()=>{let active=true;setBusy(true);setResult(null);setError("");const parts=path.split("/");
 if(parts.length!==2||!/^[A-Z0-9-]{12}$/.test(parts[0])||!/^[a-f0-9]{64}$/.test(parts[1])){setError("Invalid ticket verification code.");setBusy(false);return}
 request<Verification>("/api/tickets/verify/"+parts.join("/")).then(r=>{if(active)setResult(r)}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Verification unavailable")}).finally(()=>{if(active)setBusy(false)});return()=>{active=false}},[path]);
 return <main className="page verification-page"><section className="panel verification-card"><p className="eyebrow">AfterHours / Ticket verification</p>{busy?<><LoaderCircle className="verification-icon"/><h1>Checking ticket…</h1></>:result?<><div className={result.status==="confirmed"?"verification-valid":"verification-invalid"}>{result.status==="confirmed"?<ShieldCheck size={44}/>:<ShieldAlert size={44}/>}<h1>{result.status==="confirmed"?"Booking verified":"Booking cancelled"}</h1></div><h2>{result.eventTitle}</h2><p>Reference: {result.ticketRef}</p><p>{result.quantity} ticket(s)</p><p className="muted">{result.status==="confirmed"?"This booking matches an authenticated test-payment record.":"This booking has been cancelled and cannot be used."}</p></>:<><ShieldAlert size={44}/><h1>Unable to verify</h1><p>{error}</p></>}<small className="muted">Test ticket · Not valid for admission</small><a className="button secondary" href="#explore">Explore events</a></section></main>
}
