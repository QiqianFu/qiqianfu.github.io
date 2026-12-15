// 布局：哪里是什么。只有常量和由常量算出来的东西，不引用其他文件。
// 单位是米，y 向上，-z 是北，+x 是东。改这里的数字会同时影响地形、白城、草地和镜头。

/**
 * 白城。y 是第一层城内地面（城墙脚下）的高度；yaw 是岩脊（"船头"）朝向，从正东向北偏 56 度：
 * 从勒马的山头看过去，岩脊指向镜头左前方约 11 度（再偏就成了一堵横墙，看不出是"船头"）。
 * radius 是最外圈城墙的半径，top 是最高一层平台相对 y 的高度，spire 是白塔塔尖相对 y 的高度：
 * 镜头的取景、地形的推平范围、阴影图的范围都按这三个数来，白城的建模必须落在这个包络里。
 */
export const CITY = { x: 0, y: 14, z: 0, yaw: 56 * Math.PI / 180, radius: 370, top: 266, spire: 379 };
/** 岩脊指向的方向（白城自身坐标的 +x 在世界里的方向）。 */
export const CITY_DIR = { x: Math.cos(CITY.yaw), z: -Math.sin(CITY.yaw) };

/** 骑手勒马的山头：位置（山顶），以及山顶那道坎高出周围缓坡的高度。离白城中心 1700 米。 */
export const HILL = { x: 654, z: -1569, h: 17 };

const dl = Math.hypot(CITY.x - HILL.x, CITY.z - HILL.z);
/** 骑行方向：正对白城（由北偏东方向来）。 */
export const RIDE_DIR = { x: (CITY.x - HILL.x) / dl, z: (CITY.z - HILL.z) / dl };
/** 沿骑行路线的里程 s（米）：s = 0 在山顶前 600 米，s = CREST_S 是山顶，再往前是朝白城的下坡。 */
export const CREST_S = 600;
export const RIDE_START = { x: HILL.x - RIDE_DIR.x * CREST_S, z: HILL.z - RIDE_DIR.z * CREST_S };
/** 路线上里程 s、向右手侧（西，靠山一侧）偏 lat 米的点。 */
export const ridePoint = (s, lat = 0) => ({ x: RIDE_START.x + RIDE_DIR.x * s - RIDE_DIR.z * lat, z: RIDE_START.z + RIDE_DIR.z * s + RIDE_DIR.x * lat });

/**
 * 第一个镜头（骑手在枯黄的丘陵上奔驰，背后是山）的机位：
 * 站在路线东侧 65 米处、里程 72 米附近，朝西看，镜头跟着骑手横摇（左右各约 50 度）；
 * 骑手从画面右侧跑向左侧，最近时离镜头 65 米，约占画面高度的 7%–8%。
 */
export const SHOT1 = { s: 72, lat: -65, eyeHeight: 2.45, fov: 28 };

export const WATER_Y = 3;

/**
 * 指向太阳的单位向量：西北，仰角约 35 度。从最后一个镜头看，阳光从画面右侧、略偏镜头一侧照过来：
 * 岩脊朝镜头的那一面最亮，各层城墙的右半边受光，正对镜头的城墙和背后的山是斜射光（有光，但比岩脊暗）。
 * 第一个镜头朝西看，是逆光：山是暗的剪影，云边和草尖亮。
 */
export const SUN_DIR = (() => { const v = [-0.64, 0.60, -0.56], l = Math.hypot(...v); return { x: v[0] / l, y: v[1] / l, z: v[2] / l }; })();
