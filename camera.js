// Opens the front camera. Some tablets refuse one picture size or are slow to let go of the camera, so try again more simply.
async function openCamera(width=640, height=480){
  const tries=[{width:{ideal:width},height:{ideal:height},facingMode:'user'},{facingMode:'user'},true];
  let last;
  for(const video of tries){
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video,audio:false});
      addEventListener('pagehide',()=>stream.getTracks().forEach(t=>t.stop()),{once:true});
      return stream;
    }catch(err){
      last=err; if(err.name==='NotAllowedError') break;
      await new Promise(r=>setTimeout(r,900));
    }
  }
  if(last.name==='NotReadableError'||last.name==='AbortError') last=Object.assign(new Error('something else is using the camera. Close your other tabs and camera apps (or restart the tablet), then tap again.'),{name:last.name});
  throw last;
}
