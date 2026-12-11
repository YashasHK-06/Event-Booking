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
export function CityIntro({city,onDiscover}:{city:string;onDiscover:()=>void;onCategory:(v:string)=>void}){
 const landmark=landmarks[city]||landmarks["All cities"];const base="/cities/"+(city==="All cities"?"taj-panorama":city.toLowerCase());const local=base+".jpg";const hd=base+"-hd.jpg?v=2";
 return <section className="city-hero taj-hero" aria-label={"Discover events in "+city}><div className="city-hero-media"><img key={city} src={local} srcSet={import.meta.env.PROD?local+" 480w, "+hd+" 1280w":undefined} sizes="100vw" alt={landmark.name} fetchPriority="high" decoding="async" onError={e=>{if(e.currentTarget.srcset){e.currentTarget.removeAttribute("srcset");e.currentTarget.src=local}}}/></div><div className="city-hero-content"><p className="eyebrow">THE ART OF BEING THERE · {city==="All cities"?"INDIA":city.toUpperCase()}</p><h1>Music. Sport. Culture.<br/><em>Feel every moment.</em></h1><p>{landmark.line}</p><button className="button primary" onClick={onDiscover}>Discover experiences <ArrowUpRight size={16}/></button></div></section>;
}
