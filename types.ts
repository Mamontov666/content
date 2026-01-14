
export interface Scene {
  number: number;
  armenianScript: string;
  visualConceptArmenian: string;
  videoPromptEnglish: string;
  videoPromptArmenian: string;
  imagePrompt: string;
  imageUrl?: string;
}

export interface TikTokMetadata {
  title: string;
  description: string;
  hashtags: string;
}

export interface ScriptPhase {
  fullArmenianScript: string;
  globalStyleInstruction: string;
}

export interface ProductionPlan extends ScriptPhase {
  originalNarrative: string;
  characterDescription: string;
  styleDescription: string;
  tiktokMetadata: TikTokMetadata;
  scenes: Scene[];
}

export type VisualStyle = 
  | 'Cinematic' 
  | 'Anime' 
  | 'Oil Painting' 
  | 'Hyper-realistic' 
  | 'Digital Art' 
  | 'Sketch' 
  | 'Cyberpunk';

export type ProductionPhase = 'IDLE' | 'GENERATING_SCRIPT' | 'SCRIPT_READY' | 'GENERATING_VISUALS' | 'COMPLETE';
