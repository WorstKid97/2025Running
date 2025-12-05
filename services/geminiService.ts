import { GoogleGenAI, Type } from "@google/genai";
import { FrameData, RunningPlanParams } from "../types";

// Helper to ensure API Key is present
const getAI = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }
  return new GoogleGenAI({ apiKey });
};

export const generateSceneryPrompts = async (params: RunningPlanParams): Promise<Partial<FrameData>[]> => {
  const ai = getAI();
  const model = "gemini-2.5-flash";

  // We are asking for 13 prompts: 1 intro + 12 months
  const prompt = `
    I have a running plan for 2025 with a total of ${params.totalTarget}km.
    I need artistic image prompts for a video slideshow. 
    Total 13 frames: 
    - Frame 0: Intro/Cover for the whole year.
    - Frame 1-12: January to December.

    Requirements for prompts:
    - Theme: Running, Nature, Seasonal beauty.
    - **CRITICAL**: Each image MUST include a **runner** in the scene (back view or silhouette preferred, dynamic running posture).
    - Style: Photorealistic, cinematic, exquisite scenery, National Geographic style, 8k resolution.
    
    **Seasonal Guidance (STRICTLY FOLLOW)**:
    - **Intro**: Inspirational, sunrise, open road, golden hour, limitless potential.
    - **January**: Winter, deep snow on trail, runner's breath visible, crisp cold sunrise, white and blue tones.
    - **February**: Late winter, melting snow, wet road reflection, bare trees against a pale blue sky.
    - **March**: Early spring, morning mist in forest, sprouting green grass, soft diffused sunlight.
    - **April**: Spring peak, cherry blossoms (Sakura) lining the path, falling pink petals, vibrant and fresh.
    - **May**: Late spring, lush green forest tunnel, blooming wildflowers, bright dappled sunlight.
    - **June**: Early summer, bright intense blue sky, puffy white clouds, runner near a sparkling lake or green field.
    - **July**: Mid-summer, golden sunrise at the beach or coastal road, heat haze, energetic summer vibes.
    - **August**: Late summer, running through golden wheat fields or sunflowers, long afternoon shadows, warm yellow light.
    - **September**: Early autumn, leaves just starting to turn gold, harvest season, clear crisp atmosphere.
    - **October**: Autumn peak, blazing red and orange maple leaves, forest path covered in fallen leaves, dramatic contrast.
    - **November**: Late autumn, bare branches, overcast dramatic sky, wind blowing dried leaves, cool mood.
    - **December**: Early winter, frost on the ground, snowy pine forest, peaceful and quiet year-end reflection.

    Return a JSON array of 13 objects.
    Each object must have:
    - id (0-12)
    - sceneryPrompt (English description, max 60 words, distinct and descriptive)
  `;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.INTEGER },
            sceneryPrompt: { type: Type.STRING },
          },
          required: ["id", "sceneryPrompt"],
        },
      },
    },
  });

  const json = JSON.parse(response.text || "[]");
  
  // Create the full data structure by merging the fixed numbers with the generated prompts
  const frames: Partial<FrameData>[] = [];

  // Frame 0: Intro
  frames.push({
    id: 0,
    type: 'intro',
    name: "2025 年度计划",
    monthlyDistance: 0,
    cumulativeDistance: params.totalTarget,
    sceneryPrompt: json.find((i: any) => i.id === 0)?.sceneryPrompt || "Cinematic shot of running shoes on a road at sunrise, text free, golden hour lighting",
    isGenerating: false,
  });

  // Frames 1-12: Months
  let runningTotal = 0;
  const monthNames = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];

  params.monthlyDistances.forEach((dist, index) => {
    runningTotal += dist;
    frames.push({
      id: index + 1,
      type: 'month',
      name: monthNames[index],
      monthlyDistance: dist,
      cumulativeDistance: runningTotal,
      sceneryPrompt: json.find((i: any) => i.id === index + 1)?.sceneryPrompt || `Runner running in beautiful scenery for month ${index + 1}`,
      isGenerating: false,
    });
  });

  return frames;
};

export const generateMonthImage = async (prompt: string): Promise<string> => {
  const ai = getAI();
  const model = "gemini-2.5-flash-image"; 

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [{ text: `${prompt}. Wide angle landscape, cinematic lighting, 8k resolution. A runner is visible in the distance.` }],
      },
      config: {
        imageConfig: {
          aspectRatio: "16:9"
        }
      }
    });

    // Find image part
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image generated");
  } catch (error) {
    console.error("Image generation failed", error);
    // Fallback to a random nice image if generation fails so app doesn't look broken
    return `https://picsum.photos/seed/${Math.random()}/1920/1080?blur=1`;
  }
};