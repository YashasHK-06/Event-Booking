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
export function CityIntro({city,onDiscover}:{city:string;onDiscover:()=>void;onCategory:(v:string)=>void}){
 const landmark=landmarks[city];const [failed,setFailed]=useState(false);
 useEffect(()=>setFailed(false),[city]);
 const file=landmark?.file;
 const url=file?"https://commons.wikimedia.org/wiki/Special:FilePath/"+encodeURIComponent(file)+"?width=960":null;
 const source=file?"https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(file):null;
 const license=landmark?.license==="CC0 1.0"?"https://creativecommons.org/publicdomain/zero/1.0/":landmark?.license==="CC BY 4.0"?"https://creativecommons.org/licenses/by/4.0/":landmark?.license==="CC BY-SA 4.0"?"https://creativecommons.org/licenses/by-sa/4.0/":"https://creativecommons.org/licenses/by-sa/3.0/";
 return <section className="city-hero" aria-label={"Discover events in "+city}>
 <div className="city-hero-media">{url&&!failed&&<img key={city} src={url} alt={landmark.name} fetchPriority="high" decoding="async" onError={()=>setFailed(true)}/>}</div>
 <div className="city-hero-content"><p className="eyebrow">THE ART OF BEING THERE · {city==="All cities"?"INDIA":city.toUpperCase()}</p><h1>Music. Sport. Culture.<br/><em>Feel every moment.</em></h1><p>{landmark?.line||"A collection of extraordinary experiences, across India."}</p><button className="button primary" onClick={onDiscover}>Discover experiences <ArrowUpRight size={16}/></button></div>
 {source&&!failed&&<small className="hero-credit"><a href={source} target="_blank" rel="noreferrer">{landmark.name} · {landmark.author}</a> · <a href={license} target="_blank" rel="noreferrer">{landmark.license}</a></small>}
 </section>;
}
