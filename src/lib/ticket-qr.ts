import QRCode from "qrcode";
import type {ApiBooking} from "./api/contract";

export function ticketVerifyUrl(booking:ApiBooking,origin=window.location.origin):string|null{
 if(!booking.verificationCode||booking.paymentStatus!=="simulated_paid"||booking.status!=="confirmed")return null;
 return origin+"/#verify/"+encodeURIComponent(booking.ticketRef)+"/"+encodeURIComponent(booking.verificationCode);
}
export function ticketQr(url:string){
 const qr=QRCode.create(url,{errorCorrectionLevel:"M"});
 const size=qr.modules.size;
 const runs:{x:number;y:number;width:number}[]=[];
 for(let y=0;y<size;y++){
  for(let x=0;x<size;){
   if(!qr.modules.get(y,x)){x++;continue}
   const start=x;while(x<size&&qr.modules.get(y,x))x++;
   runs.push({x:start,y,width:x-start});
  }
 }
 return {size,runs};
}
