// The 12 weeks from the 65 km at Núi Dinh to Dalat Ultra Trail 110 km, Friday 19 March 2027, 20:00 (Iker said yes on
// 2026-12-28). The target is 21 hours (Iker, 2026-12-29); the limit is 26 hours. Iker had a fever on the race day of 27 Dec, so the first two weeks have no training at all.
// If the fever stays longer, move the weeks by hand. The hard limit of the race is CP10: 50 km in 9 hours in the night.
// So the plan has stairs and Núi Dinh by day, and one long night run on an easy road. Never on the mountain at night.

import * as P from './plan.ts';
import type { Week } from './generate.ts';

const REST = { am: [], amMin: 0, reps: 0, work: 0, steady: 0, pack: 0, sets: 1, sat: 0, sun: { long: 0 } } as const;

/** One row per week, from 28 Dec 2026 to the week of the race. They follow the 10 weeks of the first race. */
export const DALAT_WEEKS: readonly Week[] = [
  { ...REST, label: 'Đà Lạt · hồi phục 1' },
  { ...REST, label: 'Đà Lạt · hồi phục 2' },
  { ...REST, label: 'Đà Lạt · chạy lại' },
  { label: 'Đà Lạt · tập đều lại 1', am: [], amMin: 0, reps: 0, work: 0, steady: 30, pack: 0, sets: 2, sat: 40, sun: { long: 90 } },
  { label: 'Đà Lạt · tập đều lại 2', am: [1], amMin: 30, reps: 5, work: 3, steady: 35, pack: 0, sets: 3, sat: 60, sun: { long: 150 } },
  { label: 'Đà Lạt · tuần Tết, tập nhẹ', am: [], amMin: 0, reps: 4, work: 3, steady: 30, pack: 0, sets: 2, sat: 0, sun: { long: 180 } },
  { label: 'Đà Lạt · tuần núi 1', am: [1, 4], amMin: 30, reps: 6, work: 3, steady: 40, pack: 2, sets: 3, sat: 60, sun: { mountain: '5 tiếng' } },
  { label: 'Đà Lạt · tuần núi 2', am: [1, 2], amMin: 40, reps: 6, work: 4, steady: 40, pack: 2, sets: 3, sat: 0, sun: { long: 120 } },
  { label: 'Đà Lạt · tuần nặng nhất', am: [1, 2], amMin: 40, reps: 6, work: 4, steady: 30, pack: 0, sets: 3, sat: 0, sun: { long: 0 } },
  { label: 'Đà Lạt · bắt đầu giảm', am: [], amMin: 0, reps: 0, work: 0, steady: 30, pack: 0, sets: 2, sat: 60, sun: { long: 150 } },
  { label: 'Đà Lạt · tuần nhẹ', am: [], amMin: 0, reps: 4, work: 3, steady: 20, pack: 0, sets: 2, sat: 40, sun: { long: 75 }, lastLegs: true },
  { ...REST, label: 'Đà Lạt · tuần đua' },
];

const item = (time: string, tag: P.Tag, text: string, note?: string): P.Item => note ? { time, tag, text, note } : { time, tag, text };

/** A day with no training at all: nothing to mark, and it never counts as missed. */
function fullRest(week: string, title: string, care: P.Item): P.Day {
  return {
    kind: 'rest', title, week,
    sections: [
      { name: 'Sáng', items: [item('7:30', 'eat', 'Ăn sáng vừa: tinh bột và đạm.')] },
      { name: 'Trưa', items: [item('12:00', 'eat', 'Ăn trưa vừa: tinh bột, đạm và rau.'), care] },
      { name: 'Tối', items: [item('19:00', 'eat', 'Ăn tối vừa: tinh bột, đạm và rau.'), item('22:00', 'care', 'Đi ngủ. Ngủ đủ 8 tiếng.')] },
    ],
  };
}

/** The days with no training: the day after the first race, the second week after it, Tết, after the night run, before the race. */
export function isFullRest(date: P.DayKey): boolean {
  return date === P.DALAT_FROM || (date >= '2027-01-04' && date <= '2027-01-10') || ['2027-02-06', '2027-02-28', '2027-03-17', '2027-03-18'].includes(date);
}

/** The dates of the Đà Lạt plan that do not follow the normal week, or null. */
export function dalatDate(date: P.DayKey, week: string, w: Week): P.Recipe | null {
  if (date < P.DALAT_FROM) return null;
  // The page shows only training items, so the advice of a rest day goes in the line under the title too.
  const rest = (title: string, care: P.Item): P.Recipe => ({ date, week, type: 'custom', why: care.note ?? care.text, day: fullRest(week, title, care) });
  const run = (min: number, note?: string): P.Recipe => ({ date, week, type: 'weekday', am: null, pm: { kind: 'run', min, ...(note ? { note } : {}) } });
  const tempo = (min: number): P.Recipe => ({ date, week, type: 'weekday', am: null, pm: { kind: 'run', min, tempo: true } });
  // The first week, changed on 2026-12-29: no fever any more (36 degrees), and Iker wants to start. Walks and light core
  // first, the first easy run on Thursday, only when the fever does not come back.
  const walk = (min: number, core: boolean): P.Recipe => ({ date, week, type: 'weekday',
    title: core ? `Đi bộ ${min} phút, core nhẹ` : `Đi bộ ${min} phút`,
    why: 'Sốt lại (từ 37,5 độ), ho sâu hoặc mệt lạ: nghỉ, không tập.',
    am: core ? { core: 1, text: 'Core nhẹ ở nhà, mỗi bài 1 hiệp.', note: 'Làm chậm. Không cố.' } : null,
    pm: { kind: 'run', min, text: `Đi bộ ${min} phút, chậm và thoải mái.`, note: 'Đường bằng. Chưa chạy hôm nay.' } });
  const firstRun = (min: number, why: string): P.Recipe => ({ date, week, type: 'weekday', why, am: null,
    pm: { kind: 'run', min, note: 'Thật chậm, nói chuyện được cả câu. Tức ngực, chóng mặt hoặc tim đập nhanh lạ: dừng ngay và đi khám.' } });
  switch (date) {
    case '2026-12-29': return walk(20, false);
    case '2026-12-30': return walk(20, true);
    case '2026-12-31': return firstRun(20, 'Chỉ chạy nếu thứ Ba và thứ Tư đều dưới 37,5 độ và thấy khỏe. Nếu không: nghỉ.');
    case '2027-01-01': return walk(20, true);
    case '2027-01-02': return walk(30, false);
    case '2027-01-03': return firstRun(30, 'Chỉ chạy nếu buổi thứ Năm thấy khỏe và không sốt lại.');
  }
  if (date <= '2027-01-03') return rest('Nghỉ hoàn toàn cho hết bệnh.', item('Cả ngày', 'care', 'Ngủ nhiều, uống nước đều. Không tập gì.',
    'Sốt từ 39 độ, tức ngực, khó thở hoặc nước tiểu nâu sẫm: đi cấp cứu ngay.'));
  if (date <= '2027-01-10') return rest('Nghỉ. Khỏe hẳn thì đi bộ nhẹ.', item('Khi rảnh', 'care', 'Đi bộ nhẹ 20 phút, nếu đã hết sốt và thấy khỏe hẳn.',
    'Còn sốt, còn ho hoặc còn mệt: nghỉ tiếp và báo Alpha để lùi lịch.'));
  switch (date) {
    case '2027-01-12': return run(20, 'Buổi chạy đầu tiên sau khi bệnh. Thật chậm. Thấy mệt lạ, tức ngực hoặc tim đập nhanh: dừng lại và đi khám.');
    case '2027-01-14': return run(30, 'Thật chậm. Thấy mệt lạ, tức ngực hoặc tim đập nhanh: dừng lại và đi khám.');
    case '2027-01-17': return run(40);
    case '2027-01-19': return run(40);
    case '2027-01-28': return tempo(40);
    case '2027-02-11': return tempo(50);
    case '2027-02-25': return tempo(50);
    case '2027-03-04': return tempo(40);
    case '2027-02-06': return rest('Mùng 1 Tết. Nghỉ.', item('Cả ngày', 'care', 'Nghỉ, chơi với gia đình.'));
    case '2027-02-19': return { date, week, type: 'weekday', am: null, pm: { kind: 'homeB', sets: 2, legs: false, note: 'Ngày mai lên núi 6 tiếng: hôm nay chỉ core. Soạn đồ: nước, gel, muối, nón, điện thoại sạc đầy.' } };
    case '2027-02-20': return { date, week, type: 'sunday', sun: { mountain: '6 tiếng' } };
    case '2027-02-26': return { date, week, type: 'weekday', am: null, pm: { kind: 'homeB', sets: 2, legs: false, note: 'Ngày mai chạy đêm: hôm nay chỉ core. Soạn đồ và sạc đèn đội đầu.' } };
    case '2027-02-27': return { date, week, type: 'custom', day: P.nightLongDay(week, 330) };
    case '2027-02-28': return rest('Nghỉ sau buổi chạy đêm.', item('17:00', 'care', 'Đi bộ nhẹ 15 - 20 phút cho chân đỡ cứng.'));
    case '2027-03-02': return run(30, 'Chỉ chạy dễ, không leo cầu thang biến tốc.');
    case '2027-03-16': return run(30, 'Buổi chạy cuối cùng trước giải. Không mệt là đúng.');
    case '2027-03-17': return rest('Nghỉ. Soạn đồ đua.', item('17:00', 'care', 'Soạn đồ đua, sạc đèn, đồng hồ và điện thoại.'));
    case '2027-03-18': return rest('Nghỉ. Ngủ nhiều.', item('13:00', 'care', 'Ngủ trưa 1 tiếng. Tối nay ngủ sớm.', 'Đêm mai chạy cả đêm.'));
    case P.RACE: return { date, week, type: 'race' };
  }
  // The other days of the weeks with almost no training: core only.
  if (!w.steady) return { date, week, type: 'rest', coreSets: 1 };
  if (P.weekday(date) === 0) return { date, week, type: 'rest', coreSets: w.sets };
  return null;
}
