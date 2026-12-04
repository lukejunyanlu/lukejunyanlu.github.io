import * as THREE from 'three';
import { campusDepth, createCampusMask } from './campus-depth.js?v=26';

// Composite genuinely occluding depth layers inside the window opening.
export function createCampusView({renderer,compact,bounds,controls}) {
  const target=new THREE.WebGLRenderTarget(compact?352:608,compact?464:800,{depthBuffer:false});
  target.texture.colorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene(), eye=new THREE.Camera();
  const geometry=new THREE.PlaneGeometry(2,2), plate=new THREE.Texture(), clean=new THREE.Texture(), mask=createCampusMask();
  const uniforms={plate:{value:plate},clean:{value:clean},layerMask:{value:mask},ready:{value:0},layersReady:{value:0},solar:{value:new THREE.Vector3(0,0,0)},offset:{value:new THREE.Vector2()},aperture:{value:new THREE.Vector2(.451,.700)}};
  const material=new THREE.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec2 frameUv;
      void main(){frameUv=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 frameUv;
      uniform sampler2D plate;
      uniform sampler2D clean;
      uniform sampler2D layerMask;
      uniform float ready;
      uniform float layersReady;
      uniform vec3 solar;
      uniform vec2 offset;
      uniform vec2 aperture;
      float lamp(vec2 p,vec2 c,vec2 size){
        vec2 q=(p-c)/size;
        return exp(-dot(q,q));
      }
      vec2 sampleUv(vec2 p){return clamp(p,.002,.998);}
      void main(){
        vec2 screen=vec2(.507,.480)+(frameUv-.5)*aperture;
        vec2 uv=sampleUv(screen+offset*vec2(.88,.82));
        vec3 base=texture2D(plate,uv).rgb;
        vec3 c=base;
        if(layersReady>.5){
          vec2 towerW=vec2(.61,.53),treeW=vec2(.39,.33),crownW=vec2(.21,.15);
          c=texture2D(clean,uv).rgb;
          vec2 t=sampleUv(screen+offset*towerW);
          vec2 l=sampleUv(screen+offset*treeW);
          vec2 f=sampleUv(screen+offset*crownW);
          float ta=texture2D(layerMask,t).r;
          float la=texture2D(layerMask,l).g;
          float fa=texture2D(layerMask,f).b;
          c=mix(c,texture2D(plate,t).rgb,ta);
          c=mix(c,texture2D(plate,l).rgb,la);
          c=mix(c,texture2D(plate,f).rgb,fa);
          // Move the painted light highlights with the layer that owns them.
          uv=mix(mix(mix(uv,t,ta),l,la),f,fa);
          c=mix(base,c,smoothstep(.001,.026,length(offset)));
        }
        c=mix(mix(vec3(.038,.054,.080),vec3(.091,.137,.224),frameUv.y),c,ready);
        float luminance=dot(c,vec3(.2126,.7152,.0722));
        float day=solar.x,night=solar.y,morning=solar.z;
        float sky=smoothstep(.71,.88,uv.y)*smoothstep(.015,.18,c.b-c.r);
        float left=1.-smoothstep(.06,.9,uv.x);
        float right=smoothstep(.10,.99,uv.x);
        float horizon=1.-smoothstep(.0,.24,abs(.72-uv.y));
        float warm=smoothstep(.025,.34,c.r-c.b)*smoothstep(.08,.41,luminance);
        float bulbs=max(max(lamp(uv,vec2(.298,.255),vec2(.035,.044)),lamp(uv,vec2(.527,.335),vec2(.031,.045))),
                        max(lamp(uv,vec2(.335,.365),vec2(.026,.036)),lamp(uv,vec2(.486,.377),vec2(.023,.030))));
        bulbs=max(bulbs,max(lamp(uv,vec2(.215,.390),vec2(.020,.025)),lamp(uv,vec2(.540,.409),vec2(.022,.025))));
        float amber=clamp(warm*(.16+.84*bulbs),0.,1.);
        vec3 noon=c*vec3(1.12,1.28,1.49)+vec3(.085,.102,.113)*(1.-c);
        noon=mix(noon,noon*vec3(.98,1.,1.11)+vec3(.015,.052,.09),sky*.77);
        noon=mix(noon,vec3(luminance*.76+.082,luminance*.73+.08,luminance*.62+.053),amber*.79);
        vec3 dawn=mix(c*vec3(.88,.91,1.04)+vec3(.026,.033,.049),noon,.21);
        dawn+=vec3(.117,.064,.038)*(left*.56+horizon*.44)*(.50+.5*sky);
        dawn=mix(dawn,dawn*vec3(.90,.93,1.02),right*.33*(1.-sky));
        vec3 dusk=c*(1.+vec3(.06,.023,-.019)*right);
        vec3 dark=c*vec3(.235,.290,.466)+vec3(.006,.012,.032);
        dark=mix(dark,c*vec3(.73,.55,.30)+vec3(.014,.006,0.),warm*(.40+.60*bulbs));
        vec3 lit=mix(mix(dusk,dawn,morning),noon,day);
        lit=mix(lit,dark,night);
        gl_FragColor=vec4(clamp(lit,0.,1.),1.);
        #include <colorspace_fragment>
      }
    `
  });
  const quad=new THREE.Mesh(geometry,material);quad.frustumCulled=false;scene.add(quad);
  const previous=new THREE.Vector3(Infinity,Infinity,Infinity), shift=uniforms.offset.value;
  const homeAzimuth=controls.getAzimuthalAngle(),homePolar=controls.getPolarAngle();
  let lastAzimuth=Infinity,lastPolar=Infinity;
  let image=null,backplate=null,disposed=false,dirty=true,renders=0,signature='',lighting={};
  new THREE.TextureLoader().load(new URL('./campus-panorama.webp',import.meta.url).href,texture=>{
    if(disposed){texture.dispose();return;}
    image=texture;image.colorSpace=THREE.SRGBColorSpace;
    uniforms.plate.value=image;uniforms.ready.value=1;dirty=true;
  });
  new THREE.TextureLoader().load(new URL('./campus-clean-backplate.webp',import.meta.url).href,texture=>{
    if(disposed){texture.dispose();return;}
    backplate=texture;backplate.colorSpace=THREE.SRGBColorSpace;
    uniforms.clean.value=texture;uniforms.layersReady.value=1;dirty=true;
  });
  function setLighting(value){
    const key=[value.day,value.night,value.twilight,value.morning].map(v=>v.toFixed(3)).join(',');
    if(key===signature)return;signature=key;lighting={...value};dirty=true;
    const morning=value.morning;
    uniforms.solar.value.set(value.day, value.night*(1-value.twilight*.62), morning*(.31+.69*value.twilight));
  }
  function orbitFraction(angle,home,min,max){
    return THREE.MathUtils.clamp((angle-home)/(angle<home?home-min:max-home),-1,1);
  }
  function update(camera){
    const azimuth=controls.getAzimuthalAngle(),polar=controls.getPolarAngle();
    if(!dirty&&previous.distanceToSquared(camera.position)<1e-7&&
      Math.abs(azimuth-lastAzimuth)<1e-5&&Math.abs(polar-lastPolar)<1e-5)return;
    dirty=false;previous.copy(camera.position);lastAzimuth=azimuth;lastPolar=polar;
    const distance=Math.max(4.8,camera.position.z-bounds.z),homeDistance=8.3-bounds.z;
    const spread=THREE.MathUtils.clamp((homeDistance/distance-1)*.11,-.05,.068);
    const width=.451+spread,height=.700+spread*.43;
    const edge=.012,cx=.507,cy=.480;
    // Map the entire allowed orbit onto the usable image area rather than
    // saturating a slope before the camera reaches an outer stop.
    const u=-orbitFraction(azimuth,homeAzimuth,controls.minAzimuthAngle,controls.maxAzimuthAngle);
    const v=orbitFraction(polar,homePolar,controls.minPolarAngle,controls.maxPolarAngle);
    const xRoom=(u<0?cx:1-cx)-edge-width*.5;
    const yRoom=(v<0?cy:1-cy)-edge-height*.5;
    // Each axis reaches the edge of the backplate at the orbit limit.
    shift.set(u*xRoom/.88,v*yRoom/.82);
    uniforms.aperture.value.set(width,height);
    const before=renderer.getRenderTarget();renderer.setRenderTarget(target);renderer.render(scene,eye);renderer.setRenderTarget(before);renders++;
  }
  return {texture:target.texture,setLighting,update,
    diagnostics(){return {method:'ua-campus-layered-orbit',illustration:!!image,layered:!!backplate,phase:lighting.phase,lighting:{...lighting},renders,viewShift:shift.toArray(),depthWeights:campusDepth,aperture:uniforms.aperture.value.toArray(),resolution:[target.width,target.height]};},
    dispose(){disposed=true;geometry.dispose();material.dispose();plate.dispose();clean.dispose();mask.dispose();image?.dispose();backplate?.dispose();target.dispose();}
  };
}
