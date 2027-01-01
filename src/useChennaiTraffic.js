import {useEffect,useState} from 'react';
const POINTS=[
 [13.0827,80.2707],[13.0500,80.2824],[13.0077,80.2068],[12.9010,80.2270],
 [13.0650,80.2600],[12.9850,80.2450],[12.9300,80.2300],[13.1050,80.3000]
];
const MOCK=[
 {currentSpeed:34,freeFlowSpeed:48},{currentSpeed:21,freeFlowSpeed:42},{currentSpeed:45,freeFlowSpeed:52},
 {currentSpeed:28,freeFlowSpeed:46},{currentSpeed:16,freeFlowSpeed:38},{currentSpeed:39,freeFlowSpeed:50}
];
const FALLBACK_ROUTES=[
 [[80.2707,13.0827],[80.264,13.064],[80.252,13.047],[80.2337,13.0418],[80.217,13.025]],
 [[80.2707,13.0827],[80.258,13.044],[80.248,13.015],[80.244,13.0068],[80.227,12.901]],
 [[80.2707,13.0827],[80.283,13.05],[80.267,13.0003],[80.251,12.878]],
 [[80.1693,12.9941],[80.2005,13.0102],[80.2337,13.0418],[80.2707,13.0827]]
];
export default function useChennaiTraffic(tomtomKey,mapplsKey){
 const [roads,setRoads]=useState([]),[trafficSamples,setTrafficSamples]=useState(MOCK),[roadStatus,setRoadStatus]=useState('Loading Chennai roads…'),[trafficStatus,setTrafficStatus]=useState('Loading live traffic…');
 useEffect(()=>{
  let cancelled=false;
  const load=async()=>{
   try{
    const query='[out:json][timeout:45];(way["highway"~"^(primary|trunk|motorway|secondary)$"](12.82,80.15,13.18,80.35););out geom;';
    const response=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:'data='+encodeURIComponent(query)});
    if(!response.ok)throw new Error('Overpass HTTP '+response.status);
    const data=await response.json();
    const parsed=(data.elements||[]).map(e=>e.geometry?.map(p=>[p.lon,p.lat])).filter(r=>r?.length>=2);
    if(!cancelled){setRoads(parsed.length?parsed:FALLBACK_ROUTES);setRoadStatus(parsed.length?'OpenStreetMap roads loaded':'No roads returned · fallback routes');}
   }catch(error){if(!cancelled){setRoads(FALLBACK_ROUTES);setRoadStatus('Road loading failed · fallback routes');}}
  };
  load();return()=>{cancelled=true};
 },[]);
 useEffect(()=>{
  let cancelled=false,timer;
  const load=async()=>{
   if(!tomtomKey&&!mapplsKey){setTrafficSamples(MOCK.map((s,i)=>({...s,currentSpeed:Math.max(8,s.currentSpeed+Math.round(Math.sin(Date.now()/90000+i)*7))})));setTrafficStatus('Live simulated congestion · no traffic API key');return;}
   if(mapplsKey&&!tomtomKey){
    try{
     const response=await fetch('https://api.mappls.world/v1/live/traffic/flow?bbox=80.10,12.75,80.42,13.22&limit=500',{headers:{'X-Mappls-Key':mapplsKey},mode:'cors'});
     if(!response.ok)throw new Error('Mappls HTTP '+response.status);
     const data=await response.json();
     const items=Array.isArray(data.items)?data.items:[];
     const parsed=items.map(item=>({currentSpeed:Number(item.speedKmh)||0,freeFlowSpeed:Math.max(45,Number(item.speedKmh)||45)})).filter(s=>s.currentSpeed>0);
     if(!cancelled&&parsed.length){setTrafficSamples(parsed);setTrafficStatus('Live Mappls traffic samples');}
     else if(!cancelled){setTrafficSamples(MOCK);setTrafficStatus('Mappls returned no samples · simulated fallback');}
     return;
    }catch(error){if(!cancelled){setTrafficSamples(MOCK);setTrafficStatus('Mappls unavailable · simulated fallback');}return;}
   }
   try{
    const results=await Promise.all(POINTS.map(async([lat,lng])=>{
     const response=await fetch(`https://api.tomtom.com/traffic/services/4/flowSegmentData/relative0/10/json?point=${lat},${lng}&unit=KMPH&key=${tomtomKey}`);
     if(!response.ok)throw new Error('TomTom HTTP '+response.status);const data=await response.json();return {currentSpeed:data.flowSegmentData?.currentSpeed,freeFlowSpeed:data.flowSegmentData?.freeFlowSpeed};
    }));
    if(!cancelled){setTrafficSamples(results);setTrafficStatus('Live TomTom traffic samples');}
   }catch(error){if(!cancelled){setTrafficSamples(MOCK);setTrafficStatus('TomTom unavailable · simulated fallback');}}
  };
  load();timer=setInterval(load,60000);return()=>{cancelled=true;clearInterval(timer)};
 },[tomtomKey,mapplsKey]);
 return {roads,trafficSamples,roadStatus,trafficStatus};
}
