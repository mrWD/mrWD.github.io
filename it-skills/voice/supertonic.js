/**
 * Supertonic 3 in a browser (#11): the pipeline of Supertone's own web example
 * (supertone-oss-archive/supertonic, web/helper.js, MIT), on Supertone's ONNX export of the model
 * (OpenRAIL-M; `WEB_MODEL_FILES` in src/engine/voice-model.ts). A text is cut into chunks at
 * sentence ends; each chunk is wrapped in its language tag and turned into code points, the
 * duration predictor says how long it will sound, the text encoder embeds it, the vector
 * estimator turns noise into its latent in a few flow-matching steps, and the vocoder makes the
 * sound: float PCM at 44.1 kHz. `ort` is handed in (onnxruntime-web in the worker; the tests
 * pass none and use only the text and tensor helpers). A module: the worker imports it, and so
 * can a test.
 */

export const LANGS = ['en', 'ko', 'ja', 'ar', 'bg', 'cs', 'da', 'de', 'el', 'es', 'et', 'fi', 'fr', 'hi', 'hr', 'hu', 'id', 'it', 'lt', 'lv', 'nl', 'pl', 'pt', 'ro', 'ru', 'sk', 'sl', 'sv', 'tr', 'uk', 'vi', 'na'];

/** The flow-matching steps: the phones' runtime uses 8 too. */
export const STEPS = 8;

const REPLACEMENTS = [
  ['–', '-'], ['‑', '-'], ['—', '-'], ['_', ' '],
  ['“', '"'], ['”', '"'], ['‘', "'"], ['’', "'"], ['´', "'"], ['`', "'"],
  ['[', ' '], [']', ' '], ['|', ' '], ['/', ' '], ['#', ' '], ['→', ' '], ['←', ' '],
];

const EMOJI = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}]+/gu;

/** A chunk as the model reads it: normalized, ended by punctuation, in its language's tags. */
export function prepareText(text, lang) {
  if (!LANGS.includes(lang)) throw new Error(`Unsupported language: ${lang}`);
  let t = text.normalize('NFKD').replace(EMOJI, '');
  for (const [from, to] of REPLACEMENTS) t = t.split(from).join(to);
  t = t.replace(/[♥☆♡©\\]/g, '');
  for (const [from, to] of [['@', ' at '], ['e.g.,', 'for example, '], ['i.e.,', 'that is, ']]) t = t.split(from).join(to);
  t = t.replace(/ ,/g, ',').replace(/ \./g, '.').replace(/ !/g, '!').replace(/ \?/g, '?').replace(/ ;/g, ';').replace(/ :/g, ':').replace(/ '/g, "'");
  while (t.includes('""')) t = t.replace('""', '"');
  while (t.includes("''")) t = t.replace("''", "'");
  t = t.replace(/\s+/g, ' ').trim();
  if (!/[.!?;:,'"')\]}…。」』】〉》›»]$/.test(t)) t += '.';
  return `<${lang}>${t}</${lang}>`;
}

/** A text in chunks of at most `maxLen` characters, cut at sentence ends (120 for Japanese and Korean). */
export function chunkText(text, maxLen) {
  const chunks = [];
  for (const paragraph of text.trim().split(/\n\s*\n+/)) {
    const p = paragraph.trim();
    if (!p) continue;
    const sentences = p.split(/(?<!Mr\.|Mrs\.|Ms\.|Dr\.|Prof\.|Sr\.|Jr\.|Ph\.D\.|etc\.|e\.g\.|i\.e\.|vs\.|Inc\.|Ltd\.|Co\.|Corp\.|St\.|Ave\.|Blvd\.)(?<!\b[A-Z]\.)(?<=[.!?])\s+/);
    let current = '';
    for (const sentence of sentences) {
      if (current.length + sentence.length + 1 <= maxLen) current += (current ? ' ' : '') + sentence;
      else {
        if (current) chunks.push(current.trim());
        current = sentence;
      }
    }
    if (current) chunks.push(current.trim());
  }
  return chunks;
}

export const maxChunk = (lang) => (lang === 'ko' || lang === 'ja' ? 120 : 300);

/** The model's character ids of a prepared chunk (a character it does not know is -1). */
export function textIds(prepared, indexer) {
  const ids = new BigInt64Array(prepared.length);
  for (let j = 0; j < prepared.length; j++) {
    const code = prepared.codePointAt(j);
    ids[j] = BigInt(code < indexer.length ? indexer[code] : -1);
  }
  return ids;
}

/** A voice style file (`voice_styles/F1.json`) as flat arrays with their shapes. */
export function parseStyle(json) {
  const part = (p) => ({ dims: p.dims, data: Float32Array.from(p.data.flat(Infinity)) });
  return { ttl: part(json.style_ttl), dp: part(json.style_dp) };
}

/** Gaussian noise for the latent of a chunk `duration` seconds long, masked to its length. */
export function noisyLatent(duration, cfg, random = Math.random) {
  const chunkSize = cfg.ae.base_chunk_size * cfg.ttl.chunk_compress_factor;
  const dim = cfg.ttl.latent_dim * cfg.ttl.chunk_compress_factor;
  const wavLen = Math.floor(duration * cfg.ae.sample_rate);
  const length = Math.max(1, Math.floor((wavLen + chunkSize - 1) / chunkSize));
  const xt = new Float32Array(dim * length);
  for (let i = 0; i < xt.length; i++) {
    const u1 = Math.max(0.0001, random());
    const u2 = random();
    xt[i] = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }
  return { xt, mask: new Float32Array(length).fill(1), dim, length };
}

/** The sound of one chunk. `model`: the four sessions, the config and the indexer. */
export async function synthesizeChunk(ort, model, style, chunk, lang, speed, steps = STEPS, stopped = () => false) {
  const prepared = prepareText(chunk, lang);
  const ids = textIds(prepared, model.indexer);
  const T = ids.length;
  const textIdsT = new ort.Tensor('int64', ids, [1, T]);
  const textMaskT = new ort.Tensor('float32', new Float32Array(T).fill(1), [1, 1, T]);
  const styleTtl = new ort.Tensor('float32', style.ttl.data, style.ttl.dims);
  const styleDp = new ort.Tensor('float32', style.dp.data, style.dp.dims);

  const { duration } = await model.dp.run({ text_ids: textIdsT, style_dp: styleDp, text_mask: textMaskT });
  const seconds = duration.data[0] / speed;
  const { text_emb } = await model.textEncoder.run({ text_ids: textIdsT, style_ttl: styleTtl, text_mask: textMaskT });

  const { xt, mask, dim, length } = noisyLatent(seconds, model.cfg);
  const latentMask = new ort.Tensor('float32', mask, [1, 1, length]);
  const total = new ort.Tensor('float32', new Float32Array([steps]), [1]);
  let latent = xt;
  for (let step = 0; step < steps; step++) {
    if (stopped()) return null;
    const out = await model.vectorEstimator.run({
      noisy_latent: new ort.Tensor('float32', latent, [1, dim, length]),
      text_emb,
      style_ttl: styleTtl,
      latent_mask: latentMask,
      text_mask: textMaskT,
      current_step: new ort.Tensor('float32', new Float32Array([step]), [1]),
      total_step: total,
    });
    latent = out.denoised_latent.data;
  }
  if (stopped()) return null;
  const { wav_tts } = await model.vocoder.run({ latent: new ort.Tensor('float32', latent, [1, dim, length]) });
  return Float32Array.from(wav_tts.data);
}
