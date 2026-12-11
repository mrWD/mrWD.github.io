/** Types of `supertonic.js` for the tests (tests/neural-voice.test.ts); the worker is plain JavaScript. */
export const LANGS: string[];
export const STEPS: number;
export function prepareText(text: string, lang: string): string;
export function chunkText(text: string, maxLen: number): string[];
export function maxChunk(lang: string): number;
export function textIds(prepared: string, indexer: number[]): BigInt64Array;
export function parseStyle(json: { style_ttl: { dims: number[]; data: unknown }; style_dp: { dims: number[]; data: unknown } }): {
  ttl: { dims: number[]; data: Float32Array };
  dp: { dims: number[]; data: Float32Array };
};
export function noisyLatent(
  duration: number,
  cfg: { ae: { sample_rate: number; base_chunk_size: number }; ttl: { latent_dim: number; chunk_compress_factor: number } },
  random?: () => number,
): { xt: Float32Array; mask: Float32Array; dim: number; length: number };
