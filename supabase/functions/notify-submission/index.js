import { createClient } from 'npm:@supabase/supabase-js@2';
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
Deno.serve(async req=>{
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 const secret=Deno.env.get('DB_WEBHOOK_SECRET');
 if(!secret||req.headers.get('x-webhook-secret')!==secret)return json({error:'Unauthorized'},401);
 const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),resend=Deno.env.get('RESEND_API_KEY'),from=Deno.env.get('SUPPORT_FROM_EMAIL'),to=Deno.env.get('SUPPORT_TO_EMAIL');
 if(!url||!key||!resend||!from||!to)return json({error:'Notification provider is not configured'},503);
 let payload;try{payload=await req.json()}catch{return json({error:'Invalid payload'},400)}
 const table=payload?.table,record=payload?.record;if(!['contact_enquiries','feedback_submissions'].includes(table)||!record?.id)return json({error:'Unsupported record'},400);
 const subject=table==='contact_enquiries'?`New enquiry: ${record.subject}`:`New feedback: ${record.subject}`;
 const text=`A new private ${table==='contact_enquiries'?'contact enquiry':'feedback submission'} was received.\n\nFrom: ${record.name||'Anonymous'}\nEmail: ${record.email||'Not provided'}\nType: ${record.category||record.kind}\nSubject: ${record.subject}\n\n${record.message}`;
 try{const res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${resend}`,'Content-Type':'application/json'},body:JSON.stringify({from,to:[to],subject,text})});if(!res.ok)throw new Error(`Email provider returned ${res.status}`);return json({sent:true})}catch(e){console.error(e);return json({error:'Notification delivery failed'},502)}
});
