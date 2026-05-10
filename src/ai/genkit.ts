import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

/**
 * ELEOS Genkit Configuration.
 * We use the official Google AI plugin for general Genkit tasks (like schemas)
 * but will call Groq directly in our flows to ensure stability with Next.js 15.
 */
export const ai = genkit({
  plugins: [
    googleAI({ apiKey: process.env.GOOGLE_GENAI_API_KEY }),
  ],
  model: googleAI.model('gemini-2.5-flash'),
});
