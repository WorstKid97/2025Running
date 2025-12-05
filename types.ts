export interface FrameData {
  id: number;
  type: 'intro' | 'month';
  name: string;
  monthlyDistance: number;
  cumulativeDistance: number;
  sceneryPrompt: string;
  imageUrl?: string;
  isGenerating: boolean;
}

export interface RunningPlanParams {
  totalTarget: number;
  monthlyDistances: number[]; // Explicit array of distances
}

export enum AppStatus {
  IDLE = 'IDLE',
  PLANNING = 'PLANNING', // Generating the prompts
  GENERATING_IMAGES = 'GENERATING_IMAGES', // Generating images
  READY = 'READY',
  PLAYING = 'PLAYING'
}