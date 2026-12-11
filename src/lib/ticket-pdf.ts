import type {ApiBooking} from "./api/contract";
import {date} from "./client";
import {ticketQr,ticketVerifyUrl} from "./ticket-qr";

const ascii=(value:string)=>value.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^\x20-\x7e]/g,"?");
const literal=(value:string)=>ascii(value).replace(/[\\()]/g,"\\$&");
function wrap(value:string,width=75):string[]{
 const lines:string[]=[];let line="";
 for(const word of ascii(value).split(/\s+/)){
  if(line&&line.length+word.length+1>width){lines.push(line);line=""}
  let rest=word;while(rest.length>width){lines.push(rest.slice(0,width));rest=rest.slice(width)}
  if(rest)line+=(line?" ":"")+rest;
 }
 if(line)lines.push(line);return lines;
}
export function ticketPdf(booking:ApiBooking,simulated:boolean):string{
 const event=booking.event;
 const url=ticketVerifyUrl(booking);const qr=url?ticketQr(url):null;
 const lines=[
 ...wrap(event?.title||"Event",42),
 "Booking reference: "+booking.ticketRef,
 "Status: "+booking.status.toUpperCase(),
 ...(event?[...wrap("Venue: "+(event.venueName||event.city),42),...wrap("Date: "+date(event.startsAt),42)]:[]),
 "Quantity: "+booking.quantity,
 "Amount paid (test): INR "+((booking.payableMinor??booking.totalMinor)/100).toFixed(2),
 ...wrap("Seats: "+(booking.seatIds?.join(", ")||"General admission"),42),
 "Test ticket - not valid for admission",
 ];
 const chunks:string[][]=[];for(let i=0;i<lines.length;i+=11)chunks.push(lines.slice(i,i+11));
 const objects:string[]=["<< /Type /Catalog /Pages 2 0 R >>","", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
 const kids:number[]=[];
 for(const chunk of chunks){
  const page=objects.length+1,stream=page+1;kids.push(page);
  const scale=qr?Math.floor(150/(qr.size+8)):1;
  const qrSide=qr?(qr.size+8)*scale:0;
  const qrX=433,qrY=490;
  const qrArt=qr?"1 1 1 rg "+qrX+" "+qrY+" "+qrSide+" "+qrSide+" re f\n0 0 0 rg\n"+qr.runs.map(r=>(qrX+(r.x+4)*scale)+" "+(qrY+(qr.size+3-r.y)*scale)+" "+(r.width*scale)+" "+scale+" re f").join("\n")+"\nBT /F1 10 Tf "+qrX+" "+(qrY-18)+" Td (Scan to verify) Tj ET\n":"";
  const content="0.10 0.10 0.10 rg 0 728 595 114 re f\n0.52 0.08 0.16 rg 0 724 595 4 re f\n1 1 1 rg BT /F1 32 Tf 42 777 Td (AfterHours) Tj ET\nBT /F1 12 Tf 42 752 Td (EVENT TICKET / TEST RESERVATION) Tj ET\n0.95 0.94 0.92 rg 24 445 547 252 re f\n0.7 0.68 0.66 RG [4 4] 0 d 411 452 m 411 690 l S [] 0 d\n0.1 0.1 0.1 rg\n"+chunk.map((line,i)=>"BT /F1 "+(i===0?17:11)+" Tf 42 "+(669-i*20)+" Td ("+literal(line)+") Tj ET").join("\n")+"\n"+qrArt;
  objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents "+stream+" 0 R >>","<< /Length "+content.length+" >>\nstream\n"+content+"endstream");
 }
 objects[1]="<< /Type /Pages /Count "+kids.length+" /Kids ["+kids.map(id=>id+" 0 R").join(" ")+"] >>";
 let pdf="%PDF-1.4\n";const offsets=[0];
 objects.forEach((object,index)=>{offsets.push(pdf.length);pdf+=(index+1)+" 0 obj\n"+object+"\nendobj\n"});
 const xref=pdf.length;pdf+="xref\n0 "+offsets.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";
 return pdf;
}
export function downloadTicket(booking:ApiBooking,simulated:boolean){
 const url=URL.createObjectURL(new Blob([ticketPdf(booking,simulated)],{type:"application/pdf"}));
 const a=document.createElement("a");a.href=url;a.download="AfterHours-"+booking.ticketRef.replace(/[^A-Za-z0-9_-]/g,"")+".pdf";
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
