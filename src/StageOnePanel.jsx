import React,{useState} from 'react';
import './stage-one.css';
const COMMANDS=[
'py -3 -m venv .venv',
'.venv\\Scripts\\Activate.ps1',
'python -m pip install -r scripts/cma/requirements.txt',
'python scripts/cma/prepare_cma.py --pbf data/source/india-latest.osm.pbf --boundary data/source/cma_boundary.geojson --out public/data/cma --tile-size-m 2000'
];
const SOURCES='India OSM PBF: https://download.geofabrik.de/asia/india-latest.osm.pbf\nOfficial expanded CMA boundary: obtain the 5,904 km² CMDA GeoJSON and save as data/source/cma_boundary.geojson. Do not substitute the old 1,189 km² boundary.';
export default function StageOnePanel(){
 const [open,setOpen]=useState(false),[copied,setCopied]=useState(''),[notice,setNotice]=useState('');
 const copy=async(value,label)=>{try{await navigator.clipboard.writeText(value);setCopied(label);setNotice(label+' copied.');setTimeout(()=>setCopied(''),2200);}catch{setNotice('Clipboard permission unavailable.');}};
 return <div className="stage-one-wrap">
 <button className="stage-one-launch" onClick={()=>setOpen(v=>!v)} aria-expanded={open}><span className="stage-one-pulse"/><span>CHENNAI METRO AREA · DATA PIPELINE</span><span className="stage-one-chevron">{open?'−':'+'}</span></button>
 {open&&<section className="stage-one-panel" aria-label="Chennai Metropolitan Area data pipeline">
 <div className="stage-one-head"><div><small>STAGE 01 · FULL CMA FOUNDATION</small><h3>Chennai Metropolitan Area</h3></div><button onClick={()=>setOpen(false)} aria-label="Close">×</button></div>
 <p className="stage-one-description">Full expanded CMA coverage: approximately 5,904 km² across Chennai, Tiruvallur, Kancheepuram, Chengalpattu and Ranipet regions. This replaces the Marina-only pilot. The official boundary polygon is required before clipping or claiming complete coverage.</p>
 <div className="stage-one-bbox"><span>DATA COVERAGE · EXPANDED CMA</span><code>5,904 km² · 5 districts</code><code>Buildings · roads · rail · water · landuse · POIs</code><small>Projected to UTM 44N for metric tiling; exported as WGS84 GeoJSON tiles.</small></div>
 <div className="stage-one-hold"><b>INPUT REQUIRED · OFFICIAL CMA BOUNDARY</b><span>Place the expanded 5,904 km² CMDA boundary file at data/source/cma_boundary.geojson. Do not use the older 1,189 km² boundary.</span></div>
 <div className="stage-one-actions"><button className="stage-one-primary" onClick={()=>copy(SOURCES,'SOURCE LINKS')}>{copied==='SOURCE LINKS'?'COPIED ✓':'COPY DATA SOURCES'}</button><button className="stage-one-secondary" onClick={()=>copy(COMMANDS.join('\n'),'COMMANDS')}>{copied==='COMMANDS'?'COPIED ✓':'COPY PIPELINE COMMANDS'}</button></div>
 <ol className="stage-one-steps"><li>Download the current <b>India OSM PBF</b> extract (about 1.6 GB).</li><li>Obtain the official expanded CMA boundary GeoJSON from CMDA or an authoritative government GIS source.</li><li>Save both files in <b>data/source/</b> using the names shown above.</li><li>Run the local pipeline. It clips features to the official polygon and creates 2 km geographic data tiles with a coverage manifest.</li><li>Review the manifest and missing-height statistics before generating and publishing 3D building tiles.</li></ol>
 <div className="stage-one-bbox"><span>WINDOWS POWERSHELL · RUN EACH LINE IN ORDER</span><pre className="stage-one-command">{COMMANDS.map((command,index)=><code key={index}>{command}</code>)}</pre><button className="stage-one-secondary stage-one-copy-commands" onClick={()=>copy(COMMANDS.join("\n"),"COMMANDS")}>{copied==="COMMANDS"?"COPIED ✓":"COPY ALL COMMANDS"}</button></div>
 <p className="stage-one-notice">3D status: global Cesium OSM buildings remain active. The local CMA dataset is not yet generated or loaded; no fake completion indicator is shown.</p>
 {notice&&<p className="stage-one-notice" role="status">{notice}</p>}
 <p className="stage-one-credit">OpenStreetMap contributors · ODbL attribution required. Source freshness depends on the downloaded PBF snapshot. Expanded CMA extent: approximately 5,904 km².</p>
 </section>}
 </div>;
}
