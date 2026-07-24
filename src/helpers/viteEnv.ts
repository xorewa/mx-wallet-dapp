/**
 * Safe accessor for Vite env variables.
 * Uses process.env fallback for Jest CJS compatibility.
 */
export function getViteEnv(key: string): string | undefined {
  if (typeof process !== 'undefined') {
    return process.env[key];
  }
  return undefined;
}
