import type {ApiBooking} from "./api/contract";
import {date} from "./client";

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
 const lines=[
 ...wrap(event?.title||"Event"),
 "Booking reference: "+booking.ticketRef,
 "Status: "+booking.status.toUpperCase(),
 ...(event?[...wrap("Venue: "+(event.venueName||event.city)),...wrap("Date: "+date(event.startsAt))]:[]),
 "Quantity: "+booking.quantity,
 ...(booking.payableMinor!==undefined?[
 "Ticket subtotal: INR "+((booking.subtotalMinor??booking.totalMinor)/100).toFixed(2),
 "Platform fee: INR "+((booking.platformFeeMinor??0)/100).toFixed(2),
 "Illustrative tax: INR "+((booking.taxMinor??0)/100).toFixed(2),
 "Total payable: INR "+(booking.payableMinor/100).toFixed(2)
 ]:["Total: INR "+(booking.totalMinor/100).toFixed(2)]),
 ...wrap("Seats: "+(booking.seatIds?.join(", ")||"General admission")),
 ...(simulated||event?.isDemo?["Sample reservation - not valid for admission","No payment collected"]:["Reservation record - no payment collected"]),
 ];
 const chunks:string[][]=[];for(let i=0;i<lines.length;i+=25)chunks.push(lines.slice(i,i+25));
 const objects:string[]=["<< /Type /Catalog /Pages 2 0 R >>","", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
 const kids:number[]=[];
 for(const chunk of chunks){
  const page=objects.length+1,stream=page+1;kids.push(page);
  const content="0.43 0.06 0.12 rg 0 728 595 114 re f\n1 1 1 rg BT /F1 32 Tf 42 777 Td (AfterHours) Tj ET\nBT /F1 12 Tf 42 752 Td (EVENT RESERVATION) Tj ET\n0.1 0.1 0.1 rg\n"+chunk.map((line,i)=>"BT /F1 "+(i===0?16:12)+" Tf 42 "+(686-i*23)+" Td ("+literal(line)+") Tj ET").join("\n")+"\n";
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
