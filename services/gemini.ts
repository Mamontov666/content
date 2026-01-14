import { GoogleGenAI, Type } from "@google/genai";
import { ProductionPlan, VisualStyle, ScriptPhase } from "../types";

// Always initialize the GoogleGenAI client with the API_KEY from process.env as per SDK guidelines.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function generateScriptOnly(text: string): Promise<ScriptPhase> {
  const model = 'gemini-3-pro-preview';
  
  const response = await ai.models.generateContent({
    model,
    contents: `
      Act as an expert Scriptwriter and Director.
      INPUT: ${text}
      
      PHASE 1 TASK:
      1. ANALYZE & NARRATE: If the input is a Topic, generate a 100-150 word viral-style narrative. If it's full text, use that.
      2. GLOBAL STYLE INSTRUCTION: Generate ONE unified voiceover directive for the entire project.
      3. FULL TRANSLATION: Provide a cohesive, full Armenian translation.
      
      Return JSON:
      {
        "fullArmenianScript": "Complete cohesive Armenian script",
        "globalStyleInstruction": "One unified tone directive"
      }
    `,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          fullArmenianScript: { type: Type.STRING },
          globalStyleInstruction: { type: Type.STRING }
        },
        required: ["fullArmenianScript", "globalStyleInstruction"]
      }
    }
  });

  return JSON.parse(response.text || '{}');
}

export async function generateVisualsFromScript(script: string, style: VisualStyle, globalStyleInstruction: string): Promise<ProductionPlan> {
  const model = 'gemini-3-pro-preview';
  
  const response = await ai.models.generateContent({
    model,
    contents: `
      Act as an expert Visual Director.
      APPROVED SCRIPT: ${script}
      VISUAL STYLE: ${style}
      GLOBAL TONE: ${globalStyleInstruction}
      
      PHASE 2 TASK:
      1. THE ANCHOR RULE: Define a detailed 'Main Character Description' (Physical Anchor).
      2. CONSISTENCY: Every 'imagePrompt' must contain this EXACT Anchor.
      3. GROK PROMPTS (HIGH-SPEED): 6s video compressing 18s action. 
         Keywords: "Hyperlapse", "Timelapse", "Fast motion", "Speed ramp". 
         Negative: No "Slow motion".
         Formula: "[Description], [Style], hyperlapse, fast motion, speed ramp, 3x speed, --ar 9:16"
      4. TIKTOK METADATA: Armenian Title, Description, 10 Hashtags.
      5. SEGMENTATION: Split into 15-18s scenes.
      
      Return JSON with scenes array, tiktokMetadata, and characterDescription.
    `,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          originalNarrative: { type: Type.STRING },
          fullArmenianScript: { type: Type.STRING },
          globalStyleInstruction: { type: Type.STRING },
          characterDescription: { type: Type.STRING },
          styleDescription: { type: Type.STRING },
          tiktokMetadata: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              hashtags: { type: Type.STRING }
            },
            required: ["title", "description", "hashtags"]
          },
          scenes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                number: { type: Type.NUMBER },
                armenianScript: { type: Type.STRING },
                visualConceptArmenian: { type: Type.STRING },
                videoPromptEnglish: { type: Type.STRING },
                videoPromptArmenian: { type: Type.STRING },
                imagePrompt: { type: Type.STRING }
              },
              required: ["number", "armenianScript", "visualConceptArmenian", "videoPromptEnglish", "videoPromptArmenian", "imagePrompt"]
            }
          }
        },
        required: ["originalNarrative", "fullArmenianScript", "globalStyleInstruction", "characterDescription", "styleDescription", "tiktokMetadata", "scenes"]
      }
    }
  });

  return JSON.parse(response.text || '{}');
}

export async function generateSceneImage(prompt: string, style: VisualStyle): Promise<string> {
  const model = 'gemini-2.5-flash-image';
  
  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        { text: `A high-quality ${style} style scene. STRICT CHARACTER IDENTITY: Use the same face, same clothes, consistent identity. PROMPT: ${prompt}` }
      ]
    },
    config: {
      imageConfig: {
        aspectRatio: "9:16"
      }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      const base64EncodeString: string = part.inlineData.data;
      return `data:image/png;base64,${base64EncodeString}`;
    }
  }
  
  throw new Error("Failed to generate image");
}