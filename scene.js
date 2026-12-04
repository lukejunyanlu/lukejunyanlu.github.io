import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { createChairDrag } from './chair-drag.js';
import { createCampusView } from './campus-view.js?v=26';
import { lightingAt } from './daylight.js';
import { createFlipClock } from './flip-clock.js';

export function createStudio({ canvas, stage, onSelect, onAction, reducedMotion, getTime=Date.now }) {
  const compact = matchMedia('(max-width: 760px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, compact ? 1.35 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(compact?50:36, 1, .1, 90);
  // Almost front-on, with a small downward angle to keep the floor readable.
  const home = { position: compact ? new THREE.Vector3(.9,2.85,11.15) : new THREE.Vector3(.8,2.75,8.3), target: compact?new THREE.Vector3(-.25,1.35,-.2):new THREE.Vector3(0,1.4,-.3) };
  const overview=compact?{position:new THREE.Vector3(1.1,4.6,21.3),target:new THREE.Vector3(0,1.4,-.2)}:home;
  camera.position.copy(home.position);
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(home.target);
  controls.enablePan = false;
  controls.enableDamping = !reducedMotion;
  controls.dampingFactor = .085;
  controls.minDistance = 5;
  controls.maxDistance = 22;
  controls.minPolarAngle = THREE.MathUtils.degToRad(58);
  controls.maxPolarAngle = THREE.MathUtils.degToRad(92);
  controls.rotateSpeed = .65;
  controls.zoomSpeed = .7;
  controls.minAzimuthAngle = THREE.MathUtils.degToRad(-25);
  controls.maxAzimuthAngle = THREE.MathUtils.degToRad(56);
  controls.update();
  // Wheel input scrolls the page; buttons and two-finger touch retain 3D zoom.
  canvas.addEventListener('wheel',e=>e.stopImmediatePropagation(),{capture:true,passive:true});
  const mats = new Map();
  function mat(color, options={}) {
    const key = color + JSON.stringify(options);
    if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: .86, ...options }));
    return mats.get(key);
  }
  function box(w,h,d,color,x,y,z,parent=scene,options={}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat(color,options));
    m.position.set(x,y,z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  function cyl(rt,rb,h,color,x,y,z,parent=scene,segments=12) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),mat(color));
    m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  }
  function sphere(r,color,x,y,z,parent=scene,options={}) {
    const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),mat(color,options));
    m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
  }
  function rod(a,b,r,color,parent=scene) {
    const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),v=to.clone().sub(from);
    const m=cyl(r,r,v.length(),color,...from.clone().add(to).multiplyScalar(.5).toArray(),parent,8);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()); return m;
  }
  function texture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
  function planeTexture(w,h,t,x,y,z,parent=scene){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));m.position.set(x,y,z);parent.add(m);return m;}
  const objects={};
  const hitObjects=[];
  function interactive(id, group){objects[id]=group;group.traverse(o=>{if(o.isMesh){o.userData.entry=id;hitObjects.push(o);}});}

  // Architectural shell: physical planks, skirting, and a cutaway pair of walls.
  box(7.35,.36,5.65,'#121824',0,-.2,0);
  box(7.39,.055,5.69,'#3d424b',0,-.03,0);
  const wood=['#8c6b50','#856247','#927254','#89694e','#947156','#806047'];
  const grain=texture(128,512,(c,w,h)=>{c.fillStyle='#b8a38b';c.fillRect(0,0,w,h);for(let i=0;i<70;i++){c.strokeStyle=i%2?'#6d523b30':'#f2e1c017';c.lineWidth=i%4===0?2:1;c.beginPath();c.moveTo(i*2,0);for(let y=0;y<=h;y+=16)c.lineTo(i*2+Math.sin(y*.014+i)*2,y);c.stroke();}});
  for(let x=0;x<12;x++)for(let z=0;z<4;z++){
    box(.595,.055,1.36,wood[(x+z*2)%wood.length],-3.28+x*.596,.02,-2.08+z*1.38,scene,{map:grain,roughness:.75});
  }
  const backWall=box(7.3,3.75,.16,'#365d4d',0,1.9,-2.73);
  const leftWall=box(.16,3.75,5.5,'#746f58',-3.65,1.9,0);
  box(7.35,.08,.25,'#425f55',0,3.81,-2.73);
  box(.25,.08,5.6,'#686853',-3.65,3.81,0);
  box(7.2,.14,.12,'#acaa91',0,.13,-2.6);
  box(.12,.14,5.4,'#959f91',-3.54,.13,0);
  // Tall industrial framing, inspired by the observed Supply room proportions.
  const windowBounds={left:.73,right:3.28,bottom:.22,top:3.57,z:-2.51};
  const windowGroup=new THREE.Group();scene.add(windowGroup);
  box(2.65,3.45,.12,'#181e35',2.005,1.895,-2.59,windowGroup);
  const cityView=createCampusView({renderer,compact,bounds:windowBounds,controls});
  const cityWindow=new THREE.Mesh(new THREE.PlaneGeometry(2.55,3.35),new THREE.MeshBasicMaterial({map:cityView.texture,toneMapped:false}));cityWindow.position.set(2.005,1.895,-2.51);windowGroup.add(cityWindow);
  for(const x of [.66,3.35])box(.13,3.57,.22,'#77715e',x,1.895,-2.41,windowGroup);
  for(const y of [.15,3.64])box(2.82,.13,.24,'#77715e',2.005,y,-2.41,windowGroup);
  for(const x of [2.005])box(.058,3.37,.115,'#4e544b',x,1.895,-2.35,windowGroup);
  for(const y of [1.28,2.43])box(2.56,.058,.115,'#4e544b',2.005,y,-2.35,windowGroup);
  box(2.83,.07,.30,'#95856b',2.005,.095,-2.34,windowGroup);

  // Bookshelf archive.
  const shelf=new THREE.Group();shelf.position.set(-2.5,0,-2.23);scene.add(shelf);
  box(1.5,2.8,.15,'#63484b',0,1.42,-.25,shelf);
  for(const x of [-.76,.76])box(.12,2.9,.59,'#aa795d',x,1.46,0,shelf);
  for(let j=0;j<5;j++)box(1.6,.09,.64,'#9b6e53',0,.12+j*.68,0,shelf);
  const bookColors=['#ba9a69','#c4ae8c','#7b8972','#a76d4e','#725b42','#d3bea0','#797554'];
  for(let row=0;row<3;row++)for(let i=0;i<(row===1?5:8);i++){
    const h=.38+((i*7+row*13)%6)*.035;
    const b=box(.1+(i%3)*.015,h,.36,bookColors[(i+row*3)%7],-.61+i*.16,.21+row*.68+h/2,.06,shelf);
    if(i===6)b.rotation.z=.09;
    if(!compact){box(.06,.018,.006,'#d9c2a3',b.position.x,b.position.y+.08,.244,shelf);
    box(.06,.013,.006,'#d9c2a3',b.position.x,b.position.y-.09,.244,shelf);}
  }
  for(let i=0;i<3;i++)box(.46,.09,.34,bookColors[i+2],.31,1.59+i*.09,.08,shelf);
  cyl(.13,.12,.25,'#8ca0a4',.47,2.32,.03,shelf);
  interactive('archive',shelf);

  // A broad work surface: record player at left, computer central, quiet space at right.
  const desk=new THREE.Group();desk.position.set(.5,0,-1.37);scene.add(desk);
  box(4.28,.16,1.61,'#b9855f',0,1.22,0,desk);
  box(4.35,.04,1.65,'#d0a079',0,1.32,0,desk);
  box(.8,1.08,.06,'#4e3425',1.45,.65,-.61,desk);
  for(const x of [1.07,1.83])box(.065,1.08,1.34,'#805433',x,.65,0,desk);
  const drawers=[];
  for(let i=0;i<3;i++){
    const drawer=new THREE.Group();drawer.position.set(1.45,.3+i*.33,.67);desk.add(drawer);drawers.push(drawer);
    box(.73,.29,.045,'#a2734b',0,0,0,drawer);box(.25,.025,.055,'#d4ac7a',0,.04,.045,drawer);
    box(.65,.025,1.05,'#674730',0,-.12,-.54,drawer);for(const x of [-.32,.32])box(.025,.22,1.05,'#775434',x,-.02,-.54,drawer);box(.65,.22,.025,'#775434',0,-.02,-1.05,drawer);
    box(.4,.035,.45,i===2?'#d7c8a9':'#5f6772',0,-.09,-.38,drawer);
    if(i===2)rod([-.15,-.06,-.5],[.19,-.06,-.32],.012,'#d1a653',drawer);
    interactive('drawer-'+i,drawer);
  }
  for(const z of [-.66,.66])box(.1,1.16,.1,'#94654f',-2.02,.65,z,desk);
  rod([-2.02,.35,.66],[-2.02,.35,-.66],.025,'#735246',desk);
  const computer=new THREE.Group();computer.position.set(-.48,1.36,-.22);desk.add(computer);
  box(1.06,.12,.72,'#c4b29a',0,.08,.05,computer);
  box(.31,.18,.32,'#b6a58d',0,.21,-.02,computer);
  box(1.02,.78,.67,'#baa991',0,.65,-.05,computer);
  box(.94,.72,.09,'#d2c0a5',0,.65,.307,computer);
  box(.77,.52,.025,'#373e49',0,.68,.362,computer);
  // Academic news sourced from the public CV (November 2026), pp. 1–2.
  const monitorNews=[
    ['JUL','JCOM STUDY PUBLISHED'],
    ['JUN','ICA TOP STUDENT PAPER'],
    ['APR','SSCA TOP STUDENT PAPER']
  ];
  const screen=texture(512,320,(c,w,h)=>{
    c.fillStyle='#102526';c.fillRect(0,0,w,h);
    c.fillStyle='#183837';c.fillRect(0,0,w,83);
    c.fillStyle='#e9fff3';c.font='700 48px monospace';c.fillText('NEWS',24,58);
    c.textAlign='right';c.fillStyle='#aae8c7';c.font='700 33px monospace';c.fillText('2026',w-24,57);c.textAlign='left';
    monitorNews.forEach(([date,title],i)=>{
      const y=140+i*70;
      c.fillStyle='#a1f4c7';c.font='700 30px monospace';c.fillText(date,24,y);
      c.fillStyle='#effbf0';c.font='700 27px monospace';c.fillText(title,114,y);
      if(i<monitorNews.length-1){c.fillStyle='#5c978153';c.fillRect(24,y+23,w-48,2);}
    });
    c.fillStyle='#ffffff05';for(let y=0;y<h;y+=4)c.fillRect(0,y,w,1);
  });
  planeTexture(.73,.46,screen,0,.68,.379,computer);
  box(.045,.026,.018,'#a9d8a4',.37,.36,.37,computer,{emissive:'#7cef9c',emissiveIntensity:.5});
  interactive('news',computer);
  const keyboard=box(.96,.065,.34,'#baa98e',-.48,1.37,.56,desk);keyboard.rotation.x=.06;
  if(!compact)for(let row=0;row<3;row++)for(let col=0;col<12;col++)box(.056,.017,.055,col%4?'#d5c2a1':'#b49e84',-.89+col*.073,1.412,.46+row*.08,desk);
  else for(let row=0;row<3;row++)box(.8,.017,.045,'#d5c2a1',-.48,1.412,.46+row*.08,desk);
  box(.32,.018,.045,'#d9c7a8',-.45,1.415,.69,desk);
  const mouse=sphere(.1,'#c9bda8',.30,1.4,.55,desk);mouse.scale.set(.7,.38,1);
  const pad=box(.38,.012,.4,'#655978',.30,1.35,.55,desk);
  // Brass desk lamp and the warm pool beneath it.
  const lampModel=new THREE.Group();lampModel.position.set(.64,0,-.06);desk.add(lampModel);
  cyl(.2,.22,.055,'#b38b4e',1.18,1.38,-.16,lampModel);
  rod([1.18,1.39,-.16],[1.18,2.03,-.2],.035,'#bc945e',lampModel);
  rod([1.18,2.03,-.2],[.92,2.22,-.2],.03,'#bc945e',lampModel);
  const shade=cyl(.16,.34,.23,'#b9965a',.89,2.16,-.2,lampModel,24);shade.rotation.z=-.15;
  const bulb=sphere(.09,'#ffe1a4',.89,2.04,-.2,lampModel,{emissive:'#ffb45c',emissiveIntensity:3});
  const lamp=new THREE.PointLight('#ffb363',7,5,2);lamp.position.set(2.03,2.03,-1.63);scene.add(lamp);
  const spot=new THREE.SpotLight('#ffc174',14,6,Math.PI/3,.75,1.4);spot.position.set(2.03,2.05,-1.63);spot.target.position.set(.7,.4,-1.1);spot.castShadow=!compact;spot.shadow.mapSize.set(1024,1024);spot.shadow.normalBias=.02;scene.add(spot,spot.target);interactive('lamp',lampModel);
  const deskClock=createFlipClock({reducedMotion}), clockScale=.85;
  deskClock.group.scale.setScalar(clockScale);
  // The desk top is y=1.34; the clock feet extend .27 units below its center.
  deskClock.group.position.set(.85,1.34+.27*clockScale,-.30);desk.add(deskClock.group);

  // A small cloth-bound teaching notebook leaning on the top shelf.
  const teachingBook=new THREE.Group();
  teachingBook.position.set(-.29,2.393,.145);teachingBook.rotation.x=1.36;
  teachingBook.scale.set(.70,.80,.87);shelf.add(teachingBook);
  box(.65,.018,.44,'#263c4b',0,.009,0,teachingBook);
  box(.62,.042,.414,'#e9dabb',.008,.031,0,teachingBook);
  box(.65,.018,.44,'#314e58',0,.061,0,teachingBook);
  box(.033,.070,.44,'#273f49',-.314,.035,0,teachingBook);
  const teachingCover=texture(400,340,(c,w,h)=>{
    c.fillStyle='#304653';c.fillRect(0,0,w,h);
    c.fillStyle='#293d4b';c.fillRect(0,0,35,h);
    c.strokeStyle='#dfbe86';c.lineWidth=5;c.strokeRect(54,27,w-86,h-54);
    c.fillStyle='#f5e2b6';c.font='700 64px sans-serif';c.textAlign='center';
    c.fillText('Teaching',210,147);c.fillText('Notes',210,222);
    c.fillStyle='#dfbe86';c.fillRect(168,258,84,4);
  });
  const teachingFace=planeTexture(.64,.437,teachingCover,0,.071,0,teachingBook);
  teachingFace.rotation.x=-Math.PI/2;
  interactive('teaching',teachingBook);

  // A worn rug and swivel chair create the front-to-back depth.
  box(3.3,.022,2.45,'#52677e',.25,.066,.55);
  for(const z of [-.58,1.66])box(3.12,.006,.034,'#b19291',.25,.082,z);
  for(const x of [-1.2,1.7])box(.034,.006,2.25,'#b19291',x,.082,.55);
  if(!compact)for(let i=0;i<24;i++){box(.018,.005,.08,'#9d8192',-1.26+i*.13,.078,-.71);box(.018,.005,.08,'#9d8192',-1.26+i*.13,.078,1.82);}
  const chairHome=new THREE.Vector3(.1,0,.28);
  const chair=new THREE.Group();chair.position.copy(chairHome);chair.rotation.y=-.22;scene.add(chair);
  cyl(.05,.05,.58,'#615568',0,.4,0,chair);
  const casters=[];
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;rod([0,.18,0],[Math.sin(a)*.43,.13,Math.cos(a)*.43],.038,'#6b5d6d',chair);
    const swivel=new THREE.Group();swivel.position.set(Math.sin(a)*.43,.14,Math.cos(a)*.43);swivel.rotation.y=a;chair.add(swivel);
    const wheelRig=new THREE.Group();wheelRig.position.set(0,-.017,.035);swivel.add(wheelRig);
    for(const x of [-.038,.038]){const wheel=cyl(.065,.065,.035,'#272e30',x,0,0,wheelRig,12);wheel.rotation.z=Math.PI/2;box(.006,.016,.032,'#69746e',x+(x<0?-.02:.02),.04,0,wheelRig);}
    box(.065,.045,.07,'#736e60',0,.025,.008,swivel);casters.push({swivel,wheelRig});
  }
  const seatRig=new THREE.Group();chair.add(seatRig);
  box(.87,.14,.77,'#a27042',0,.76,0,seatRig);
  const back=box(.87,.75,.15,'#8e5c36',0,1.17,.4,seatRig);back.rotation.x=-.08;back.userData.chairBack=true;
  const backPad=box(.75,.57,.05,'#ad7a4d',0,1.19,.30,seatRig);backPad.userData.chairBack=true;
  for(const x of [-.49,.49]){rod([x,.8,-.24],[x,.99,-.24],.025,'#4d4542',seatRig);box(.11,.06,.6,'#a37a4e',x,1,-.02,seatRig);}interactive('chair',chair);
  const chairHalo=new THREE.Mesh(new THREE.RingGeometry(.59,.62,48),new THREE.MeshBasicMaterial({color:'#d5e2db',transparent:true,opacity:.7,depthWrite:false,side:THREE.DoubleSide}));chairHalo.rotation.x=-Math.PI/2;chairHalo.position.y=.095;chairHalo.visible=false;scene.add(chairHalo);

  // Original decorative sketchbook; no personal photos or content portal.
  const album=new THREE.Group();album.position.set(0,.075,-.32);drawers[2].add(album);album.visible=false;
  box(.56,.035,.6,'#64454b',0,0,0,album);box(.52,.025,.56,'#e3d5bd',0,.027,0,album);
  const albumArt=texture(512,512,(c,w,h)=>{c.fillStyle='#e5d7bd';c.fillRect(0,0,w,h);c.fillStyle='#63767b';c.fillRect(24,36,220,350);c.fillStyle='#aaa793';c.beginPath();c.moveTo(24,386);c.lineTo(112,140);c.lineTo(244,386);c.fill();c.fillStyle='#9c6f57';c.fillRect(268,36,220,350);c.fillStyle='#d6b586';c.beginPath();c.arc(420,112,39,0,7);c.fill();c.fillStyle='#6b6258';c.fillRect(287,228,65,158);c.fillRect(366,176,67,210);c.fillStyle='#766350';c.font='20px monospace';c.fillText('STUDIO SKETCHES',70,458);});
  const albumPage=planeTexture(.49,.53,albumArt,0,.043,0,album);albumPage.rotation.x=-Math.PI/2;
  const albumCover=new THREE.Group();albumCover.position.set(-.28,.044,0);album.add(albumCover);
  box(.56,.025,.6,'#64454b',.28,0,0,albumCover);
  const coverArt=texture(256,300,(c,w,h)=>{c.fillStyle='#64454b';c.fillRect(0,0,w,h);c.strokeStyle='#d6ba8a';c.strokeRect(24,22,208,256);c.fillStyle='#e5d1ac';c.textAlign='center';c.font='24px Georgia';c.fillText('Studio',128,125);c.fillText('sketches',128,157);c.font='11px monospace';c.fillText('ORIGINAL DRAWINGS',128,240);});
  const coverFace=planeTexture(.51,.55,coverArt,.28,.014,0,albumCover);coverFace.rotation.x=-Math.PI/2;
  const insideCover=planeTexture(.51,.55,albumArt,.28,-.014,0,albumCover);insideCover.rotation.x=Math.PI/2;
  interactive('album',album);
  const drawerLabel=texture(256,48,(c,w,h)=>{c.fillStyle='#775337';c.fillRect(0,0,w,h);c.fillStyle='#d7bb8b';c.textAlign='center';c.font='19px monospace';c.fillText('SKETCHES',128,32);});
  planeTexture(.28,.05,drawerLabel,0,-.065,.026,drawers[2]);
  // The original record player now rests on the left side of the desktop.
  const stereo=new THREE.Group();stereo.position.set(-1.61,1.43,-.42);stereo.scale.setScalar(.92);desk.add(stereo);
  const player=new THREE.Group();stereo.add(player);
  box(1.13,.12,.65,'#182125',0,0,0,player,{roughness:.4});box(1.17,.045,.69,'#9b784f',0,-.075,0,player);
  const platter=new THREE.Group();platter.position.set(-.16,.08,0);player.add(platter);
  cyl(.292,.292,.025,'#070c11',0,0,0,platter,48);
  if(!compact)for(let i=0;i<7;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.14+i*.021,.0016,3,48),mat('#38434a'));ring.rotation.x=Math.PI/2;ring.position.y=.014;platter.add(ring);}
  cyl(.09,.09,.006,'#c89656',0,.019,0,platter,24);box(.035,.004,.065,'#e6d5b8',.035,.024,0,platter);cyl(.012,.012,.035,'#c8c1b0',0,.028,0,platter,8);
  const arm=new THREE.Group();arm.position.set(.35,.1,-.18);player.add(arm);cyl(.05,.05,.06,'#aaa695',0,0,0,arm);rod([0,.04,0],[-.06,.07,.21],.014,'#c6bca8',arm);rod([-.06,.07,.21],[-.19,.05,.28],.014,'#c6bca8',arm);box(.045,.025,.08,'#292f31',-.2,.048,.29,arm);
  box(.035,.015,.035,'#b1a07c',.44,.07,.18,player);const playerLED=box(.023,.016,.008,'#6f4930',.45,0,.33,player,{emissive:'#f4b36e',emissiveIntensity:.25});
  interactive('music',stereo);
  const glass=texture(256,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#9ebcdb09';c.beginPath();c.moveTo(30,0);c.lineTo(80,0);c.lineTo(256,210);c.lineTo(256,255);c.fill();c.fillStyle='#d1ddeb16';for(let i=0;i<34;i++)c.fillRect((i*67)%w,(i*37)%h,1,5+(i%3)*2);});
  const reflection=new THREE.Mesh(new THREE.PlaneGeometry(2.55,3.35),new THREE.MeshBasicMaterial({map:glass,transparent:true,depthWrite:false}));reflection.position.set(2.005,1.895,-2.32);windowGroup.add(reflection);

  // A split-leaf plant: curved leaf blades, visible stems, soil and a ribbed pot.
  const plant=new THREE.Group();plant.position.set(3.05,0,1.85);scene.add(plant);
  cyl(.27,.2,.42,'#b59879',0,.3,0,plant,32);cyl(.274,.274,.035,'#cfb79a',0,.5,0,plant,32);cyl(.25,.25,.015,'#4d4135',0,.52,0,plant,24);
  for(let i=0;i<16;i++){const a=i*Math.PI/8;rod([Math.sin(a)*.205,.1,Math.cos(a)*.205],[Math.sin(a)*.262,.48,Math.cos(a)*.262],.006,'#d3bea4',plant);}
  for(let i=0;i<(compact?7:11);i++){
    const a=i*2.39,ht=.9+(i%4)*.19,spread=.2+(i%3)*.09,end=[Math.sin(a)*spread,ht,Math.cos(a)*spread];
    rod([0,.5,0],[end[0]*.45,ht*.72,end[2]*.45],.013,'#466353',plant);rod([end[0]*.45,ht*.72,end[2]*.45],end,.01,'#557760',plant);
    const leafGroup=new THREE.Group();leafGroup.position.set(...end);leafGroup.rotation.set(-.48,a,.12*Math.sin(a));plant.add(leafGroup);
    const shape=new THREE.Shape();shape.moveTo(0,0);for(const [x,y] of [[-.32,.12],[-.5,.3],[-.14,.26],[-.57,.5],[-.52,.65],[-.15,.47],[-.42,.79],[0,1],[.42,.79],[.15,.47],[.52,.65],[.57,.5],[.14,.26],[.5,.3],[.32,.12],[0,0]])shape.lineTo(x,y);
    const geo=new THREE.ShapeGeometry(shape);const attr=geo.attributes.position;for(let j=0;j<attr.count;j++){const y=attr.getY(j);attr.setZ(j,Math.sin(y*Math.PI)*.18+Math.abs(attr.getX(j))*.12);}geo.computeVertexNormals();
    const leaf=new THREE.Mesh(geo,mat(i%2?'#4c806a':'#668b71',{side:THREE.DoubleSide,roughness:.62}));leaf.scale.set(.52,.53+(i%3)*.06,.52);leaf.castShadow=true;leafGroup.add(leaf);rod([0,.02,.015],[0,.48,.065],.005,'#a0b28b',leafGroup);
  }
  const art=new THREE.Group();art.position.set(-3.53,2.62,.42);art.rotation.y=Math.PI/2;scene.add(art);
  box(.89,1.17,.06,'#ac8c71',0,0,0,art);
  const print=texture(480,655,(c,w,h)=>{
    c.fillStyle='#e5dac3';c.fillRect(0,0,w,h);
    c.fillStyle='#657985';c.fillRect(38,35,w-76,h-117);
    c.fillStyle='#52443a';c.textAlign='center';c.font='600 17px Georgia,serif';
    c.fillText('CHANGBAI MOUNTAINS · MAY 2025',w/2,h-38);
  });
  const posterImage=new Image();
  posterImage.onload=()=>{
    const c=print.image.getContext('2d'),w=print.image.width,h=print.image.height;
    const iw=w-76,ih=h-117,ratio=iw/ih;
    let sw=posterImage.naturalWidth,sh=posterImage.naturalHeight;
    if(sw/sh>ratio)sw=sh*ratio;else sh=sw/ratio;
    c.drawImage(posterImage,(posterImage.naturalWidth-sw)*.5,(posterImage.naturalHeight-sh)*.63,sw,sh,38,35,iw,ih);
    print.needsUpdate=true;art.userData.changbai=true;
  };
  posterImage.src='./travel-02-03.webp';
  planeTexture(.77,1.05,print,0,0,.035,art);
  box(.5,.045,.34,'#c9bba1',1.55,1.38,-.91);rod([1.42,1.41,-.89],[1.68,1.41,-.86],.008,'#564454');
  const shadowTexture=texture(128,128,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,12,w/2,h/2,w/2);g.addColorStop(0,'#04041199');g.addColorStop(1,'#04041100');c.fillStyle=g;c.fillRect(0,0,w,h);});
  const grounding=new THREE.Mesh(new THREE.PlaneGeometry(12,10),new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false}));grounding.rotation.x=-Math.PI/2;grounding.position.y=-.4;scene.add(grounding);
  const ambient=new THREE.HemisphereLight('#ded4bd','#826348',1.25);scene.add(ambient);
  const moon=new THREE.DirectionalLight('#bac6cc',.95);moon.position.set(-1,8,4);moon.castShadow=true;moon.shadow.mapSize.set(compact?1024:2048,compact?1024:2048);moon.shadow.camera.left=-6;moon.shadow.camera.right=6;moon.shadow.camera.top=6;moon.shadow.camera.bottom=-6;moon.shadow.bias=-.0003;moon.shadow.normalBias=.025;scene.add(moon);
  const fill=new THREE.DirectionalLight('#edceb0',.65);fill.position.set(5,5,7);scene.add(fill);
  const warmFill=new THREE.PointLight('#f2c088',4.2,7);warmFill.position.set(-2.8,3,.5);scene.add(warmFill);
  const monitorLight=new THREE.PointLight('#8dd6e5',1.15,2.4);monitorLight.position.set(.15,2,-1);scene.add(monitorLight);
  const windowLight=new THREE.PointLight('#8e9fe4',1.2,4);windowLight.position.set(1.8,2.7,-2.15);scene.add(windowLight);
  const motes=new THREE.BufferGeometry();const positions=[];for(let i=0;i<(compact?9:25);i++)positions.push(Math.sin(i*12.3)*3,.6+(i*1.37%2.7),Math.cos(i*7.7)*2.2);motes.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  const dust=new THREE.Points(motes,new THREE.PointsMaterial({color:'#e1c5bb',size:.018,transparent:true,opacity:.35,depthWrite:false}));scene.add(dust);

  const anchors={news:new THREE.Vector3(.02,2.6,-1.21),archive:new THREE.Vector3(-2.49,1.05,-1.89),teaching:new THREE.Vector3(-2.8,2.66,-2.02)};
  const targets={teaching:teachingFace.getWorldPosition(new THREE.Vector3()),news:new THREE.Vector3(.02,2.04,-1.211),research:new THREE.Vector3(.02,1.96,-1.21),archive:new THREE.Vector3(-2.5,1.5,-2.1)};
  const raycaster=new THREE.Raycaster();const pointer=new THREE.Vector2();let pointerDown=null,animation=null,frame=0,running=true,active=null,multiTouch=false;
  const pointers=new Set();
  let motionReduced=!!reducedMotion,language='en',playing=false,chairTurned=false,chairTurns=0,lampOn=true,lastFrame=performance.now();
  let albumOpen=false;const drawerOpen=[false,false,false],motion={chair:0,album:0,drawers:[0,0,0]};
  const actionNames={en:{album:'Open travel album',chair:'Click backrest to turn · drag to roll',drawer:'Open / close drawer',lamp:'Adjust the lamp',music:'Play / pause record'},zh:{album:'打开旅行相册',chair:'点击椅背旋转 · 拖动滑行',drawer:'打开／收起抽屉',lamp:'调节台灯',music:'播放／暂停唱片'}};
  // Complete each accepted click before applying the next one. Positive Y is
  // counterclockwise from above; a flipped chair always returns clockwise.
  const chairQueue=[];let chairTurn=null,chairTarget=0;
  function beginChairTurn(){
    if(chairTurn||!chairQueue.length)return;
    const side=chairQueue.shift(),direction=chairTurned||side==='left'?-1:1;
    chairTarget=motion.chair+direction*Math.PI;
    chairTurn={from:motion.chair,to:chairTarget,elapsed:0,direction,side};
  }
  function advanceChairTurn(dt){
    let remaining=dt;
    while(chairTurn){
      const step=motionReduced?0:Math.min(remaining,.65-chairTurn.elapsed);
      chairTurn.elapsed=motionReduced ? .65 : chairTurn.elapsed+step;remaining-=step;
      const t=Math.min(chairTurn.elapsed/.65,1),ease=t*t*(3-2*t);
      motion.chair=THREE.MathUtils.lerp(chairTurn.from,chairTurn.to,ease);
      if(t<1)break;
      motion.chair=chairTurn.to;chairTurned=!chairTurned;chairTurns++;
      chairTurn=null;onAction?.('chair',chairTurned);beginChairTurn();
      if(!motionReduced&&remaining<=0)break;
    }
  }
  function interact(id,side='right'){

    if(id==='music'){onAction?.('music');return;}
    if(id==='album'){albumOpen=true;onAction?.('album',true);return;}
    if(id==='chair'){chairQueue.push(side==='left'?'left':'right');beginChairTurn();}
    else if(id.startsWith('drawer')){if(id==='drawer'){const open=!drawerOpen.some(Boolean);drawerOpen.fill(open);}else{const index=Number(id.split('-')[1]);drawerOpen[index]=!drawerOpen[index];}if(!drawerOpen[2])albumOpen=false;onAction?.('drawer',drawerOpen.some(Boolean));}
    else if(id==='lamp'){lampOn=!lampOn;bulb.material.emissiveIntensity=lampOn?3:.6;onAction?.('lamp',lampOn);}
  }
  // Keyboard controls follow the same state machine as pointer interactions.
  const objectButtons=[...document.querySelectorAll('[data-scene-action]')];
  const objectPosition=id=>id==='chair'?back.getWorldPosition(new THREE.Vector3()):id==='drawer'?drawers[2].getWorldPosition(new THREE.Vector3()):id==='lamp'?new THREE.Vector3(2.03,2.16,-1.63):platter.getWorldPosition(new THREE.Vector3());
  const albumLink=document.querySelector('#drawer-album-link');
  const labels=Object.fromEntries([...document.querySelectorAll('[data-object]')].map(el=>[el.dataset.object,el]));
  function resize(){const width=stage.clientWidth,height=stage.clientHeight;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();}
  const observer=new ResizeObserver(resize);observer.observe(stage);resize();
  function moveTo(pos,target){if(motionReduced){camera.position.copy(pos);controls.target.copy(target);controls.update();animation=null;}else animation={start:performance.now(),p0:camera.position.clone(),p1:pos.clone(),t0:controls.target.clone(),t1:target.clone()};}
  function focus(id){chairDrag.cancel();chairDrag.mode(false);active=id;const target=targets[id];if(!target)return;const narrow=matchMedia('(max-width:760px)').matches;const offset=new THREE.Vector3(3.6,2.1,6.3);if(narrow)offset.multiplyScalar(1.25);const aim=target.clone();if(!narrow)aim.x+=1.45;moveTo(target.clone().add(offset),aim);}
  function reset(){chairDrag.cancel();chairDrag.mode(false);active=null;moveTo(overview.position,overview.target);}
  function orbit(amount, vertical=0){animation=null;const offset=camera.position.clone().sub(controls.target),s=new THREE.Spherical().setFromVector3(offset);s.theta=THREE.MathUtils.clamp(s.theta+amount,controls.minAzimuthAngle,controls.maxAzimuthAngle);s.phi=THREE.MathUtils.clamp(s.phi+vertical,controls.minPolarAngle,controls.maxPolarAngle);camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(s));controls.update();}
  function zoom(amount){animation=null;const v=camera.position.clone().sub(controls.target);v.setLength(THREE.MathUtils.clamp(v.length()*amount,controls.minDistance,controls.maxDistance));camera.position.copy(controls.target).add(v);controls.update();}
  function pickHit(e){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);return raycaster.intersectObjects(hitObjects.filter(o=>o.userData.entry!=='album'||album.visible),false)[0];}
  function pick(e){return pickHit(e)?.object.userData.entry;}
  function chairClickSide(e){
    if(!pickHit(e)?.object.userData.chairBack)return null;
    const r=canvas.getBoundingClientRect(),center=back.getWorldPosition(new THREE.Vector3()).project(camera);
    return e.clientX<r.left+(center.x*.5+.5)*r.width?'left':'right';
  }
  canvas.addEventListener('pointerdown',e=>{pointers.add(e.pointerId);if(pointers.size>1)multiTouch=true;pointerDown={x:e.clientX,y:e.clientY,id:e.pointerId};animation=null;});
  canvas.addEventListener('pointerup',e=>{if(!multiTouch&&pointerDown&&pointerDown.id===e.pointerId&&Math.hypot(e.clientX-pointerDown.x,e.clientY-pointerDown.y)<6){const id=pick(e);if(id){if(targets[id])onSelect(id,canvas);else interact(id);}}pointers.delete(e.pointerId);if(!pointers.size)multiTouch=false;pointerDown=null;});
  canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);if(!pointers.size)multiTouch=false;pointerDown=null;});
  const tooltip=document.querySelector('#object-tooltip');
  const chairDrag=createChairDrag({canvas,camera,controls,chair,home:chairHome,hitTest:pick,reducedMotion:motionReduced,clickData:chairClickSide,onClick:side=>{if(side)interact('chair',side);},onMode:value=>{chairHalo.visible=value;onAction?.('chairMode',value);},onMoved:()=>onAction?.('chairMoved',chair.position.toArray()),onStart:()=>{animation=null;tooltip.hidden=true;}});
  canvas.addEventListener('pointermove',e=>{if(!pointerDown){const id=pick(e);canvas.style.cursor=id==='chair'?'grab':id?'pointer':'grab';const key=id?.startsWith('drawer')?'drawer':id;tooltip.hidden=!actionNames[language][key];if(!tooltip.hidden){const r=stage.getBoundingClientRect(),scale=r.width/stage.clientWidth;tooltip.textContent=actionNames[language][key];tooltip.style.left=Math.min((e.clientX-r.left)/scale+16,stage.clientWidth-155)+'px';tooltip.style.top=((e.clientY-r.top)/scale-36)+'px';}}});
  canvas.addEventListener('pointerleave',()=>tooltip.hidden=true);
  controls.addEventListener('start',()=>animation=null);
  canvas.addEventListener('keydown',e=>{const actions={ArrowLeft:()=>orbit(-.13),ArrowRight:()=>orbit(.13),ArrowUp:()=>orbit(0,-.08),ArrowDown:()=>orbit(0,.08),'+':()=>zoom(.88),'=':()=>zoom(.88),'-':()=>zoom(1.12),Home:reset};if(actions[e.key]){e.preventDefault();actions[e.key]();}});
  let lightTarget=lightingAt(getTime()),lastLightEpoch=lightTarget.epoch;const lightBlend={day:lightTarget.day,night:lightTarget.night,twilight:lightTarget.twilight};
  const nightColor=new THREE.Color('#8e9fe4'),dayColor=new THREE.Color('#d8edf0'),duskColor=new THREE.Color('#ffc089'),lightColor=new THREE.Color();
  function updateLighting(dt){const epoch=getTime();if(Math.abs(epoch-lastLightEpoch)>750){lightTarget=lightingAt(epoch);lastLightEpoch=epoch;}const blend=motionReduced?1:1-Math.exp(-dt*4);for(const k of ['day','night','twilight'])lightBlend[k]=THREE.MathUtils.lerp(lightBlend[k],lightTarget[k],blend);const {day,night,twilight}=lightBlend;ambient.intensity=1.25+day*.5;moon.intensity=.95+day*.75;fill.intensity=.65+day*.2;warmFill.intensity=4.2-day*2.6;monitorLight.intensity=1.15-day*.65;windowLight.intensity=1.2+day*8+twilight*3;lightColor.copy(nightColor).lerp(dayColor,day).lerp(duskColor,twilight*.68);windowLight.color.copy(lightColor);lamp.intensity=(7-day*3.7)*(lampOn?1:.18);spot.intensity=(14-day*7)*(lampOn?1:.15);cityView.setLighting({...lightBlend,phase:lightTarget.phase,morning:lightTarget.epoch<lightTarget.noon?1:0});}
  function update(){if(!running)return;frame=requestAnimationFrame(update);const now=performance.now(),dt=Math.min((now-lastFrame)/1000,.1);lastFrame=now;if(animation){const t=Math.min((now-animation.start)/850,1),e=1-Math.pow(1-t,3);camera.position.lerpVectors(animation.p0,animation.p1,e);controls.target.lerpVectors(animation.t0,animation.t1,e);if(t===1)animation=null;}if(!chairDrag.dragging&&!chairDrag.blocking)controls.update();if(!motionReduced)dust.rotation.y=Math.sin(now*.00006)*.12;
    const before=chair.position.clone();chairDrag.update(dt);const moved=chair.position.clone().sub(before),travel=moved.length();
    if(travel>.00001&&!motionReduced){const heading=Math.atan2(moved.x,moved.z)-chair.rotation.y;for(const c of casters){const turn=Math.atan2(Math.sin(heading-c.swivel.rotation.y),Math.cos(heading-c.swivel.rotation.y));c.swivel.rotation.y+=turn*(1-Math.exp(-dt*20));c.wheelRig.rotation.x+=travel/.065;}}
    const blend=motionReduced?1:1-Math.exp(-dt*7);advanceChairTurn(dt);seatRig.rotation.y=motion.chair;const velocity=chairDrag.velocity.clone().applyAxisAngle(new THREE.Vector3(0,1,0),-chair.rotation.y-seatRig.rotation.y);seatRig.rotation.x=THREE.MathUtils.lerp(seatRig.rotation.x,motionReduced?0:THREE.MathUtils.clamp(-velocity.z*.016,-.045,.045),blend);seatRig.rotation.z=THREE.MathUtils.lerp(seatRig.rotation.z,motionReduced?0:THREE.MathUtils.clamp(velocity.x*.016,-.045,.045),blend);chairHalo.position.set(chair.position.x,.095,chair.position.z);
    drawers.forEach((drawer,i)=>{motion.drawers[i]=THREE.MathUtils.lerp(motion.drawers[i],drawerOpen[i]?1:0,blend);drawer.position.z=.67+motion.drawers[i]*.94;});
    album.visible=motion.drawers[2]>.3;motion.album=THREE.MathUtils.lerp(motion.album,albumOpen?1:0,blend);albumCover.rotation.z=motion.album*2.35;deskClock.update(dt,getTime());updateLighting(dt);
    if(playing&&!motionReduced)platter.rotation.y-=dt*1.4;arm.rotation.y=playing?-.2:0;playerLED.material.emissiveIntensity=playing?1.5:.25;
    const labelPositions=[];
    for(const [id,el] of Object.entries(labels)){
      const p=anchors[id].clone().project(camera),w=stage.clientWidth,h=stage.clientHeight;
      el.hidden=p.z>1||p.x>1.1||p.x< -1.1||p.y>1.1||p.y< -1.1;
      if(el.hidden)continue;
      const hw=el.offsetWidth/2,hh=el.offsetHeight/2;
      const x=THREE.MathUtils.clamp((p.x*.5+.5)*w,hw+8,w-hw-8);
      const py=(-p.y*.5+.5)*h,minY=hh+8,maxY=h-hh-8;
      const clear=cy=>labelPositions.every(o=>Math.abs(x-o.x)>=hw+o.hw+4||Math.abs(cy-o.y)>=hh+o.hh+4);
      const choices=[py,...labelPositions.flatMap(o=>[o.y+o.hh+hh+5,o.y-o.hh-hh-5])].map(y=>THREE.MathUtils.clamp(y,minY,maxY)).sort((a,b)=>Math.abs(a-py)-Math.abs(b-py));
      const y=choices.find(clear)??choices[0];labelPositions.push({x,y,hw,hh});
      el.style.left=x+'px';el.style.top=y+'px';
    }
    if(albumLink){
      const point=album.getWorldPosition(new THREE.Vector3()).project(camera),width=stage.clientWidth,height=stage.clientHeight;
      albumLink.hidden=!album.visible||point.z>1;
      if(!albumLink.hidden){
        albumLink.style.left=THREE.MathUtils.clamp((point.x*.5+.5)*width,80,width-80)+'px';
        albumLink.style.top=THREE.MathUtils.clamp((-point.y*.5+.5)*height+35,70,height-80)+'px';
      }
    }
    const bounds={width:stage.clientWidth,height:stage.clientHeight};for(const el of objectButtons){const p=objectPosition(el.dataset.sceneAction).project(camera);el.style.left=`${THREE.MathUtils.clamp((p.x*.5+.5)*bounds.width,90,bounds.width-90)}px`;el.style.top=`${THREE.MathUtils.clamp((-p.y*.5+.5)*bounds.height,55,bounds.height-55)}px`;}
    cityView.update(camera);renderer.render(scene,camera);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden){chairDrag.cancel();running=false;cancelAnimationFrame(frame);}else if(!running){running=true;update();}});
  update();
  return {
    focus,reset,orbit,zoom,interact,
    setChairMode:chairDrag.mode,moveChair:chairDrag.moveBy,resetChair:chairDrag.reset,
    setLanguage(value){language=value;tooltip.hidden=true;},setPlaying(value){playing=value;},
    setReducedMotion(value){motionReduced=value;deskClock.setReducedMotion(value);chairDrag.setReducedMotion(value);controls.enableDamping=!value;if(value&&animation){camera.position.copy(animation.p1);controls.target.copy(animation.t1);animation=null;}},
    diagnostics(){
      const points={...targets,album:new THREE.Vector3(0,.05,0).applyMatrix4(album.matrixWorld),chair:back.getWorldPosition(new THREE.Vector3()),drawer:drawers[2].getWorldPosition(new THREE.Vector3()),lamp:new THREE.Vector3(2.03,2.16,-1.63),music:platter.getWorldPosition(new THREE.Vector3()),clock:deskClock.group.getWorldPosition(new THREE.Vector3())};
      return {version:18,posterLoaded:!!art.userData.changbai,lighting:{...lightTarget,blended:{...lightBlend},lampIntensity:lamp.intensity,windowIntensity:windowLight.intensity,ambientIntensity:ambient.intensity},clock:{...deskClock.diagnostics(),modelScale:clockScale},monitor:{mode:'news',headlines:monitorNews.map(([month,title])=>({month,year:2026,title}))},room:{windowBounds,deskSize:[4.35,1.65],tablePresent:false,deskPlantPresent:false,racketPresent:false,cartridgesPresent:false,shuttlecockPresent:false,speakers:[],mugPresent:false,pinnedNotesPresent:false,turntablePosition:stereo.getWorldPosition(new THREE.Vector3()).toArray()},city:cityView.diagnostics(),camera:camera.position.toArray(),target:controls.target.toArray(),distance:camera.position.distanceTo(controls.target),azimuth:THREE.MathUtils.radToDeg(controls.getAzimuthalAngle()),polar:THREE.MathUtils.radToDeg(controls.getPolarAngle()),limits:{azimuth:[controls.minAzimuthAngle,controls.maxAzimuthAngle].map(THREE.MathUtils.radToDeg),polar:[controls.minPolarAngle,controls.maxPolarAngle].map(THREE.MathUtils.radToDeg),distance:[5,22]},wallColor:backWall.material.color.getHexString(),architecture:[[-3.5,3.7,-2.65],[3.5,3.7,-2.65],[-3.5,.15,-2.65],[3.5,.15,-2.65]].map(p=>new THREE.Vector3(...p).project(camera).toArray()),furniture:{albumVisible:album.visible,albumOpen,albumAngle:albumCover.rotation.z,chairLean:[seatRig.rotation.x,seatRig.rotation.z],chairTurned,chairTurns,chairTarget,chairRotation:{active:chairTurn?{...chairTurn}:null,queue:[...chairQueue]},chairBackScreen:{center:back.getWorldPosition(new THREE.Vector3()).project(camera).toArray(),corners:[[-.435,-.375,-.075],[.435,-.375,-.075],[-.435,.375,-.075],[.435,.375,-.075],[-.435,-.375,.075],[.435,-.375,.075],[-.435,.375,.075],[.435,.375,.075]].map(p=>new THREE.Vector3(...p).applyMatrix4(back.matrixWorld).project(camera).toArray())},chairAngle:seatRig.rotation.y,chairPosition:chair.position.toArray(),chairSelected:chairDrag.selected,chairDragging:chairDrag.dragging,chairBounds:chairDrag.bounds,chairPhysics:chairDrag.diagnostics(),casterAngles:casters.map(c=>c.swivel.rotation.y),casterRoll:casters[0].wheelRig.rotation.x,drawers:[...drawerOpen],drawerPositions:drawers.map(d=>d.position.z),lampOn,playing,platterRotation:platter.rotation.y},active,reducedMotion:motionReduced,controlsEnabled:controls.enabled,compact,objects:Object.keys(objects),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,webgl:renderer.capabilities.isWebGL2,animating:!!animation,objectPoints:Object.fromEntries(Object.entries(points).map(([id,p])=>{const q=p.clone().project(camera),r=canvas.getBoundingClientRect();return[id,{x:r.left+(q.x*.5+.5)*r.width,y:r.top+(-q.y*.5+.5)*r.height}];}))};
    },
    dispose(){running=false;cancelAnimationFrame(frame);chairDrag.dispose();deskClock.dispose();cityView.dispose();observer.disconnect();controls.dispose();renderer.dispose();}
  };
}
