
import React, { useState } from 'react';
import { ProductionPlan, Scene, VisualStyle, ProductionPhase, ScriptPhase } from './types';
import { generateScriptOnly, generateVisualsFromScript, generateSceneImage } from './services/gemini';
import { 
  Clapperboard, 
  Send, 
  RefreshCw, 
  Copy, 
  Check, 
  Image as ImageIcon,
  Languages,
  Video,
  Eye,
  Settings2,
  BookOpen,
  Zap,
  FileText,
  Sparkles,
  Info,
  Mic2,
  Terminal,
  Share2,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';

const VISUAL_STYLES: VisualStyle[] = [
  'Cinematic', 
  'Anime', 
  'Oil Painting', 
  'Hyper-realistic', 
  'Digital Art', 
  'Sketch', 
  'Cyberpunk'
];

export default function App() {
  const [bookText, setBookText] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<VisualStyle>('Cinematic');
  const [phase, setPhase] = useState<ProductionPhase>('IDLE');
  const [scriptPlan, setScriptPlan] = useState<ScriptPhase | null>(null);
  const [fullPlan, setFullPlan] = useState<ProductionPlan | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);
  const [generatingImages, setGeneratingImages] = useState<Record<number, boolean>>({});

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(id);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const startScriptGeneration = async () => {
    if (!bookText.trim()) return;
    setPhase('GENERATING_SCRIPT');
    setScriptPlan(null);
    setFullPlan(null);
    try {
      const result = await generateScriptOnly(bookText);
      setScriptPlan(result);
      setPhase('SCRIPT_READY');
    } catch (error) {
      console.error("Error generating script:", error);
      alert("Failed to generate script. Please try again.");
      setPhase('IDLE');
    }
  };

  const approveAndProceed = async () => {
    if (!scriptPlan) return;
    setPhase('GENERATING_VISUALS');
    try {
      const result = await generateVisualsFromScript(
        scriptPlan.fullArmenianScript, 
        selectedStyle, 
        scriptPlan.globalStyleInstruction
      );
      setFullPlan(result);
      setPhase('COMPLETE');
      
      // Auto-trigger image generation for all scenes
      result.scenes.forEach(scene => {
        handleGenerateImage(scene.number, scene.imagePrompt);
      });
    } catch (error) {
      console.error("Error generating visuals:", error);
      alert("Failed to generate visuals. Please try again.");
      setPhase('SCRIPT_READY');
    }
  };

  const handleGenerateImage = async (sceneNumber: number, prompt: string) => {
    setGeneratingImages(prev => ({ ...prev, [sceneNumber]: true }));
    try {
      const url = await generateSceneImage(prompt, selectedStyle);
      setFullPlan(prev => {
        if (!prev) return null;
        return {
          ...prev,
          scenes: prev.scenes.map(s => s.number === sceneNumber ? { ...s, imageUrl: url } : s)
        };
      });
    } catch (error) {
      console.error(`Error generating image for scene ${sceneNumber}:`, error);
    } finally {
      setGeneratingImages(prev => ({ ...prev, [sceneNumber]: false }));
    }
  };

  const isWorking = phase === 'GENERATING_SCRIPT' || phase === 'GENERATING_VISUALS';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row overflow-hidden bg-[#050505]">
      <aside className="w-full lg:w-[400px] border-r border-zinc-800 p-6 flex flex-col space-y-6 bg-zinc-950 overflow-y-auto">
        <div className="flex items-center space-x-3 text-blue-500 mb-2">
          <Clapperboard className="w-8 h-8" />
          <h1 className="text-xl font-bold tracking-tight text-white uppercase">Director's Studio</h1>
        </div>

        <div className="space-y-4">
          <div className="group">
            <label className="block text-xs font-semibold text-zinc-500 uppercase mb-2 flex items-center justify-between">
              <span className="flex items-center gap-2"><BookOpen className="w-3 h-3" /> Book Text or Topic</span>
            </label>
            <textarea
              value={bookText}
              onChange={(e) => setBookText(e.target.value)}
              placeholder="Paste book text or type a topic..."
              disabled={isWorking}
              className="w-full h-48 bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none text-zinc-300 placeholder:text-zinc-600 shadow-inner disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-500 uppercase mb-2 flex items-center gap-2">
              <Settings2 className="w-3 h-3" /> Visual Style
            </label>
            <div className="grid grid-cols-2 gap-2">
              {VISUAL_STYLES.map((style) => (
                <button
                  key={style}
                  onClick={() => setSelectedStyle(style)}
                  disabled={isWorking}
                  className={`py-2 px-3 text-xs rounded-md border transition-all ${
                    selectedStyle === style
                      ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-900/40'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:bg-zinc-800'
                  } disabled:opacity-50`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={startScriptGeneration}
            disabled={isWorking || !bookText.trim()}
            className="w-full py-4 bg-zinc-100 hover:bg-white text-black rounded-xl font-bold text-sm transition-all flex items-center justify-center space-x-2 shadow-xl shadow-white/5 mt-4 active:scale-[0.98] disabled:bg-zinc-800 disabled:text-zinc-600"
          >
            {phase === 'GENERATING_SCRIPT' ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Translating Narrative...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Generate Script (Phase 1)</span>
              </>
            )}
          </button>
        </div>

        {fullPlan && (
          <div className="mt-8 p-5 bg-zinc-900/50 rounded-2xl border border-zinc-800 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800/50 pb-2">
              <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Identity Lock (Master)</h3>
              <Zap className="w-3 h-3 text-yellow-500 animate-pulse" />
            </div>
            <div>
              <p className="text-[10px] text-zinc-500 uppercase mb-1 font-semibold">Physical Anchor</p>
              <p className="text-sm text-zinc-200 leading-relaxed font-medium bg-zinc-950/50 p-2 rounded-lg border border-zinc-800/50">{fullPlan.characterDescription}</p>
            </div>
          </div>
        )}
      </aside>

      <main className="flex-1 overflow-y-auto p-6 lg:p-12 relative bg-[#050505] custom-scrollbar">
        {phase === 'IDLE' && (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40">
            <Clapperboard className="w-20 h-20 text-zinc-700" />
            <div>
              <h2 className="text-2xl font-light text-zinc-500 uppercase tracking-widest">Studio Idle</h2>
              <p className="text-zinc-600">Phase 1: Script Analysis & Tone Definition.</p>
            </div>
          </div>
        )}

        {(phase === 'GENERATING_SCRIPT' || phase === 'GENERATING_VISUALS') && (
          <div className="h-full flex flex-col items-center justify-center space-y-8">
            <div className="relative">
              <div className="w-32 h-32 border-4 border-blue-600/10 border-t-blue-600 rounded-full animate-spin"></div>
              <Clapperboard className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 text-blue-500" />
            </div>
            <div className="text-center">
              <h2 className="text-2xl font-bold text-white mb-2 tracking-tight uppercase">
                {phase === 'GENERATING_SCRIPT' ? 'Directing Phase 1' : 'Directing Phase 2'}
              </h2>
              <p className="text-zinc-500 animate-pulse tracking-wide font-medium uppercase text-xs">
                {phase === 'GENERATING_SCRIPT' ? 'Translating & Shaping Narrative' : 'Anchoring Identity & Generating Assets'}
              </p>
            </div>
          </div>
        )}

        {scriptPlan && (
          <div className="max-w-5xl mx-auto space-y-12 pb-24">
            <header className="flex items-center justify-between border-b border-zinc-800 pb-10">
              <div>
                <h2 className="text-5xl font-extrabold text-white mb-3 tracking-tighter uppercase">Phase 1: Script</h2>
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-[10px] text-blue-400 uppercase font-black tracking-widest">
                    <ShieldCheck className="w-3 h-3" /> Narrative Ready
                  </span>
                </div>
              </div>
            </header>

            {/* Complete Script Section - Reduced Size and Cleaned Label */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-zinc-500">
                  <FileText className="w-4 h-4" />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Complete Script</span>
                </div>
                <button 
                  onClick={() => handleCopy(scriptPlan.fullArmenianScript, 'full-armenian')}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 text-[9px] font-bold uppercase rounded-lg border border-zinc-800 transition-all active:scale-95"
                >
                  {copiedIndex === 'full-armenian' ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                  {copiedIndex === 'full-armenian' ? 'Copied' : 'Copy Text'}
                </button>
              </div>
              
              <div className="relative group">
                 <div className="bg-[#0e1117] border border-zinc-800/60 rounded-[1.5rem] overflow-hidden shadow-xl">
                    <div className="bg-zinc-900/30 px-5 py-3 flex items-center gap-2 border-b border-zinc-800/50">
                       <div className="flex gap-1">
                          <div className="w-2 h-2 rounded-full bg-red-500/20"></div>
                          <div className="w-2 h-2 rounded-full bg-yellow-500/20"></div>
                          <div className="w-2 h-2 rounded-full bg-green-500/20"></div>
                       </div>
                       <span className="text-[9px] text-zinc-700 font-mono ml-2 tracking-widest uppercase font-bold italic">script_v1.txt</span>
                    </div>
                    <div className="p-8 lg:p-10">
                       <p className="armenian text-xl leading-[1.7] text-zinc-100 text-left whitespace-pre-wrap font-medium">
                          {scriptPlan.fullArmenianScript}
                       </p>
                    </div>
                 </div>
              </div>
            </div>

            {/* Approval Prompt - Phase 2 Trigger */}
            {phase === 'SCRIPT_READY' && (
              <div className="p-10 bg-zinc-900 border border-blue-600/30 rounded-[2rem] flex flex-col items-center text-center space-y-6 shadow-[0_0_100px_rgba(37,99,235,0.1)] animate-in fade-in slide-in-from-bottom-4">
                 <h3 className="text-2xl font-bold text-white tracking-tight">Is this text approved?</h3>
                 <p className="text-zinc-400 max-w-lg">Shall I proceed with visual generation, scene breakdown, and identity anchoring?</p>
                 <button 
                  onClick={approveAndProceed}
                  className="px-10 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-full font-black text-lg transition-all shadow-xl shadow-blue-900/40 flex items-center gap-3 group active:scale-95"
                 >
                   Approve & Proceed to Visuals <ChevronRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
                 </button>
              </div>
            )}

            {/* Phase 2 Results */}
            {fullPlan && (
              <div className="space-y-20 pt-16 animate-in fade-in duration-700">
                <div className="flex items-center gap-4 text-pink-500">
                  <Sparkles className="w-6 h-6 animate-pulse" />
                  <h2 className="text-3xl font-black uppercase tracking-widest">Phase 2: Visual Production</h2>
                </div>

                {/* Style Instructions Section - MOVED TO PHASE 2 */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-zinc-100 font-bold text-lg">**Style instructions:**</p>
                    <button 
                      onClick={() => handleCopy(fullPlan.globalStyleInstruction, 'style-instructions')}
                      className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 transition-all"
                    >
                      {copiedIndex === 'style-instructions' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="bg-[#0e1117] border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
                    <div className="p-8">
                      <pre className="bg-zinc-950/50 p-4 rounded-lg border border-zinc-800/50">
                        <code className="text-lg font-mono text-blue-400 whitespace-pre-wrap">
                          {fullPlan.globalStyleInstruction}
                        </code>
                      </pre>
                    </div>
                  </div>
                </div>

                {/* TikTok Metadata */}
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-zinc-100 uppercase tracking-widest flex items-center gap-2">
                      <Share2 className="w-5 h-5 text-pink-500" /> **TikTok Metadata**
                    </h2>
                    <button 
                      onClick={() => {
                        const meta = `${fullPlan.tiktokMetadata.title}\n\n${fullPlan.tiktokMetadata.description}\n\n${fullPlan.tiktokMetadata.hashtags}`;
                        handleCopy(meta, 'tiktok-meta');
                      }}
                      className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 transition-all"
                    >
                      {copiedIndex === 'tiktok-meta' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="bg-[#0e1117] border border-zinc-800 rounded-3xl p-8">
                    <pre className="bg-zinc-950/50 p-6 rounded-2xl border border-zinc-800/50 overflow-x-auto">
                      <code className="text-zinc-200 armenian text-lg leading-loose whitespace-pre-wrap">
                        {`${fullPlan.tiktokMetadata.title}\n\n${fullPlan.tiktokMetadata.description}\n\n${fullPlan.tiktokMetadata.hashtags}`}
                      </code>
                    </pre>
                  </div>
                </div>

                {/* Scene Breakdown */}
                <div className="space-y-48">
                  {fullPlan.scenes.map((scene) => (
                    <section key={scene.number} className="relative grid grid-cols-1 lg:grid-cols-5 gap-16 items-start border-t border-zinc-900 pt-24 first:border-0 first:pt-0">
                      <div className="lg:col-span-3 space-y-12">
                        <p className="text-xl font-bold text-zinc-100 uppercase tracking-tight">**Scene {scene.number}**</p>
                        
                        <div className="space-y-4">
                          <label className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.3em] flex items-center gap-2">
                            <Languages className="w-4 h-4 text-blue-500" /> Segment Voiceover
                          </label>
                          <div className="p-12 bg-zinc-900/30 border border-zinc-800 rounded-[2.5rem] shadow-inner">
                            <p className="armenian text-2xl leading-tight text-zinc-100 text-left font-bold">{scene.armenianScript}</p>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <label className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.3em] flex items-center gap-2">
                            <Eye className="w-4 h-4 text-orange-500" /> Visual Narrative (ARM)
                          </label>
                          <p className="armenian text-xl text-zinc-400 text-left leading-relaxed italic">{scene.visualConceptArmenian}</p>
                        </div>

                        <div className="space-y-6">
                           <label className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.3em] flex items-center gap-2">
                            <Video className="w-4 h-4 text-purple-500" /> Grok Technical Prompt (EN)
                          </label>
                          <div className="p-7 bg-zinc-950 border border-zinc-800 rounded-3xl text-[14px] font-mono text-zinc-500 leading-relaxed cursor-pointer hover:bg-zinc-900 transition-all"
                               onClick={() => handleCopy(scene.videoPromptEnglish, `v-en-${scene.number}`)}>
                            {scene.videoPromptEnglish}
                            {copiedIndex === `v-en-${scene.number}` && <Check className="inline ml-2 w-3 h-3 text-green-500" />}
                          </div>
                        </div>

                        {/* ARMENIAN PROMPT BLOCK */}
                        <div className="space-y-6">
                           <label className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.3em] flex items-center gap-2">
                            <Languages className="w-4 h-4 text-teal-500" /> Grok Technical Prompt (ARM)
                          </label>
                          <div className="p-7 bg-zinc-900/40 border border-zinc-800/60 rounded-3xl text-[16px] armenian text-zinc-400 leading-relaxed cursor-pointer hover:bg-zinc-800 transition-all text-left"
                               onClick={() => handleCopy(scene.videoPromptArmenian, `v-arm-${scene.number}`)}>
                            {scene.videoPromptArmenian}
                            {copiedIndex === `v-arm-${scene.number}` && <Check className="inline ml-2 w-3 h-3 text-green-500" />}
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-2 sticky top-16">
                        <div className="relative aspect-[9/16] rounded-[3rem] overflow-hidden border-[8px] border-zinc-900 bg-zinc-900 shadow-2xl max-w-[360px] mx-auto lg:mx-0">
                          {generatingImages[scene.number] && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/90 backdrop-blur-xl z-20 p-10">
                              <RefreshCw className="w-10 h-10 text-blue-500 animate-spin mb-4" />
                              <span className="text-[10px] text-zinc-400 font-black uppercase tracking-widest">Anchoring Identity</span>
                            </div>
                          )}
                          {scene.imageUrl ? (
                            <img src={scene.imageUrl} alt={`S-${scene.number}`} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center opacity-30">
                              <ImageIcon className="w-20 h-20 text-zinc-700" />
                            </div>
                          )}
                          <div className="absolute bottom-10 left-10 right-10 flex justify-end">
                            <button 
                              className="p-5 bg-white text-black rounded-full shadow-2xl hover:scale-110 transition-all"
                              onClick={() => handleGenerateImage(scene.number, scene.imagePrompt)}
                            >
                              <RefreshCw className="w-6 h-6" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </section>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
