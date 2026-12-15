// 马先掠过画面，向左移动机位跟到车夫身上，车尾移开时推向告示。
import { ease, mix3, drift, lerp } from './ease.js';
import { SHOTS, BEATS } from './timeline.js';

const S = SHOTS[2], LEN = S.to - S.from;
export function makeGate(world) {
  const h = world.land.holes[0];
  const [x,,z] = world.rel(h.gate,0,h.front), y = world.land.groundY(x,z)+.58;
  const pose = u => {
    const end = BEATS.gate.halt-S.from;
    const track = ease(-.45,2.96,u), dolly = ease(1.85,end,u);
    const eye = mix3([x+1.32-4.24*track,y+1.02+.39*track,z+6.44],[x-1.65,y+.33,z+3.61],dolly);
    const look = mix3([x-.95+.58*track,y+.58+.62*ease(0,1.88,u),z],[x-.018,y,z+.12],dolly);
    eye[1]+=drift(u,.009); look[0]+=drift(u,.006,1);
    return { eye, look, fov:lerp(24.5,8.44,dolly), near:.09,
      focus: Math.hypot(...eye.map((v,i)=>v-look[i]))-2.19*(1-ease(2.38,3.55,u)),
      aperture: lerp(.017,.029,dolly), shadow: [x,y,z], radius:12 };
  };
  return { LEN, pose };
}
