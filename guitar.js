// An original rock guitar riff, played by a plucked-string model so nothing needs downloading
function guitarDemo(){
  const rate=22050, step=.25, E=82.41;
  // one entry per eighth note: semitones above low E. "m" = short muted note, "c" = ringing power chord
  const bar1='c0 - m0 m0 c3 - m0 c5 '.trim().split(' '), bar2='m0 m0 c7 - c5 - c3 -'.split(' '),
        bar3='c8 - - m0 c7 - m0 m0'.split(' '), bar4='c3 - c5 - c0 - - -'.split(' ');
  const riff=[...bar1,...bar2,...bar1,...bar3,...bar1,...bar2,...bar3,...bar4];
  const n=Math.ceil(rate*step*riff.length), L=new Float32Array(n), R=new Float32Array(n);
  let seed=7; const noise=()=>((seed=(seed*16807)%2147483647)/1073741823.5)-1;
  function pluck(out,start,hz,dur,damp,vol){
    const p=Math.round(rate/hz), s=Float32Array.from({length:p},noise);
    for(let i=0,j=0;i<dur*rate && start+i<n;i++,j=(j+1)%p){
      const v=s[j]; s[j]=(v+s[(j+1)%p])*.5*damp;
      out[start+i]+=v*vol*Math.min(1,(dur*rate-i)/300);
    }
  }
  riff.forEach((note,i)=>{
    if(note==='-') return;
    const muted=note[0]==='m', root=E*2**(+note.slice(1)/12), at=Math.round(i*step*rate);
    let len=1; while(!muted && riff[i+len]==='-') len++;
    const dur=muted?step*.8:step*len, damp=muted?.965:.997;
    for(const [out,tune,late] of [[L,1,0],[R,1.004,180]]) (muted?[1]:[1,1.5,2]).forEach(k=>pluck(out,at+late,root*k*tune,dur,damp,.5));
  });
  // overdrive, then soften the fizz
  for(const d of [L,R]){ let y=0; for(let i=0;i<n;i++){ y+=(Math.tanh(d[i]*3.5)-y)*.55; d[i]=y*.6; } }
  const v=new DataView(new ArrayBuffer(44+n*4)), str=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
  str(0,'RIFF'); v.setUint32(4,36+n*4,true); str(8,'WAVEfmt '); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,2,true); v.setUint32(24,rate,true); v.setUint32(28,rate*4,true); v.setUint16(32,4,true); v.setUint16(34,16,true); str(36,'data'); v.setUint32(40,n*4,true);
  for(let i=0;i<n;i++){ v.setInt16(44+i*4,Math.max(-1,Math.min(1,L[i]))*32767,true); v.setInt16(46+i*4,Math.max(-1,Math.min(1,R[i]))*32767,true); }
  return URL.createObjectURL(new Blob([v],{type:'audio/wav'}));
}
