// Supabase answers with a limited number of rows (1000 by default) and no error when there are more. This reads page after page
// until one comes back empty, so it also works when the server's limit is lower than the page asked for. The query needs a
// steady order.
const PAGE = 500;

type Page<T> = PromiseLike<{ data: T[] | null; error: { code: string } | null }>;

export async function readAllPages<T>(table: string, read: (from: number, to: number) => Page<T>): Promise<T[]> {
  const all: T[] = [];
  for (;;) {
    const { data, error } = await read(all.length, all.length + PAGE - 1);
    if (error) throw new Error(`${table} read failed: ${error.code}`);
    if (!data || data.length === 0) return all;
    all.push(...data);
  }
}
