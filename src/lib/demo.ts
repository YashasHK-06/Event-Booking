import type {ApiEvent} from "./api/contract";
const seed=[["Nightfall Sessions","Music","Bengaluru","Phoenix Arena (demo venue)",249900,300,9,"1501386761578-eac5c94b800a"],["Bengaluru Strikers vs Coastal Kings","Sports","Bengaluru","M. Chinnaswamy Stadium (illustrative)",149900,500,21,"1531415074968-036ba1b575da"],["Stand-Up Saturday","Comedy","Bengaluru","Phoenix Arena (demo venue)",79900,150,5,"1585699324551-f6c309eedeca"],["Mumbai Tides vs Capital Lions","Sports","Mumbai","Wankhede Stadium (illustrative)",179900,600,30,"1540747913346-19e32dc3e97e"],["The Lighthouse Keeper","Theatre","Mumbai","Harbour Hall (demo venue)",99900,200,14,"1503095396549-807759245b35"],["Monsoon Electronic Festival","Festival","Delhi","Capital Grounds (demo venue)",349900,1000,40,"1470229722913-7c0e2dbbafd3"],["Carnatic Under the Stars","Music","Chennai","Bay Theatre (demo venue)",59900,120,12,"1514525253161-7a46d19cd819"]] as const;
export const demos:ApiEvent[]=seed.map(([title,category,city,venueName,priceMinor,totalSeats,days,photo],i)=>({id:"demo-"+i,code:"DEMO-"+i,title,category,city,venueName,venueId:null,isStadium:category==="Sports",startsAt:new Date(Date.now()+days*86400000).toISOString(),priceMinor,currency:"INR",totalSeats,availableSeats:totalSeats,imageUrl:null,status:"published",isDemo:true,description:"Sample event for exploring the AfterHours interface. Not a real ticket sale."}));

const demoCities=["Bengaluru","Mumbai","Delhi","Chennai","Hyderabad","Pune","Kolkata","Ahmedabad","Goa","Mysuru","Mangaluru","Kochi"] as const;
const templates=[
 ["City Premier League — T20","Cricket","Community Cricket Ground",119900,480, true],
 ["City Invitational — ODI","Cricket","Regional Cricket Arena",149900,640,true],
 ["City Red Ball Challenge — Test","Cricket","Regional Cricket Arena",89900,480,true],
 ["Weekend Live Sessions","Music","Open-Air Music Stage",129900,240,false],
 ["Electronic Nights Festival","Festival","Festival Grounds",199900,500,false],
 ["Stand-up After Dark","Comedy","Comedy Studio",49900,120,false],
 ["Stories on Stage","Theatre","Studio Theatre",69900,160,false],
 ["City Sunrise Marathon","Marathons","Community Sports Park",59900,300,false],
 ["Football City Cup","Football","Community Football Arena",49900,400,true],
 ["Weekend Karting Challenge","Go-karting","Kart Circuit",99900,80,false],
 ["Art Walk & Gallery Experience","Exhibitions","Art Space",29900,100,false],
 ["Classical Evening","Culture","Cultural Centre",49900,180,false],
 ["Acoustic Nights","Music","Live Music Hall",79900,160,false],
 ["Festival of Dance","Dance","Performance Studio",59900,180,false],
 ["Local Ranji-style Red Ball Showcase","Cricket","Community Cricket Ground",39900,320,true]
] as const;
// Fixed sample schedule, so a refresh never changes the event date or inventory identity.
const start=Date.parse("2026-12-20T12:30:00+05:30");
for(const [ci,city] of demoCities.entries())for(const [i,[name,category,venue,priceMinor,totalSeats,isStadium]] of templates.entries()){
 const id="sample-"+city.toLowerCase()+"-"+i;
 demos.push({id,code:"SAMPLE-"+city.toUpperCase()+"-"+i,title:city+" "+name.replace(/^City /,""),category,city,venueName:venue+" (sample venue)",venueId:null,isStadium,startsAt:new Date(start+(i*3+ci%5)*86400000).toISOString(),priceMinor,currency:"INR",totalSeats,availableSeats:totalSeats,imageUrl:null,status:"published",isDemo:true,description:"Fictional AfterHours sample event for trying the booking experience. Venue, date, ticket price and availability are illustrative; no real admission or payment."});
}
