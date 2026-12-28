/**
 * Simulated weather over made-up postcode districts, for the Weather Sync figure.
 * Trigger rules come from the published campaign write-up.
 */
export type Creative = 'sun' | 'rain' | 'off';

export interface District {
  x: number;
  y: number;
  states: { temp: number; sky: string; creative: Creative }[];
}

export const HOURS = [6, 9, 12, 15, 18, 21];
export const HEX = 22;

/** Above 16°C and sunny runs the sun creative; light rain runs the rain creative. */
export function chooseCreative(temp: number, sky: string): Creative {
  if (sky === 'Sunny' && temp > 16) return 'sun';
  if (sky === 'Light rain') return 'rain';
  return 'off';
}

function skyAt(x: number, y: number, step: number) {
  // A rain band crosses west to east, leaning a little with latitude.
  const front = -0.15 + step * 0.21 + (y - 0.5) * 0.3;
  const offset = x - front + 0.05 * Math.sin(x * 19 + y * 13);
  const rain = Math.exp(-((offset / 0.17) ** 2));
  if (rain > 0.72) return 'Heavy rain';
  if (rain > 0.3) return 'Light rain';
  if (rain > 0.08) return 'Cloudy';
  return 'Sunny';
}

export function buildDistricts(): { districts: District[]; width: number; height: number } {
  const cols = 14;
  const rowsCount = 10;
  const w = Math.sqrt(3) * HEX;
  const districts: District[] = [];
  for (let r = 0; r < rowsCount; r++) {
    for (let c = 0; c < cols; c++) {
      const u = (c + (r % 2) / 2) / (cols - 0.5);
      const v = r / (rowsCount - 1);
      // Irregular coastline so the figure reads as a region rather than a grid.
      const edge = ((u - 0.5) / 0.52) ** 2 + ((v - 0.5) / 0.6) ** 2 + 0.2 * Math.sin(u * 11 + v * 4) - 0.12 * Math.cos(v * 13);
      if (edge > 0.98) continue;
      const states = HOURS.map((hour, step) => {
        const sky = skyAt(u, v, step);
        const daily = 6.5 * Math.sin(((hour - 8) / 24) * 2 * Math.PI);
        const chill = sky === 'Sunny' ? 0 : sky === 'Cloudy' ? -1.5 : -3;
        const temp = Math.round(14 + daily + (v - 0.5) * 5 + chill);
        return { temp, sky: hour >= 21 && sky === 'Sunny' ? 'Clear' : sky, creative: 'off' as Creative };
      });
      states.forEach((s) => (s.creative = chooseCreative(s.temp, s.sky)));
      districts.push({ x: w * (c + (r % 2) / 2) + w / 2 + 2, y: HEX * 1.5 * r + HEX + 2, states });
    }
  }
  return { districts, width: Math.ceil(w * (cols + 0.5) + 4), height: Math.ceil(HEX * 1.5 * (rowsCount - 1) + HEX * 2 + 4) };
}
