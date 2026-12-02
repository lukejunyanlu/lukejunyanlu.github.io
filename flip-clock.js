import * as THREE from 'three';
import {centralTimeParts} from './central-time.js';

export function createFlipClock({reducedMotion=false}={}){
  const group=new THREE.Group(),textures=[],materials=[];
  let reduced=!!reducedMotion,stamp=-1,time=null,first=true;
  const material=(color)=>{const m=new THREE.MeshStandardMaterial({color,roughness:.72});materials.push(m);return m;};
  function box(w,h,d,color,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
  function canvasTexture(canvas){const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);return t;}
  function basic(map){const m=new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide});materials.push(m);return m;}
  box(.98,.44,.29,'#252b28',0,0,0);box(.92,.395,.018,'#141a18',0,.012,.151);
  for(const x of [-.29,.29])box(.12,.05,.18,'#5b4a36',x,-.245,0);
  const digits=Array.from({length:10},(_,n)=>{
    const c=document.createElement('canvas');c.width=192;c.height=256;const x=c.getContext('2d');
    x.fillStyle='#242b28';x.fillRect(0,0,192,256);x.fillStyle='#f1e1c2';x.font='600 210px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(String(n),96,135);
    const top=document.createElement('canvas');top.width=192;top.height=128;top.getContext('2d').drawImage(c,0,0,192,128,0,0,192,128);
    return {full:canvasTexture(c),top:canvasTexture(top)};
  });
  const cards=[-.276,-.112,.112,.276].map(x=>{
    const face=new THREE.Mesh(new THREE.PlaneGeometry(.145,.205),basic(digits[0].full));face.position.set(x,.07,.164);group.add(face);
    const hinge=new THREE.Group();hinge.position.set(x,.07,.168);group.add(hinge);
    const flap=new THREE.Mesh(new THREE.PlaneGeometry(.145,.1025),basic(digits[0].top));flap.position.y=.05125;hinge.add(flap);hinge.visible=false;
    box(.147,.004,.005,'#0f1512',x,.07,.173);
    return {face,hinge,flap,value:'0',progress:1};
  });
  for(const y of [.039,.105]){const dot=new THREE.Mesh(new THREE.CircleGeometry(.008,12),new THREE.MeshBasicMaterial({color:'#ddc49d'}));dot.position.set(0,y,.165);group.add(dot);materials.push(dot.material);}
  const label=document.createElement('canvas');label.width=640;label.height=128;const labelMap=canvasTexture(label),labelFace=new THREE.Mesh(new THREE.PlaneGeometry(.76,.12),basic(labelMap));labelFace.position.set(0,-.13,.165);group.add(labelFace);
  function refresh(epoch){
    time=centralTimeParts(epoch);const values=time.display.replace(':','');
    cards.forEach((c,i)=>{const value=values[i];if(c.value!==value){c.flap.material.map=digits[Number(c.value)].top;c.face.material.map=digits[Number(value)].full;c.value=value;c.progress=reduced||first?1:0;c.hinge.visible=c.progress<1;c.hinge.rotation.x=0;}});
    const x=label.getContext('2d');x.fillStyle='#141a18';x.fillRect(0,0,640,128);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#bda987';x.font='52px Arial';x.fillText(time.period,95,67);x.fillStyle='#f1e1c2';x.font='700 98px Arial';x.fillText(time.zone,425,67);labelMap.needsUpdate=true;first=false;
  }
  function update(dt=0,epoch=Date.now()){
    const current=Math.floor(epoch/1000);if(current!==stamp){stamp=current;refresh(epoch);}
    cards.forEach(c=>{if(c.progress<1){c.progress=Math.min(1,c.progress+dt/0.38);c.hinge.rotation.x=Math.PI*c.progress;c.hinge.visible=c.progress<1;}});
  }
  update();
  return {group,update,setReducedMotion(value){reduced=!!value;if(reduced)cards.forEach(c=>{c.progress=1;c.hinge.visible=false;});},diagnostics(){return {...time,style:'flip-desk',flipping:cards.filter(c=>c.progress<1).length,reduced};},dispose(){group.traverse(o=>o.geometry?.dispose());textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());}};
}
