'use server';
/**
 * @fileOverview ELEOS Spatial Object Detection Flow powered by Groq Llama 3.2 Vision.
 *
 * This flow uses the standard OpenAI library to call Groq directly, avoiding
 * plugin compatibility issues in the Next.js/Turbopack environment.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import OpenAI from 'openai';

const ObjectDetectionInputSchema = z.object({
  imageDataUri: z
    .string()
    .describe(
      "A photo of the scene as a data URI."
    ),
});
export type ObjectDetectionInput = z.infer<typeof ObjectDetectionInputSchema>;

const DetectedObjectSchema = z.object({
  name: z.string().describe('Object name (e.g., Door, Wall, Person).'),
  confidence: z.number(),
  boundingBox: z.object({
    x: z.number().describe('Center X (0-1). 0.5 is center.'),
    y: z.number().describe('Center Y (0-1)'),
    width: z.number(),
    height: z.number().describe('Vertical span for distance estimation. Larger = closer.'),
  }),
});

const ObjectDetectionOutputSchema = z.object({
  detectedObjects: z.array(DetectedObjectSchema),
});
export type ObjectDetectionOutput = z.infer<typeof ObjectDetectionOutputSchema>;

// Initialize OpenAI client for Groq
const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1',
});

export async function detectAndAnnounceObjects(input: ObjectDetectionInput): Promise<ObjectDetectionOutput> {
  return objectDetectionFlow(input);
}

const objectDetectionFlow = ai.defineFlow(
  {
    name: 'objectDetectionFlow',
    inputSchema: ObjectDetectionInputSchema,
    outputSchema: ObjectDetectionOutputSchema,
  },
  async input => {
    try {
      // Direct call to Groq Llama 3.2 Vision
      const response = await groq.chat.completions.create({
        model: 'llama-3.2-11b-vision-preview',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `You are ELEOS, a mobility assistant for the visually impaired. Analyze the image to identify obstacles and exits.
                Output ONLY valid JSON with the following structure:
                {
                  "detectedObjects": [
                    {
                      "name": "string",
                      "confidence": number,
                      "boundingBox": { "x": number, "y": number, "width": number, "height": number }
                    }
                  ]
                }
                
                Mapping: Center X (0.5 is 12 o'clock). Height (larger means closer distance).`,
              },
              {
                type: 'image_url',
                image_url: {
                  url: input.imageDataUri,
                },
              },
            ],
          },
        ],
        response_format: { type: 'json_object' },
      });

      const content = response.choices[0].message.content;
      if (!content) return { detectedObjects: [] };

      const result = JSON.parse(content);
      const filtered = (result.detectedObjects || []).filter((obj: any) => obj.confidence > 0.4);
      
      return { detectedObjects: filtered };
    } catch (error) {
      console.error("Groq Vision processing error:", error);
      throw error;
    }
  }
);
