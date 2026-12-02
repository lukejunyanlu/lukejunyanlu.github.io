// IANA timezone rules supply CST/CDT and historical/future DST transitions.
// Never derive US Central time from the visitor's timezone or a fixed offset.
export const CENTRAL_ZONE='America/Chicago';
const formatter=new Intl.DateTimeFormat('en-US',{timeZone:CENTRAL_ZONE,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true,month:'short',day:'2-digit',timeZoneName:'short'});
export function centralTimeParts(value=Date.now()){
  const date=value instanceof Date?value:new Date(value);
  const p=Object.fromEntries(formatter.formatToParts(date).map(v=>[v.type,v.value]));
  return {display:p.hour+':'+p.minute,hour:Number(p.hour),minute:Number(p.minute),second:Number(p.second),period:p.dayPeriod,zone:p.timeZoneName,date:p.month.toUpperCase()+' '+p.day,timeZone:CENTRAL_ZONE,epoch:date.getTime()};
}
