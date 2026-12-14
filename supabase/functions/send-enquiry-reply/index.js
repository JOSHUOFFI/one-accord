import { createClient } from 'npm:@supabase/supabase-js@2';

const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(req.method!=='POST')return response({error:'Method not allowed'},405);
 const url=Deno.env.get('SUPABASE_URL'),anon=Deno.env.get('SUPABASE_ANON_KEY'),service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),resend=Deno.env.get('RESEND_API_KEY'),from=Deno.env.get('SUPPORT_FROM_EMAIL');
 if(!url||!anon||!service)return response({error:'Server configuration is incomplete'},503);
 const bearer=req.headers.get('Authorization')||'';
 const userClient=createClient(url,anon,{global:{headers:{Authorization:bearer}},auth:{persistSession:false}});
 const {data:{user},error:authError}=await userClient.auth.getUser();
 if(authError||!user)return response({error:'Authentication required'},401);
 const db=createClient(url,service,{auth:{persistSession:false}});
 const {data:profile}=await db.from('admin_profiles').select('user_id').eq('user_id',user.id).eq('active',true).maybeSingle();
 if(!profile)return response({error:'Administrator access required'},403);
 let input;try{input=await req.json()}catch{return response({error:'Invalid JSON'},400)}
 const isFeedback=Boolean(input.feedback_id),recordId=String(input.feedback_id||input.enquiry_id||''),body=String(input.body||'').trim();
 if(!/^[0-9a-f-]{36}$/i.test(recordId)||body.length<1||body.length>10000)return response({error:'Valid submission and reply text are required'},400);
 const table=isFeedback?'feedback_submissions':'contact_enquiries',replyTable=isFeedback?'feedback_replies':'enquiry_replies',foreignKey=isFeedback?'submission_id':'enquiry_id';
 const {data:submission,error:readError}=await db.from(table).select('id,email,subject').eq('id',recordId).single();
 if(readError||!submission)return response({error:'Submission not found'},404);
 if(!submission.email)return response({error:'This submission has no reply email address'},400);
 const {data:reply,error:insertError}=await db.from(replyTable).insert({[foreignKey]:submission.id,admin_id:user.id,body,delivery_status:'queued'}).select().single();
 if(insertError)return response({error:'Reply could not be saved'},500);
 if(!resend||!from){await db.from(replyTable).update({delivery_status:'not_configured',delivery_error:'Email provider is not configured'}).eq('id',reply.id);return response({reply_id:reply.id,delivery_status:'not_configured'})}
 try{
   const sent=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${resend}`,'Content-Type':'application/json'},body:JSON.stringify({from,to:[submission.email],subject:`Re: ${submission.subject}`,text:body})});
   const result=await sent.json();
   if(!sent.ok)throw new Error(result.message||`Email provider returned ${sent.status}`);
   await db.from(replyTable).update({delivery_status:'sent',delivery_error:null}).eq('id',reply.id);
   if(!isFeedback)await db.from(table).update({status:'awaiting_response'}).eq('id',submission.id);
   await db.from('admin_activity_logs').insert({admin_id:user.id,action:'sent_reply',target_table:table,target_id:submission.id,metadata:{reply_id:reply.id}});
   return response({reply_id:reply.id,delivery_status:'sent'});
 }catch(error){
   await db.from(replyTable).update({delivery_status:'failed',delivery_error:String(error.message).slice(0,500)}).eq('id',reply.id);
   await db.from('admin_activity_logs').insert({admin_id:user.id,action:'reply_email_failed',target_table:table,target_id:submission.id,metadata:{reply_id:reply.id}});
   return response({reply_id:reply.id,delivery_status:'failed',error:'Reply saved but email delivery failed. Retry after checking email configuration.'},502);
 }
});
