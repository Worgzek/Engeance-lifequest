/**
 * Cloud saves use Supabase. Commands still call runInTransaction for a single
 * sequential write block; Postgres RLS scopes rows to the signed-in user.
 */
export async function runInTransaction(work: () => Promise<void>): Promise<void> {
  await work();
}

/** @deprecated Prefer runInTransaction. Kept so gradual call-site updates compile. */
export type Database = {
  withTransactionAsync: (work: () => Promise<void>) => Promise<void>;
};

export async function getDatabase(): Promise<Database> {
  return {
    withTransactionAsync: runInTransaction,
  };
}
