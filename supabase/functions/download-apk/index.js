import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async req=>{
 const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Max-Age':'86400','Vary':'Origin','Content-Type':'application/json'};
 if(req.method==='OPTIONS')return new Response('ok',{headers});
 const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(req.method!=='GET')return json({error:'Method not allowed'},405);
 const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!url||!key)return json({error:'Download service is not configured'},503);
 const db=createClient(url,key,{auth:{persistSession:false}});
 const {data:release,error}=await db.from('app_releases').select('file_path,version').eq('platform','android').eq('status','published').eq('is_latest',true).maybeSingle();
 if(error)return json({error:'Download unavailable'},503);
 if(!release?.file_path)return json({error:'No Android release is currently available'},404);
 const {data,error:signError}=await db.storage.from('app-releases').createSignedUrl(release.file_path,60,{download:`OneAccord-${release.version}.apk`});
 if(signError||!data?.signedUrl)return json({error:'Download unavailable'},503);
 return json({url:data.signedUrl});
});
