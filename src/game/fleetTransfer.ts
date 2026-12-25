import { readCarBytes } from "./carBytes";
import { STARTUP_IO_TIMEOUT } from "./startupTask";

const FLEET_TRANSFER_TIMEOUT = 3000;

export async function fetchCarBytes(url: string, timeout = STARTUP_IO_TIMEOUT) {
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok || !response.body) throw new Error(`Car asset ${url}: HTTP ${response.status}`);
    return await readCarBytes(response.body, controller.signal);
  } finally {
    clearTimeout(deadline);
  }
}

export type FleetTransfer = Promise<ArrayBuffer | undefined>;
export let activeFleetTransfer: FleetTransfer | undefined;

export function startFleetTransfer(url: string) {
  // Attach the failure handler before waiting for the parser to evaluate.
  return activeFleetTransfer = fetchCarBytes(url, FLEET_TRANSFER_TIMEOUT).catch(() => undefined);
}

export function finishFleetTransfer(transfer: FleetTransfer | undefined) {
  if (activeFleetTransfer === transfer) activeFleetTransfer = undefined;
}
