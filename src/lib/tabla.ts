/** Tabla strokes, and teentaal: the 16-beat cycle written as the strokes a player says aloud. */
export type Stroke = 'na' | 'tin' | 'ge' | 'ke';
export const STROKES: Record<string, Stroke[]> = {
  Dha: ['na', 'ge'],
  Dhin: ['tin', 'ge'],
  Tin: ['tin'],
  Ta: ['na'],
};
export const TEENTAAL = ['Dha Dhin Dhin Dha', 'Dha Dhin Dhin Dha', 'Dha Tin Tin Ta', 'Ta Dhin Dhin Dha'].map((bar) => bar.split(' '));
