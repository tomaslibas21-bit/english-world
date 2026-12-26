import type { Plugin } from "vite";
export function editionFromEnv(): "en";
export function learnerFromEnv(): "";
export function overlayFile(file: string, edition?: string, importer?: string, learner?: string): string | null;
export function editionOverlay(edition?: string, page?: Record<string, string>, learner?: string): Plugin;
