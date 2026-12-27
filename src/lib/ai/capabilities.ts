/**
 * Client-safe description of which optional Sarvam AI features are switched on
 * on the server. The browser never sees the API key — only these booleans
 * (returned by /api/ai/status). When SARVAM_API_KEY is empty every flag is
 * false and Vivus runs fully locally.
 */
export interface AiCapabilities {
  /** Saaras v4 speech-to-text for voice notes. */
  stt: boolean;
  /** Bulbul v4 Flash read-aloud. */
  tts: boolean;
  /** Sarvam 105B story structuring (extract only stated facts). */
  structure: boolean;
  /** Dictate: cleaned voice notes with Haryana pension vocabulary. */
  dictate: boolean;
  /** Mayura / Sarvam Translate: translate a paper or letter. */
  translate: boolean;
  /** Document AI (Sarvam Vision): read a paper photo into draft fields. */
  document: boolean;
  /** Prism Decisions: advisory yes/no and document-type signals. */
  decide: boolean;
  /** EmbeddingGemma 2 text embeddings. */
  embeddings: boolean;
  /** Sahayak: grounded Q&A over Vivus's own pages (embeddings + 105B). */
  qa: boolean;
  /** Voice Agent tool webhook is configured (shared secret set). */
  voiceAgent: boolean;
  provider: "sarvam" | "local";
}

export const NO_AI_CAPABILITIES: AiCapabilities = {
  stt: false,
  tts: false,
  structure: false,
  dictate: false,
  translate: false,
  document: false,
  decide: false,
  embeddings: false,
  qa: false,
  voiceAgent: false,
  provider: "local",
};
