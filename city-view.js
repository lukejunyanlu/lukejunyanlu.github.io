import * as THREE from 'three';

// An original Suzhou-inspired miniature city. No photograph or third-party
// asset is shipped. An off-axis camera looks through the physical window from
// the room camera's eye position, so depth layers show genuine parallax.
export function createCityView({renderer,compact,bounds}){
  const scene=new THREE.Scene(),eye=new THREE.PerspectiveCamera(40,1,.1,100);
  const target=new THREE.WebGLRenderTarget(compact?384:768,compact?512:1024,{depthBuffer:true});
  target.texture.colorSpace=THREE.SRGBColorSpace;

  // Matched portrait views adapted from the approved high-angle Suzhou concept.
  // Retain the procedural miniature until both plates are ready (or if either fails).
  const postcardScene=new THREE.Scene(),postcardEye=new THREE.Camera();
  const postcardUniforms={nightPlate:{value:null},dayPlate:{value:null},daylight:{value:0},twilight:{value:0},viewShift:{value:new THREE.Vector2()}};
  const postcardGeometry=new THREE.PlaneGeometry(2,2);
  const postcardMaterial=new THREE.ShaderMaterial({
    uniforms:postcardUniforms,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec2 glassUV;
      void main(){glassUV=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      uniform sampler2D nightPlate;
      uniform sampler2D dayPlate;
      uniform float daylight;
      uniform float twilight;
      uniform vec2 viewShift;
      varying vec2 glassUV;
      void main(){
        // Nearby banks move farther than the skyline when the room camera moves.
        float depth=1.-smoothstep(.22,.82,glassUV.y);
        vec2 uv=(glassUV-.5)*.955+.5+viewShift*(.25+.75*depth);
        uv=clamp(uv,vec2(.002),vec2(.998));
        vec3 night=texture2D(nightPlate,uv).rgb;
        vec3 day=texture2D(dayPlate,uv).rgb;
        float transition=clamp(daylight+.24*twilight,0.,1.);
        vec3 lit=mix(night,day,transition);
        lit=mix(lit,lit*vec3(1.14,1.025,.94),twilight*.62);
        gl_FragColor=vec4(lit,1.);
        #include <colorspace_fragment>
      }
    `
  });
  const postcardMesh=new THREE.Mesh(postcardGeometry,postcardMaterial);
  postcardMesh.frustumCulled=false;postcardScene.add(postcardMesh);
  let disposed=false,postcardReady=false,plateCount=0,plateFailed=false;
  const postcardTextures=[],postcardLoader=new THREE.TextureLoader();
  for(const [key,file] of [['nightPlate','suzhou-window-night.webp'],['dayPlate','suzhou-window-day.webp']]){
    postcardLoader.load(new URL('./'+file,import.meta.url).href,tex=>{
      if(disposed||plateFailed){tex.dispose();return;}
      tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
      postcardUniforms[key].value=tex;postcardTextures.push(tex);
      if(++plateCount===2){postcardReady=true;dirty=true;}
    },undefined,()=>{plateFailed=true;});
  }
  const previous=new THREE.Vector3(Infinity,Infinity,Infinity),glints=[],materials=new Map();let renders=0,dirty=true,lightSignature='',lightState={day:0,night:1,twilight:0};const lines=[];
  const material=(color)=>{if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.9}));return materials.get(color);};
  function block(x,y,z,w,h,d,color){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(color));m.position.set(x,y,z);scene.add(m);return m;}
  function glow(x,y,z,w,h,d,color='#cfba8e'){glints.push({x,y,z,w,h,d,color});}
  function line(points,color='#9eaebd'){
    const g=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));
    const m=new THREE.Line(g,new THREE.LineBasicMaterial({color}));scene.add(m);lines.push({material:m.material,base:new THREE.Color(color)});return m;
  }
  const skyCanvas=document.createElement('canvas');skyCanvas.width=256;skyCanvas.height=512;
  const sky=skyCanvas.getContext('2d'),gradient=sky.createLinearGradient(0,0,0,512);
  gradient.addColorStop(0,'#080f22');gradient.addColorStop(.65,'#1c2940');gradient.addColorStop(1,'#425052');sky.fillStyle=gradient;sky.fillRect(0,0,256,512);
  const skyTexture=new THREE.CanvasTexture(skyCanvas);skyTexture.colorSpace=THREE.SRGBColorSpace;scene.background=skyTexture;
  scene.fog=new THREE.Fog('#243647',18,65);
  const ambient=new THREE.HemisphereLight('#bdcfe0','#334447',2.2);scene.add(ambient);const moonlight=new THREE.DirectionalLight('#b6cae3',2.5);moonlight.position.set(-8,12,8);scene.add(moonlight);
  const moon=new THREE.Mesh(new THREE.CircleGeometry(.36,32),new THREE.MeshBasicMaterial({color:'#d9dfd9',fog:false}));moon.position.set(-6,8,-40);scene.add(moon);

  function tower(x,z,w,h,d,seed){
    const y=.68,colors=['#253d4c','#304354','#2b3b48','#354b55'];block(x,y+h/2,z,w,h,d,colors[seed%4]);
    block(x,y+h+.045,z,w*.88,.09,d*.88,'#3f525b');
    const rows=compact?Math.ceil(h*4):Math.ceil(h*7),cols=Math.max(2,Math.floor(w*7));
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)if((row*13+col*7+seed)%5<3){
      const yy=y+.12+row*(h-.2)/rows,xx=x-w*.43+col*w*.86/(cols-1);
      glow(xx,yy,z+d/2+.008,w*.055,.025,.012,(row+col+seed)%4?'#cbb991':'#7eaebd');
    }
    for(let row=0;row<rows;row+=2)glow(x+w/2+.008,y+.13+row*(h-.2)/rows,z,.012,.021,d*.78,'#718e9b');
    if(seed%3===0){glow(x-w*.48,y+h/2,z+d*.51,.014,h,.012,'#7b9ead');glow(x+w*.48,y+h/2,z+d*.51,.014,h,.012,'#7b9ead');}
  }
  for(let i=0;i<19;i++)tower(-13+i*1.55,-25-(i%3)*2,.75+(i%4)*.17,1.5+(i*7%9)*.19,.8+(i%2)*.4,i+1);
  for(const [x,z,w,h,d,seed] of [[-6.3,-12,1.1,2.5,.9,23],[-4.6,-16,1.2,3.1,1,24],[-3,-18,.8,2.8,.8,25],[3.5,-17,.9,2.7,.8,26],[5.4,-16,1.2,2.6,1.1,27],[7.3,-13,1,2.2,.8,28],[.6,-6.8,.82,1.45,.72,29],[3.55,-7.8,1,1.9,.85,30]])tower(x,z,w,h,d,seed);

  // A stylized Gate to the East: curved opening, blue facade, fine warm edges.
  const gateX=1.7,gateY=.68,gateZ=-14;
  const shape=new THREE.Shape();shape.moveTo(-1,0);shape.lineTo(-1.05,3.65);shape.quadraticCurveTo(0,3.82,1.05,3.65);shape.lineTo(1,0);shape.lineTo(.45,0);shape.bezierCurveTo(.5,1.4,.4,2.7,0,2.85);shape.bezierCurveTo(-.4,2.7,-.5,1.4,-.45,0);shape.closePath();
  const gate=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.5,bevelEnabled:false,curveSegments:20}),material('#21445a'));gate.position.set(gateX,gateY,gateZ);scene.add(gate);
  const outline=shape.getPoints(45).map(p=>[gateX+p.x,gateY+p.y,gateZ+.515]);line(outline,'#d1c6a6');
  for(let row=0;row<26;row++){
    const y=.1+row*.137,gap=y<2.85?.49*Math.sqrt(Math.max(0,1-(y/2.85)**2)):0;
    if(gap>0){const w=1.02-gap;glow(gateX-(1.02+gap)/2,gateY+y,gateZ+.52,w,.012,.012,row%3?'#6b93a7':'#c2c6b5');glow(gateX+(1.02+gap)/2,gateY+y,gateZ+.52,w,.012,.012,row%3?'#6b93a7':'#c2c6b5');}
    else glow(gateX,gateY+y,gateZ+.52,2.05,.012,.012,row%3?'#6b93a7':'#c2c6b5');
  }
  // A tapered distant tower and a small lakeside observation wheel.
  for(let i=0;i<7;i++)block(5.4,.68+.68*i+.34,-24,.75-i*.055,.68,.7-i*.04,'#334a59');
  line([[5.02,.7,-23.6],[5.25,5.36,-23.6],[5.55,5.36,-23.6],[5.78,.7,-23.6]],'#b7c4bc');
  const crown=new THREE.Mesh(new THREE.TorusGeometry(.2,.025,5,24),new THREE.MeshBasicMaterial({color:'#dacfb5'}));crown.position.set(5.4,5.5,-24);crown.scale.y=1.5;scene.add(crown);
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(.65,.018,5,40),new THREE.MeshBasicMaterial({color:'#75bbc5'}));wheel.position.set(4.1,1.55,-17);scene.add(wheel);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;line([[4.1,1.55,-17],[4.1+Math.sin(a)*.65,1.55+Math.cos(a)*.65,-17]],'#516f87');}
  line([[3.8,.68,-17],[4.1,1.55,-17],[4.4,.68,-17]],'#b8b9a3');

  const water=new THREE.Mesh(new THREE.PlaneGeometry(65,65),new THREE.MeshBasicMaterial({color:'#122938'}));water.rotation.x=-Math.PI/2;water.position.set(0,.64,-16);scene.add(water);
  // Irregular horizontal streaks are original geometry, viewed in perspective.
  for(let i=0;i<(compact?75:150);i++){
    const z=-3.5-(i*1.71%22),x=Math.sin(i*2.17)*11,w=.08+(i%7)*.055;
    glow(x,.65,z,w,.004,.022,i%4?'#274854':'#3c646a');
  }
  for(let i=0;i<34;i++){const z=-5.5-i*.23,x=gateX+Math.sin(i*2.13)*.5;glow(x,.656,z,.25+(i%4)*.19,.004,.035,i%3?'#53665d':'#8d8465');}
  for(let i=0;i<24;i++)glow(-8+i*.65,.71,-19,.12,.035,.06,i%3?'#b09972':'#8caeb4');
  const instanced=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:'#ffffff'}),glints.length),matrix=new THREE.Matrix4(),quaternion=new THREE.Quaternion(),color=new THREE.Color();
  glints.forEach((v,i)=>{matrix.compose(new THREE.Vector3(v.x,v.y,v.z),quaternion,new THREE.Vector3(v.w,v.h,v.d));instanced.setMatrixAt(i,matrix);instanced.setColorAt(i,color.set(v.color));});scene.add(instanced);
  const skyline=new THREE.Group();for(const o of [...scene.children])if(o.isMesh||o.isLine)skyline.add(o);skyline.scale.y=.65;skyline.position.y=-.8;scene.add(skyline);
  const features={near:[.6,2.1*.65-.8,-6.8],gate:[gateX,3.2*.65-.8,gateZ],far:[5.4,4.7*.65-.8,-24]};
  const colorMix=(night,day,dusk,l)=>new THREE.Color(night).lerp(new THREE.Color(day),l.day).lerp(new THREE.Color(dusk),l.twilight*.78);
  function setLighting(l){const signature=[l.day,l.night,l.twilight].map(v=>v.toFixed(3)).join(',');if(signature===lightSignature)return;lightSignature=signature;lightState={...l};dirty=true;
    const gradient=sky.createLinearGradient(0,0,0,512);gradient.addColorStop(0,'#'+colorMix('#080f22','#77a7c4','#474b72',l).getHexString());gradient.addColorStop(.65,'#'+colorMix('#1c2940','#b8cdd3','#c18f83',l).getHexString());gradient.addColorStop(1,'#'+colorMix('#425052','#e2dfc6','#efba83',l).getHexString());sky.fillStyle=gradient;sky.fillRect(0,0,256,512);skyTexture.needsUpdate=true;
    scene.fog.color.copy(colorMix('#243647','#bacbd0','#bb9e98',l));ambient.intensity=2.2+l.day*.6;moonlight.intensity=2.5+l.day;moonlight.color.copy(colorMix('#b6cae3','#fff1d9','#ffd0a0',l));moon.visible=l.night>.1;moon.material.color.set('#d9dfd9').multiplyScalar(l.night);water.material.color.copy(colorMix('#122938','#6995a5','#866c73',l));
    for(const [base,mat] of materials)mat.color.set(base).lerp(new THREE.Color('#a4b4b8'),l.day*.3);instanced.material.color.setScalar(.2+.8*l.night+.35*l.twilight);for(const line of lines)line.material.color.copy(line.base).multiplyScalar(.5+.5*l.night);crown.material.color.set('#dacfb5').multiplyScalar(.5+.5*l.night);wheel.material.color.set('#75bbc5').multiplyScalar(.5+.5*l.night);
  }
  function update(camera){
    if(!dirty&&previous.distanceToSquared(camera.position)<1e-8)return;dirty=false;
    previous.copy(camera.position);eye.position.copy(camera.position);eye.rotation.set(0,0,0);eye.updateMatrixWorld(true);
    // Clip at the window plane so outside geometry cannot appear inside the room.
    const d=Math.max(.2,eye.position.z-bounds.z),n=d+.005;
    eye.projectionMatrix.makePerspective((bounds.left-eye.position.x)*n/d,(bounds.right-eye.position.x)*n/d,(bounds.top-eye.position.y)*n/d,(bounds.bottom-eye.position.y)*n/d,n,100);
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();

    if(postcardReady){
      const u=postcardUniforms;
      u.daylight.value=lightState.day;u.twilight.value=lightState.twilight;
      u.viewShift.value.set(THREE.MathUtils.clamp((camera.position.x-.85)*.008,-.052,.052),THREE.MathUtils.clamp((camera.position.y-2.75)*.012,-.032,.032));
      const lastTarget=renderer.getRenderTarget();
      renderer.setRenderTarget(target);renderer.render(postcardScene,postcardEye);renderer.setRenderTarget(lastTarget);
      renders++;return;
    }
    const lastTarget=renderer.getRenderTarget();renderer.setRenderTarget(target);renderer.render(scene,eye);renderer.setRenderTarget(lastTarget);renders++;
  }
  return {texture:target.texture,update,setLighting,
    diagnostics(){return {method:postcardReady?'depth-weighted-suzhou-window':'off-axis-window-camera',illustration:postcardReady,lighting:{...lightState},renders,depths:[-6.8,-14,-24],features:Object.fromEntries(Object.entries(features).map(([k,v])=>{const p=new THREE.Vector3(...v).project(eye);return[k,{u:(p.x+1)/2,v:(p.y+1)/2}];})),geometryObjects:skyline.children.length,lightInstances:glints.length,resolution:[target.width,target.height]};},
    dispose(){disposed=true;postcardGeometry.dispose();postcardMaterial.dispose();postcardTextures.forEach(tex=>tex.dispose());scene.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});skyTexture.dispose();target.dispose();}
  };
}
