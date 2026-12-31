// One YouTube video per exercise, for the Bài tập tab (Iker, 2026-10-22: "không phải lúc nào tôi cũng nhớ động tác").
// Alpha picked them on 2026-10-22 from the titles and the channels (physiotherapists and trainers). The videos are in
// English; only the movement matters. If one is wrong, say which and Alpha swaps it.
// No browser things in here, so the tests can check that every exercise of the plan has a video.

export type VideoKey =
  | 'plank' | 'side' | 'deadbug' | 'birddog' | 'bridge' | 'bandbridge'
  | 'stepup' | 'split' | 'bandsquat' | 'sidewalk' | 'calf'
  | 'bentcalf' | 'stepdown'
  | 'planklift' | 'sidelift' | 'onebridge';

/** id: the YouTube video id. name: the exercise as the plan calls it. by: the channel. note: what to look at. */
export interface Video { id: string; name: string; by: string; note: string }

export const VIDEOS: Record<VideoKey, Video> = {
  plank: { id: 'mwlp75MS6Rg', name: 'Plank thẳng', by: 'NASM', note: 'Xem: khuỷu tay ngay dưới vai, người thẳng một đường, không võng hông.' },
  side: { id: '44ND4bOB-T0', name: 'Plank nghiêng (Side Plank)', by: 'NASM', note: 'Xem: hông nâng cao, người thẳng một đường, làm hết một bên rồi đổi bên.' },
  deadbug: { id: 'bxn9FBrt4-A', name: 'Dead Bug', by: 'NASM', note: 'Xem: lưng dưới ép sát sàn, tay và chân đối nhau duỗi ra chậm.' },
  birddog: { id: 'ZdAHe9_HeEw', name: 'Bird Dog', by: 'NASM', note: 'Xem: lưng phẳng, tay và chân đối nhau duỗi thẳng, hông không xoay.' },
  bridge: { id: 'n6JiF2jp2Ns', name: 'Glute Bridge', by: 'Elixan Health', note: 'Xem: đẩy gót chân, siết mông, không ưỡn lưng.' },
  bandbridge: { id: '91uayvdKAQY', name: 'Glute Bridge với dây ngắn', by: 'Fitwirr', note: 'Xem: dây ngay trên gối, hai gối đẩy ra ngoài suốt bài.' },
  // The harder core, 8 February to 7 March 2027 (Iker, 2026-12-31).
  planklift: { id: 'yzUyHoNtfJ8', name: 'Plank nhấc chân', by: 'Teladoc Health', note: 'Xem: người thẳng như plank thường, nhấc từng chân lên một chút, hông không xoay.' },
  sidelift: { id: 'ZR84WQVhdIE', name: 'Plank nghiêng nhấc chân', by: 'Endurance Physio', note: 'Xem: hông giữ cao, nâng chân trên lên chậm, rồi hạ xuống chậm.' },
  onebridge: { id: '3NXv0Nany-Q', name: 'Glute Bridge một chân', by: 'Orillia Sports Medicine', note: 'Xem: một chân duỗi thẳng, hai đùi song song, đẩy gót chân kia, hông ngang.' },
  stepup: { id: 'URHdW9js6DM', name: 'Bước lên bậc (Step-up)', by: 'NASM', note: 'Xem: cả bàn chân trên bậc, đẩy lên bằng chân trên, chân dưới không bật.' },
  split: { id: 'VPhhE6bBzZE', name: 'Bulgarian Split Squat', by: 'Jack Hanrahan Fitness', note: 'Xem: chân sau gác lên ghế, hạ chậm, gối trước hướng theo mũi chân.' },
  bandsquat: { id: 'GiHdZ518VIE', name: 'Squat với dây dài', by: 'Horton Barbell', note: 'Xem: đứng lên dây, ngồi xuống như ngồi ghế, lưng thẳng, ngực mở.' },
  sidewalk: { id: 'M5uxEQH5BUM', name: 'Bước ngang với dây ngắn', by: 'NASM', note: 'Xem: dây trên gối, hơi khuỵu gối, bước ngang, dây luôn căng.' },
  calf: { id: 'OgVFFGsVOxk', name: 'Nhón gót một chân trên bậc thang', by: 'Mountain Ridge Physical Therapy', note: 'Xem: nửa bàn chân trên mép bậc, nhón lên cao, hạ chậm xuống thấp hơn bậc.' },
  stepdown: { id: '7f2--gOtZu0', name: 'Bước xuống bậc chậm', by: 'Advanced Clinical Physiotherapy', note: 'Xem: đứng một chân trên bậc, hạ chân kia xuống thật chậm, gối trên hướng theo mũi chân.' },
  bentcalf: { id: '4i53Hkh1rdY', name: 'Nhón gót gối gập', by: 'Rehab My Patient', note: 'Xem: gối hơi gập và giữ gập suốt bài, nhón lên rồi hạ chậm.' },
};

/** The order on the tab: the core first, then the legs (session A), then the calves (session B). */
export const GROUPS: readonly { name: string; keys: readonly VideoKey[] }[] = [
  { name: 'Core', keys: ['plank', 'side', 'deadbug', 'birddog', 'bridge', 'bandbridge', 'planklift', 'sidelift', 'onebridge'] },
  { name: 'Bài ở nhà A: chân', keys: ['stepup', 'split', 'stepdown', 'bandsquat', 'sidewalk', 'calf'] },
  { name: 'Bài ở nhà B: bắp chân', keys: ['bentcalf'] },
];
