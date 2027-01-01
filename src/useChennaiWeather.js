import {useEffect,useState} from 'react';
const FALLBACK={temperature:31,windSpeed:14,cloudCover:42,cloudBrightness:.72,cloudOpacity:.42,rain:0,windHeading:210};
export default function useChennaiWeather(key){
 const [weather,setWeather]=useState(FALLBACK);
 useEffect(()=>{
  let cancelled=false,timer;
  const load=async()=>{
   if(!key){setWeather(FALLBACK);return;}
   try{
    const response=await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=13.0827&lon=80.2707&appid=${key}&units=metric`);
    if(!response.ok)throw new Error('OpenWeather HTTP '+response.status);const data=await response.json();
    const cloudCover=data.clouds?.all||0,rain=data.rain?.['1h']||data.rain?.['3h']||0;
    const next={temperature:Math.round(data.main?.temp??31),windSpeed:Math.round((data.wind?.speed||0)*3.6),cloudCover,cloudBrightness:.48+cloudCover/180,cloudOpacity:.22+cloudCover/170,rain,windHeading:data.wind?.deg||210};
    if(!cancelled)setWeather(next);
   }catch{if(!cancelled)setWeather(FALLBACK);}
  };
  load();timer=setInterval(load,600000);return()=>{cancelled=true;clearInterval(timer)};
 },[key]);
 return weather;
}
