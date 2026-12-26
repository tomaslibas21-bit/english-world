/** Give requests, input and rendering a task boundary, including when animation frames are suspended. */
export function startupTask() {
  const scheduler = (globalThis as { scheduler?: { yield?(): Promise<void> } }).scheduler;
  return scheduler?.yield?.() ?? new Promise<void>((resolve) => setTimeout(resolve, 0));
}

/** How long one file of the start may take before the learner is asked. */
export let STARTUP_IO_TIMEOUT = 10000;
export let FLEET_TRANSFER_TIMEOUT = 3000;
/** The realistic look brings a whole town along, over the same line and on the same computer: there a slow line or a busy machine isn't a broken one (main.tsx).
 *  (Set from outside: the car files are packed by a build step that loads this module without the game's store.) */
export function bePatient(ms: number) { STARTUP_IO_TIMEOUT = FLEET_TRANSFER_TIMEOUT = ms; }

/** A timed-out module may still arrive, but it cannot restart the abandoned startup. */
export function loadStartupModule<T>(request: Promise<T>) {
  let deadline: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    deadline = setTimeout(() => reject(new Error("Game module request timed out")), STARTUP_IO_TIMEOUT);
  });
  return Promise.race([request, timeout]).finally(() => clearTimeout(deadline));
}
