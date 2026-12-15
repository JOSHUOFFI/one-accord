(()=>{
 const button=document.querySelector('#download-android');
 const status=document.querySelector('#download-status');
 if(!button||!window.ONEACCORD?.supabaseUrl||!window.ONEACCORD?.supabaseAnonKey)return;
 button.addEventListener('click',async()=>{
  button.disabled=true;
  status.textContent='Preparing your download…';
  try{
   const response=await fetch(`${window.ONEACCORD.supabaseUrl}/functions/v1/download-apk`,{headers:{apikey:window.ONEACCORD.supabaseAnonKey}});
   const result=await response.json();
   if(!response.ok)throw new Error(result.error||'The Android app is not available to download yet.');
   location.href=result.url;
   status.textContent='Your download is starting.';
  }catch(error){status.textContent=error.message||'Download unavailable. Please try again later.'}
  finally{button.disabled=false}
 });
})();
