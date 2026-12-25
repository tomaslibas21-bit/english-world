import { useStore } from "../state/store";
import { STYLES_ENABLED } from "./worldStyles";

/** Give requests, input and rendering a task boundary, including when animation frames are suspended. */
export function startupTask() {
  const scheduler = (globalThis as { scheduler?: { yield?(): Promise<void> } }).scheduler;
  return scheduler?.yield?.() ?? new Promise<void>((resolve) => setTimeout(resolve, 0));
}

/** How long one file of the start may take before the learner is asked. The realistic look brings a whole town along, over the same line and
 *  on the same computer: there a slow line or a busy machine isn't a broken one. */
export const STARTUP_IO_TIMEOUT = (() => {
  try { return STYLES_ENABLED && (new URLSearchParams(location.search).get("style") ?? useStore.getState().settings.worldStyle) === "cinematic" ? 60000 : 10000; } catch { return 10000; }
})();

/** A timed-out module may still arrive, but it cannot restart the abandoned startup. */
export function loadStartupModule<T>(request: Promise<T>) {
  let deadline: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    deadline = setTimeout(() => reject(new Error("Game module request timed out")), STARTUP_IO_TIMEOUT);
  });
  return Promise.race([request, timeout]).finally(() => clearTimeout(deadline));
}
