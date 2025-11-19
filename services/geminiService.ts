import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from "../types";

// Helper to convert file to base64
const fileToGenerativePart = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data url prefix (e.g. "data:audio/mp3;base64,")
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const checkApiKey = async (): Promise<boolean> => {
    if (!window.aistudio) return true; // Fallback if not in that specific env, assume manual env key works
    const hasKey = await window.aistudio.hasSelectedApiKey();
    return hasKey;
}

export const promptForApiKey = async (): Promise<void> => {
     if (window.aistudio) {
        await window.aistudio.openSelectKey();
     }
}

export const analyzeAudio = async (audioFile: File): Promise<AnalysisResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const base64Audio = await fileToGenerativePart(audioFile);

  // Calculate MIME type (basic check, default to mp3 if unsure, though browser usually detects)
  const mimeType = audioFile.type || 'audio/mp3';

  const prompt = `
    Actúa como un editor de video experto en viralidad para TikTok y YouTube Shorts.
    1. Analiza el archivo de audio proporcionado.
    2. Identifica el segmento CONTINUO de 30 segundos más interesante, divertido o impactante (el "gancho").
    3. Transcribe ese segmento específico con marcas de tiempo precisas para subtítulos.
    4. Crea un prompt visual en inglés para generar un video de fondo abstracto o ambiental que coincida con el estado de ánimo (mood) del audio.

    Devuelve la respuesta estrictamente en JSON con este esquema:
    {
      "startTime": number (segundos donde empieza el clip),
      "endTime": number (segundos donde termina el clip, max 30s después de startTime),
      "visualPrompt": string (prompt para generador de video),
      "explanation": string (por qué elegiste este segmento),
      "subtitles": [
        { "start": number (tiempo absoluto en el audio original), "end": number, "text": string }
      ]
    }
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: mimeType,
            data: base64Audio
          }
        },
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          startTime: { type: Type.NUMBER },
          endTime: { type: Type.NUMBER },
          visualPrompt: { type: Type.STRING },
          explanation: { type: Type.STRING },
          subtitles: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                start: { type: Type.NUMBER },
                end: { type: Type.NUMBER },
                text: { type: Type.STRING }
              }
            }
          }
        },
        required: ["startTime", "endTime", "visualPrompt", "subtitles"]
      }
    }
  });

  if (!response.text) {
    throw new Error("No se recibió respuesta del modelo.");
  }

  return JSON.parse(response.text) as AnalysisResult;
};

export const generateVeoVideo = async (visualPrompt: string): Promise<string> => {
  // Ensure we have a fresh instance potentially after key selection
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Veo 3.1 generation
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: `${visualPrompt}, cinematic lighting, high quality, 4k, slow motion, vertical video 9:16`,
    config: {
      numberOfVideos: 1,
      resolution: '720p', 
      aspectRatio: '9:16'
    }
  });

  // Polling loop
  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000)); // Check every 5s
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;

  if (!videoUri) {
    throw new Error("Falló la generación de video.");
  }

  // Append API key to fetch the actual bytes
  return `${videoUri}&key=${process.env.API_KEY}`;
};
