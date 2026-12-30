import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';

const LEVELS = [
  {name:'الممر المنسي', wall:'لا تلتفت خلفك…', clue:'ثلاث شمعات تضيء الطريق', answer:3, objective:'ابحث عن الرمز الصحيح'},
  {name:'غرفة الساعة', wall:'الوقت لا ينتظر أحداً', clue:'كم عقرباً للساعة؟', answer:2, objective:'أدخل عدد العقارب'},
  {name:'القبو البارد', wall:'المفتاح قريب من الضوء', clue:'اختر الرقم الذي يلي 4', answer:5, objective:'حل لغز الرقم'},
  {name:'مكتبة الصمت', wall:'بعض الكتب تخفي الحقيقة', clue:'كم حرفاً في كلمة باب؟', answer:3, objective:'أدخل عدد الحروف'},
  {name:'باب الخلاص', wall:'وصلت إلى النهاية… أم هكذا تظن؟', clue:'آخر رقم في ترتيب 1، 2، 3؟', answer:3, objective:'افتح باب الخروج'}
];

export class HorrorGame {
  constructor(callbacks) {
    this.cb=callbacks; this.scene=new THREE.Scene(); this.scene.background=new THREE.Color(0x08090c);
    this.scene.fog=new THREE.FogExp2(0x08090c,0.055);
    this.camera=new THREE.PerspectiveCamera(74,innerWidth/innerHeight,.1,80);
    this.camera.position.set(0,1.65,4.5);
    this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.7)); this.renderer.setSize(innerWidth,innerHeight);
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    document.getElementById('game').appendChild(this.renderer.domElement);
    this.clock=new THREE.Clock();this.keys={};this.level=0;this.paused=false;this.lampOn=true;this.move={x:0,y:0};this.yaw=0;this.pitch=0;this.objects=[];this.audio=null;
    this.buildLights();this.buildLevel();this.bindResize();this.animate();
  }
  buildLights(){
    this.scene.add(new THREE.HemisphereLight(0x687080,0x17100d,.28));
    const ambient=new THREE.AmbientLight(0x5d6678,.12);this.scene.add(ambient);
    this.flash=new THREE.SpotLight(0xffe2b1,35,18,Math.PI/7,.45,1.4);this.flash.position.copy(this.camera.position);this.flash.target.position.set(0,1,-4);this.flash.castShadow=true;this.scene.add(this.flash,this.flash.target);
    const red=new THREE.PointLight(0x7b1717,1.5,7);red.position.set(0,2.1,-7);this.scene.add(red);
  }
  material(color,roughness=1){return new THREE.MeshStandardMaterial({color,roughness})}
  box(x,y,z,sx,sy,sz,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;this.scene.add(m);return m}
  makeText(text,x,y,z,rotationY=0,size=0.28,color='#c7a77c'){
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,1024,256);ctx.direction='rtl';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 86px Tajawal, Arial';ctx.shadowColor='#000';ctx.shadowBlur=12;ctx.fillStyle=color;ctx.fillText(text,512,128,960);
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(size*4,size),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide}));
    mesh.position.set(x,y,z);mesh.rotation.y=rotationY;this.scene.add(mesh);return mesh;
  }
  clearLevel(){for(const o of this.objects)this.scene.remove(o);this.objects=[];for(const child of [...this.scene.children])if(child.userData.levelObject){this.scene.remove(child);child.geometry?.dispose();child.material?.dispose()}}
  addLevelObject(obj){obj.userData.levelObject=true;this.objects.push(obj);return obj}
  buildLevel(){
    this.clearLevel();const wall=this.material(0x28282a),floor=this.material(0x171719),ceiling=this.material(0x111216),wood=this.material(0x3a241b),doorMat=this.material(0x493024);
    this.addLevelObject(this.box(0,-.12,-5,9,.24,20,floor));
    this.addLevelObject(this.box(0,3.25,-5,9,.2,20,ceiling));
    this.addLevelObject(this.box(-4.5,1.55,-5,.25,3.2,20,wall));
    this.addLevelObject(this.box(4.5,1.55,-5,.25,3.2,20,wall));
    this.addLevelObject(this.box(0,1.55,-15,9,3.2,.25,wall));
    this.addLevelObject(this.box(-2.3,1.55,4.5,4.4,3.2,.25,wall));
    this.addLevelObject(this.box(2.3,1.55,4.5,4.4,3.2,.25,wall));
    const door=this.addLevelObject(this.box(0,1.35,-14.82,1.7,2.7,.18,doorMat));door.userData.door=true;
    const sign=this.makeText(LEVELS[this.level].wall,0,2.35,-14.65,0,.32,'#d0a978');this.addLevelObject(sign);
    this.makeText('ابحث… لا تثق بالصمت',0,2.35,-3.5,Math.PI,.2,'#77635a').userData.levelObject=true;
    const table=this.addLevelObject(this.box(0,.7,-8,2,.18,1.1,wood));this.addLevelObject(this.box(0,.35,-8,.12,.7,.12,wood));
    const orb=new THREE.Mesh(new THREE.SphereGeometry(.22,24,16),new THREE.MeshStandardMaterial({color:0xb88a48,emissive:0x6d3b12,emissiveIntensity:1.2,roughness:.3}));
    orb.position.set(0,1.05,-8);orb.userData.puzzle=true;this.addLevelObject(orb);
    const candleMat=new THREE.MeshStandardMaterial({color:0x9b8060,emissive:0x4a2410,emissiveIntensity:.6});
    for(let i=0;i<3;i++){const c=this.addLevelObject(new THREE.Mesh(new THREE.CylinderGeometry(.07,.08,.4,12),candleMat));c.position.set(-2+i*2,.2,-11);const l=new THREE.PointLight(0xff9c4c,1.2,3);l.position.set(c.position.x,.55,-11);this.addLevelObject(l)}
    this.camera.position.set(0,1.65,4.1);this.yaw=0;this.pitch=0;this.updateCamera();
    this.cb.onLevel(this.level+1,LEVELS[this.level].objective);
  }
  bindResize(){this.resize=()=>{this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();this.renderer.setSize(innerWidth,innerHeight)};addEventListener('resize',this.resize)}
  async start(){this.paused=false;this.initAudio();this.playAmbience()}
  initAudio(){if(this.audio)return;const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;this.audio=new Ctx();this.master=this.audio.createGain();this.master.gain.value=.22;this.master.connect(this.audio.destination)}
  playAmbience(){if(!this.audio)return;this.audio.resume?.();const osc=this.audio.createOscillator(),gain=this.audio.createGain();osc.type='sine';osc.frequency.value=48;gain.gain.value=.12;osc.connect(gain);gain.connect(this.master);osc.start();this.drone=osc;this.droneGain=gain}
  scareSound(){if(!this.audio)return;const now=this.audio.currentTime;const o=this.audio.createOscillator(),g=this.audio.createGain();o.type='sawtooth';o.frequency.setValueAtTime(110,now);o.frequency.exponentialRampToValueAtTime(38,now+1.2);g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.35,now+.08);g.gain.exponentialRampToValueAtTime(.0001,now+1.5);o.connect(g);g.connect(this.master);o.start(now);o.stop(now+1.6)}
  setMovement(x,y){this.move={x,y}}
  look(dx,dy){if(this.paused)return;this.yaw-=dx*.004;this.pitch=Math.max(-1.15,Math.min(1.15,this.pitch-dy*.003));this.updateCamera()}
  updateCamera(){this.camera.rotation.order='YXZ';this.camera.rotation.y=this.yaw;this.camera.rotation.x=this.pitch;this.flash.position.copy(this.camera.position);const d=new THREE.Vector3(0,0,-1).applyEuler(this.camera.rotation);this.flash.target.position.copy(this.camera.position).add(d.multiplyScalar(5))}
  toggleLamp(){this.lampOn=!this.lampOn;this.flash.intensity=this.lampOn?35:0}
  interact(){
    if(this.paused)return;const target=new THREE.Vector3(0,0,-1).applyEuler(this.camera.rotation);const point=this.camera.position.clone().add(target.multiplyScalar(2.5));
    const puzzle=new THREE.Vector3(0,1.05,-8);
    if(point.distanceTo(puzzle)<3.2||this.camera.position.distanceTo(puzzle)<3.2){
      const answer=prompt(LEVELS[this.level].clue+'\n\nاكتب الرقم:');
      if(answer===null)return;
      if(Number(answer.trim())===LEVELS[this.level].answer){this.cb.onMessage('صحيح! انفتح الباب…');this.scareSound();this.level++;if(this.level>=LEVELS.length){this.cb.onWin();this.pause(true);return}setTimeout(()=>this.buildLevel(),900)}
      else this.cb.onMessage('إجابة غير صحيحة… حاول مرة أخرى.');
    }else if(this.camera.position.z < -11.5){this.cb.onMessage('الباب مغلق. ابحث عن اللغز أولاً.')}
    else this.cb.onMessage('اقترب من الطاولة الذهبية ثم اضغط تفاعل.');
  }
  pause(value){this.paused=value}
  reset(){this.level=0;this.paused=false;this.buildLevel();this.cb.onMessage('بدأت رحلة جديدة…')}
  animate=()=>{requestAnimationFrame(this.animate);const dt=Math.min(this.clock.getDelta(),.05);if(!this.paused){const forward=new THREE.Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw));const right=new THREE.Vector3(Math.cos(this.yaw),0,-Math.sin(this.yaw));const v=forward.multiplyScalar(-this.move.y).add(right.multiplyScalar(this.move.x));if(v.lengthSq()>0){v.normalize().multiplyScalar(dt*2.6);this.camera.position.add(v);this.camera.position.x=THREE.MathUtils.clamp(this.camera.position.x,-3.8,3.8);this.camera.position.z=THREE.MathUtils.clamp(this.camera.position.z,-14,4.0)}this.updateCamera()}this.renderer.render(this.scene,this.camera)}
  dispose(){removeEventListener('resize',this.resize);this.renderer.dispose();this.audio?.close()}
}