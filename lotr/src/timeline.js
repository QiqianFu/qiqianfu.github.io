// 时间线（秒）。镜头（main.js）、骑手的行进（motion.js）和声音（audio.js）都按这张表走。
// 声音的小节线由这张表推出（一小节 = (HALT − CUT) / 3），改这里乐谱会跟着重排，但请再听一遍。
//   0 – CUT      第一个镜头：远景，骑手在枯黄的丘陵上奔驰，背后是覆雪的荒山
//   CUT – SLOW   第二个镜头：贴在骑手身后，冲上最后一段坡
//   SLOW – HALT  勒马；HALT 是马蹄不再向前的那一刻
//   RISE – FULL  镜头的全部运动：RISE 起（还在全速上坡）镜头边跟边抬高、后退，白城随之从坡顶后面露出来；
//                抬高的大头在 SLOW 之前完成；SLOW 起抬高减速收尾，同时视角收窄、视线从骑手转向白城。
//                FULL 就是 HALT：马停住的那一刻镜头也软着陆完毕
//   FULL – DURATION  定格（镜头完全静止，只有马在原地倒脚），最后一秒淡出
export const T = { CUT: 9, SLOW: 16.5, HALT: 19.5, RISE: 12.5, FULL: 19.5, DURATION: 25 };

// 整条片子 = 第一个镜头（远景，0 – T.DURATION）硬切到第二个镜头（街道穿行，src/street/shot.js，自己的时钟从 0 数到 STREET）。
// 全片时钟 t：t < CUT2 画远景；t ≥ CUT2 画街道的第 (t − CUT2) 秒；到 END 回到 0 重播。
// 画面在 CUT2 是硬切（远景不再淡出），配乐跨过 CUT2 不断、在 END 之前渐弱到无声（audio.js）；远景的风、马蹄、响鼻到 CUT2 为止。
// STREET 必须等于 src/street/shot.js 的 T.DURATION（main.js 启动时会核对）。
export const SEQ = { CUT2: T.DURATION, STREET: 7.7, END: T.DURATION + 7.7 };
