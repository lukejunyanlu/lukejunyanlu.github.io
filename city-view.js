import * as THREE from 'three';

// A low-poly lake diorama rendered through an off-axis window, not a backdrop.
export function createCityView({renderer,compact,bounds}) {
  const scene=new THREE.Scene(), eye=new THREE.PerspectiveCamera(40,1,.1,128);
  const target=new THREE.WebGLRenderTarget(compact?256:448,compact?336:592,{depthBuffer:true});
  target.texture.colorSpace=THREE.SRGBColorSpace;
  // The chosen overhead sketch is the primary view. Its composition is unchanged:
  // sample the skyline, lake and close garden at different rates as the eye moves.
  const sketchScene=new THREE.Scene(),sketchEye=new THREE.Camera();
  const u={nightPlate:{value:null},dayPlate:{value:null},daylight:{value:0},twilight:{value:0},shift:{value:new THREE.Vector2()}};
  const sketchMaterial=new THREE.ShaderMaterial({
    uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec2 viewUv;
      void main(){viewUv=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 viewUv;
      uniform sampler2D nightPlate;
      uniform sampler2D dayPlate;
      uniform float daylight;
      uniform float twilight;
      uniform vec2 shift;
      vec3 soften(sampler2D plate,vec2 uv){
        vec3 center=texture2D(plate,uv).rgb;
        vec2 px=vec2(1.6/672.,1.6/896.);
        vec3 surrounding=(texture2D(plate,uv+vec2(px.x,0.)).rgb+
                          texture2D(plate,uv-vec2(px.x,0.)).rgb+
                          texture2D(plate,uv+vec2(0.,px.y)).rgb+
                          texture2D(plate,uv-vec2(0.,px.y)).rgb)*.25;
        return mix(center,surrounding,.41);
      }
      void main(){
        // The right bank reaches farther up the image than the left foreground.
        // Broad depth transitions keep the roof and water reflections from breaking at seams.
        float bankReach=.53+.12*smoothstep(.55,.88,viewUv.x);
        float nearDepth=1.-smoothstep(bankReach-.25,bankReach+.08,viewUv.y);
        float lakeDepth=1.-smoothstep(.59,.80,viewUv.y);
        float parallax=.23+.24*lakeDepth+.53*nearDepth;
        vec2 uv=(viewUv-.5)*vec2(.868,.912)+.5+shift*parallax;
        uv=clamp(uv,vec2(.006),vec2(.994));
        vec3 color=mix(soften(nightPlate,uv),soften(dayPlate,uv),clamp(daylight+.23*twilight,0.,1.));
        float luma=dot(color,vec3(.2126,.7152,.0722));
        color=mix(color,vec3(luma),.058);
        color=mix(color,color*vec3(1.11,1.014,.93),twilight*.67);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }
    `
  });
  const sketchGeometry=new THREE.PlaneGeometry(2,2);
  const sketchMesh=new THREE.Mesh(sketchGeometry,sketchMaterial);
  sketchMesh.frustumCulled=false;sketchScene.add(sketchMesh);
  const loaded=[];let sketchReady=false,sketchFailed=false,disposed=false;
  const loader=new THREE.TextureLoader();
  for(const [name,path] of [['nightPlate','suzhou-window-night.webp'],['dayPlate','suzhou-window-day.webp']]){
    loader.load(new URL('./'+path,import.meta.url).href,texture=>{
      if(disposed||sketchFailed){texture.dispose();return;}
      texture.colorSpace=THREE.SRGBColorSpace;u[name].value=texture;loaded.push(texture);
      if(loaded.length===2){sketchReady=true;dirty=true;}
    },undefined,()=>{sketchFailed=true;});
  }

  const palettes={
    skyHigh:['#192b49','#789ebc','#676785'],skyLow:['#59677a','#e2cfb7','#d69880'],
    haze:['#3b4f68','#a8bfc9','#9c8288'],lake:['#254653','#709da8','#686d81'],
    ripple:['#52707a','#a3c3c3','#a68d8b'],shore:['#334c48','#779185','#686c63'],
    garden:['#3c584f','#8d9c71','#747564'],leaf:['#365b58','#688477','#5e6d67'],
    leafLight:['#4e6d60','#9da888','#828777'],stone:['#697477','#c9baa5','#b6a08c'],
    roof:['#2b394a','#526268','#4a5061'],post:['#936951','#98674e','#a7745a'],
    lantern:['#e8be80','#d5b993','#dfac86'],far:['#455971','#a1b1b8','#8b7c8e'],
    mid:['#485f75','#92a3ab','#827383'],gate:['#687d8d','#a9bcc2','#9a8c98'],
    trim:['#b7a580','#c7c2af','#c6a191'],roofRidge:['#5d6570','#798786','#716b78'],
    reed:['#4f695e','#a9a780','#837b66'],sill:['#d7a678','#94a8a8','#c59981'],
    waterGold:['#826b58','#b8b9a2','#a98c7c'],hill:['#4b5b6d','#abb6b2','#9b8c91']
  };
  const materials=Object.fromEntries(Object.keys(palettes).map(key=>[key,new THREE.MeshBasicMaterial({color:palettes[key][0],toneMapped:false})]));
  for(const k of ['roof','stone','garden','shore','gate']) materials[k].side=THREE.DoubleSide;
  scene.fog=new THREE.Fog(palettes.haze[0],18,85);
  const boxGeo=new THREE.BoxGeometry(1,1,1), leafGeo=new THREE.IcosahedronGeometry(1,0);
  function mesh(g,key,x,y,z,sx=1,sy=1,sz=1){
    const m=new THREE.Mesh(g,materials[key]);m.position.set(x,y,z);m.scale.set(sx,sy,sz);scene.add(m);return m;
  }
  const box=(x,y,z,w,h,d,key)=>mesh(boxGeo,key,x,y,z,w,h,d);
  function repeatedBoxes(key,items){
    const group=new THREE.InstancedMesh(boxGeo,materials[key],items.length),dummy=new THREE.Object3D();
    items.forEach(([x,y,z,w,h,d,angle=0],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(0,angle,0);
      dummy.scale.set(w,h,d);dummy.updateMatrix();group.setMatrixAt(i,dummy.matrix);
    });
    group.instanceMatrix.needsUpdate=true;scene.add(group);return group;
  }
  function flatPolygon(coords,y,key){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(coords.flatMap(([x,z])=>[x,y,z]),3));
    g.setIndex(THREE.ShapeUtils.triangulateShape(coords.map(([x,z])=>new THREE.Vector2(x,z)),[]).flat());
    return mesh(g,key,0,0,0);
  }
  const skyCanvas=document.createElement('canvas');skyCanvas.width=4;skyCanvas.height=256;
  const sky=skyCanvas.getContext('2d'),skyTexture=new THREE.CanvasTexture(skyCanvas);
  skyTexture.colorSpace=THREE.SRGBColorSpace;scene.background=skyTexture;
  const gardenStart=scene.children.length;
  const lake=mesh(new THREE.PlaneGeometry(135,120),'lake',0,-.76,-31);
  lake.rotation.x=-Math.PI/2;
  flatPolygon([[-38,-3],[-38,-12],[-5,-11],[-1.6,-9.4],[.25,-8.1],[2.4,-7.8],[3.9,-7.3],[4.25,-6.55],[3.45,-5.1],[2.1,-4.3],[-1.2,-3.7]],-.43,'shore');
  flatPolygon([[-30,-3.8],[-30,-10],[-4,-10],[-1.4,-8.75],[.5,-7.67],[2.5,-7.45],[3.57,-7],[3.82,-6.58],[3.14,-5.48],[1.87,-4.8],[-1.4,-4.15]],-.40,'garden');
  flatPolygon([[5.2,-12],[6.8,-10],[10,-8],[54,-7],[54,-17],[14,-19],[9.1,-17],[6.1,-14.3]],-.47,'shore');
  flatPolygon([[-50,-25],[-22,-22],[-5,-21],[3,-20.2],[15,-22],[50,-24],[50,-36],[-50,-35]],-.54,'shore');
  const bankEnd=scene.children.length;
  for(let i=0;i<46;i++){
    const x=-27+i*1.34, z=-35-(i%4)*5, w=3.6+(i%5)*.7;
    mesh(leafGeo,'hill',x,1.1+(i%4)*.18,z,w,1.9+(i%6)*.28,2.2);
  }
  const distantWindows=[];
  for(let i=0;i<26;i++){
    const x=-22+i*1.68, z=-24-(i%4)*2, h=1.1+(i*7%13)*.16;
    const width=.43+(i%4)*.18,depth=.65+(i%2)*.4;
    box(x,.05+h/2,z,width,h,depth,i%3===0?'mid':'far');
    if(i%4!==0)box(x,.075+h,z,width*.70,.045,depth*.68,'mid');
    if(i%3!==0) for(let row=0;row<3;row++) {
      if((i+row)%5===0)continue;
      distantWindows.push([x+(row%2-.5)*width*.42,.52+row*h*.21,z+depth/2+.008,width*.24,.047,.015]);
    }
  }
  repeatedBoxes('sill',distantWindows);

  // The lake's few geometric highlights provide depth cues rather than a detailed reflection.
  const shimmer=new THREE.InstancedMesh(boxGeo,materials.ripple,compact?42:72),dummy=new THREE.Object3D();
  for(let i=0;i<shimmer.count;i++){
    dummy.position.set(Math.sin(i*2.43)*14,-.749,-7.5-(i*1.93%14));
    dummy.scale.set(.18+(i*7%11)*.13,.012,.045+(i%4)*.022);
    dummy.updateMatrix();shimmer.setMatrixAt(i,dummy.matrix);
  }
  shimmer.instanceMatrix.needsUpdate=true;scene.add(shimmer);

  // Suzhou cues: the Gate to the East silhouette and a garden pavilion on the near shore.
  shimmer.position.y=.64;
  // A few thin reflections, projected on the lake surface at real depths.
  const lakeStreaks=[];
  for(let i=0;i<23;i++){
    const z=-8.4-i*.46,x=4.22+Math.sin(i*2.19)*(.55-i*.016);
    lakeStreaks.push([x,-.105,z,.17+(i*7%9)*.083,.008,.038+(i%3)*.019]);
  }
  repeatedBoxes('waterGold',lakeStreaks);
  const gateX=4.3,gateY=.08,gateZ=-20.3;
  const arch=new THREE.Shape();
  arch.moveTo(-1.02,0);arch.lineTo(-1.05,3.94);arch.quadraticCurveTo(0,4.18,1.05,3.94);
  arch.lineTo(1.02,0);arch.lineTo(.50,0);arch.bezierCurveTo(.53,1.68,.49,2.87,0,3.06);
  arch.bezierCurveTo(-.49,2.87,-.53,1.68,-.50,0);arch.closePath();
  mesh(new THREE.ExtrudeGeometry(arch,{depth:.43,bevelEnabled:false,curveSegments:9}),'gate',gateX,gateY,gateZ);
  for(const x of [-.91,.91])box(gateX+x,gateY+1.94,gateZ+.435,.038,3.86,.028,'trim');
  const pavilionStart=scene.children.length;
  const pavilionX=1.96,pavilionZ=-5.90;
  box(pavilionX,-.32,pavilionZ,1.6,.16,1.12,'stone');
  box(pavilionX+.17,-.365,pavilionZ+.81,.63,.085,.53,'stone');
  for(const dx of [-.51,.51])for(const dz of [-.34,.34])box(pavilionX+dx,.11,pavilionZ+dz,.085,.75,.08,'post');
  box(pavilionX,-.01,pavilionZ-.30,1.06,.095,.07,'post');
  box(pavilionX,.415,pavilionZ,1.15,.10,.78,'post');
  box(pavilionX,.24,pavilionZ+.33,.13,.17,.09,'lantern');
  const roof=new THREE.BufferGeometry();
  roof.setAttribute('position',new THREE.Float32BufferAttribute([
    -.88,.49,.62, 0,.36,.61, .88,.49,.62, .88,.49,-.62, 0,.36,-.61, -.88,.49,-.62,
    -.60,.61,.38, .60,.61,.38, .60,.61,-.38, -.60,.61,-.38, -.34,.91,0, .34,.91,0
  ],3));
  roof.setIndex([0,1,6,1,7,6,1,2,7,2,3,7,3,8,7,3,4,8,4,9,8,4,5,9,5,0,9,0,6,9,6,7,10,7,11,10,7,8,11,8,9,11,9,10,11,9,6,10]);
  mesh(roof,'roof',pavilionX,0,pavilionZ);
  box(pavilionX,.924,pavilionZ,.77,.039,.056,'roofRidge');
  for(const side of [-1,1]){
    const eave=new THREE.CatmullRomCurve3([
      new THREE.Vector3(-.89,.492,side*.62),new THREE.Vector3(-.46,.414,side*.615),
      new THREE.Vector3(0,.373,side*.613),new THREE.Vector3(.49,.423,side*.617),
      new THREE.Vector3(.89,.492,side*.62)
    ]);
    mesh(new THREE.TubeGeometry(eave,12,.018,5,false),'roofRidge',pavilionX,0,pavilionZ);
  }
  const rail=[];
  for(const z of [-.37,.365]){
    rail.push([pavilionX,.085,pavilionZ+z,1.06,.035,.044]);
    for(const x of [-.29,-.11,.11,.29])rail.push([pavilionX+x,-.04,pavilionZ+z,.035,.24,.043]);
  }
  repeatedBoxes('post',rail);
  function tree(x,z,size,i){
    box(x,-.28+size*.38,z,.055*size,size*.81,.056*size,'post');
    mesh(leafGeo,i%2?'leaf':'leafLight',x,-.25+size*.80,z,size*.46,size*.50,size*.38).rotation.y=i*.83;
    if(i%3!==1)mesh(leafGeo,'leaf',x-size*.23,-.25+size*.66,z+size*.07,size*.34,size*.34,size*.32).rotation.y=i*.41;
  }
  for(const [i,[x,z,s]] of [[-1.3,-4.35,1.02],[-.7,-5.0,1.2],[.11,-5.48,.95],[.62,-5.62,.78],[1,-6.7,1.12],[1.4,-6.48,.68],[3.28,-6.8,1.12],[3.65,-6.62,.71],[2.8,-7.04,.60],[7.2,-12,1.4],[8.28,-11,1.15],[9.31,-10,1.42],[-2.0,-7.3,.82],[-3.0,-8,.91],[-4.36,-8.0,1.08]].entries())tree(x,z,s,i);
  for(let i=0;i<12;i++)box(.05+i*.142,-.385,-5.11+Math.sin(i*.32)*.24,.127,.018,.19,'stone');
  const reeds=[],stones=[];
  for(let i=0;i<15;i++){
    const x=2.53+i*.096,z=-4.81-i*.103,h=.083+(i*7%9)*.018;
    reeds.push([x,-.421+h*.5,z,.022,h,.026,i*.34]);
    if(i%2===0) stones.push([x-.17,-.408,z-.08,.11+(i%3)*.035,.046,.076,i*.41]);
  }
  repeatedBoxes('reed',reeds);repeatedBoxes('stone',stones);

  for(const o of [...scene.children.slice(gardenStart,bankEnd), ...scene.children.slice(pavilionStart)]) o.position.y+=.64;
  const previous=new THREE.Vector3(Infinity,Infinity,Infinity);
  const features={near:[pavilionX,1.56,pavilionZ],gate:[gateX,4.18,gateZ],far:[.2,2.45,-38]};
  let renders=0,dirty=true,signature='',lightState={day:0,night:1,twilight:0};
  function setLighting(light){
    const key=[light.day,light.night,light.twilight].map(v=>v.toFixed(2)).join(',');
    if(key===signature)return;signature=key;lightState={...light};dirty=true;
    const mix=([night,day,twilight])=>new THREE.Color(night).lerp(new THREE.Color(day),light.day).lerp(new THREE.Color(twilight),light.twilight*.86);
    for(const [name,palette] of Object.entries(palettes)) materials[name].color.copy(mix(palette));
    scene.fog.color.copy(mix(palettes.haze));
    const gradient=sky.createLinearGradient(0,0,0,256);
    gradient.addColorStop(0,'#'+mix(palettes.skyHigh).getHexString());
    gradient.addColorStop(1,'#'+mix(palettes.skyLow).getHexString());
    sky.fillStyle=gradient;sky.fillRect(0,0,4,256);skyTexture.needsUpdate=true;
  }
  setLighting(lightState);
  function update(camera){
    if(!dirty&&previous.distanceToSquared(camera.position)<1e-7)return;
    dirty=false;previous.copy(camera.position);
    // Moderate the angular excursion to keep the scene readable at the ends of the orbit.
    eye.position.set(.8+(camera.position.x-.8)*.40,2.75+(camera.position.y-2.75)*.73,camera.position.z);
    eye.updateMatrixWorld(true);
    const d=Math.max(.2,eye.position.z-bounds.z),n=d+.006;
    eye.projectionMatrix.makePerspective((bounds.left-eye.position.x)*n/d,(bounds.right-eye.position.x)*n/d,(bounds.top-eye.position.y)*n/d,(bounds.bottom-eye.position.y)*n/d,n,128);
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    const lastTarget=renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    if(sketchReady){
      u.daylight.value=lightState.day;u.twilight.value=lightState.twilight;
      u.shift.value.set(
        THREE.MathUtils.clamp((camera.position.x-.8)*.019,-.060,.060),
        THREE.MathUtils.clamp((camera.position.y-2.75)*.022+(camera.position.z-8.3)*.0016,-.037,.037)
      );
      renderer.render(sketchScene,sketchEye);
    }else renderer.render(scene,eye);
    renderer.setRenderTarget(lastTarget);renders++;
  }
  return {texture:target.texture,update,setLighting,
    diagnostics(){return {method:sketchReady?'depth-layered-suzhou-sketch-a':'off-axis-low-poly-suzhou',illustration:sketchReady,viewShift:u.shift.value.toArray(),lighting:{...lightState},renders,depths:[pavilionZ,gateZ,-38],features:Object.fromEntries(Object.entries(features).map(([k,v])=>{const p=new THREE.Vector3(...v).project(eye);return [k,{u:(p.x+1)/2,v:(p.y+1)/2}];})),resolution:[target.width,target.height]};},
    dispose(){disposed=true;sketchGeometry.dispose();sketchMaterial.dispose();loaded.forEach(t=>t.dispose());const geometries=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);});geometries.forEach(g=>g.dispose());Object.values(materials).forEach(m=>m.dispose());skyTexture.dispose();target.dispose();}
  };
}
