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
const images=[{category:"Sports",title:"Beyond the boundary",text:"The electricity of the crowd.",photo:"1531415074968-036ba1b575da"},{category:"Theatre",title:"The art of performance",text:"The stories that move us.",photo:"1503095396549-807759245b35"},{category:"Music",title:"Sound that stays",text:"One night. A lifetime of memories.",photo:"1501386761578-eac5c94b800a"}];
export function CityIntro({city,onDiscover,onCategory}:{city:string;onDiscover:()=>void;onCategory:(v:string)=>void}){
 const landmark=landmarks[city];const [intro,setIntro]=useState(true),[failed,setFailed]=useState(false);useEffect(()=>{setFailed(false);setIntro(!matchMedia("(prefers-reduced-motion: reduce)").matches);const t=setTimeout(()=>setIntro(false),5000);return()=>clearTimeout(t)},[city]);
 const file=landmark?.file;const url=file?"https://commons.wikimedia.org/wiki/Special:FilePath/"+encodeURIComponent(file)+"?width=1600":null;
 const source=file?"https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(file):null;
 return <section className="editorial-home"><div className="editorial-heading"><p className="eyebrow">THE ART OF BEING THERE · {city==="All cities"?"INDIA":city.toUpperCase()}</p><h1>Music. Sport. Culture.<br/><em>Feel every moment.</em></h1><p>{landmark?.line||"A collection of extraordinary experiences, across India."}</p><button className="button primary editorial-cta" onClick={onDiscover}>Discover experiences <ArrowUpRight size={16}/></button></div>
 {landmark&&<figure className="city-film" aria-label={landmark.name}>
 {url&&!failed&&<img className={intro?"city-photo city-moving":"city-photo"} src={url} alt={landmark.name} onError={()=>setFailed(true)}/>}
 {intro&&landmark.video&&<video src={landmark.video} poster={url||undefined} autoPlay muted playsInline preload="metadata" onEnded={()=>setIntro(false)} onError={()=>setIntro(false)}/>}
 <figcaption><p className="eyebrow">CITY PORTRAIT / {city}</p><h2>{landmark.name}</h2><p>{landmark.line}</p>{source&&<small>Photo: <a href={source} target="_blank" rel="noreferrer">{landmark.author}</a> · <a href={landmark.license==="CC0 1.0"?"https://creativecommons.org/publicdomain/zero/1.0/":landmark.license==="CC BY 4.0"?"https://creativecommons.org/licenses/by/4.0/":landmark.license==="CC BY-SA 4.0"?"https://creativecommons.org/licenses/by-sa/4.0/":"https://creativecommons.org/licenses/by-sa/3.0/"} target="_blank" rel="noreferrer">{landmark.license}</a> · cropped, color-graded display</small>}</figcaption>
 {intro&&<button className="skip-intro" onClick={()=>setIntro(false)}>Skip intro</button>}</figure>}
 <div className="editorial-gallery">{images.map((image,i)=><button key={image.category} className={"editorial-image editorial-image-"+i} onClick={()=>onCategory(image.category)}><img src={"https://images.unsplash.com/photo-"+image.photo+"?auto=format&fit=crop&w=900&q=75"} alt="" loading="lazy"/><div><span className="eyebrow">0{i+1} / {image.category}</span><h2>{image.title}</h2><p>{image.text}</p><ArrowUpRight size={24}/></div></button>)}</div></section>;
}
