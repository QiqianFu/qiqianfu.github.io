// 世界：布局常量（layout.js）+ 唯一的高度函数。
// 地形的每一块网格、撒草、白城建房、骑手落脚都问同一个 heightAt()。
//   自然地形（平原、山脉、主峰、河）  → relief.js
//   骑手勒马的山头、白城脚下的推平、近处的小起伏 → 这里
import { fbm, ridged, smoothstep } from './noise.js';
import { CITY, CITY_DIR, HILL, RIDE_DIR } from './layout.js';
import { reliefAt, RELIEF } from './relief.js';

export * from './layout.js';
export { PEAK } from './relief.js';

/**
 * 地面高度。lod 0：远景与中景；1：加上几十米尺度的起伏（近景）；2：再加上脚下的小坑洼（骑手脚下那一块）。
 */
export function heightAt(x, z, lod = 0) {
  let h = reliefAt(x, z);

  // 骑手一路上来的缓坡，以及坡顶那道坎：上坡一侧陡，朝白城的一侧平缓地落向平原。
  // 镜头在坎后低处时，这道坎挡住白城的大半；镜头升起来，城才露全。
  const hx = x - HILL.x, hz = z - HILL.z, hr2 = hx * hx + hz * hz;
  if (hr2 < 4000 * 4000) {
    const a = hx * RIDE_DIR.x + hz * RIDE_DIR.z, c = -hx * RIDE_DIR.z + hz * RIDE_DIR.x;
    const sb = a < 0 ? 620 : 330;
    // Broken skyline behind the rider in the first pan.
    h += 4.8 * Math.exp(-(((a + 527) / 136) ** 2) - (c / 41) ** 2);
    // A shallow fold obscures the distant tower on the approach.
    h += 10.8 * smoothstep(-155, -57, a) * smoothstep(180, 0, a) * Math.exp(-((c / 170) ** 2));
    h += 62 * Math.exp(-0.5 * (a / sb) * (a / sb) - 0.5 * (c / 900) * (c / 900));
    // 坎的剖面是"尖顶"而不是圆顶（指数形，顶上只磨圆几米）：从坡下贴着坡面往上看，始终看得见坎顶上的骑手
    const sa = a < 0 ? 55 : 170, ar = Math.sqrt(a * a + 36) - 6;
    h += HILL.h * Math.exp(-ar / sa - 0.5 * (c / 420) * (c / 420));
  }

  // 白城脚下推平。只有正背后那一个扇形（左右各约 40 度）保留山体，让城"长"在山上；两翼都露出来。
  const cx = x - CITY.x, cz = z - CITY.z, cr = Math.sqrt(cx * cx + cz * cz), R = CITY.radius;
  if (cr < R * 1.9) {
    const xl = cx * CITY_DIR.x + cz * CITY_DIR.z, zl = -cx * CITY_DIR.z + cz * CITY_DIR.x;
    const ang = Math.atan2(Math.abs(zl), -xl);
    const mk = smoothstep(R * 1.9, R * 1.2, cr) * Math.max(smoothstep(0.55, 1.15, ang), smoothstep(R * 0.45, R * 0.2, cr));
    h += (CITY.y - 2 - h) * mk;
  }

  // 明多路因伸向平原的山嘴。山嘴的底穿进西侧各级城墙，上缘接到王城后方。
  // 独立于远处主脊的侵蚀，用陡崖、倾斜岩层和拖长的坡脚打断山麓。
  if (cr < 1550) {
    const left = cx * RIDE_DIR.z - cz * RIDE_DIR.x;
    const back = cx * RIDE_DIR.x + cz * RIDE_DIR.z;
    if (left > -130 && left < 1320 && back > -240) {
      const fold = fbm(left / 128, back / 180, 4) - 0.5;
      const rift = ridged(left / 60 + back / 180, back / 130, 4) - 0.36;
      const u = left + 58 * fold;
      const height = (244 - 0.112 * u + 32 * Math.exp(-(((u - 293) / 121) ** 2)))
        * smoothstep(1005, 459, u) * smoothstep(-110, 54, u);
      const front = back - 0.36 * u + 92 * fold + 50 * rift;
      const cliff = smoothstep(-66, 62, front) * 0.74 + smoothstep(-221, 94, front) * 0.26;
      const spur = height * cliff * smoothstep(760, 130, front) * (1 + 0.28 * fold + 0.14 * rift);
      if (spur > 0 && spur > h - CITY.y + 2) {
        h = CITY.y - 2 + spur;
        RELIEF.rock = smoothstep(0, 60, spur);
        RELIEF.gully = rift;
        RELIEF.crest = cliff * 0.55;
      }
    }
  }

  if (lod >= 1) h += (fbm(x * 0.021, z * 0.021, 3) - 0.5) * 2.4;
  if (lod >= 2) h += (fbm(x * 0.23, z * 0.23, 2) - 0.5) * 0.26;
  return h;
}
