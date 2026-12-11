import {mkdir,writeFile,copyFile,stat} from "node:fs/promises";
import {join} from "node:path";
const files={
  "bengaluru": "3/33/Vidhan_Soudha_Bangalore_Front_view.JPG",
  "mumbai": "5/5c/Taj_Mahal_Palace_Hotel_facade.jpg",
  "mysuru": "e/e1/Mysore_Palace_lighted_in_the_night.jpg",
  "delhi": "4/45/India_Gate.jpg",
  "chennai": "d/dc/The_Kapaleeshwarar_Temple_in_Chennai.jpg",
  "hyderabad": "4/46/Charminar%2C_Hyderabad%2C_Telangana%2C_India.jpg",
  "pune": "3/3b/Shaniwar_Wada_Main_Gate_01.jpg",
  "kolkata": "7/7a/Victoria_Memorial%2C_Monument%2C_Kolkata%2C_India.jpg",
  "ahmedabad": "3/31/Sidi_Saiyyed_Mosque%2C_Ahmedabad.jpg",
  "goa": "7/77/Basilica_of_Bom_Jesus%2C_Goa.JPG",
  "mangaluru": "9/9c/Kudroli_Gokarnanatha.jpg",
  "kochi": "0/0f/Chinese_fishing_nets_at_Fort_Kochi.jpg",
  "taj-panorama": "7/73/Taj_Mahal_panoramic_view.jpg"
};
const dir="dist/cities";await mkdir(dir,{recursive:true});
async function upgrade([name,path]){
 const original=path.split("/").at(-1),url="https://thumb.wikimedia.org/wikipedia/commons/thumb/"+path+"/1280px-"+original;
 const target=join(dir,name+"-hd.jpg");
 try{const res=await fetch(url,{headers:{"User-Agent":"AfterHours/1.0 (event booking student project; https://github.com/YashasHK-06/Event-Booking)"},signal:AbortSignal.timeout(12000)});
 if(!res.ok||!res.headers.get("content-type")?.startsWith("image/jpeg"))throw Error("HTTP "+res.status);
 const bytes=Buffer.from(await res.arrayBuffer());if(bytes.length>2500000||bytes.length<10000||bytes[0]!==255||bytes[1]!==216)throw Error("invalid JPEG");
 await writeFile(target,bytes);console.log("[city-photo] HD "+name+" "+Math.round(bytes.length/1024)+" KB");
 return true;
 }catch(e){await copyFile(join(dir,name+".jpg"),target);console.warn("[city-photo] fallback "+name+": "+e.message);return false}
}
const queue=Object.entries(files);let done=0;await Promise.all(Array.from({length:4},async()=>{while(queue.length){const task=queue.shift();if(await upgrade(task))done++}}));console.log("[city-photo] HD photos "+done+"/"+Object.keys(files).length);
