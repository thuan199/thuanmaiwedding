// Vietnamese lunar calendar, astronomical new moons at UTC+7.
const PI = Math.PI, R = PI / 180, floor = Math.floor;
function jd(d: number, m: number, y: number) {
    const a = floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + floor((153 * mm + 2) / 5) + 365 * yy + floor(yy / 4) - floor(yy / 100) + floor(yy / 400) - 32045;
}
function moon(k: number) {
    const t = k / 1236.85, t2 = t * t, t3 = t2 * t;
    let j = 2415020.75933 + 29.53058868 * k + 0.0001178 * t2 - 0.000000155 * t3;
    j += 0.00033 * Math.sin((166.56 + 132.87 * t - 0.009173 * t2) * R);
    const m = (359.2242 + 29.10535608 * k - 0.0000333 * t2 - 0.00000347 * t3) * R;
    const p = (306.0253 + 385.81691806 * k + 0.0107306 * t2 + 0.00001236 * t3) * R;
    const f = (21.2964 + 390.67050646 * k - 0.0016528 * t2 - 0.00000239 * t3) * R;
    const c = (0.1734 - 0.000393 * t) * Math.sin(m) + 0.0021 * Math.sin(2 * m) - 0.4068 * Math.sin(p) + 0.0161 * Math.sin(2 * p) - 0.0004 * Math.sin(3 * p) + 0.0104 * Math.sin(2 * f) - 0.0051 * Math.sin(m + p) - 0.0074 * Math.sin(m - p) + 0.0004 * Math.sin(2 * f + m) - 0.0004 * Math.sin(2 * f - m) - 0.0006 * Math.sin(2 * f + p) + 0.0010 * Math.sin(2 * f - p) + 0.0005 * Math.sin(2 * p + m);
    const dt = t < -11 ? 0.001 + 0.000839 * t + 0.0002261 * t2 - 0.00000845 * t3 - 0.000000081 * t * t3 : -0.000278 + 0.000265 * t + 0.000262 * t2;
    return floor(j + c - dt + 0.5 + 7 / 24);
}
function sun(day: number) {
    const t = (day - 0.5 - 7 / 24 - 2451545) / 36525, t2 = t * t;
    const m = (357.52910 + 35999.05030 * t - 0.0001559 * t2 - 0.00000048 * t * t2) * R;
    const l = (280.46645 + 36000.76983 * t + 0.0003032 * t2 + (1.914600 - 0.004817 * t - 0.000014 * t2) * Math.sin(m) + (0.019993 - 0.000101 * t) * Math.sin(2 * m) + 0.000290 * Math.sin(3 * m)) * R;
    return floor((l - 2 * PI * floor(l / (2 * PI))) / PI * 6);
}
function month11(y: number) { const k = floor((jd(31, 12, y) - 2415021) / 29.530588853); let n = moon(k); if (sun(n) >= 9)
    n = moon(k - 1); return n; }
function leapOffset(a: number) { const k = floor(0.5 + (a - 2415021.076998695) / 29.530588853); let i = 1, arc = sun(moon(k + i)), last: number; do {
    last = arc;
    i++;
    arc = sun(moon(k + i));
} while (arc !== last && i < 14); return i - 1; }
export function lunarDate(date: string) {
    const [y, m, d] = date.slice(0, 10).split('-').map(Number);
    if (!y || !m || !d)
        return null;
    const day = jd(d, m, y), k = floor((day - 2415021.076998695) / 29.530588853);
    let start = moon(k + 1);
    if (start > day)
        start = moon(k);
    let a = month11(y), b = a, year = y;
    if (a >= start) {
        a = month11(y - 1);
    }
    else {
        year = y + 1;
        b = month11(y + 1);
    }
    const diff = floor((start - a) / 29);
    let month = diff + 11, leap = false;
    if (b - a > 365) {
        const off = leapOffset(a);
        if (diff >= off) {
            month = diff + 10;
            leap = diff === off;
        }
    }
    if (month > 12)
        month -= 12;
    if (month >= 11 && diff < 4)
        year--;
    return { day: day - start + 1, month, year, leap };
}
