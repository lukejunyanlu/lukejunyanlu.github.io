import * as THREE from 'three';

// Screen-relative movement avoids the near-horizon ray/plane singularity.
// A critically damped follow and friction give the casters weight. Every input
// shares the same collision constraints; reduced motion removes the inertia.
export function createChairDrag({canvas,camera,controls,chair,home,hitTest,onMode,onMoved,onStart,onClick,clickData,reducedMotion=false}){
  let selected=false,drag=null,blocked=false,reduced=!!reducedMotion;
  const touches=new Set(),goal=chair.position.clone(),velocity=new THREE.Vector3();
  const bounds={x:[-2.99,2.99],z:[-2.05,2.15]};
  const omega=18,damping=.9,maxSpeed=3.2,friction=8,maxReleaseSpeed=2;
  function free(x,z){
    if(x>=-2.20&&x<=3.20&&z<-.04)return false;
    if(x< -1.18&&z< -1.26)return false;
    if(Math.hypot(x-3.05,z-1.85)<.78)return false;
    return true;
  }
  function slide(from,x,z){
    const next=from.clone();x=THREE.MathUtils.clamp(x,...bounds.x);z=THREE.MathUtils.clamp(z,...bounds.z);
    const dx=x-next.x,dz=z-next.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.035));
    for(let i=0;i<n;i++){
      const nx=next.x+dx/n,nz=next.z+dz/n;
      if(free(nx,nz)){next.x=nx;next.z=nz;}
      else if(free(nx,next.z))next.x=nx;
      else if(free(next.x,nz))next.z=nz;
    }
    return next;
  }
  function stop(){velocity.set(0,0,0);goal.copy(chair.position);}
  function moveBy(x,z){stop();chair.position.copy(slide(chair.position,chair.position.x+x,chair.position.z+z));goal.copy(chair.position);mode(true);onMoved();}
  function mode(value){selected=!!value;if(!selected)stop();onMode(selected);}
  function finish(cancel=false){
    if(!drag)return;const old=drag;drag=null;
    if(cancel||reduced||!old.moved)stop();else{velocity.clampLength(0,maxReleaseSpeed);goal.copy(chair.position);}
    if(canvas.hasPointerCapture(old.id))canvas.releasePointerCapture(old.id);
    controls.enabled=!blocked;canvas.style.cursor='grab';if(old.moved)onMoved();else if(!cancel)onClick?.(old.click);
  }
  function down(e){
    touches.add(e.pointerId);
    if(drag&&touches.size>1){blocked=true;finish(true);controls.enabled=false;}
    if(blocked){e.preventDefault();e.stopImmediatePropagation();return;}
    if(touches.size!==1||e.button!==0||hitTest(e)!=='chair')return;
    e.preventDefault();e.stopImmediatePropagation();onStart();stop();
    const damping=controls.enableDamping;controls.enableDamping=false;controls.update();controls.enableDamping=damping;controls.enabled=false;
    const toward=camera.position.clone().sub(controls.target);toward.y=0;toward.normalize();
    const right=new THREE.Vector3(toward.z,0,-toward.x),r=canvas.getBoundingClientRect();
    const grab=chair.position.clone();grab.y=.9;
    const units=2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.position.distanceTo(grab)/r.height;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,right,toward,units,moved:false,click:clickData?.(e)};
    canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});canvas.style.cursor='grabbing';
  }
  function moving(e){
    if(blocked){e.preventDefault();e.stopImmediatePropagation();return;}
    if(!drag||e.pointerId!==drag.id)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6&&!drag.moved)return;
    if(!drag.moved)mode(true);drag.moved=true;
    const delta=drag.right.clone().multiplyScalar((e.clientX-drag.lastX)*drag.units).addScaledVector(drag.toward,(e.clientY-drag.lastY)*drag.units*1.65);
    drag.lastX=e.clientX;drag.lastY=e.clientY;
    const proposed=goal.clone().add(delta),lead=proposed.clone().sub(chair.position).clampLength(0,.65);
    goal.copy(slide(chair.position,chair.position.x+lead.x,chair.position.z+lead.z));
    if(reduced){chair.position.copy(goal);velocity.set(0,0,0);}
  }
  function up(e){touches.delete(e.pointerId);if(drag&&e.pointerId===drag.id){e.stopImmediatePropagation();finish();}if(blocked){e.stopImmediatePropagation();if(!touches.size){blocked=false;controls.enabled=true;}}}
  function cancel(e){touches.delete(e.pointerId);if(drag&&e.pointerId===drag.id){e.stopImmediatePropagation();finish(true);}if(!touches.size){blocked=false;controls.enabled=true;}}
  function key(e){if(!selected)return;const deltas={ArrowLeft:[-.18,0],ArrowRight:[.18,0],ArrowUp:[0,-.18],ArrowDown:[0,.18]};if(deltas[e.key]){e.preventDefault();e.stopImmediatePropagation();moveBy(...deltas[e.key]);}else if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish(true);mode(false);}}
  function update(dt){
    if(reduced)return;
    const n=Math.max(1,Math.ceil(dt/(1/120))),h=dt/n;
    for(let i=0;i<n;i++){
      if(drag){velocity.x+=(omega*omega*(goal.x-chair.position.x)-2*damping*omega*velocity.x)*h;velocity.z+=(omega*omega*(goal.z-chair.position.z)-2*damping*omega*velocity.z)*h;velocity.clampLength(0,maxSpeed);}
      else{velocity.multiplyScalar(Math.exp(-friction*h));if(velocity.lengthSq()<.000025){stop();break;}}
      const dx=velocity.x*h,dz=velocity.z*h,next=slide(chair.position,chair.position.x+dx,chair.position.z+dz);
      if(Math.abs(next.x-chair.position.x-dx)>.00001)velocity.x=0;
      if(Math.abs(next.z-chair.position.z-dz)>.00001)velocity.z=0;
      chair.position.copy(next);
    }
    if(!drag)goal.copy(chair.position);
  }
  for(const [type,fn] of [['pointerdown',down],['pointermove',moving],['pointerup',up],['pointercancel',cancel],['keydown',key]])canvas.addEventListener(type,fn,true);
  return {get selected(){return selected;},get dragging(){return !!drag;},get blocking(){return blocked;},bounds,mode,moveBy,update,get velocity(){return velocity;},
    setReducedMotion(value){reduced=!!value;stop();},
    reset(){finish(true);stop();chair.position.copy(home);goal.copy(home);onMoved();},
    cancel(){finish(true);stop();touches.clear();blocked=false;controls.enabled=true;},
    diagnostics(){return {velocity:velocity.toArray(),goal:goal.toArray(),speed:velocity.length(),reduced,model:'weighted-follow-with-friction',maxReleaseTravel:maxReleaseSpeed/friction,friction,omega,maxSpeed};},
    dispose(){finish(true);for(const [type,fn] of [['pointerdown',down],['pointermove',moving],['pointerup',up],['pointercancel',cancel],['keydown',key]])canvas.removeEventListener(type,fn,true);}
  };
}
