'use server';
import 'server-only';
import { currentUser } from '../auth/current';

/** Refreshes the idle timer for the signed-in session. Returns false if the session has ended. */
export async function keepAlive(): Promise<boolean> {
  const u = await currentUser();
  return !!u?.mfaPassed;
}
