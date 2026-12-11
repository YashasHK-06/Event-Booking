export function artworkPool(event){
 const title=event.title.toLowerCase(),category=event.category.toLowerCase();
 if(/\bipl\b|indian premier league/.test(title))return "ipl";
 if(/\branji\b/.test(title))return "ranji";
 if(/\bodi\b|one.day international/.test(title))return "odi";
 if(/\btest\b/.test(title)&&/cricket|sports/.test(category))return "test";
 if(/\bt20i?\b/.test(title))return "t20";
 if(/sunburn/.test(title))return "sunburn";
 if(/foo fighters/.test(title))return "foo";
 if(/lollapalooza/.test(title))return "music";
 if(/stand.up|comedy/.test(title)||category==="comedy")return "comedy";
 if(/art festival|art exhibition|gallery/.test(title)||category==="exhibitions")return "art";
 if(category==="cricket"||category==="sports"&&/cricket|chinnaswamy|wankhede/.test(title+" "+String(event.venueName).toLowerCase()))return "ipl";
 return ({music:"music",festival:"festival",theatre:"theatre",drama:"theatre",culture:"culture",dance:"culture",marathons:"marathon",football:"football",racing:"kart","go-karting":"kart",hockey:"hockey",adventure:"adventure",activities:"adventure"})[category]||null;
}

export function artworkCount(pool){return pool==="odi"?5:pool==="test"||pool==="t20"?3:2}
export function artworkVariant(pool,random=Math.random){return 1+Math.floor(Math.max(0,Math.min(.999999999,random()))*artworkCount(pool))}

export function baseArtwork(pool){if(!pool||pool==="hockey"||pool==="adventure")return [];return Array.from({length:artworkCount(pool)},(_,i)=>"/events/"+pool+"-"+(i+1)+".jpg")}
export function createArtworkPicker(extra={},random=Math.random){
 const assigned=new Map(),bags=new Map();
 return function pick(eventId,pool){if(!pool)return null;const key=eventId+"|"+pool;if(assigned.has(key))return assigned.get(key);
 const all=[...new Set([...baseArtwork(pool),...(extra[pool]||[])])];if(!all.length)return null;
 let state=bags.get(pool);if(!state||!state.items.length){const items=[...all];for(let i=items.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[items[i],items[j]]=[items[j],items[i]]}
 if(items.length>1&&items.at(-1)===state?.last){[items[0],items[items.length-1]]=[items.at(-1),items[0]]}
 state={items,last:state?.last};bags.set(pool,state)}
 const path=state.items.pop();state.last=path;assigned.set(key,path);return path;
 }
}
