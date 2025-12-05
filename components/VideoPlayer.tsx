import React, { useEffect, useRef, useState } from 'react';
import { FrameData, AppStatus } from '../types';

interface VideoPlayerProps {
  data: FrameData[];
  status: AppStatus;
  currentFrameIndex: number;
  isPlaying: boolean;
  onPlaybackEnd: () => void;
}

// Placeholder for the 3D cat watermark. 
// In a real scenario, this would be a local asset or the uploaded file.
const WATERMARK_URL = "https://img.freepik.com/free-psd/3d-rendering-cat-avatar-isolated_23-2151854449.jpg?w=740&t=st=1709900000~exp=1709900600~hmac=fake_token"; 

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ 
  data, 
  currentFrameIndex, 
  isPlaying, 
  onPlaybackEnd 
}) => {
  const currentFrame = data[currentFrameIndex];
  
  // Progress bar animation
  const [progress, setProgress] = useState(0);
  const startTimeRef = useRef<number | null>(null);
  const DURATION_PER_FRAME = 5000; // 5 seconds per frame

  useEffect(() => {
    let animationFrameId: number;

    const animate = (timestamp: number) => {
      if (!isPlaying) {
        setProgress(0);
        startTimeRef.current = null;
        return;
      }

      if (startTimeRef.current === null) {
        startTimeRef.current = timestamp;
      }

      const elapsed = timestamp - startTimeRef.current;
      const newProgress = Math.min((elapsed / DURATION_PER_FRAME) * 100, 100);
      
      setProgress(newProgress);

      if (elapsed < DURATION_PER_FRAME) {
        animationFrameId = requestAnimationFrame(animate);
      } else {
        startTimeRef.current = null; // Reset for next frame
      }
    };

    if (isPlaying) {
      animationFrameId = requestAnimationFrame(animate);
    } else {
      setProgress(0);
      startTimeRef.current = null;
    }

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [isPlaying, currentFrameIndex]);

  if (!currentFrame) {
    return (
      <div className="w-full aspect-video bg-slate-900 rounded-xl flex items-center justify-center border border-slate-800 shadow-2xl">
        <div className="text-slate-500 text-lg">请点击生成视频以开始规划您的2025跑步旅程</div>
      </div>
    );
  }

  const bgImage = currentFrame.imageUrl || `https://picsum.photos/seed/${currentFrame.id + 200}/1920/1080?blur=2`;

  return (
    <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/10 group font-sans">
      {/* Background Image with Zoom Effect */}
      <div 
        key={currentFrame.id} 
        className={`absolute inset-0 bg-cover bg-center transition-transform duration-[5000ms] ease-linear ${isPlaying ? 'scale-110' : 'scale-100'}`}
        style={{ backgroundImage: `url(${bgImage})` }}
      />
      
      {/* Cinematic Overlays */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/40 opacity-90" />
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/50 via-transparent to-slate-950/20" />

      {/* Watermark - Bottom Right */}
      {/* Using a circular mask and border to make it look like a badge/logo */}
      <div className="absolute bottom-6 right-6 z-50 pointer-events-none">
        <img 
            src={WATERMARK_URL} 
            alt="Runner Cat" 
            className="w-20 h-20 md:w-24 md:h-24 object-cover rounded-full border-4 border-white/20 shadow-[0_0_20px_rgba(0,0,0,0.5)] bg-slate-800"
        />
      </div>

      {/* Content Container */}
      <div className="absolute inset-0 flex flex-col justify-between p-8 md:p-12">
        
        {/* Top Header */}
        <div className="flex justify-between items-start">
             {/* Progress Indicator */}
             <div className="text-white/60 text-xs font-mono border border-white/20 px-2 py-1 rounded bg-black/20 backdrop-blur-sm">
                画面 {currentFrameIndex + 1} / 13
             </div>
             
             <div className="text-right">
                <div className="text-xl md:text-2xl text-emerald-400 font-bold tracking-widest uppercase font-oswald">2025 赛季</div>
             </div>
        </div>

        {/* Dynamic Content Based on Type */}
        {currentFrame.type === 'intro' ? (
             // INTRO FRAME LAYOUT
             <div className="flex flex-col items-center justify-center text-center -mt-10 animate-fade-in-up">
                <h1 className="text-7xl md:text-9xl font-bold text-white tracking-tighter drop-shadow-2xl font-oswald mb-4">
                  2025 目标
                </h1>
                <div className="bg-emerald-600/90 backdrop-blur-md px-8 py-4 rounded-full border border-emerald-400/30">
                   <span className="text-white text-3xl md:text-5xl font-bold font-oswald tracking-wide">
                     {currentFrame.cumulativeDistance} KM
                   </span>
                </div>
                <p className="text-slate-200 mt-6 text-lg tracking-widest uppercase opacity-80">全年跑步旅程规划</p>
             </div>
        ) : (
            // MONTH FRAME LAYOUT
            <>
                {/* Center Month Name */}
                <div className="absolute top-1/2 left-8 -translate-y-1/2">
                    <h2 className="text-8xl md:text-[10rem] font-bold text-white/90 tracking-tighter drop-shadow-xl font-oswald leading-none animate-slide-in-left">
                        {currentFrame.name}
                    </h2>
                </div>

                {/* Bottom Metrics */}
                <div className="grid grid-cols-2 gap-8 mt-auto z-10">
                    {/* Monthly Stat */}
                    <div className="bg-black/50 backdrop-blur-md p-6 rounded-xl border-l-4 border-emerald-500 animate-fade-in-up">
                        <div className="text-emerald-300 text-sm md:text-base font-bold uppercase tracking-wider mb-1">本月跑量</div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-5xl md:text-7xl font-bold text-white font-oswald">
                                {Math.round(currentFrame.monthlyDistance)}
                            </span>
                            <span className="text-xl text-emerald-500 font-bold">KM</span>
                        </div>
                    </div>

                    {/* Cumulative Stat */}
                    {/* Added mr-24 md:mr-32 to avoid overlapping with the watermark in the bottom right */}
                    <div className="bg-black/50 backdrop-blur-md p-6 rounded-xl border-r-4 border-sky-500 text-right animate-fade-in-up delay-100 mr-20 md:mr-28">
                        <div className="text-sky-300 text-sm md:text-base font-bold uppercase tracking-wider mb-1">累计跑量</div>
                        <div className="flex items-baseline gap-2 justify-end">
                            <span className="text-5xl md:text-7xl font-bold text-white font-oswald">
                                {Math.round(currentFrame.cumulativeDistance)}
                            </span>
                            <span className="text-xl text-sky-500 font-bold">KM</span>
                        </div>
                    </div>
                </div>
            </>
        )}
      </div>

      {/* Progress Bar for current frame */}
      {isPlaying && (
        <div className="absolute bottom-0 left-0 h-1.5 bg-emerald-500 z-50 transition-all duration-100 ease-linear shadow-[0_0_10px_rgba(16,185,129,0.7)]" style={{ width: `${progress}%` }} />
      )}

      {/* Generating Overlay */}
      {currentFrame.isGenerating && (
        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-emerald-400 font-mono text-sm uppercase animate-pulse">正在生成精致画面...</p>
            </div>
        </div>
      )}
    </div>
  );
};