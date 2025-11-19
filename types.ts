export interface SubtitleSegment {
  start: number; // Start time in seconds relative to the original audio
  end: number;   // End time in seconds relative to the original audio
  text: string;
}

export interface AnalysisResult {
  startTime: number; // Start of the viral clip
  endTime: number;   // End of the viral clip
  visualPrompt: string; // Prompt for Veo
  subtitles: SubtitleSegment[];
  explanation: string; // Why this segment was chosen
}

export enum AppState {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING', // Analyzing audio text/content
  GENERATING_VIDEO = 'GENERATING_VIDEO', // Calling Veo
  READY = 'READY', // Showing the reel
  ERROR = 'ERROR'
}

export interface GeneratedAsset {
  audioUrl: string;
  videoUrl: string | null;
  analysis: AnalysisResult;
}