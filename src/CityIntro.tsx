import {useState} from "react";
import {ArrowUpRight} from "lucide-react";
const local="/cities/taj-panorama.jpg";
const wide="https://thumb.wikimedia.org/wikipedia/commons/thumb/7/73/Taj_Mahal_panoramic_view.jpg/1280px-Taj_Mahal_panoramic_view.jpg";
export function CityCredits(){return <details className="media-credits"><summary>Media credits</summary><p><a href="https://commons.wikimedia.org/wiki/File:Taj_Mahal_panoramic_view.jpg" target="_blank" rel="noreferrer">Taj Mahal panoramic view — Salilgk</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a> · cropped for display</p></details>}
export function CityIntro({city,onDiscover}:{city:string;onDiscover:()=>void;onCategory:(v:string)=>void}){
 const [sharp,setSharp]=useState(false);
 return <section className="city-hero taj-hero" aria-label={"Discover events in "+city}>
 <div className="city-hero-media"><img src={local} alt="Panoramic view of the Taj Mahal in Agra" fetchPriority="high" decoding="async"/><img className={"hero-sharp"+(sharp?" ready":"")} src={wide} alt="" fetchPriority="low" decoding="async" onLoad={()=>setSharp(true)}/></div>
 <div className="city-hero-content"><p className="eyebrow">THE ART OF BEING THERE · {city==="All cities"?"INDIA":city.toUpperCase()}</p><h1>Music. Sport. Culture.<br/><em>Feel every moment.</em></h1><p>Discover unforgettable experiences {city==="All cities"?"across India":"in "+city}.</p><button className="button primary" onClick={onDiscover}>Discover experiences <ArrowUpRight size={16}/></button></div>
 </section>;
}
