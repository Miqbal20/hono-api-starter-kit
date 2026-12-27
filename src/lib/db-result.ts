/** For statements that always yield a row (e.g. `insert ... returning()`). */
export function firstOrThrow<T>(rows: T[]): T {
  const [row] = rows;
  if (row === undefined) throw new Error("Expected the query to return a row, got none");
  return row;
}
