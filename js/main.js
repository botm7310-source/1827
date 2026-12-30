import { HorrorGame } from './world.js';

const $ = (id) => document.getElementById(id);
const screens = ['menu','how','pause'];
const show = (id) => { for (const name of screens) $(name).classList.toggle('hidden', name !== id); };
let game;

$('startBtn').addEventListener('click', async () => {
  show('');
  $('menu').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('mobileControls').classList.remove('hidden');
  game ??= new HorrorGame({
    onMessage: (text) => { $('message').textContent = text; $('message').classList.remove('hidden'); },
    onLevel: (level, objective) => { $('levelNo').textContent = level; $('objective').textContent = objective; },
    onWin: () => { $('message').textContent = 'أحسنت! لقد نجوت من أصداء الظلام.'; $('message').classList.remove('hidden'); }
  });
  await game.start();
});
$('howBtn').onclick = () => show('how');
$('backBtn').onclick = () => show('menu');
$('pauseBtn').onclick = () => { game?.pause(true); show('pause'); };
$('resumeBtn').onclick = () => { show(''); game?.pause(false); };
$('restartBtn').onclick = () => { show(''); game?.reset(); };
$('menuBtn').onclick = () => { game?.pause(true); $('hud').classList.add('hidden'); $('mobileControls').classList.add('hidden'); show('menu'); };
$('interactBtn').onclick = () => game?.interact();
$('lampBtn').onclick = () => game?.toggleLamp();

const joystick = $('joystick'), stick = $('stick');
let joy = {x:0,y:0}, joyPointer = null;
function setJoy(e) {
  const r = joystick.getBoundingClientRect(), dx=e.clientX-(r.left+r.width/2), dy=e.clientY-(r.top+r.height/2);
  const max=36, len=Math.hypot(dx,dy)||1, scale=Math.min(1,max/len);
  joy={x:dx*scale/max,y:dy*scale/max};
  stick.style.transform=`translate(${joy.x*36}px,${joy.y*36}px)`;
}
joystick.addEventListener('pointerdown',e=>{joyPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);setJoy(e)});
joystick.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)setJoy(e)});
const resetJoy=()=>{joy={x:0,y:0};joyPointer=null;stick.style.transform='translate(0,0)'};
joystick.addEventListener('pointerup',resetJoy);joystick.addEventListener('pointercancel',resetJoy);

let lookPointer=null,lastX=0,lastY=0;
$('lookZone').addEventListener('pointerdown',e=>{lookPointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;$('lookZone').setPointerCapture(e.pointerId)});
$('lookZone').addEventListener('pointermove',e=>{if(e.pointerId!==lookPointer)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;game?.look(dx,dy)});
$('lookZone').addEventListener('pointerup',()=>lookPointer=null);
window.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='e')game?.interact();if(e.key==='Escape'){game?.pause(true);show('pause')}});
window.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('resize',()=>{$('rotateHint').classList.toggle('hidden',window.innerWidth>window.innerHeight)});
$('rotateHint').classList.toggle('hidden',window.innerWidth>window.innerHeight);
window.addEventListener('beforeunload',()=>game?.dispose());
window.addEventListener('gamepadconnected',()=>{});
setInterval(()=>game?.setMovement(joy.x,joy.y),30);
