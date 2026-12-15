// 镜头二（成片 CUT1 – CUT2）：电影里那个长摇镜头——机位在袋底洞坡下、比小路略高的地方往北看，
// 从小丘坡顶（袋底洞上面的老橡树和天）慢慢往右摇、往下压到袋底洞（横摇先走，俯仰过半才跟上），同时一直略推近、略降低；
// 马车在俯仰往下压时从左下角沿石墙上方的小路进画面，摇镜在袋底洞的圆门就位时收住，之后只剩很慢的推和一点点跟着马车的右摇。
import { ease, lerp, mix3, drift } from './ease.js';
import { SHOTS, BEATS } from './timeline.js';

const S = SHOTS[1], LEN = S.to - S.from, B = BEATS.pan;

export function makePan() {
  const yawOf = (e, l) => Math.atan2(l[0] - e[0], -(l[2] - e[2]));        // 0 = 正北，正 = 往东（右）
  const pitchOf = (e, l) => Math.atan2(l[1] - e[1], Math.hypot(l[0] - e[0], l[2] - e[2]));
  const e0 = [-22, 34.7, -17.5], e1 = [-19.6, 32.3, -23.5];
  const l0 = [-65, 33.32, -61], l1 = [-8.77, 28.82, -58];                     // 起：坡顶的老橡树和天（偏左能看见西翼的洞府）；止：袋底洞门下面一点
  const y0 = yawOf(e0, l0), y1 = yawOf(e1, l1), p0 = pitchOf(e0, l0), p1 = pitchOf(e1, l1);
  const pose = (u) => {
    const kp = ease(-1, B.door - S.from, u);            // 横摇：切进来就开始（很慢地起），door 前收住
    const kt = ease(3.15, B.door - S.from - .48, u);   // 俯仰：横摇过半才开始往下压，马车从左下角被"压"进画面
    const km = ease(0, LEN, u);                              // 推、降：整段一直在走
    const eye = mix3(e0, e1, km);
    // 收住之后跟着马车再往右带一点
    const follow = ease(B.door - S.from - 1.0, LEN + 1.5, u) * 0.033;
    const yaw = lerp(y0, y1, kp) + follow + drift(u, 0.0012, 0.4), pitch = lerp(p0, p1, kt) + drift(u, 0.0008, 1.9) - .019 * ease(4.0,5.5,u) + .012 * ease(6.9,11,u);
    const look = [eye[0] + Math.sin(yaw) * 50 * Math.cos(pitch), eye[1] + Math.sin(pitch) * 50, eye[2] - Math.cos(yaw) * 50 * Math.cos(pitch)];
    return { eye, look, fov: lerp(21, 14.15, ease(0, LEN, u)) + 1.42 * (1-ease(1,4.85,u)), near: 0.5, focus: 35, shadow: [-20,29,-57], radius: 49 };
  };
  return { LEN, pose };
}
