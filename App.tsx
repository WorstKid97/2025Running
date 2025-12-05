import React, { useState, useEffect } from 'react';
import { generateSceneryPrompts, generateMonthImage } from './services/geminiService';
import { exportVideo } from './services/videoExporter';
import { FrameData, AppStatus, RunningPlanParams } from './types';
import { VideoPlayer } from './components/VideoPlayer';
import { Timeline } from './components/Timeline';
import { Play, Pause, RotateCcw, Sparkles, AlertCircle, Calendar, Download, Loader2 } from 'lucide-react';

// Hardcoded values from user request
const TARGET_DISTANCE = 1800;
const MONTHLY_DISTANCES = [120, 150, 160, 130, 170, 140, 150, 180, 150, 160, 140, 150];

// Initial State (Empty)
const INITIAL_FRAMES: FrameData[] = [
    {
        id: 0,
        type: 'intro',
        name: "2025 年度计划",
        monthlyDistance: 0,
        cumulativeDistance: TARGET_DISTANCE,
        sceneryPrompt: "",
        isGenerating: false,
    },
    ...Array.from({ length: 12 }, (_, i) => ({
        id: i + 1,
        type: 'month' as const,
        name: `${i + 1}月`,
        monthlyDistance: MONTHLY_DISTANCES[i],
        cumulativeDistance: MONTHLY_DISTANCES.slice(0, i + 1).reduce((a, b) => a + b, 0),
        sceneryPrompt: "",
        isGenerating: false,
    }))
];

export default function App() {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [frames, setFrames] = useState<FrameData[]>(INITIAL_FRAMES);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Export State
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  // Auto-play logic
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isPlaying && status === AppStatus.PLAYING) {
      interval = setInterval(() => {
        setCurrentIndex((prev) => {
          if (prev >= 12) { // 13 frames total (0-12)
            setIsPlaying(false);
            setStatus(AppStatus.READY);
            return 0; // Reset to start
          }
          return prev + 1;
        });
      }, 5000); // 5 seconds per slide
    }
    return () => clearInterval(interval);
  }, [isPlaying, status]);

  const handleGeneratePlan = async () => {
    if (!process.env.API_KEY) {
        setError("缺少 API Key。请设置环境变量。");
        return;
    }

    try {
      setStatus(AppStatus.PLANNING);
      setError(null);
      
      // 1. Generate Prompts for the fixed data
      const planParams: RunningPlanParams = {
        totalTarget: TARGET_DISTANCE,
        monthlyDistances: MONTHLY_DISTANCES
      };
      
      const newFrames = await generateSceneryPrompts(planParams);
      
      // Merge with existing structure (retaining logic but updating prompts)
      const updatedFrames = frames.map((f, i) => ({ ...f, ...newFrames[i] }));
      setFrames(updatedFrames as FrameData[]); // Type assertion needed due to Partial return
      
      // 2. Start Generating Images
      setStatus(AppStatus.GENERATING_IMAGES);
      generateAllImages(updatedFrames as FrameData[]);

    } catch (e: any) {
      setError(e.message || "生成计划失败");
      setStatus(AppStatus.IDLE);
    }
  };

  const generateAllImages = async (currentFrames: FrameData[]) => {
    let updatedFrames = [...currentFrames];
    
    // We iterate through all 13 frames
    for (let i = 0; i < 13; i++) {
        const frame = updatedFrames[i];
        if (!frame.sceneryPrompt) continue;

        // Update status to loading for this frame
        setFrames(prev => {
            const next = [...prev];
            next[i].isGenerating = true;
            return next;
        });

        try {
            const imgUrl = await generateMonthImage(frame.sceneryPrompt);
            
            // Update result
            setFrames(prev => {
                const next = [...prev];
                next[i].imageUrl = imgUrl;
                next[i].isGenerating = false;
                return next;
            });
            updatedFrames[i].imageUrl = imgUrl; 
        } catch (e) {
            console.error(`Failed to generate image for frame ${i}`, e);
             setFrames(prev => {
                const next = [...prev];
                next[i].isGenerating = false;
                return next;
            });
        }
    }
    setStatus(AppStatus.READY);
  };

  const regenerateSingleImage = async (index: number) => {
    const frame = frames[index];
    if (!frame.sceneryPrompt) return;

    setFrames(prev => {
        const next = [...prev];
        next[index].isGenerating = true;
        return next;
    });

    try {
        const imgUrl = await generateMonthImage(frame.sceneryPrompt);
        setFrames(prev => {
            const next = [...prev];
            next[index].imageUrl = imgUrl;
            next[index].isGenerating = false;
            return next;
        });
    } catch (e) {
        setFrames(prev => {
            const next = [...prev];
            next[index].isGenerating = false;
            return next;
        });
    }
  };

  const handleExportVideo = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportProgress(0);
    setIsPlaying(false); // Stop playback if active

    try {
        const blob = await exportVideo(frames, (progress) => {
            setExportProgress(progress);
        });

        // Download
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `2025_Running_Journey_${Date.now()}.mp4`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch (e) {
        console.error("Export failed", e);
        setError("视频导出失败，请重试");
    } finally {
        setIsExporting(false);
        setExportProgress(0);
    }
  };

  const handlePlay = () => {
    if (status === AppStatus.IDLE) return;
    setIsPlaying(!isPlaying);
    setStatus(AppStatus.PLAYING);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setStatus(AppStatus.IDLE);
    setCurrentIndex(0);
    setFrames(INITIAL_FRAMES);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center font-sans">
      {/* Header */}
      <header className="w-full max-w-6xl px-6 py-6 flex justify-between items-center border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div>
            <h1 className="text-2xl md:text-3xl font-bold font-oswald tracking-wide text-white flex items-center gap-3">
                <span className="text-emerald-500">2025</span> 跑步年度旅程
            </h1>
        </div>
        
        {/* Controls */}
        <div className="flex items-center gap-4">
             {status === AppStatus.IDLE && (
                <div className="hidden md:flex items-center gap-2 bg-slate-900 px-4 py-2 rounded-lg border border-slate-800">
                    <Calendar size={16} className="text-emerald-500" />
                    <span className="text-slate-300 text-sm">目标: <span className="text-white font-bold">{TARGET_DISTANCE} KM</span></span>
                </div>
            )}

            {status === AppStatus.IDLE ? (
                <button 
                    onClick={handleGeneratePlan}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-full font-bold transition-all shadow-lg shadow-emerald-900/20"
                >
                    <Sparkles size={18} />
                    生成视频
                </button>
            ) : (
                <div className="flex items-center gap-2">
                    {/* Export Button */}
                    {status === AppStatus.READY && !isExporting && (
                         <button 
                            onClick={handleExportVideo}
                            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-full font-bold transition-all border border-slate-700"
                            title="下载 MP4 视频"
                        >
                            <Download size={18} />
                            <span className="hidden md:inline">下载视频</span>
                        </button>
                    )}

                    <button 
                        onClick={handlePlay}
                        disabled={isExporting}
                        className={`
                            flex items-center gap-2 px-6 py-2 rounded-full font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed
                            ${isPlaying ? 'bg-amber-500 hover:bg-amber-400 text-black' : 'bg-emerald-600 hover:bg-emerald-500 text-white'}
                        `}
                    >
                        {isPlaying ? <><Pause size={18} /> 暂停</> : <><Play size={18} /> 播放视频</>}
                    </button>
                    
                    <button 
                        onClick={handleReset}
                        disabled={isExporting}
                        className="p-2 text-slate-400 hover:text-white transition-colors disabled:opacity-50"
                        title="重置"
                    >
                        <RotateCcw size={18} />
                    </button>
                </div>
            )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl px-4 py-8 flex flex-col gap-8 relative">
        
        {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-200 p-4 rounded-lg flex items-center gap-3">
                <AlertCircle size={20} />
                {error}
            </div>
        )}

        {/* Video Player / Stage */}
        <section className="w-full relative">
            <VideoPlayer 
                data={frames}
                currentFrameIndex={currentIndex}
                status={status}
                isPlaying={isPlaying}
                onPlaybackEnd={() => setIsPlaying(false)}
            />
            
            {/* Export Overlay */}
            {isExporting && (
                <div className="absolute inset-0 z-[60] bg-black/80 backdrop-blur-md rounded-xl flex flex-col items-center justify-center">
                    <div className="relative">
                        <Loader2 className="w-16 h-16 text-emerald-500 animate-spin" />
                        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-xs font-bold text-white">
                            {Math.round(exportProgress)}%
                        </span>
                    </div>
                    <h3 className="text-white text-xl font-bold mt-4">正在导出视频...</h3>
                    <p className="text-slate-400 text-sm mt-2">全程录制中，请勿关闭页面 (约需1分钟)</p>
                </div>
            )}
        </section>

        {/* Timeline / Frame Editor */}
        <section>
            <div className="flex justify-between items-end mb-4">
                <h3 className="text-slate-400 font-bold text-sm uppercase tracking-wider">时间轴画面 (13帧)</h3>
                {status === AppStatus.GENERATING_IMAGES && (
                     <span className="text-emerald-400 text-xs animate-pulse font-mono">正在生成精美风景...</span>
                )}
            </div>
            <Timeline 
                data={frames}
                currentIndex={currentIndex}
                onSelect={(idx) => {
                    if (!isExporting) {
                        setCurrentIndex(idx);
                        setIsPlaying(false);
                    }
                }}
                onRegenerateImage={regenerateSingleImage}
            />
        </section>

      </main>
      
      {/* Footer */}
      <footer className="w-full border-t border-slate-900 py-6 text-center text-slate-600 text-sm">
        由 Gemini 2.5 Flash 提供支持 • 2025 年度跑者可视化
      </footer>
    </div>
  );
}