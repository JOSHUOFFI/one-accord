(()=>{
 const button=document.querySelector('#download-android');
 const status=document.querySelector('#download-status');
 if(!button||!window.ONEACCORD?.supabaseUrl||!window.ONEACCORD?.supabaseAnonKey)return;
 button.addEventListener('click',async()=>{
  button.disabled=true;
  status.textContent='Preparing your download…';
  try{
   const response=await fetch(`${window.ONEACCORD.supabaseUrl}/functions/v1/download-apk`,{
    method:'GET',
    mode:'cors',
    headers:{apikey:window.ONEACCORD.supabaseAnonKey}
   });
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.error||'The Android app is not available to download yet.');
   if(!result.url)throw new Error('The download service returned an invalid link. Please try again later.');
   location.assign(result.url);
   status.textContent='Your download is starting.';
  }catch(error){status.textContent=error instanceof TypeError?'Could not connect to the download service. Please check your connection and try again.':error.message||'Download unavailable. Please try again later.'}
  finally{button.disabled=false}
 });
})();
