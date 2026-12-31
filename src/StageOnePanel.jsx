import React,{useState} from 'react';
import './stage-one.css';

const BBOX={south:13.04896,west:80.26876,north:13.06704,east:80.28724};
const QUERY=`[out:json][timeout:180];
(
  way["building"](13.04896,80.26876,13.06704,80.28724);
  relation["building"](13.04896,80.26876,13.06704,80.28724);
  way["highway"](13.04896,80.26876,13.06704,80.28724);
  way["leisure"="park"](13.04896,80.26876,13.06704,80.28724);
  relation["leisure"="park"](13.04896,80.26876,13.06704,80.28724);
  way["landuse"~"grass|forest|recreation_ground"](13.04896,80.26876,13.06704,80.28724);
  relation["landuse"~"grass|forest|recreation_ground"](13.04896,80.26876,13.06704,80.28724);
  way["natural"~"water|wetland|coastline"](13.04896,80.26876,13.06704,80.28724);
  relation["natural"~"water|wetland"](13.04896,80.26876,13.06704,80.28724);
  way["waterway"](13.04896,80.26876,13.06704,80.28724);
  relation["waterway"](13.04896,80.26876,13.06704,80.28724);
  way["landuse"="reservoir"](13.04896,80.26876,13.06704,80.28724);
  relation["landuse"="reservoir"](13.04896,80.26876,13.06704,80.28724);
);
out body geom;`;

export default function StageOnePanel(){
 const [open,setOpen]=useState(false);
 const [copied,setCopied]=useState(false);
 const [notice,setNotice]=useState('');
 const copy=async()=>{
  try{await navigator.clipboard.writeText(QUERY);setCopied(true);setNotice('Overpass QL copied.');setTimeout(()=>setCopied(false),2200);}
  catch{setNotice('Clipboard permission unavailable. Use Open Overpass Turbo instead.');}
 };
 const launch=()=>{
  const url='https://overpass-turbo.eu/?Q='+encodeURIComponent(QUERY);
  window.open(url,'_blank','noopener,noreferrer');
  setNotice('Overpass Turbo opened with the Marina–Triplicane query.');
 };
 return <div className="stage-one-wrap">
  <button className="stage-one-launch" onClick={()=>setOpen(v=>!v)} aria-expanded={open}>
   <span className="stage-one-pulse"/> MARINA DATA SETUP <span className="stage-one-chevron">{open?'−':'+'}</span>
  </button>
  {open&&<section className="stage-one-panel" aria-label="Marina Triplicane OSM data preparation">
   <div className="stage-one-head"><div><small>STAGE 01 · OPENSTREETMAP</small><h3>Marina – Triplicane pilot</h3></div><button onClick={()=>setOpen(false)} aria-label="Close">×</button></div>
   <p className="stage-one-description">Prepare the real geographic source data for the Chennai 3D reconstruction. No generated buildings are added at this stage.</p>
   <div className="stage-one-bbox"><span>BOUNDING BOX · WGS84</span><code>S {BBOX.south.toFixed(5)} · W {BBOX.west.toFixed(5)}</code><code>N {BBOX.north.toFixed(5)} · E {BBOX.east.toFixed(5)}</code><small>Approximately 2 km × 2 km</small></div>
   <div className="stage-one-actions"><button className="stage-one-primary" onClick={launch}>OPEN OVERPASS TURBO ↗</button><button className="stage-one-secondary" onClick={copy}>{copied?'COPIED ✓':'COPY QUERY'}</button></div>
   <ol className="stage-one-steps"><li>Wait for Overpass Turbo to finish running the query.</li><li>Choose <b>Export → Data → download as GeoJSON</b>.</li><li>Save as <b>marina_triplicane_buildings.geojson</b>.</li><li>Check that the file is under 15 MB, then attach it here for validation.</li></ol>
   <div className="stage-one-hold"><b>IMPORT STATUS</b><span>Waiting for your GeoJSON file</span></div>
   {notice&&<p className="stage-one-notice" role="status">{notice}</p>}
   <p className="stage-one-credit">© OpenStreetMap contributors · Data is not yet imported into the 3D scene.</p>
  </section>}
 </div>;
}
