// PDF coordinates are in points. Keep preview pagination on this same grid.
export const A4_WIDTH = 595.28;
export const A4_HEIGHT = 841.89;
export const PAGE_MARGIN = 34;
export const HEADER_HEIGHT = 92;
const FOOTER_HEIGHT = 20;
const MIN_ROW_HEIGHT = 28;
export const COLUMN_COUNT = 4;
export const TABLE_HEIGHT = A4_HEIGHT - PAGE_MARGIN * 2 - HEADER_HEIGHT - FOOTER_HEIGHT;
export const QUESTIONS_PER_PAGE = Math.floor(TABLE_HEIGHT / MIN_ROW_HEIGHT) * COLUMN_COUNT;

export function worksheetPage<T>(questions: T[], pageIndex: number): T[] {
  const start = pageIndex * QUESTIONS_PER_PAGE;
  return questions.slice(start, start + QUESTIONS_PER_PAGE);
}
