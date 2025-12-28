import * as THREE from 'three';
import { Renderer } from './renderer';
import { Physics } from './physics';
import { City } from './city';
import { Input } from './input';
import { Player } from './player';

// DOM
const canvas = document.getElementById('c') as HTMLCanvasElement;
const joyBase = document.getElementById('joyBase') as HTMLElement;
const joyStick = document.getElementById('joyStick') as HTMLElement;
const rightZone = document.getElementById('rightZone') as HTMLElement;

const speedEl = document.getElementById('speed') as HTMLElement;
const resetBtn = document.getElementById('resetBtn') as HTMLButtonElement;
const toggleCamBtn = document.getElementById('toggleCamBtn') as HTMLButtonElement;

const renderer = new Renderer(canvas);
const physics = new Physics();
const input = new Input(canvas, joyBase, joyStick, rightZone);

let player: Player;
let city: City;

let fixedDt = 1 / 60;
let acc = 0;
let last = performance.now();

let camMode: 'follow' | 'overShoulder' = 'follow';

resetBtn.addEventListener('click', () => {
  player.reset(new THREE.Vector3(0, 3.5, 0));
});

toggleCamBtn.addEventListener('click', () => {
  camMode = (camMode === 'follow') ? 'overShoulder' : 'follow';
  renderer.setCameraMode(camMode);
});

async function init() {
  await physics.init();

  // City
  city = new City(physics.R, physics.world, {
    blocks: 16,
    blockSize: 24,
    street: 14,
    minH: 16,
    maxH: 110
  });
  city.build();
  renderer.scene.add(city.group);

  // Some ambiance
  const sun = new THREE.DirectionalLight(0xffffff, 0.6);
  sun.position.set(-20, 40, -10);
  renderer.scene.add(sun);

  // Player
  player = new Player(
    physics.R,
    physics.world,
    renderer.scene,
    new THREE.Vector3(0, 3.5, 0),
    {
      radius: 0.45,
      height: 1.75,
      moveSpeed: 9.5,
      airControl: 0.45,
      jumpVel: 8.0,
      maxSpeed: 26,
      swingAssist: 7.5,
      swingDamping: 6.5,
      reelSpeed: 22,
      minRope: 6,
      maxRope: 80,
      attachRange: 180
    }
  );

  // Start in portrait-friendly camera
  renderer.setCameraMode(camMode);

  requestAnimationFrame(loop);
}

function loop(now: number) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;

  input.beginFrame();

  // Fixed-step physics
  acc += dt;
  while (acc >= fixedDt) {
    player.update(input.state, renderer.camera, fixedDt);
    physics.step(fixedDt);
    acc -= fixedDt;
  }

  // Camera and HUD
  const pos = player.getPosition();
  const vel = player.getVelocity();
  renderer.updateCamera(pos, vel, dt);

  const sp = Math.round(vel.length());
  speedEl.textContent = `Speed: ${sp}  ${player.isSwinging ? '🕸️' : ''}`;

  renderer.render();
  requestAnimationFrame(loop);
}

init().catch((e) => console.error(e));
