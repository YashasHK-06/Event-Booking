import {createClient} from "@supabase/supabase-js";
import type {Database} from "./types";
let instance:ReturnType<typeof createClient<Database>>|undefined;
export const supabaseAdmin=new Proxy({} as ReturnType<typeof createClient<Database>>, {get(_,key){if(!instance){const url=process.env.SUPABASE_URL,token=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!token)throw new Error("Media storage is not configured");instance=createClient<Database>(url,token,{auth:{persistSession:false,autoRefreshToken:false}});}const value=Reflect.get(instance,key);return typeof value==="function"?value.bind(instance):value;}});
