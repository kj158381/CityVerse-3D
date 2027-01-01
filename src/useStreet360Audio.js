let context=null,nodes=[],panner=null;
function noiseBuffer(ctx){
 const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.25;
 return buffer;
}
export function startStreetAudio(){
 if(context)return;
 context=new (window.AudioContext||window.webkitAudioContext)();
 panner=context.createStereoPanner();panner.connect(context.destination);
 const wind=context.createOscillator(),windGain=context.createGain();wind.type='sine';wind.frequency.value=85;windGain.gain.value=.018;wind.connect(windGain).connect(panner);wind.start();nodes.push(wind,windGain);
 const surf=context.createBufferSource(),surfGain=context.createGain();surf.buffer=noiseBuffer(context);surf.loop=true;surfGain.gain.value=.035;surf.connect(surfGain).connect(panner);surf.start();nodes.push(surf,surfGain);
 const horn=context.createOscillator(),hornGain=context.createGain();horn.type='sawtooth';horn.frequency.value=410;hornGain.gain.value=.0001;horn.connect(hornGain).connect(panner);horn.start();nodes.push(horn,hornGain);
 const timer=setInterval(()=>{if(!context)return;const now=context.currentTime,hornGain=nodes[5];hornGain.gain.cancelScheduledValues(now);hornGain.gain.setValueAtTime(.0001,now);hornGain.gain.linearRampToValueAtTime(.055,now+.04);hornGain.gain.linearRampToValueAtTime(.0001,now+.45);},8000);nodes.push(timer);
}
export function updateStreetAudio(heading){
 if(!context||!panner)return;
 const pan=Math.sin(heading||0);panner.pan.setTargetAtTime(pan,context.currentTime,.08);
}
export function stopStreetAudio(){
 if(!context)return;
 nodes.forEach(n=>{if(typeof n==='number')clearInterval(n);else try{n.stop?.();n.disconnect?.();}catch{}});
 nodes=[];context.close();context=null;panner=null;
}
