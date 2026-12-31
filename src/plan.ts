// Trani: Iker's training plan and the day maths. First race: 65 km Núi Dinh (27 Dec 2026, finished). Now the plan leads
// to Dalat Ultra Trail 110 km (19 Mar 2027). The weeks to Đà Lạt are in src/dalat.ts.
// No browser things in here, so it can also run under node for the tests (see test/plan.test.ts).
//
// Since 2026-10-22 the plan is not a fixed ten-week table any more (Iker: "chỉ cần kế hoạch 7 ngày tới").
// Every day is one small recipe (a file in days/): the kind of day and the doses. src/generate.ts makes the
// recipe of a date from the plan rules and from how the last days felt; tools/next-day.ts writes the recipes of
// today and the next 7 days every morning. expand() turns a recipe into the full day: three parts (Sáng, Trưa,
// Tối: morning, noon, evening), each a list of what to eat and what to do, with a time. Iker follows the list.
// Training is at home only (one floor of stairs and two resistance bands, no gym), weekdays 07:30-08:15 and
// 17:45-18:45, Saturday 17:00-19:00, the long day on Sunday (Iker, 2026-10-21). Núi Dinh only by day; a night
// run is done in the park (Iker, 2026-10-22).
// A "day" starts at 04:00, not at midnight, like Haba: a press at 01:00 counts for the day before.

/** A day key looks like "2026-10-21". */
export type DayKey = string;

/** First day of the plan (the day Trani was made), the race the plan leads to, and the first race (finished). */
export const START: DayKey = '2026-10-21';
export const RACE: DayKey = '2027-03-19';
export const DINH: DayKey = '2026-12-27';
/** First day of the plan for Đà Lạt (Iker, 2026-12-28). Texts for days before it never change. */
export const DALAT_FROM: DayKey = '2026-12-28';
export const DAY_START_HOUR = 4;
/** Days after today that are planned and shown (Iker, 2026-10-22: "7 ngày tới"). */
export const AHEAD = 7;
/** The race page gets its own tab only in the race week (Iker, 2026-10-22). */
export const RACE_TAB_FROM: DayKey = '2027-03-15';

import type { Guide } from './guide.ts';
import type { VideoKey } from './videos.ts';

/** One exercise or one rule inside a session: what, how much, how (one line, or a list of short lines),
 *  for exercises the video (see videos.ts), and for core exercises the voice guide. */
export interface Step { name: string; dose?: string; note?: string | readonly string[]; video?: VideoKey; guide?: Guide }
/** eat: a meal or a snack. train: a training session. care: sleep, stretching, getting ready. */
export type Tag = 'eat' | 'train' | 'care';
export interface Item { time: string; tag: Tag; text: string; note?: string; steps?: readonly Step[] }
export interface Section { name: string; items: readonly Item[] }
/** rest: no running. A rest day with core can be marked done (Iker, 2026-10-26); one with no training cannot. */
export type Kind = 'train' | 'rest' | 'race';
/** why: one line under the title that says why the day is like this (for example lighter after a cramp). */
export interface Day { kind: Kind; title: string; week: string; why?: string; sections: readonly Section[] }

/** How a done day felt: the buttons under "done" (Iker, 2026-10-22). A cramp makes the next day lighter. */
export type Feel = 'easy' | 'ok' | 'hard' | 'cramp';
export const FEELS: readonly Feel[] = ['easy', 'ok', 'hard', 'cramp'];
export const FEEL_LABEL: Record<Feel, string> = { easy: 'Dễ', ok: 'Ổn', hard: 'Nặng', cramp: 'Chuột rút' };
export function isFeel(s: unknown): s is Feel { return typeof s === 'string' && (FEELS as readonly string[]).includes(s); }

// ---------- day maths ----------

function pad(n: number): string { return String(n).padStart(2, '0'); }

/** Local date of a Date object as "YYYY-MM-DD". */
function ymd(d: Date): DayKey {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function parseKey(key: DayKey): [number, number, number] {
  const p = key.split('-').map(Number);
  return [p[0] ?? 0, p[1] ?? 1, p[2] ?? 1];
}

export function isDayKey(s: string): boolean { return /^\d{4}-\d{2}-\d{2}$/.test(s); }

/** Day key for a moment. Times before 04:00 count for the previous day. */
export function dayKey(t: Date): DayKey {
  const d = new Date(t.getTime());
  d.setHours(d.getHours() - DAY_START_HOUR);
  return ymd(d);
}

/** "Today" as a day key, using the same 04:00 rule. */
export function today(now?: Date): DayKey { return dayKey(now ?? new Date()); }

/** Day key shifted by n days (n may be negative). */
export function addDays(key: DayKey, n: number): DayKey {
  const [y, m, d] = parseKey(key);
  return ymd(new Date(y, m - 1, d + n, 12, 0, 0));
}

/** 0 for Monday up to 6 for Sunday. */
export function weekday(key: DayKey): number {
  const [y, m, d] = parseKey(key);
  return (new Date(y, m - 1, d, 12, 0, 0).getDay() + 6) % 7;
}

/** Monday of the week that holds the day key. */
export function weekStart(key: DayKey): DayKey { return addDays(key, -weekday(key)); }

/** Number of days from a to b (positive when b is later). */
export function daysBetween(a: DayKey, b: DayKey): number {
  const [y1, m1, d1] = parseKey(a);
  const [y2, m2, d2] = parseKey(b);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

/** 90 -> "1 tiếng 30 phút", 120 -> "2 tiếng", 45 -> "45 phút". */
export function dur(min: number): string {
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h} tiếng${m ? ` ${m} phút` : ''}` : `${m} phút`;
}

/** The day keys from today-before to today+after, in order. The page shows today and the next AHEAD days. */
export function windowKeys(todayKey: DayKey, before = 0, after = AHEAD): DayKey[] {
  const out: DayKey[] = [];
  for (let i = -before; i <= after; i++) out.push(addDays(todayKey, i));
  return out;
}

// ---------- recipes ----------
// A recipe is the short form of one day, saved as JSON in days/. expand() makes the full day out of it.

/** The evening session of a weekday. */
export type Pm =
  | { kind: 'intervals'; reps: number; work: number }
  | { kind: 'homeA'; sets: number; note?: string }
  | { kind: 'steady'; min: number; pack: number; easy?: boolean }
  | { kind: 'homeB'; sets: number; legs: boolean; note?: string }
  | { kind: 'run'; min: number; text?: string; note?: string; tempo?: boolean }
  | { kind: 'trialAB' };
/** The morning of a weekday: an easy run (minutes), core at home, or nothing. */
export type Am = { run: number } | { core: number; text: string; note?: string } | null;
/**
 * Sunday: a long run in the city (night: in the park from 03:00 with the headlamp), or Núi Dinh by day, or a road
 * marathon from 03:00 run easy as training (minutes: about how long it takes; Iker, 2026-11-10).
 */
export type Sunday = { long: number; night?: boolean } | { mountain: string; place?: string } | { marathon: number; goal?: number };

/** week: the label over the title. why: one line under the title. locked: the daily job never rewrites it. */
interface Base { date: DayKey; week: string; why?: string; locked?: boolean }
export type Recipe =
  | (Base & { type: 'rest'; coreSets: number; title?: string })
  | (Base & { type: 'weekday'; title?: string; am: Am; pm: Pm })
  | (Base & { type: 'saturday'; min: number; mountainTomorrow: boolean; early?: boolean })
  | (Base & { type: 'sunday'; sun: Sunday })
  | (Base & { type: 'race' })
  | (Base & { type: 'custom'; day: Day });

// ---------- food ----------

// Meals only say how big they are (nhẹ, vừa, nặng) and what they are rich in (tinh bột, đạm).
// No dishes, no amounts: Iker chooses the food (2026-10-21).
const eat = (time: string, text: string, note?: string): Item => ({ time, tag: 'eat', text, note });
const AFTER = 'Ăn trong 30 phút sau buổi tập, để cơ hồi phục.';

const wake = (time: string): Item => ({
  time, tag: 'care', text: 'Thức dậy. Uống 1 ly nước.',
  note: 'Mang theo chai nước, uống từng ngụm nhỏ cả ngày, khoảng 2 lít.',
});
const rollout = (time = '21:30'): Item => ({
  time, tag: 'care', text: 'Lăn foam roller 10 phút: đùi trước, bắp chân, mặt ngoài đùi (IT Band).',
});
const sleep = (time = '22:30'): Item => ({ time, tag: 'care', text: 'Đi ngủ. Ngủ đủ 7 - 8 tiếng.' });
const recovery = eat('Sau chạy', 'Ngay sau khi chạy xong: ăn nhẹ, tinh bột và đạm.', AFTER);

// ---------- sessions ----------
// Every exercise has a detailed "how to" (a list of short lines). The page shows it when Iker taps the exercise.

const PLANK = [
  'Nằm sấp. Chống hai khuỷu tay xuống sàn, ngay dưới vai. Nhón mũi chân để nâng người lên.',
  'Giữ người thẳng một đường từ đầu đến gót chân, như một tấm ván.',
  'Siết bụng, như sắp có người đấm vào bụng. Siết mông. Mắt nhìn xuống sàn.',
  'Thở đều, không nín thở.',
  'Lỗi hay gặp: mông chổng cao, hoặc hông võng xuống làm đau lưng dưới.',
  'Dễ hơn: chống gối xuống sàn thay vì mũi chân.',
];
const SIDE_PLANK = [
  'Nằm nghiêng. Khuỷu tay dưới chống ngay dưới vai. Hai chân duỗi thẳng, chồng lên nhau.',
  'Nâng hông lên, đến khi người thẳng một đường từ đầu đến chân. Tay trên chống hông.',
  'Giữ hông cao, không để hông xệ xuống. Thở đều.',
  'Làm hết thời gian một bên, rồi đổi bên.',
  'Dễ hơn: co gối dưới và chống gối xuống sàn.',
];
// The voice says the next number every 6 seconds (dead bug, bird dog) or 5 seconds (bridge): time to move out,
// hold 2 seconds and come back (Iker, 2026-10-22: 3 seconds was too fast to hold).
const VOICE_HOLD = 'Khi tập cùng giọng đọc: nghe số thì duỗi ra, giữ 2 giây, rồi thu về. Số tiếp theo đến sau 6 giây. Đếm đến 20 là xong 10 lần mỗi bên.';
const DEAD_BUG = [
  'Nằm ngửa. Hai tay giơ thẳng lên trần nhà.',
  'Co hai chân lên: gối vuông góc, cẳng chân song song với sàn.',
  'Ép lưng dưới sát sàn, không để khe hở. Giữ như vậy suốt bài.',
  'Từ từ duỗi tay phải ra sau đầu, đồng thời duỗi chân trái ra trước, xuống gần sàn. Thở ra khi duỗi. Giữ 2 giây.',
  'Đưa tay và chân về chỗ cũ, rồi đổi bên: tay trái và chân phải. Mỗi bên là 1 lần.',
  'Lỗi hay gặp: lưng dưới cong lên khỏi sàn. Nếu vậy, duỗi tay chân ít hơn và làm chậm hơn.',
  VOICE_HOLD,
];
const BIRD_DOG = [
  'Quỳ bốn chân: hai tay ngay dưới vai, hai gối ngay dưới hông. Lưng phẳng như mặt bàn.',
  'Duỗi thẳng tay phải ra trước và chân trái ra sau, đến khi cả hai song song với sàn.',
  'Giữ 2 giây. Siết bụng để hông không xoay, lưng không võng.',
  'Đưa về chỗ cũ, rồi đổi bên: tay trái và chân phải.',
  'Mẹo: tưởng tượng có ly nước đặt trên lưng, đừng để đổ.',
  VOICE_HOLD,
];
const BRIDGE = [
  'Nằm ngửa, co gối. Hai bàn chân đặt trên sàn, rộng bằng hông, gót chân gần mông. Tay xuôi theo người.',
  'Đẩy gót chân xuống sàn, siết mông, nâng hông lên đến khi người thẳng một đường từ vai đến gối.',
  'Giữ 1 - 2 giây ở trên, rồi hạ xuống chậm.',
  'Bạn phải thấy mỏi ở mông, không phải ở lưng. Không ưỡn lưng quá cao.',
  'Cơ mông là cơ chính đẩy người lên khi leo dốc.',
  'Khi tập cùng giọng đọc: nghe số thì nâng lên, giữ 2 giây, rồi hạ xuống. Số tiếp theo đến sau 5 giây.',
];
/** Seconds between two numbers of the voice: out, hold 2 seconds, back. */
const PACE_HOLD = 6;
const PACE_BRIDGE = 5;

/** Plank and side plank seconds by week (start week, weeks 1-8, race week, then the 12 weeks to Đà Lạt): they grow, and
 *  drop in the lighter weeks. */
const PLAN_MONDAY: DayKey = '2026-10-19';
const PLANK_SEC = [30, 30, 35, 40, 30, 45, 45, 45, 30, 30, 30, 30, 30, 30, 35, 30, 40, 45, 45, 30, 30, 30];
const SIDE_SEC = [20, 20, 25, 25, 20, 30, 30, 30, 20, 20, 20, 20, 20, 20, 25, 20, 25, 30, 30, 20, 20, 20];
/** 0 for the start week, 9 for the week of the first race, up to 21 for the week of Đà Lạt. */
export function weekIndex(key: DayKey): number {
  return Math.min(PLANK_SEC.length - 1, Math.max(0, Math.floor(daysBetween(PLAN_MONDAY, key) / 7)));
}
const plankSec = (key: DayKey): number => PLANK_SEC[weekIndex(key)] ?? 30;
const sideSec = (key: DayKey): number => SIDE_SEC[weekIndex(key)] ?? 20;

/** The harder core for Đà Lạt: from 8 February to 7 March 2027, then the easy set again (Iker, 2026-12-31). */
export const HARD_CORE_FROM: DayKey = '2027-02-08';
export const HARD_CORE_TO: DayKey = '2027-03-07';
export const hardCore = (key: DayKey): boolean => key >= HARD_CORE_FROM && key <= HARD_CORE_TO;
const BACK_TO_OLD = 'Đau lưng, vai hoặc gối: làm lại bài cũ, không nhấc chân.';
const PLANK_LIFT = [
  'Vào tư thế plank thẳng như thường: khuỷu tay ngay dưới vai, người thẳng một đường.',
  'Nhấc chân phải lên khoảng một gang tay, gối thẳng. Giữ 2 giây, rồi hạ xuống nhẹ.',
  'Đổi sang chân trái. Đổi chân đều đến khi hết giờ.',
  'Hông không xoay, không nhún lên xuống. Siết bụng và mông.',
  BACK_TO_OLD,
];
const SIDE_LIFT = [
  'Vào tư thế plank nghiêng như thường: khuỷu tay ngay dưới vai, hông nâng cao.',
  'Nâng chân trên lên chậm, khoảng hai gang tay. Giữ 1 giây, rồi hạ xuống chậm.',
  'Lặp lại đến khi hết giờ, rồi đổi bên.',
  'Mũi chân hướng ra trước, không xoay lên trần nhà. Hông không xệ xuống.',
  'Mỏi ở mông bên dưới là đúng. Cơ này giữ hông và gối vững khi chạy.',
  BACK_TO_OLD,
];
const ONE_BRIDGE = [
  'Nằm ngửa, co gối, hai gót chân gần mông.',
  'Duỗi thẳng một chân, hai đùi song song với nhau.',
  'Đẩy gót chân còn lại xuống sàn, siết mông, nâng hông lên. Giữ 2 giây, rồi hạ xuống chậm.',
  'Mỗi lần đổi một chân: lần này chân phải, lần sau chân trái.',
  'Hông ngang, không nghiêng về một bên. Bị chuột rút sau đùi: đưa gót chân lại gần mông hơn.',
  BACK_TO_OLD,
];
/** The three exercises that get harder, or their normal version. sets: plank and bridge; sideSets: side plank. */
const plankStep = (name: string, sets: number, key: DayKey): Step => hardCore(key)
  ? { name: `${name}Plank nhấc chân`, dose: `${sets} x ${plankSec(key)} giây`, note: PLANK_LIFT, video: 'planklift', guide: { ex: 'planklift', sets, hold: plankSec(key) } }
  : { name: name ? `${name}Plank` : 'Plank thẳng', dose: `${sets} x ${plankSec(key)} giây`, note: PLANK, video: 'plank', guide: { ex: 'plank', sets, hold: plankSec(key) } };
const sideStep = (name: string, sets: number, key: DayKey): Step => hardCore(key)
  ? { name: `${name}Plank nghiêng nhấc chân`, dose: `${sets} x ${sideSec(key)} giây mỗi bên`, note: SIDE_LIFT, video: 'sidelift', guide: { ex: 'sidelift', sets, hold: sideSec(key) } }
  : { name: name ? `${name}Plank nghiêng` : 'Plank nghiêng (Side Plank)', dose: `${sets} x ${sideSec(key)} giây mỗi bên`, note: SIDE_PLANK, video: 'side', guide: { ex: 'side', sets, hold: sideSec(key) } };
const oneBridge = (name: string, sets: number): Step => (
  { name: `${name}Glute Bridge một chân`, dose: `${sets} x 10 mỗi chân`, note: ONE_BRIDGE, video: 'onebridge', guide: { ex: 'onebridge', sets, reps: 20, pace: PACE_BRIDGE } });

function core(sets: number, key: DayKey): Step[] {
  return [
    plankStep('', sets, key),
    sideStep('', sets, key),
    { name: 'Dead Bug', dose: `${sets} x 10 mỗi bên`, note: DEAD_BUG, video: 'deadbug', guide: { ex: 'deadbug', sets, reps: 20, pace: PACE_HOLD } },
    { name: 'Bird Dog', dose: `${sets} x 10 mỗi bên`, note: BIRD_DOG, video: 'birddog', guide: { ex: 'birddog', sets, reps: 20, pace: PACE_HOLD } },
    hardCore(key) ? oneBridge('', sets) : { name: 'Glute Bridge', dose: `${sets} x 15`, note: BRIDGE, video: 'bridge', guide: { ex: 'bridge', sets, reps: 15, pace: PACE_BRIDGE } },
  ];
}

const easyRun = (min: number, time = '7:30'): Item => ({
  time, tag: 'train', text: `Chạy dễ ${dur(min)} (Z2).`, note: 'Đường bằng. Thở nhẹ, nói chuyện được cả câu.',
});
const preRun = eat('6:50', 'Ăn thật nhẹ trước khi chạy: một chút tinh bột.');

const STAIRS_HOW = [
  'Lên: bước 2 bậc một. Đặt cả bàn chân lên bậc. Người hơi nghiêng về trước, đẩy người lên bằng mông và đùi.',
  'Tay đánh mạnh theo nhịp chân, như khi chống gậy.',
  'Xuống: đi từng bậc, nhẹ nhàng, nhìn bậc. Không nhảy, để giữ gối.',
];
/** Downhill training starts after the marathon of 29 Nov: Iker hurt the front of the left thigh at km 33, after
 *  running down the hills too fast, sometimes at 4:00 per km (Iker, 2026-11-29: "Lên kế hoạch tập downhill"). */
export const DOWNHILL_FROM: DayKey = '2026-12-02';
const DOWNHILL_STAIRS = [
  'Mỗi lượt xuống là một lần tập đổ dốc. Xuống bằng chân, không bằng gối.',
  'Bước ngắn, nhanh và nhẹ. Đặt chân ngay dưới người, không vươn chân ra xa.',
  'Gối hơi gập khi chân chạm bậc. Nghe tiếng chân: càng nhỏ càng đúng.',
  'Đùi trước trái đau nhói: dừng phần xuống nhanh, chỉ đi xuống từng bậc.',
];
const COOL_DOWN = ['Đi bộ chậm.', 'Giãn bắp chân và đùi trước, mỗi bên 30 giây.'];

function intervals(reps: number, work: number, key: DayKey = '2026-01-01'): Item {
  // From 2 Dec the way down is controlled downhill running, not a slow walk (Iker, 2026-11-29: up and down in one session).
  const rest: Step = key >= DOWNHILL_FROM
    ? { name: 'Nghỉ sau mỗi lần: chạy xuống có kiểm soát', dose: '2 phút', note: [...DOWNHILL_STAIRS.slice(1), 'Xuống nhẹ thì tim vẫn chậm lại. Đến dưới thì đi bộ cho đủ 2 phút.', 'Uống vài ngụm nước.'] }
    : { name: 'Nghỉ sau mỗi lần', dose: '2 phút', note: ['Đi bộ chậm hoặc đứng thở.', 'Uống vài ngụm nước.'] };
  return {
    time: '17:45', tag: 'train', text: `Leo dốc biến tốc trên cầu thang: ${reps} lần x ${work} phút.`,
    steps: [
      { name: 'Khởi động', dose: '10 phút', note: ['Chạy chậm 5 phút.', 'Lên xuống cầu thang nhẹ nhàng 5 phút.'] },
      { name: 'Lên xuống cầu thang liên tục, mức nặng (Z4)', dose: `${reps} lần x ${work} phút`,
        note: [...STAIRS_HOW, 'Mức nặng (Z4): thở rất mạnh, chỉ nói được vài chữ.'] },
      rest,
      { name: 'Thả lỏng', dose: '5 phút', note: COOL_DOWN },
    ],
    note: 'Muốn đổi không khí: chạy lên một cây cầu gần nhà ở mức nặng, rồi chạy chậm xuống để nghỉ.',
  };
}

function steady(min: number, pack: number, easy = false, key: DayKey = '2026-01-01'): Item {
  const level = easy ? 'dễ (Z2)' : 'vừa (Z3)';
  const steps: Step[] = [
    { name: 'Khởi động', dose: '5 phút', note: ['Lên xuống cầu thang thật nhẹ.'] },
    { name: `Lên xuống liên tục, mức ${level}`, dose: `${min} phút`, note: [
      ...STAIRS_HOW,
      easy ? 'Mức dễ (Z2): thở nhẹ, nói chuyện được cả câu.' : 'Mức vừa (Z3): thở mạnh hơn, chỉ nói được câu ngắn. Giữ đều từ đầu đến cuối.',
      '1 tầng 20 bậc cao khoảng 3 mét. 45 phút là khoảng 70 - 80 lượt.',
    ] },
  ];
  if (key >= DOWNHILL_FROM) steps.push({ name: 'Lượt xuống: tập đổ dốc', note: DOWNHILL_STAIRS });
  if (pack) {
    steps.push({ name: `Đeo ba lô chạy trail có ${pack} chai nước`, note: [
      `Khoảng ${pack} kg.`, 'Giống ngày đua, vì trong giải bạn cũng đeo ba lô.', 'Chỉnh dây ba lô cho chặt, để ba lô không lắc.',
    ] });
  }
  steps.push({ name: 'Thả lỏng', dose: '5 phút', note: COOL_DOWN });
  return {
    time: '17:45', tag: 'train', text: `Leo cầu thang đều ${min} phút, mức ${level}.`, steps,
    note: easy ? 'Lần đầu: tập nhẹ để làm quen.' : 'Muốn đổi không khí: leo lên xuống một cây cầu gần nhà.',
  };
}

const STEP_UP = [
  'Đứng trước cầu thang. Đặt cả bàn chân phải lên bậc thứ 2.',
  'Người hơi nghiêng về trước, như khi leo dốc. Đẩy gót chân ở trên xuống để đứng thẳng lên.',
  'Chân dưới chỉ đi theo, không nhún hay bật lên.',
  'Hạ xuống chậm, vẫn dùng chân ở trên. Làm hết số lần một chân, rồi đổi chân.',
  'Gối chân trên hướng theo mũi chân, không đổ vào trong.',
  'Mất thăng bằng thì bám nhẹ tay vịn. Khi thấy dễ: đeo ba lô có vài chai nước.',
];
const SPLIT_SQUAT = [
  'Đứng quay lưng về ghế hoặc sofa, cách khoảng một bước dài. Gác mu bàn chân sau lên ghế.',
  'Hạ người thẳng xuống thật chậm, đếm 3 giây, đến khi đùi chân trước gần song song với sàn.',
  'Đẩy gót chân trước xuống sàn để đứng lên.',
  'Gối chân trước hướng theo mũi chân, không đổ vào trong. Lưng thẳng.',
  'Mỏi đùi trước và mông của chân trước là đúng. Hạ chậm giúp đùi trước chịu được đổ dốc lâu.',
  'Dễ hơn: hạ ít hơn, hoặc một tay vịn tường.',
];
const STEP_DOWN = [
  'Đứng một chân trên bậc thang thứ nhất, chân kia thả ra ngoài mép bậc. Tay vịn nhẹ tường.',
  'Gập gối chân trên, hạ chân kia xuống thật chậm, đếm 4 giây, đến khi gót chạm nhẹ sàn.',
  'Không dồn sức xuống chân dưới. Đứng thẳng lên lại bằng chân trên.',
  'Gối chân trên hướng theo mũi chân, không đổ vào trong. Hông ngang.',
  'Bài này tập đúng việc đùi trước làm khi đổ dốc: giữ lực trong lúc gối gập dần.',
  'Đau ở bẹn hoặc đùi trước: bậc thấp hơn, hoặc bỏ bài này hôm đó.',
];
const BAND_SQUAT = [
  'Đứng lên giữa dây dài, hai chân rộng bằng vai. Hai tay giữ hai đầu dây ở ngang vai.',
  'Ngồi xuống như ngồi ghế: đẩy mông ra sau, lưng thẳng, ngực mở.',
  'Xuống đến khi đùi song song với sàn, hoặc thấp nhất mà lưng vẫn thẳng.',
  'Đẩy gót chân để đứng lên. Gối hướng theo mũi chân.',
  'Dây quá nặng thì tập không có dây.',
];
const SIDE_WALK = [
  'Đeo dây ngắn ngay trên gối (dễ hơn) hoặc quanh cổ chân (khó hơn).',
  'Đứng hai chân rộng bằng hông. Hơi khuỵu gối, mông hơi đẩy ra sau, lưng thẳng.',
  'Bước chân phải sang ngang một bước vừa, rồi chân trái bước theo. Dây luôn căng, hai chân không chạm nhau.',
  '10 bước sang phải, rồi 10 bước sang trái là 1 lần.',
  'Gối không đổ vào trong. Mỏi ở mặt ngoài hông và mông là đúng. Cơ này giúp gối vững khi đổ dốc.',
];
const CALF = [
  'Đứng một chân trên mép bậc thang: nửa trước bàn chân trên bậc, gót chân thả ra ngoài. Tay vịn tường hoặc tay vịn.',
  'Gối thẳng. Nhón lên cao nhất có thể, giữ 1 giây.',
  'Hạ gót xuống thật chậm, đếm 3 giây, xuống thấp hơn mặt bậc một chút.',
  'Làm hết số lần một chân, rồi đổi chân.',
  'Bài này làm khỏe bắp chân, giúp bớt chuột rút khi leo.',
];

function homeA(sets: number, key: DayKey): Step[] {
  const c = Math.min(2, sets);   // the short core part at the end: 2 sets at most, 1 on the trial day
  return [
    { name: 'Khởi động', dose: '5 phút', note: ['Lên xuống cầu thang thật nhẹ nhàng 3 phút.', 'Xoay hông, xoay gối, xoay cổ chân, mỗi chỗ 10 vòng.'] },
    { name: 'Bước lên bậc (Step-up)', dose: `${sets} x 12 mỗi chân`, note: STEP_UP, video: 'stepup' },
    { name: 'Bulgarian Split Squat', dose: `${sets} x 10 mỗi chân`, note: SPLIT_SQUAT, video: 'split' },
    ...(key >= DOWNHILL_FROM ? [{ name: 'Bước xuống bậc chậm', dose: `${sets} x 8 mỗi chân`, note: STEP_DOWN, video: 'stepdown' as const }] : []),
    { name: 'Squat với dây dài', dose: `${sets} x 15`, note: BAND_SQUAT, video: 'bandsquat' },
    { name: 'Bước ngang với dây ngắn', dose: `${sets} lần x 10 bước mỗi bên`, note: SIDE_WALK, video: 'sidewalk' },
    { name: 'Nhón gót một chân trên bậc thang', dose: `${sets} x 12 mỗi chân`, note: CALF, video: 'calf' },
    plankStep('Core: ', sets, key),
    sideStep('Core: ', c, key),
    { name: 'Core: Dead Bug', dose: `${c} x 10 mỗi bên`, note: DEAD_BUG, video: 'deadbug', guide: { ex: 'deadbug', sets: c, reps: 20, pace: PACE_HOLD } },
  ];
}

const BENT_CALF = [
  'Đứng một chân trên mép bậc thang, giống bài nhón gót, nhưng gối hơi gập và giữ gập suốt bài.',
  'Nhón lên cao, giữ 1 giây, rồi hạ gót xuống chậm.',
  'Làm hết số lần một chân, rồi đổi chân.',
  'Bài này tập phần cơ sâu của bắp chân (cơ dép). Cơ này làm việc nhiều khi leo dốc và hay bị chuột rút.',
];
const BAND_BRIDGE = ['Đeo dây ngắn ngay trên gối.', ...BRIDGE.slice(0, 3), 'Trong suốt bài, đẩy hai gối ra ngoài, chống lại dây.', BRIDGE[5]!];

/** Session B, Fridays (Iker, 2026-10-26: "Bỏ hết bài tay. Thay vào đó là core hoặc chạy để chống chuột rút."): the
 *  arm exercises for the poles are gone for good. Now: the calves (where the cramps come) and the whole core. Week 8
 *  (no more leg work before the race): core only. */
function homeB(sets: number, withLegs: boolean, key: DayKey): Step[] {
  const steps: Step[] = [
    { name: 'Khởi động', dose: '5 phút', note: ['Lên xuống cầu thang thật nhẹ nhàng 3 phút.', 'Xoay hông, xoay gối, xoay cổ chân, mỗi chỗ 10 vòng.'] },
  ];
  if (withLegs) steps.push(
    { name: 'Nhón gót một chân trên bậc thang', dose: `${sets} x 12 mỗi chân`, note: CALF, video: 'calf' },
    { name: 'Nhón gót gối gập', dose: `${sets} x 15 mỗi chân`, note: BENT_CALF, video: 'bentcalf' },
  );
  steps.push(
    plankStep('Core: ', sets, key),
    sideStep('Core: ', sets, key),
    { name: 'Core: Dead Bug', dose: `${sets} x 10 mỗi bên`, note: DEAD_BUG, video: 'deadbug', guide: { ex: 'deadbug', sets, reps: 20, pace: PACE_HOLD } },
    { name: 'Core: Bird Dog', dose: `${sets} x 10 mỗi bên`, note: BIRD_DOG, video: 'birddog', guide: { ex: 'birddog', sets, reps: 20, pace: PACE_HOLD } },
    hardCore(key) ? oneBridge('Core: ', sets) : { name: 'Core: Glute Bridge với dây ngắn', dose: `${sets} x 15`, note: BAND_BRIDGE, video: 'bandbridge', guide: { ex: 'bandbridge', sets, reps: 15, pace: PACE_BRIDGE } },
  );
  return steps;
}

/** 2026-10-23: sessions A and B tried in one evening, 1 set of every exercise, to learn the moves. One warm-up at the
 *  start; no second warm-up in the middle (Iker, 2026-10-22). Session B is today's version (no arms since
 *  2026-10-26); an exercise already in A is not repeated. */
function trialAB(key: DayKey): Item {
  const a = homeA(1, key), b = homeB(1, true, key);
  const warmUp: Step = { name: 'Khởi động', dose: '5 phút', note: [
    'Lên xuống cầu thang thật nhẹ nhàng 3 phút.', 'Xoay hông, xoay gối, xoay cổ chân, mỗi chỗ 10 vòng.',
  ] };
  return {
    time: '17:45', tag: 'train', text: 'Tập thử Bài ở nhà A và Bài ở nhà B: mỗi bài 1 hiệp, tập nhẹ để học động tác. Khoảng 40 phút.',
    steps: [warmUp, ...a.slice(1), ...b.slice(1).filter(x => !a.some(y => y.video === x.video))],
  };
}

const satRun = (min: number): Item => ({
  time: '17:00', tag: 'train', text: `Chạy ${dur(min)} ở chỗ có dốc (cầu, dốc hầm), mức dễ (Z2).`,
  note: 'Lên dốc thì đi bộ nhanh hoặc chạy chậm. Mang theo nước.',
});

// Salt and food every hour: cramps came at about hour 5 in both slow races (Iker, 2026-10-22).
const EAT_DRINK: Step[] = [
  { name: 'Ăn', dose: 'mỗi 30 - 45 phút', note: 'Một chút tinh bột dễ ăn, khoảng 60 g tinh bột mỗi giờ. Ăn ngay từ giờ đầu, như ngày đua.' },
  { name: 'Uống', dose: '400 - 600 ml mỗi giờ', note: 'Uống theo cơn khát. 1 viên điện giải mỗi giờ, 2 viên khi trời nóng. Muối đều đặn giúp bớt chuột rút.' },
];

/** For Đà Lạt: 1 gel and 1 salt capsule every 30 minutes. With this Iker had no cramp on 27 Dec 2026. */
const EAT_DRINK_DALAT: Step[] = [
  { name: 'Ăn gel và uống muối', dose: 'mỗi 30 phút', note: '1 gel và 1 viên muối, bắt đầu từ 30 phút đầu. Giống ngày 27/12, ngày không bị chuột rút.' },
  { name: 'Uống', dose: '400 - 600 ml mỗi giờ', note: 'Uống theo cơn khát, từng ngụm nhỏ.' },
];
const eatDrink = (key: DayKey): Step[] => key >= DALAT_FROM ? EAT_DRINK_DALAT : EAT_DRINK;

const longRun = (min: number, night: boolean, key: DayKey): Item => ({
  time: night ? '3:00' : '5:45', tag: 'train',
  text: night ? `Chạy dài ${dur(min)} trong công viên, bắt đầu lúc 3 giờ sáng với đèn đội đầu, mức dễ (Z2).`
    : `Chạy dài ${dur(min)}, mức dễ (Z2), có cầu và dốc.`,
  note: night ? 'Giống 4 tiếng đầu của giải: chạy trong đêm, trời còn tối. Chỉ ở công viên, không lên núi ban đêm.' : undefined,
  steps: [{ name: 'Chạy đều mức dễ (Z2)', dose: dur(min), note: 'Lên cầu thì đi bộ nhanh hoặc chạy chậm. Không để nhịp tim lên Z4.' }, ...eatDrink(key)],
});

const mountain = (hours: string, place = 'Núi Dinh', key: DayKey = DINH): Item => ({
  time: '6:00', tag: 'train', text: `Chạy ${place} ${hours}.`,
  steps: [
    { name: 'Leo đều, mức dễ đến vừa (Z2 - Z3)', note: ['Không lên Z4. Bước ngắn và đều.', 'Dốc cao: đi bộ nhanh, có thể chống tay lên đùi.', 'Không bung sức sớm. Nửa đầu chậm là cách tốt nhất để không chuột rút.'] },
    { name: 'Chống gậy đúng cách', note: [
      'Nếu gậy có quai: luồn tay từ dưới lên qua quai, rồi cầm cán gậy đè lên quai.',
      'Khi đẩy, đè lực xuống quai. Tay chỉ cầm nhẹ, không nắm chặt. Nắm chặt là lý do chính làm tay mau mỏi.',
      'Cắm gậy gần chân, ngang hoặc hơi trước bàn chân. Không vươn gậy ra xa.',
      'Đẩy bằng cả lưng và thân người, không chỉ bằng tay.',
    ] },
    { name: 'Đổ dốc: giữ đùi trước', note: [
      'Bước ngắn, nhanh và nhẹ. Đặt chân ngay dưới người, không vươn chân ra xa. Nhìn trước vài mét.',
      'Để dốc kéo người đi, không đẩy thêm. Đổ dốc nhanh chỉ được vài phút, nhưng làm hỏng đùi trước cho cả phần sau.',
      'Dốc đứng: dùng gậy để đỡ, đi bộ nhanh xuống cũng được.',
      'Marathon 29/11: đổ dốc tới 4:00 mỗi km làm đùi trước trái đau từ km 33. Không lặp lại.',
    ] },
    // Đà Lạt is cool and ends in the evening: no training in the heat for it.
    ...(key >= DALAT_FROM ? [] : [{ name: 'Không về sớm', note: ['Giải kết thúc vào buổi trưa nắng.', '1 - 2 tiếng cuối trong nắng là có mục đích: tập cho quen.', 'Đội nón, uống nhiều hơn, dội nước lên đầu và gáy.'] }]),
    ...eatDrink(key),
  ],
});

// ---------- days ----------

function restDay(week: string, title: string, coreSets: number, key: DayKey): Day {
  return {
    kind: 'rest', title, week,
    sections: [
      { name: 'Sáng', items: [wake('6:30'), eat('7:30', 'Ăn sáng vừa: tinh bột và đạm.')] },
      { name: 'Trưa', items: [eat('12:00', 'Ăn trưa vừa: nhiều đạm và rau, ít tinh bột.', 'Hôm nay không chạy, nên ăn ít tinh bột hơn ngày tập.'),
        eat('16:00', 'Ăn nhẹ, nếu đói.')] },
      { name: 'Tối', items: [
        { time: '17:45', tag: 'train', text: coreSets >= 3 ? 'Bài core ở nhà 15 phút, rồi giãn cơ 15 phút.' : 'Core nhẹ ở nhà 10 phút, rồi giãn cơ.', steps: core(coreSets, key) },
        eat('19:00', 'Ăn tối vừa: nhiều đạm và rau, ít tinh bột.'), rollout(), sleep(),
      ] },
    ],
  };
}

/** A weekday: in the morning an easy run (minutes), or another session at home, or nothing (0); one session in the evening. */
function weekdayDay(week: string, title: string, evening: Item, am: number | Item): Day {
  const morning = typeof am !== 'number' ? [wake('6:30'), am, eat('7:45', 'Ăn sáng vừa: tinh bột và đạm.')]
    : am ? [wake('6:30'), preRun, easyRun(am), eat('8:30', 'Ăn sáng vừa: nhiều tinh bột, có đạm.', 'Ăn trong 30 phút sau khi chạy.')]
    : [wake('6:30'), eat('7:30', 'Ăn sáng vừa: tinh bột và đạm.')];
  return {
    kind: 'train', title, week,
    sections: [
      { name: 'Sáng', items: morning },
      { name: 'Trưa', items: [eat('12:00', 'Ăn trưa vừa: nhiều tinh bột, có đạm và rau.'),
        eat('16:30', 'Ăn nhẹ trước buổi tập: một chút tinh bột dễ tiêu.')] },
      { name: 'Tối', items: [evening, eat('19:00', 'Ăn tối nặng: nhiều tinh bột và nhiều đạm, có rau.', AFTER), rollout(), sleep()] },
    ],
  };
}

/** Core is done at home in the morning, never in the park (Iker cannot lie down there) and never after dinner (2026-10-21). */
const coreAtHome = (key: DayKey, sets: number, text: string, note?: string): Item => ({ time: '7:30', tag: 'train', text, steps: core(sets, key), note });

function saturdayDay(week: string, min: number, mountainTomorrow: boolean): Day {
  return {
    kind: 'train', title: `Chạy có dốc ${dur(min)}`, week,
    sections: [
      { name: 'Sáng', items: [wake('7:00'), eat('7:30', 'Ăn sáng vừa: tinh bột và đạm.'),
        { time: '9:00', tag: 'care', text: 'Buổi sáng nghỉ. Đi bộ nhẹ nếu muốn.' }] },
      { name: 'Trưa', items: [eat('12:00', 'Ăn trưa vừa: nhiều tinh bột, có đạm và rau.'),
        eat('15:30', 'Ăn nhẹ trước buổi chạy: một chút tinh bột dễ tiêu.')] },
      { name: 'Tối', items: [
        satRun(min),
        eat('19:15', 'Ăn tối nặng: nhiều tinh bột, có đạm.', AFTER + ' Ăn nhiều tinh bột hơn bình thường, vì ngày mai chạy dài.'),
        { time: '21:00', tag: 'care', text: 'Chuẩn bị đồ cho ngày mai.', note: mountainTomorrow
          ? 'Gậy, ba lô, 1,5 - 2 lít nước, đồ ăn khi chạy, viên điện giải, nón, điện thoại và đồng hồ sạc đầy.'
          : 'Nước, đồ ăn khi chạy, viên điện giải, đồng hồ sạc đầy.' },
        sleep('22:00'),
      ] },
    ],
  };
}

/**
 * The Saturday before a Sunday that starts at 03:00 (a night run or a marathon): only 20 - 30 minutes very easy, and
 * sleep early (Iker, 2026-11-10: 2 hours on Saturday evening is too much before a 03:00 start).
 */
function earlySaturdayDay(week: string): Day {
  return {
    kind: 'train', title: 'Chạy rất nhẹ 20 - 30 phút. Ngủ sớm.', week,
    sections: [
      { name: 'Sáng', items: [wake('7:00'), eat('7:30', 'Ăn sáng vừa: tinh bột và đạm.'),
        { time: '9:00', tag: 'care', text: 'Buổi sáng nghỉ. Đi bộ nhẹ nếu muốn.' }] },
      { name: 'Trưa', items: [eat('12:00', 'Ăn trưa vừa: nhiều tinh bột, có đạm và rau.'),
        { time: '13:00', tag: 'care', text: 'Ngủ trưa 1 tiếng, nếu được.', note: 'Đêm nay ngủ ít, nên ngủ bù từ trưa.' }] },
      { name: 'Tối', items: [
        { time: '17:00', tag: 'train', text: 'Chạy rất nhẹ 20 - 30 phút, đường bằng (Z1 - Z2).',
          note: 'Không leo dốc, không chạy nhanh. Chỉ để chân không cứng. Ngày mai bắt đầu lúc 3 giờ sáng.' },
        eat('17:45', 'Ăn tối sớm, vừa: nhiều tinh bột, ít rau, ít dầu mỡ.', 'Món quen. Không thử món mới.'),
        { time: '18:30', tag: 'care', text: 'Chuẩn bị đồ cho ngày mai.',
          note: 'Đèn đội đầu sạc đầy, nước, đồ ăn khi chạy, viên điện giải, đồng hồ sạc đầy. Soạn sẵn đồ mặc.' },
        { time: '19:30', tag: 'care', text: 'Đi ngủ sớm.', note: 'Ngủ được 5 - 6 tiếng là tốt. Không ngủ được cũng không sao: nằm nghỉ, nhắm mắt.' },
      ] },
    ],
  };
}

/** A road marathon from 03:00, run easy as training, not raced (Iker, 2026-11-10: about 7:00 - 7:30 per km, about 5 hours). */
const marathon = (min: number): Item => ({
  time: '3:00', tag: 'train',
  text: `Chạy marathon 42 km trên đường, mức dễ: khoảng 7:00 - 7:30 phút mỗi km, khoảng ${dur(min)}.`,
  note: 'Không đua. Đây là một buổi tập dài: tập ăn và uống muối mỗi giờ, như ngày đua.',
  steps: [
    { name: 'Chạy đều mức dễ (Z2)', dose: '7:00 - 7:30 phút/km', note: 'Không chạy theo người khác. Không để nhịp tim lên Z4. Nửa đầu chậm. Cuối đường còn khỏe cũng vẫn giữ mức dễ.' },
    ...EAT_DRINK,
  ],
});

/** An evening long run in the park, for a day that is not the normal long day (Iker, 2026-11-01). The next day is a rest day. */
export function eveningLongDay(week: string, min: number, note: string): Day {
  return {
    kind: 'train', title: `Chạy dài ${dur(min)} buổi tối trong công viên`, week,
    sections: [
      { name: 'Sáng', items: [eat('7:30', 'Ăn sáng vừa: nhiều tinh bột.')] },
      { name: 'Trưa', items: [eat('12:00', 'Ăn trưa vừa: nhiều tinh bột, có đạm.')] },
      { name: 'Tối', items: [
      eat('17:30', 'Ăn nhẹ: tinh bột dễ tiêu, ít dầu mỡ.'),
      { time: '18:15', tag: 'train', text: `Chạy dài ${dur(min)} trong công viên, mức dễ (Z2).`, note,
        steps: [{ name: 'Chạy đều mức dễ (Z2)', dose: dur(min), note: 'Trời tối: mang đèn đội đầu. Không để nhịp tim lên Z4.' }, ...EAT_DRINK] },
      { time: 'Sau chạy', tag: 'care', text: 'Đi bộ và giãn cơ 5 - 10 phút trước khi đi xe máy về.',
        note: 'Lần trước bị chuột rút khi ngồi xe máy về, chân gập lâu.' },
      recovery,
      eat('21:30', 'Ăn tối vừa: nhiều đạm, có tinh bột và rau.'),
      rollout('22:15'),
      sleep('23:00'),
      ] },
    ],
  };
}

/**
 * The long night run for Đà Lạt: from 20:00, like the start of the race, on an easy road (Iker, 2026-12-28). The hard
 * limit of Đà Lạt is CP10: 50 km in 9 hours in the night. Not on the mountain: no night training there.
 */
export function nightLongDay(week: string, min: number): Day {
  return {
    kind: 'train', title: `Chạy đêm ${dur(min)}, bắt đầu 20:00`, week,
    sections: [
      { name: 'Sáng', items: [wake('7:00'), eat('7:30', 'Ăn sáng vừa: nhiều tinh bột, có đạm.')] },
      { name: 'Trưa', items: [eat('12:00', 'Ăn trưa nặng: nhiều tinh bột, có đạm.'),
        { time: '13:30', tag: 'care', text: 'Ngủ trưa 1 - 2 tiếng.', note: 'Giống ngày thi: đêm nay ngủ rất ít.' }] },
      { name: 'Tối', items: [
        eat('17:30', 'Ăn tối vừa: nhiều tinh bột, ít rau, ít dầu mỡ.', 'Món quen.'),
        { time: '20:00', tag: 'train', text: `Chạy đêm ${dur(min)} trong công viên, mức dễ (Z2).`,
          note: 'Đây là buổi nặng nhất của kế hoạch. Chỉ chạy nếu khỏe và không đau. Không lên núi ban đêm.',
          steps: [
            { name: 'Chạy đều, có đi bộ', dose: '7:30 - 8:00 phút/km', note: 'Tốc độ này tính cả lúc đi bộ và dừng. Chạy 9 phút, đi bộ 1 phút, lặp lại từ đầu đến cuối. Không quá 42 km, kể cả khi còn khỏe.' },
            { name: 'Đèn và đồ của ngày thi', note: ['Mang đèn đội đầu, vest và giày sẽ dùng ở Đà Lạt.', 'Mang theo điện thoại. Báo cho người nhà biết bạn chạy ở đâu.'] },
            ...EAT_DRINK_DALAT,
          ] },
        { time: 'Sau chạy', tag: 'care', text: 'Đi bộ và giãn cơ 5 - 10 phút trước khi về.', note: 'Buồn ngủ thì đừng tự lái xe. Nhờ người đón hoặc gọi xe.' },
        recovery,
        { time: 'Về nhà', tag: 'care', text: 'Đi ngủ ngay. Sáng mai không đặt báo thức.' },
      ] },
    ],
  };
}

/** The same road marathon, raced for a goal time (Iker, 2026-11-22: "4hour"). goal: minutes. */
const marathonRace = (goal: number): Item => {
  const sec = Math.round(goal * 60 / 42.195);
  const pace = (x: number): string => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
  return {
    time: '3:00', tag: 'train',
    text: `Chạy marathon 42 km trên đường, mục tiêu ${dur(goal)}: khoảng ${pace(sec)} phút mỗi km, đều từ đầu đến cuối.`,
    note: 'Ăn và uống muối như ngày đua thật. Nếu chuột rút hoặc đau: chạy chậm lại hoặc đi bộ. Về đích an toàn quan trọng hơn thời gian.',
    steps: [
      { name: '5 km đầu', dose: `${pace(sec + 10)} phút/km`, note: 'Chậm hơn tốc độ mục tiêu một chút. Không chạy theo người khác.' },
      // 2 seconds faster than the average, to win back the slower first 5 km.
      { name: 'Km 5 đến km 30', dose: `${pace(sec - 2)} phút/km`, note: 'Giữ đều. Không chạy nhanh hơn khi thấy khỏe.' },
      { name: 'Km 30 đến đích', dose: `${pace(sec - 2)} phút/km hoặc nhanh hơn`, note: 'Chỉ chạy nhanh hơn nếu chân còn khỏe và không có dấu hiệu chuột rút.' },
      ...EAT_DRINK,
    ],
  };
};

function sundayDay(week: string, s: Sunday, key: DayKey): Day {
  const isLong = !('mountain' in s);
  let morning: Item[], title: string;
  if ('marathon' in s) {
    morning = [{ time: '1:00', tag: 'care', text: 'Thức dậy. Uống 1 ly nước.', note: 'Tối hôm trước đi ngủ lúc 19:30. Giờ có thể đổi tùy đường đi.' },
      eat('1:15', 'Ăn sáng nhẹ: tinh bột dễ tiêu, ít dầu mỡ, món quen.'), s.goal ? marathonRace(s.goal) : marathon(s.marathon),
      { time: 'Sau chạy', tag: 'care', text: 'Đi bộ và giãn cơ 5 - 10 phút trước khi đi xe máy về.',
        note: 'Lần trước bị chuột rút khi ngồi xe máy về, chân gập lâu.' },
      recovery];
    title = s.goal ? `Marathon 42 km, mục tiêu ${dur(s.goal)}` : 'Marathon 42 km, chạy dễ (không đua)';
  } else if ('mountain' in s) {
    morning = [{ time: '4:00', tag: 'care', text: 'Thức dậy. Uống 1 ly nước.', note: 'Giờ có thể đổi tùy đường đi. Bắt đầu chạy lúc trời vừa sáng.' },
      eat('4:15', 'Ăn sáng vừa: nhiều tinh bột, ít dầu mỡ. Ăn trên xe cũng được.', 'Ăn 1,5 - 2 tiếng trước khi bắt đầu chạy.'),
      mountain(s.mountain, s.place, key), recovery];
    title = `${s.place ?? 'Núi Dinh'} ${s.mountain}`;
  } else if (s.night) {
    morning = [{ time: '2:00', tag: 'care', text: 'Thức dậy. Uống 1 ly nước.', note: 'Tối hôm trước đi ngủ lúc 19:30. Đèn đội đầu sạc đầy.' },
      eat('2:15', 'Ăn sáng nhẹ: tinh bột dễ tiêu, ít dầu mỡ.'), longRun(s.long, true, key), recovery];
    title = `Chạy dài ${dur(s.long)} trong đêm`;
  } else {
    morning = [wake('4:45'), eat('5:00', 'Ăn sáng nhẹ: tinh bột dễ tiêu, ít dầu mỡ.'), longRun(s.long, false, key), recovery];
    title = `Chạy dài ${dur(s.long)}`;
  }
  return {
    kind: 'train', title, week,
    sections: [
      { name: 'Sáng', items: morning },
      { name: 'Trưa', items: [eat(isLong ? '11:30' : '12:30', 'Ăn trưa nặng: nhiều tinh bột và nhiều đạm.'),
        { time: isLong ? '12:30' : '14:00', tag: 'care', text: isLong ? 'Ngủ trưa 30 phút.' : 'Về nhà ngủ trưa 30 - 60 phút.' }] },
      { name: 'Tối', items: [
        { time: '17:30', tag: 'care', text: 'Đi bộ nhẹ 15 - 20 phút cho chân đỡ cứng.' },
        eat('19:00', 'Ăn tối vừa: nhiều đạm, có tinh bột và rau.'), rollout(), sleep('22:00'),
      ] },
    ],
  };
}

/** What the organizer asks every 65 km runner to carry (Dinh Harvest Final 2026, read on 2026-10-22). */
export const RACE_GEAR = 'Bình hoặc túi nước 1,5 lít. Vest hoặc ba lô. Còi. Điện thoại. Túi sơ cứu: băng thun, gạc, băng cá nhân, thuốc giảm đau, chăn giữ nhiệt. Đèn đội đầu đủ sáng và pin dự phòng.';

/**
 * The race day: the station times (Iker, 2026-12-23: start slower, finish 16:00), a few rules, and the checklist
 * (Iker, 2026-12-22). The course and the cut-offs are in docs/race.md.
 */
export function raceDay(): Day {
  const c = (text: string, note?: string): Item => ({ time: '☐', tag: 'care', text, ...(note ? { note } : {}) });
  return {
    kind: 'race', title: 'Ngày đua: 65 km Núi Dinh', week: 'Dinh Harvest Final 2026 · Chủ nhật 27/12 · xuất phát 02:00',
    sections: [
      { name: 'Giờ đến từng trạm (về đích 16:00)', items: [
        { time: '02:00', tag: 'train', text: 'Xuất phát · km 0', note: 'Mang 1 lít. Đến CP1 lần 1: 10 phút 59 giây mỗi km.' },
        { time: '03:18', tag: 'train', text: 'CP1 lần 1 · km 7,1 · có ăn', note: 'Rời 03:23 với 1 lít. Đến CP1 lần 2: 13 phút 12 giây mỗi km.' },
        { time: '05:35', tag: 'train', text: 'CP1 lần 2 · km 17,1 · có ăn', note: 'Rời 05:40 với 1 lít. Đến WS1: 9 phút 46 giây mỗi km.' },
        { time: '07:05', tag: 'train', text: 'WS1 Hồ câu · km 25,8 · chỉ nước', note: 'Rời 07:08 với 1 lít. Đến CP2: 10 phút 00 giây mỗi km.' },
        { time: '08:09', tag: 'train', text: 'CP2 Ngọc Sơn Dinh · km 31,9 · có ăn', note: 'Rời 08:14 với 1 lít. Đến CP1 lần 3: 15 phút 06 giây mỗi km.' },
        { time: '09:28', tag: 'train', text: 'CP1 lần 3 · km 36,8 · có ăn', note: 'Rời 09:33 với 1 lít. Đến CP3: 11 phút 49 giây mỗi km.' },
        { time: '10:38', tag: 'train', text: 'CP3 Cam Plus · km 42,3 · có ăn · đóng cửa 12:30', note: 'Rời 10:43 với 1,5 lít (thêm 0,5 lít nếu có bình mềm). Đến WS2: 18 phút 18 giây mỗi km.' },
        { time: '12:20', tag: 'train', text: 'WS2 Châu Pha · km 47,6 · chỉ nước', note: 'Rời 12:23 với 1,5 lít. Đến CP4: 13 phút 26 giây mỗi km.' },
        { time: '13:06', tag: 'train', text: 'CP4 Betong · km 50,8 · có ăn · đóng cửa 15:15', note: 'Rời 13:11 với 1,5 lít. Đến CP1 lần 4: 10 phút 00 giây mỗi km.' },
        { time: '13:39', tag: 'train', text: 'CP1 lần 4 · km 53,6 · có ăn · đóng cửa 16:00', note: 'Rời 13:44 với 1,5 lít. Đến WS3: 12 phút 16 giây mỗi km.' },
        { time: '14:49', tag: 'train', text: 'WS3 Di đà sơn · km 58,9 · chỉ nước', note: 'Rời 14:52 với 1,5 lít. Về đích: 12 phút 22 giây mỗi km.' },
        { time: '16:00', tag: 'train', text: 'Về đích · km 64,4 · đóng cửa 18:30' },
      ] },
      { name: 'Quy tắc', items: [
        { time: 'CP3', tag: 'care', text: 'Đến CP3 trễ hơn 11:10: bỏ mục tiêu giờ, chạy an toàn để về trước 18:30.' },
        { time: '30 phút', tag: 'care', text: 'Mỗi 30 phút: 1 gel và 1 viên muối, cả ngày lẫn đêm. Ở trạm CP ăn thêm đồ thật.' },
        { time: 'Trạm', tag: 'care', text: 'Dừng 5 phút ở CP, 3 phút ở WS. Uống 1 - 2 ly tại trạm rồi mới đi.' },
        { time: 'Xuống dốc', tag: 'train', text: 'Xuống dốc là để nghỉ, không để lấy thời gian. Không nhanh hơn 6:30 mỗi km, kể cả đường dễ. Dốc gắt có đá: đi bộ, bước ngắn.', note: 'Đùi trước nóng rát hoặc gối đau: chậm lại ngay. Cài cảnh báo pace trên đồng hồ.' },
        { time: 'Km 20 - 29', tag: 'train', text: 'Đường bằng: xuống hết dốc thì đi bộ 3 - 5 phút, rồi chạy 4 phút, đi bộ 1 phút. Không nhanh hơn 8 phút mỗi km.' },
      ] },
      { name: 'Đồ bắt buộc', items: [
        c('Bình hoặc túi nước, tổng 1,5 lít.', 'Thiếu bình 1,5 lít, vest hoặc còi: cộng 30 phút. Thiếu điện thoại, bộ sơ cứu hoặc đèn: bị loại.'),
        c('Vest chạy hoặc ba lô.'),
        c('Còi.'),
        c('Điện thoại, sạc đầy pin.'),
        c('Bộ sơ cứu, đủ 5 thứ: cuộn băng thun, gạc vô trùng, băng cá nhân, thuốc giảm đau, chăn giữ nhiệt.'),
        c('Đèn đội đầu đủ sáng, sạc đầy, và pin dự phòng.'),
      ] },
      { name: 'Ăn và muối', items: [
        c('30 gói gel VicoGEL.', 'Mỗi 30 phút: 1 gel và 1 viên muối, cả ngày lẫn đêm, như cuộc marathon. Khoảng 28 lần trong 14 tiếng.'),
        c('30 viên muối Udaqua, trong túi nhỏ chống nước.', 'Mỗi 30 phút 1 viên, cùng lúc với gel. Thêm 1 viên khi cơ bắt đầu giật.'),
        c('Tô, muỗng, ly của mình.', 'Trạm không có tô, ly cho vận động viên.'),
        c('Một ít đồ ăn thật mình thích: chuối, xôi nắm nhỏ, kẹo mềm.'),
        c('Bình mềm 0,5 lít cho cung Cam.', 'Nên có. Đổ đầy ở CP3.'),
        c('Túi nhỏ đựng rác, cho vỏ gel.', 'Xả rác trên đường có thể bị hủy kết quả.'),
      ] },
      { name: 'Mặc và mang', items: [
        c('Quần dài và áo dài tay: mỏng, màu sáng, mau khô, đã mặc thử khi chạy dài.'),
        c('Giày chạy núi đã quen chân. Không dùng giày mới.'),
        c('Vớ, và thêm 1 đôi dự phòng.'),
        c('Gậy chạy núi.'),
        c('Nón hoặc khăn che nắng, kính râm.'),
        c('Kem chống nắng.'),
        c('Vaseline hoặc kem chống cọ xát: nách, đùi trong, bàn chân.'),
        c('Áo khoác mỏng cho lúc lạnh ban đêm.'),
        c('Đồng hồ sạc đầy, bật chế độ tiết kiệm pin. Pace app đã có file GPX.'),
        c('Sạc dự phòng nhỏ và dây sạc.'),
        c('Khăn giấy.'),
        c('Áo mưa mỏng, nếu trời báo mưa.'),
      ] },
      { name: 'Giấy tờ', items: [
        c('Số đeo áo (BIB), chip tính giờ và kim gài.', 'BIB đeo phía trước. Không có chip: không có kết quả.'),
        c('CCCD và một ít tiền mặt.'),
      ] },
      { name: 'Túi gửi đồ (lấy lại ở đích)', items: [
        c('Ghi số BIB và tên lên túi.', 'Gửi túi từ 01:00 đến 01:45.'),
        c('Bộ đồ khô để thay.'),
        c('Dép.'),
        c('Khăn.'),
        c('Đồ ăn sau khi chạy.'),
      ] },
      { name: 'Trước khi đi (thứ Bảy 21:00)', items: [
        c('Bữa ăn trước giờ chạy: nhiều tinh bột, ít dầu mỡ, món quen. Ăn khoảng 23:00 - 23:30.'),
        c('Nước để uống trên xe.'),
      ] },
    ],
  };
}

/**
 * The race day of Đà Lạt, with the times for a finish in 21 hours (Iker, 2026-12-29). Effort = km + climb in m / 100:
 * 8 h 30 to CP10, then slower and slower. The climb between CP13 and CP15 is not known, so CP15 is a guess. The time limits are from the map of 13 October 2026 (docs/iker.md). Alpha adds the plan per
 * station and the checklist when the organizer gives the final course and the gear list.
 */
export function dalatDay(): Day {
  const limit = (time: string, text: string, note?: string): Item => ({ time, tag: 'train', text, ...(note ? { note } : {}) });
  return {
    kind: 'race', title: 'Ngày đua: Dalat Ultra Trail 110 km', week: 'Dalat Ultra Trail 2027 · Thứ Sáu 19/3 · xuất phát 20:00',
    sections: [
      { name: 'Giờ đến từng trạm (mục tiêu 21 tiếng, về đích 17:00)', items: [
        limit('20:00', 'Xuất phát · Thung Lũng Tình Yêu · km 0'),
        limit('04:30', 'CP10 · km 50,3 · đóng cửa 05:00', 'Chỗ khó nhất: 50 km trong 9 tiếng. Túi gửi đồ ở đây: dừng tối đa 10 phút.'),
        limit('07:35', 'CP12 · km 68,6 · đóng cửa 09:00'),
        limit('13:00', 'CP15 · km 94,5 · đóng cửa 18:00', 'Giờ này là ước tính. Sau CP15 là đỉnh Lang Biang, điểm cao nhất.'),
        limit('17:00', 'Về đích · km 110,5 · đóng cửa 22:00 thứ Bảy 20/3'),
      ] },
      { name: 'Quy tắc', items: [
        { time: 'CP12', tag: 'care', text: 'Đến CP12 trễ hơn 08:15: bỏ mục tiêu 21 tiếng, chạy an toàn để về trước 22:00.' },
        { time: '30 phút', tag: 'care', text: 'Mỗi 30 phút: 1 gel và 1 viên muối, cả ngày lẫn đêm.' },
        { time: 'Xuống dốc', tag: 'care', text: 'Xuống dốc không nhanh hơn 6:30 mỗi km.' },
      ] },
      { name: 'Đồ mang theo', items: [
        { time: '☐', tag: 'care', text: 'Chưa có danh sách chính thức. Alpha sẽ thêm khi ban tổ chức công bố.' },
      ] },
    ],
  };
}

// ---------- expand ----------

/** The title of a weekday from its evening session, when the recipe gives none. */
export function titleOf(pm: Pm): string {
  switch (pm.kind) {
    case 'intervals': return `Leo dốc biến tốc: ${pm.reps} lần x ${pm.work} phút`;
    case 'homeA': return 'Bài ở nhà A: chân và core';
    case 'steady': return `Leo cầu thang đều ${pm.min} phút`;
    case 'homeB': return pm.legs ? 'Bài ở nhà B: bắp chân và core' : 'Bài ở nhà B: core (nhẹ)';
    case 'run': return pm.tempo ? `Chạy đều mức vừa ${dur(pm.min)}` : `Chạy dễ ${dur(pm.min)}`;
    case 'trialAB': return 'Tập thử bài ở nhà A và B';
  }
}

function pmItem(pm: Pm, key: DayKey): Item {
  switch (pm.kind) {
    case 'intervals': return intervals(pm.reps, pm.work, key);
    case 'homeA': return { time: '17:45', tag: 'train', text: 'Bài ở nhà A: chân và core (khoảng 45 phút).', steps: homeA(pm.sets, key), note: pm.note };
    case 'steady': return steady(pm.min, pm.pack, pm.easy ?? false, key);
    case 'homeB': return {
      time: '17:45', tag: 'train',
      text: pm.legs ? 'Bài ở nhà B: bắp chân và core, để chống chuột rút (khoảng 30 phút).' : 'Bài ở nhà B: chỉ core, tập nhẹ.',
      steps: homeB(pm.sets, pm.legs, key), note: pm.note,
    };
    // For the 21 hours of Đà Lạt: running at an even speed, because the first 50 km are runnable (Iker, 2026-12-29).
    case 'run': return pm.tempo ? { time: '17:45', tag: 'train', text: `Chạy đều mức vừa ${dur(pm.min)} (Z3), khoảng 6:15 - 6:30 phút mỗi km.`,
      note: 'Đường bằng. 10 phút đầu chạy chậm để khởi động. Thở mạnh hơn, chỉ nói được câu ngắn. Đau hoặc mệt lạ: chuyển sang chạy dễ.' }
      : { ...easyRun(pm.min, '17:45'), ...(pm.text ? { text: pm.text } : {}), ...(pm.note ? { note: pm.note } : {}) };
    case 'trialAB': return trialAB(key);
  }
}

/** The full day of a recipe. */
export function expand(r: Recipe): Day {
  let day: Day;
  switch (r.type) {
    case 'rest': day = restDay(r.week, r.title ?? (r.coreSets >= 3 ? 'Nghỉ chạy: core và giãn cơ' : 'Nghỉ. Core nhẹ.'), r.coreSets, r.date); break;
    case 'weekday': {
      const am = r.am === null ? 0 : 'run' in r.am ? r.am.run : coreAtHome(r.date, r.am.core, r.am.text, r.am.note);
      day = weekdayDay(r.week, r.title ?? titleOf(r.pm), pmItem(r.pm, r.date), am);
      break;
    }
    case 'saturday': day = r.early ? earlySaturdayDay(r.week) : saturdayDay(r.week, r.min, r.mountainTomorrow); break;
    case 'sunday': day = sundayDay(r.week, r.sun, r.date); break;
    case 'race': day = r.date === DINH ? raceDay() : dalatDay(); break;
    case 'custom': day = r.day; break;
  }
  return r.why ? { ...day, why: r.why } : day;
}

// ---------- the plan: the days that have a recipe ----------

/**
 * out: no recipe for this day. rest: a day with no training at all. done: marked done.
 * missed: in the past and not done. open: today and not done yet. future: later.
 */
export type State = 'out' | 'rest' | 'done' | 'missed' | 'open' | 'future';
export interface Summary { done: number; missed: number; daysToRace: number }

export interface Plan {
  readonly days: ReadonlyMap<DayKey, Day>;
  readonly recipes: ReadonlyMap<DayKey, Recipe>;
  dayOf(key: DayKey): Day | null;
  /** A day can be marked done when it has a recipe, has some training, and is not in the future. */
  canMark(key: DayKey, todayKey: DayKey): boolean;
  stateOf(key: DayKey, todayKey: DayKey, done: ReadonlySet<DayKey>): State;
  summary(todayKey: DayKey, done: ReadonlySet<DayKey>): Summary;
}

export function makePlan(recipes: readonly Recipe[]): Plan {
  const days = new Map<DayKey, Day>();
  const byKey = new Map<DayKey, Recipe>();
  for (const r of recipes) {
    if (!isDayKey(r.date)) throw new Error('bad recipe date: ' + r.date);
    byKey.set(r.date, r);
    days.set(r.date, expand(r));
  }
  const dayOf = (key: DayKey): Day | null => days.get(key) ?? null;
  const stateOf = (key: DayKey, todayKey: DayKey, done: ReadonlySet<DayKey>): State => {
    const d = days.get(key);
    if (!d) return 'out';
    if (!hasTraining(d)) return 'rest';
    if (key > todayKey) return 'future';
    if (done.has(key)) return 'done';
    return key < todayKey ? 'missed' : 'open';
  };
  return {
    days, recipes: byKey, dayOf, stateOf,
    canMark: (key, todayKey) => { const d = days.get(key); return !!d && hasTraining(d) && key <= todayKey; },
    summary: (todayKey, done) => {
      let nDone = 0, nMissed = 0;
      for (const k of days.keys()) {
        const s = stateOf(k, todayKey, done);
        if (s === 'done') nDone++;
        else if (s === 'missed') nMissed++;
      }
      return { done: nDone, missed: nMissed, daysToRace: daysBetween(todayKey, RACE) };
    },
  };
}

/** Iker, 2026-10-26: "Nghỉ chạy vẫn phải đánh dấu vì vẫn còn tập core." A day with any training item, a rest day
 *  with core included, is marked done like any other day. Only a day with no training at all (the gear day before the
 *  race) has nothing to mark. */
export function hasTraining(d: Day): boolean {
  return d.kind !== 'rest' || d.sections.some(s => s.items.some(i => i.tag === 'train'));
}

/** What a done day marks in Haba (Iker, 2026-10-21): "jog" when the day has running, "core" when it has core
 *  exercises (the ones with a voice guide). Stairs alone mark nothing. The race day is running. */
export function habaItems(d: Day): ('jog' | 'core')[] {
  if (d.kind === 'race') return ['jog'];
  const train = d.sections.flatMap(s => s.items).filter(i => i.tag === 'train');
  const out: ('jog' | 'core')[] = [];
  if (train.some(i => /chạy/i.test(i.text))) out.push('jog');
  if (train.some(i => (i.steps ?? []).some(st => st.guide))) out.push('core');
  return out;
}
