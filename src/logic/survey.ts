export const assessLocal = (answers: number[]) =>
  answers.reduce((sum, n, i) => sum + (i % 2 === 0 ? n - 1 : 5 - n), 0) * 2.5;
