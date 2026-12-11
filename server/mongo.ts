import {MongoClient, type Db} from "mongodb";
import bcrypt from "bcryptjs";
import {randomUUID} from "node:crypto";
import {demos} from "../src/lib/demo.js";
let connection:Promise<{client:MongoClient;db:Db}>|undefined;
export function database(){
 if(!process.env.MONGODB_URI||!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32)throw new Error("MongoDB or signing secret not configured");
 if(!connection)connection=(async()=>{const client=await new MongoClient(process.env.MONGODB_URI!,{maxPoolSize:10,serverSelectionTimeoutMS:5000}).connect();const db=client.db(process.env.MONGODB_DB||"eventora");
 await Promise.all([db.collection("users").createIndex({email:1},{unique:true}),db.collection("events").createIndex({code:1},{unique:true}),db.collection("events").createIndex({id:1},{unique:true}),db.collection("events").createIndex({city:1,startsAt:1,status:1}),db.collection("bookings").createIndex({userId:1,createdAt:-1}),db.collection("bookings").createIndex({ticketRef:1},{unique:true}),db.collection("checkouts").createIndex({id:1},{unique:true}),db.collection("demo_events").createIndex({code:1},{unique:true}),db.collection("demo_settings").createIndex({key:1},{unique:true})]);
 if(process.env.ADMIN_EMAIL&&process.env.ADMIN_PASSWORD&&process.env.ADMIN_PASSWORD.length>=12){const email=process.env.ADMIN_EMAIL.trim().toLowerCase();await db.collection("users").updateOne({email},{$setOnInsert:{id:randomUUID(),email,name:"Administrator",role:"admin",passwordHash:await bcrypt.hash(process.env.ADMIN_PASSWORD,12)}},{upsert:true})}
 if(process.env.SEED_DEMO==="true"){await db.collection("events").bulkWrite(demos.map(e=>({updateOne:{filter:{code:e.code},update:{$setOnInsert:{...e,id:randomUUID(),occupied:[],isDemo:true}},upsert:true}})),{ordered:false})}
 return {client,db};})().catch(e=>{connection=undefined;throw e});
 return connection;
}
