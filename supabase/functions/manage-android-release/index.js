import { createClient } from 'npm:@supabase/supabase-js@2';
import { sha256 } from 'npm:@noble/hashes@1.8.0/sha2.js';

const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json'};
const maxBytes=1073741824, pathPattern=/^android\/([1-9][0-9]*)\/([0-9a-f-]{36})\.apk$/i;
Deno.serve(async req=>{
 const json=(x,s=200)=>new Response(JSON.stringify(x),{status:s,headers:cors});
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 const url=Deno.env.get('SUPABASE_URL'),anon=Deno.env.get('SUPABASE_ANON_KEY'),service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!url||!anon||!service)return json({error:'Release service is not configured'},503);
 const auth=req.headers.get('Authorization'); if(!auth)return json({error:'Sign in as an administrator'},401);
 const userDb=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
 const {data:{user},error:userError}=await userDb.auth.getUser();
 if(userError||!user)return json({error:'Sign in as an administrator'},401);
 const {data:isAdmin,error:adminError}=await userDb.rpc('is_admin');
 if(adminError||!isAdmin)return json({error:'Administrator access required'},403);
 const adminDb=createClient(url,service,{auth:{persistSession:false}});
 try{
  const body=await req.json();
  if(body.action==='create_draft'){
   const path=String(body.file_path||''),match=path.match(pathPattern),code=Number(body.version_code);
   if(!match||Number(match[1])!==code)return json({error:'Invalid unique APK path'},400);
   const {data:meta,error:metaError}=await adminDb.from('objects').select('metadata').eq('bucket_id','app-releases').eq('name',path).maybeSingle();
   if(metaError||!meta)return json({error:'Uploaded APK was not found'},400);
   const size=Number(meta.metadata?.size),mime=meta.metadata?.mimetype||meta.metadata?.contentType;
   if(!Number.isSafeInteger(size)||size<1||size>maxBytes)return json({error:'APK must be between 1 byte and 1 GiB'},400);
   if(mime&&!['application/vnd.android.package-archive','application/octet-stream'].includes(mime))return json({error:'Uploaded file has an invalid MIME type'},400);
   const {data:signed,error:signedError}=await adminDb.storage.from('app-releases').createSignedUrl(path,300);
   if(signedError||!signed?.signedUrl)return json({error:'Could not verify uploaded APK'},400);
   const response=await fetch(signed.signedUrl); if(!response.ok||!response.body)return json({error:'Could not read uploaded APK'},400);
   const hash=sha256.create(),reader=response.body.getReader();let bytes=0,header=new Uint8Array(0);
   while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>maxBytes){await reader.cancel();return json({error:'APK exceeds the 1 GiB limit'},400)}if(header.length<4){const needed=Math.min(4-header.length,value.length),joined=new Uint8Array(header.length+needed);joined.set(header);joined.set(value.subarray(0,needed),header.length);header=joined}hash.update(value)}
   if(bytes!==size||header.length<4||header[0]!==0x50||header[1]!==0x4b||header[2]!==0x03||header[3]!==0x04){await adminDb.storage.from('app-releases').remove([path]);return json({error:'File is not a valid APK archive'},400)}
   const checksum=Array.from(hash.digest()).map(x=>x.toString(16).padStart(2,'0')).join('');
   const {data:release,error}=await userDb.rpc('create_android_release_draft',{p_version_name:String(body.version_name||''),p_version_code:code,p_release_notes:String(body.release_notes||''),p_file_path:path,p_file_size:bytes,p_checksum_sha256:checksum});
   if(error){await adminDb.storage.from('app-releases').remove([path]);return json({error:error.message},400)}
   return json({release,checksum_sha256:checksum});
  }
  if(body.action==='publish'||body.action==='unpublish'){
   const fn=body.action==='publish'?'publish_android_release':'unpublish_android_release';
   const args=body.action==='publish'?{p_release_id:body.release_id,p_make_latest:!!body.make_latest}:{p_release_id:body.release_id};
   const {data,error}=await userDb.rpc(fn,args);if(error)return json({error:error.message},400);return json({release:data});
  }
  if(body.action==='delete'){
   const {data:path,error}=await userDb.rpc('delete_android_release',{p_release_id:body.release_id});if(error)return json({error:error.message},400);
   const {error:removeError}=await adminDb.storage.from('app-releases').remove([path]);if(removeError)return json({error:'Release record deleted; private file cleanup failed and can be retried'},502);
   return json({deleted:true});
  }
  if(body.action==='discard_upload'){
   const path=String(body.file_path||'');if(!pathPattern.test(path))return json({error:'Invalid APK path'},400);
   const {data:used,error}=await adminDb.from('app_releases').select('id').eq('file_path',path).maybeSingle();if(error)return json({error:'Could not verify upload state'},503);if(used)return json({error:'File is already attached to a release'},409);
   const {error:removeError}=await adminDb.storage.from('app-releases').remove([path]);if(removeError)return json({error:'Could not remove incomplete upload'},502);return json({deleted:true});
  }
  return json({error:'Unknown action'},400);
 }catch(error){console.error('APK release management failed',error);return json({error:'Release operation failed'},500)}
});
