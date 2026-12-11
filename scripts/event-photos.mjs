import {mkdir,writeFile,rm} from "node:fs/promises";
import {join} from "node:path";
import {readFile} from "node:fs/promises";
const sources=JSON.parse(await readFile(new URL("./event-photo-sources.json",import.meta.url),"utf8"));
const dir="public/events/extra";await rm(dir,{recursive:true,force:true});await mkdir(dir,{recursive:true});
const headers={"User-Agent":"AfterHours/1.0 (student ticket booking project; https://github.com/YashasHK-06/Event-Booking)"};
const successful=[];
async function download(entry){
 const name=entry.path.split("/").at(-1);
 const thumb="https://thumb.wikimedia.org/wikipedia/commons/thumb/"+entry.path+"/960px-"+name;
 const original="https://upload.wikimedia.org/wikipedia/commons/"+entry.path;
 const urls=entry.original?[original,thumb]:[thumb];
 for(const url of urls){try{
 const r=await fetch(url,{headers,signal:AbortSignal.timeout(12000)});
 if(!r.ok||!r.headers.get("content-type")?.startsWith("image/jpeg"))continue;
 const size=Number(r.headers.get("content-length")||0);if(size>1200000)continue;
 const bytes=Buffer.from(await r.arrayBuffer());
 if(bytes.length<3000||bytes.length>1200000||bytes[0]!==255||bytes[1]!==216)continue;
 await writeFile(join(dir,entry.id+".jpg"),bytes);
 successful.push(entry);return;
 }catch{}}
 console.warn("[event-photo] skipped "+entry.id);
}
const queue=[...sources];await Promise.all(Array.from({length:6},async()=>{while(queue.length)await download(queue.shift())}));
successful.sort((a,b)=>a.id.localeCompare(b.id));
const manifest={};for(const e of successful)(manifest[e.pool]??=[]).push("/events/extra/"+e.id+".jpg");
await writeFile("src/lib/event-photo-extra.generated.json",JSON.stringify(manifest,null,2));
const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
function licenseUrl(s){if(s==="Public domain")return "https://creativecommons.org/publicdomain/mark/1.0/";if(s==="CC0")return "https://creativecommons.org/publicdomain/zero/1.0/";return "https://creativecommons.org/licenses/"+(s.includes("BY-SA")?"by-sa":"by")+"/"+s.split(" ").at(-1)+"/"}
const credits=successful.map(e=>{const name=decodeURIComponent(e.path.split("/").at(-1)).replaceAll("_"," ");return '<li>'+esc(e.id)+': <a href="https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(name.replaceAll(" ","_"))+'">'+esc(name)+'</a> — '+esc(e.author)+' · <a href="'+licenseUrl(e.license)+'">'+esc(e.license)+'</a></li>'}).join("");
await writeFile("public/event-photo-credits.html",'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AfterHours — Additional photo credits</title><style>body{max-width:900px;margin:3rem auto;padding:0 24px;font:16px/1.6 system-ui;background:#141212;color:#f1eae0}a{color:inherit}li{margin:10px 0}</style><a href="/legal.html">← Media attribution</a><h1>Additional event photography</h1><p>Historical representative photographs, resized and cropped for display; not official artwork or endorsements.</p><ul>'+credits+'</ul></html>');
console.log("[event-photo] "+successful.length+"/"+sources.length+" downloaded; pools "+JSON.stringify(Object.fromEntries(Object.entries(manifest).map(([k,v])=>[k,v.length]))));
