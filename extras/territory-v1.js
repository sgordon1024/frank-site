// Frank's territory: recorded photo and journal locations, never live GPS.
// Named coordinates are approximate city/area centers, not exact campsites.
import {states} from "./territory-states-v1.js";
const catalog = [
 ["near Elsie","Oregon",45.82,-123.50],["Tillamook","Oregon",45.47,-123.84],["Nestucca River country","Oregon",45.24,-123.49],["Pacific City","Oregon",45.22,-123.97],["near Silver Falls","Oregon",44.76,-122.50],["near Mt. Jefferson","Oregon",44.66,-121.96],
 ["Bend","Oregon",44.06,-121.31],["Sunriver","Oregon",43.88,-121.44],["Newberry area","Oregon",43.72,-121.23],["Redmond","Oregon",44.27,-121.17],["Oak Grove","Oregon",45.42,-122.64],
 ["Redding","California",40.59,-122.39],["Shingletown","California",40.49,-121.89],["Susanville","California",40.42,-120.65],["Reno area","Nevada",39.53,-119.81],["Truckee","California",39.33,-120.18],["Fresno","California",36.74,-119.79],["Kingsburg","California",36.51,-119.55],["Tehachapi","California",35.13,-118.45],["Apple Valley","California",34.50,-117.19],["Joshua Tree","California",34.13,-116.31],["Coachella Valley","California",33.70,-116.25]
];
const lookup = new Map(catalog.map(([name,state,lat,lon])=>[name.toLowerCase(),{name,state,lat,lon}]));
const normalize = s => String(s||"").trim().replace(/,\s*(Oregon|California|Nevada)$/i,"").toLowerCase();
function insideRing(lon,lat,ring){let yes=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [x,y]=ring[i],[a,b]=ring[j];if((y>lat)!=(b>lat)&&lon<(a-x)*(lat-y)/(b-y)+x)yes=!yes}return yes}
function stateAt(lon,lat){return Object.entries(states).find(([,polys])=>polys.some(p=>insideRing(lon,lat,p[0])&&!p.slice(1).some(r=>insideRing(lon,lat,r))))?.[0]}
export function collectStops(photos=[],timeline=[]){
 const found=new Map();
 function add(raw,date,lat,lon,source){
  if(!raw||!date)return;
  if(normalize(raw)==="sunriver and newberry area"){add("Sunriver",date,null,null,source);add("Newberry area",date,null,null,source);return;}
  const named=lookup.get(normalize(raw)),gps=Number.isFinite(lat)&&Number.isFinite(lon);
  if(!gps&&!named)return; // Do not fabricate coordinates for vague or unrecognized places.
  const state=named?.state||stateAt(lon,lat);if(!state)return;
  const name=named?.name||String(raw).replace(new RegExp(",\\s*"+state+"$","i"),"");
  const key=state+"|"+name.toLowerCase();
  let item=found.get(key);
  if(!item){item={name,state,first:date,lat:named?.lat??lat,lon:named?.lon??lon,gps:[],sources:new Set()};found.set(key,item)}
  if(date<item.first)item.first=date;
  item.sources.add(source);
  if(gps)item.gps.push([lat,lon]);
 }
 for(const p of photos)add(p.place,p.date,p.lat,p.lon,"photo");
 for(const t of timeline)if(t.status==="done")add(t.location,t.date,t.lat,t.lon,"journal");
 return [...found.values()].map(p=>({...p,lat:p.gps.length?p.gps.reduce((a,c)=>a+c[0],0)/p.gps.length:p.lat,lon:p.gps.length?p.gps.reduce((a,c)=>a+c[1],0)/p.gps.length:p.lon})).sort((a,b)=>a.first.localeCompare(b.first)||a.name.localeCompare(b.name)).map((p,i)=>({...p,number:i+1}));
}
const stateLabels={Oregon:[-120.5,44.05],California:[-119.45,37.5],Nevada:[-116.5,39.1]};
export function mapLayout(stops){
 const selected=[...new Set(stops.map(s=>s.state))];
 const points=selected.flatMap(s=>states[s].flat(2));
 const all=points.concat(stops.map(s=>[s.lon,s.lat]));
 const west=Math.min(...all.map(p=>p[0])),east=Math.max(...all.map(p=>p[0])),south=Math.min(...all.map(p=>p[1])),north=Math.max(...all.map(p=>p[1]));
 const W=440,H=520,pad=24,cos=Math.cos((north+south)/2*Math.PI/180),scale=Math.min((W-2*pad)/((east-west)*cos),(H-2*pad)/(north-south));
 const x0=(W-(east-west)*cos*scale)/2,y0=(H-(north-south)*scale)/2;
 const project=(lon,lat)=>[x0+(lon-west)*cos*scale,y0+(north-lat)*scale];
 const shapes=selected.map(state=>{
  const polys=states[state],d=polys.flatMap(poly=>poly.map(ring=>ring.map(([lon,lat],i)=>{const [x,y]=project(lon,lat);return (i?"L":"M")+x.toFixed(1)+" "+y.toFixed(1)}).join(" ")+" Z")).join(" ");
  const pts=polys[0][0],label=stateLabels[state]||[(Math.min(...pts.map(p=>p[0]))+Math.max(...pts.map(p=>p[0])))/2,(Math.min(...pts.map(p=>p[1]))+Math.max(...pts.map(p=>p[1])))/2];
  return {state,d,label:project(...label)};
 });
 const pins=stops.map(s=>{const [x,y]=project(s.lon,s.lat);return {...s,x,y}});
 const placed=[];
 for(const p of pins){
  const candidates=[];for(const distance of [15,23,32,43,56,72])for(const deg of [-45,45,-135,135,0,90,180,270]){const a=deg*Math.PI/180;candidates.push([p.x+Math.cos(a)*distance,p.y+Math.sin(a)*distance]);}
  const good=([x,y])=>x>12&&x<W-12&&y>12&&y<H-12&&placed.every(q=>Math.hypot(q.lx-x,q.ly-y)>22)&&pins.every(q=>Math.hypot(q.x-x,q.y-y)>10);
  const [lx,ly]=candidates.find(good)||candidates.filter(([x,y])=>x>12&&x<W-12&&y>12&&y<H-12).sort((a,b)=>Math.min(...placed.map(q=>Math.hypot(q.lx-b[0],q.ly-b[1])))-Math.min(...placed.map(q=>Math.hypot(q.lx-a[0],q.ly-a[1]))))[0]||[p.x,p.y];
  placed.push({...p,lx,ly});
 }
 return {W,H,shapes,pins:placed,selected};
}
export function createTerritory(E,React){
 const el=E.jsx, els=E.jsxs;
 return function Territory({photos,timeline}){
  const stops=React.useMemo(()=>collectStops(photos,timeline),[photos,timeline]);
  const layout=React.useMemo(()=>stops.length?mapLayout(stops):null,[stops]);
  const [active,setActive]=React.useState(null);
  if(!layout)return null;
  const {W,H,shapes,pins,selected}=layout;
  const paw=(p)=>els("g",{transform:"translate("+(p.x-5)+","+(p.y-5)+") scale(.72)",className:"tmap-paw",children:[el("ellipse",{cx:7,cy:9.5,rx:3.6,ry:3}),...[[2.7,5.6],[5.6,3.6],[8.4,3.6],[11.3,5.6]].map(([cx,cy],i)=>el("ellipse",{cx,cy,rx:1.5,ry:2},i))]});
  return els("section",{className:"tmap card territory-v1",children:[
   els("div",{className:"tmap-head",children:[el("h3",{children:"Frank’s Territory"}),el("span",{className:"mono",children:"everywhere the van has parked"})]}),
   els("div",{className:"territory-summary mono",children:[el("strong",{children:selected.length+" states"}),el("span",{children:" · "}),el("strong",{children:stops.length+" recorded places"})]}),
   els("svg",{viewBox:"0 0 "+W+" "+H,role:"img","aria-label":"Map of "+selected.join(", ")+" with "+stops.length+" recorded stops, listed below",children:[
    ...shapes.map(s=>el("path",{d:s.d,className:"tmap-outline",fillRule:"evenodd"},s.state)),
    ...shapes.map(s=>el("text",{x:s.label[0],y:s.label[1],className:"territory-state-label",textAnchor:"middle",children:s.state.toUpperCase()},s.state)),
    ...pins.map(p=>el("line",{x1:p.x,y1:p.y,x2:p.lx,y2:p.ly,className:"territory-leader"+(active===p.number?" selected":"")},p.number)),
    ...pins.map(p=>paw(p)),
    ...pins.map(p=>els("g",{className:"territory-pin"+(active===p.number?" selected":""),children:[el("circle",{cx:p.lx,cy:p.ly,r:10.5}),el("text",{x:p.lx,y:p.ly+.5,dominantBaseline:"middle",textAnchor:"middle",children:p.number}),el("title",{children:p.name+", "+p.state})]},p.number))
   ]}),
   el("div",{className:"territory-places",children:selected.map(state=>els("section",{className:"territory-state-group",children:[el("h4",{children:state}),el("ul",{children:stops.filter(p=>p.state===state).map(p=>el("li",{children:els("button",{type:"button",className:"territory-place"+(active===p.number?" selected":""),"aria-pressed":active===p.number,onClick:()=>setActive(a=>a===p.number?null:p.number),children:[el("span",{className:"territory-number mono",children:p.number}),el("span",{children:p.name})]})},p.number))})]},state))}),
   el("p",{className:"tmap-hint mono",children:"From photo GPS and journal entries. Named stops use approximate locations."})
  ]});
 };
}

