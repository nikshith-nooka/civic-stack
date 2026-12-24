/** True once the due time has been reached. */
export function isDue(dueAt: Date, now: Date = new Date()): boolean {
  return now.getTime() >= dueAt.getTime();
}
