// Indeks 35 titik internal. YOLO26 Pose mengisi 17 di antaranya (lihat COCO_TO_LM di yolo-provider.js); tumit dan ujung kaki dari
// BlazePose, tengah kaki dihitung dari keduanya (foot.js). Titik jari hanya ada pada hasil lama.
export const COUNT = 35;
export const LM = {
  nose: 0,
  ear: { left: 7, right: 8 },
  shoulder: { left: 11, right: 12 },
  elbow: { left: 13, right: 14 },
  wrist: { left: 15, right: 16 },
  pinky: { left: 17, right: 18 },
  index: { left: 19, right: 20 },
  hip: { left: 23, right: 24 },
  knee: { left: 25, right: 26 },
  ankle: { left: 27, right: 28 },
  heel: { left: 29, right: 30 },
  toe: { left: 31, right: 32 },
  midfoot: { left: 33, right: 34 }
};

// Tulang yang digambar pada tampilan kerangka (sisi kiri & kanan, tanpa wajah rinci).
export const BONES = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28],
  [27, 33], [33, 31], [28, 34], [34, 32],
  [15, 19], [16, 20], [7, 11], [8, 12]
];
export const JOINTS = [7, 8, 11, 12, 13, 14, 15, 16, 19, 20, 23, 24, 25, 26, 27, 28, 31, 32, 33, 34];
