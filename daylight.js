import {CENTRAL_ZONE,centralTimeParts} from './central-time.js';

// Approximate solar position for Tuscaloosa, Alabama, using NOAA's published
// fractional-year / equation-of-time formula. This is studio lighting, not
// a weather service or a live camera in Suzhou. No fixed CST/CDT offset.
export const LIGHT_LOCATION={name:'Tuscaloosa',latitude:33.21,longitude:-87.57,timeZone:CENTRAL_ZONE};
const rad=Math.PI/180,dayMs=86400000;
const civil=new Intl.DateTimeFormat('en-US',{timeZone:CENTRAL_ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export function centralCivil(epoch=Date.now()){
 const p=Object.fromEntries(civil.formatToParts(new Date(epoch)).map(x=>[x.type,x.value]));
 return Object.fromEntries(['year','month','day','hour','minute','second'].map(k=>[k,Number(p[k])]));
}
function terms(epoch){
 const d=new Date(epoch),year=d.getUTCFullYear(),n=Math.floor((Date.UTC(year,d.getUTCMonth(),d.getUTCDate())-Date.UTC(year,0,1))/dayMs)+1;
 const days=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/dayMs,h=d.getUTCHours()+d.getUTCMinutes()/60+d.getUTCSeconds()/3600;
 const g=2*Math.PI/days*(n-1+(h-12)/24);
 return {equation:229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),declination:.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g),utcMinutes:h*60};
}
export function solarDay(epoch=Date.now()){
 const c=centralCivil(epoch),midnight=Date.UTC(c.year,c.month-1,c.day),{equation,declination}=terms(midnight+12*3600000),lat=LIGHT_LOCATION.latitude*rad;
 const ha=Math.acos(clamp(Math.cos(90.833*rad)/(Math.cos(lat)*Math.cos(declination))-Math.tan(lat)*Math.tan(declination),-1,1))/rad;
 const noon=midnight+(720-4*LIGHT_LOCATION.longitude-equation)*60000;
 return {date:[c.year,String(c.month).padStart(2,'0'),String(c.day).padStart(2,'0')].join('-'),noon,sunrise:noon-ha*240000,sunset:noon+ha*240000,dayLengthHours:ha*8/60};
}
export function lightingAt(epoch=Date.now()){
 const {equation,declination,utcMinutes}=terms(epoch),lat=LIGHT_LOCATION.latitude*rad;
 const solarMinutes=((utcMinutes+equation+4*LIGHT_LOCATION.longitude)%1440+1440)%1440,ha=(solarMinutes/4-180)*rad;
 const altitude=Math.asin(clamp(Math.sin(lat)*Math.sin(declination)+Math.cos(lat)*Math.cos(declination)*Math.cos(ha),-1,1))/rad;
 const day=smooth(-5,14,altitude),night=1-smooth(-7,2,altitude),twilight=smooth(-9,-2,altitude)*(1-smooth(4,20,altitude));
 const sun=solarDay(epoch),phase=altitude>9?'day':altitude< -7?'night':epoch<sun.noon?'dawn':'dusk';
 return {epoch,day,night,twilight,altitude,phase,...sun,central:centralTimeParts(epoch),location:LIGHT_LOCATION.name};
}
export function previewEpoch(mode,now=Date.now()){
 const s=solarDay(now);
 if(mode==='predawn')return s.sunrise-45*60000;
 if(mode==='noon')return s.noon;
 if(mode==='dusk')return s.sunset+5*60000;
 if(mode==='night')return s.noon+12*3600000;
 return null;
}
