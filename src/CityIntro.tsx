import {useEffect,useState} from "react";
import {ArrowUpRight} from "lucide-react";
const landmarks:Record<string,{name:string;file?:string;author?:string;license?:string;video?:string;line:string}>={
"Bengaluru":{name:"Vidhana Soudha",file:"Vidhan Soudha Bangalore Front view.JPG",author:"Rameshng",license:"CC BY-SA 3.0",line:"Where heritage meets the rhythm of a new India."},
"Mumbai":{name:"The Taj Mahal Palace",file:"Taj Mahal Palace Hotel facade.jpg",author:"DesiBoy101",license:"CC BY 4.0",line:"A city of cinema, sea air and unforgettable nights."},
"Mysuru":{name:"Mysore Palace",file:"Mysore Palace lighted in the night.jpg",author:"Sadafaasiyapandya",license:"CC BY-SA 3.0",line:"Royal architecture, classical arts and timeless celebrations."},
"Delhi":{name:"India Gate",file:"India Gate.jpg",author:"MichaelJanich",license:"CC BY-SA 3.0",line:"Centuries of culture, contemporary performances."},
"Chennai":{name:"Kapaleeshwarar Temple",file:"The Kapaleeshwarar Temple in Chennai.jpg",author:"Dassap",license:"CC BY-SA 4.0",line:"Carnatic music, cinema and classical dance."},
"Hyderabad":{name:"Charminar",file:"Charminar, Hyderabad, Telangana, India.jpg",author:"Craftofolio.media",license:"CC BY-SA 4.0",line:"Heritage, food and live performances."},
"Pune":{name:"Shaniwar Wada",file:"Shaniwar Wada Main Gate 01.jpg",author:"Wikimedia Commons (see file page)",license:"CC0 1.0",line:"Theatre, music and a thriving festival scene."},
"Kolkata":{name:"Victoria Memorial",file:"Victoria Memorial, Monument, Kolkata, India.jpg",author:"Vyacheslav Argenberg",license:"CC BY 4.0",line:"Art, literature and the pulse of theatre."},
"Ahmedabad":{name:"Sidi Saiyyed Mosque",file:"Sidi Saiyyed Mosque, Ahmedabad.jpg",author:"Bernard Gagnon",license:"CC BY-SA 3.0",line:"Architecture, crafts and festive nights."},
"Goa":{name:"Basilica of Bom Jesus",file:"Basilica of Bom Jesus, Goa.JPG",author:"Kaustav.piku",license:"CC BY-SA 3.0",line:"Music, beach culture and open-air experiences."},
"Mangaluru":{name:"Kudroli Gokarnanatha Temple",file:"Kudroli Gokarnanatha.jpg",author:"MilindRuparel89",license:"CC BY-SA 4.0",line:"Yakshagana, local traditions and coastal culture."},
"Kochi":{name:"Fort Kochi fishing nets",file:"Chinese fishing nets at Fort Kochi.jpg",author:"Vis M",license:"CC BY-SA 4.0",line:"Biennales, performance and maritime heritage."}};
landmarks["All cities"]={name:"Taj Mahal, Agra",file:"Taj Mahal panoramic view.jpg",author:"Salilgk",license:"CC BY-SA 4.0",line:"A collection of extraordinary experiences across India."};
const thumbnailPaths:Record<string,string>={"Bengaluru":"3/33/Vidhan_Soudha_Bangalore_Front_view.JPG","Mumbai":"5/5c/Taj_Mahal_Palace_Hotel_facade.jpg","Mysuru":"e/e1/Mysore_Palace_lighted_in_the_night.jpg","Delhi":"4/45/India_Gate.jpg","Chennai":"d/dc/The_Kapaleeshwarar_Temple_in_Chennai.jpg","Hyderabad":"4/46/Charminar%2C_Hyderabad%2C_Telangana%2C_India.jpg","Pune":"3/3b/Shaniwar_Wada_Main_Gate_01.jpg","Kolkata":"7/7a/Victoria_Memorial%2C_Monument%2C_Kolkata%2C_India.jpg","Ahmedabad":"3/31/Sidi_Saiyyed_Mosque%2C_Ahmedabad.jpg","Goa":"7/77/Basilica_of_Bom_Jesus%2C_Goa.JPG","Mangaluru":"9/9c/Kudroli_Gokarnanatha.jpg","Kochi":"0/0f/Chinese_fishing_nets_at_Fort_Kochi.jpg"};
export function CityCredits(){return <details className="media-credits"><summary>Media credits</summary><ul>{Object.entries(landmarks).map(([city,v])=><li key={city}><a href={"https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(v.file||"")} target="_blank" rel="noreferrer">{city}: {v.name} — {v.author}</a> · <a href={v.license==="CC0 1.0"?"https://creativecommons.org/publicdomain/zero/1.0/":v.license==="CC BY 4.0"?"https://creativecommons.org/licenses/by/4.0/":v.license==="CC BY-SA 4.0"?"https://creativecommons.org/licenses/by-sa/4.0/":"https://creativecommons.org/licenses/by-sa/3.0/"} target="_blank" rel="noreferrer">{v.license}</a></li>)}</ul></details>}
export function CityIntro({city,onDiscover}:{city:string;onDiscover:()=>void;onCategory:(v:string)=>void}){
 const landmark=landmarks[city]||landmarks["All cities"];const [failed,setFailed]=useState(false),[sharp,setSharp]=useState(false);const local="/cities/"+(city==="All cities"?"taj-panorama":city.toLowerCase())+".jpg";
 useEffect(()=>{setFailed(false);setSharp(false)},[city]);
 const file=landmark?.file;
 const url=file?"https://commons.wikimedia.org/wiki/Special:FilePath/"+encodeURIComponent(file)+"?width=1280":local;
 const source=file?"https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(file):null;
 const license=landmark?.license==="CC0 1.0"?"https://creativecommons.org/publicdomain/zero/1.0/":landmark?.license==="CC BY 4.0"?"https://creativecommons.org/licenses/by/4.0/":landmark?.license==="CC BY-SA 4.0"?"https://creativecommons.org/licenses/by-sa/4.0/":"https://creativecommons.org/licenses/by-sa/3.0/";
 return <section className="city-hero taj-hero" aria-label={"Discover events in "+city}>
 <div className="city-hero-media"><img key={city+"-local"} src={local} alt={landmark.name} fetchPriority="high" decoding="async"/>{!failed&&<img key={city+"-sharp"} className={"hero-sharp"+(sharp?" ready":"")} src={url} alt="" fetchPriority="low" decoding="async" onLoad={()=>setSharp(true)} onError={()=>setFailed(true)}/>}</div>
 <div className="city-hero-content"><p className="eyebrow">THE ART OF BEING THERE · {city==="All cities"?"INDIA":city.toUpperCase()}</p><h1>Music. Sport. Culture.<br/><em>Feel every moment.</em></h1><p>{landmark?.line||"A collection of extraordinary experiences, across India."}</p><button className="button primary" onClick={onDiscover}>Discover experiences <ArrowUpRight size={16}/></button></div>

 </section>;
}
