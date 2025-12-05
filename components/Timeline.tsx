import React from 'react';
import { FrameData } from '../types';
import { RefreshCcw } from 'lucide-react';

interface TimelineProps {
  data: FrameData[];
  currentIndex: number;
  onSelect: (index: number) => void;
  onRegenerateImage: (index: number) => void;
}

export const Timeline: React.FC<TimelineProps> = ({ data, currentIndex, onSelect, onRegenerateImage }) => {
  return (
    <div className="flex gap-4 overflow-x-auto pb-4 pt-2 no-scrollbar snap-x snap-mandatory">
      {data.map((frame, idx) => (
        <div 
            key={frame.id}
            className={`
                relative flex-shrink-0 w-40 aspect-video rounded-lg overflow-hidden cursor-pointer snap-center transition-all duration-300 border-2
                ${currentIndex === idx ? 'border-emerald-500 scale-105 shadow-lg shadow-emerald-500/20' : 'border-slate-800 opacity-60 hover:opacity-100'}
            `}
            onClick={() => onSelect(idx)}
        >
            {/* Thumbnail */}
            <div 
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${frame.imageUrl || `https://picsum.photos/seed/${frame.id + 200}/200/150`})` }}
            />
            <div className="absolute inset-0 bg-black/30 hover:bg-black/10 transition-colors" />
            
            {/* Info */}
            <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black to-transparent">
                <div className="flex justify-between items-end">
                    <span className="text-xs font-bold text-white truncate">{frame.name}</span>
                    {frame.type === 'month' && (
                        <span className="text-[10px] font-mono text-emerald-400">{frame.monthlyDistance}km</span>
                    )}
                </div>
            </div>

            {/* Selection Indicator */}
            {currentIndex === idx && (
                <div className="absolute top-2 left-2 w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            )}

            {/* Quick Actions (Hover) */}
            <div className="absolute top-0 right-0 p-1 opacity-0 hover:opacity-100 transition-opacity bg-black/60 m-1 rounded z-10">
                 <button 
                    onClick={(e) => { e.stopPropagation(); onRegenerateImage(idx); }}
                    className="p-1 hover:bg-slate-700 rounded text-white"
                    title="重新生成图片"
                 >
                    <RefreshCcw size={12} />
                 </button>
            </div>
        </div>
      ))}
      
      {data.length === 0 && (
        <div className="w-full text-center py-8 text-slate-500 border-2 border-dashed border-slate-800 rounded-lg">
            暂无画面，请点击上方按钮生成。
        </div>
      )}
    </div>
  );
};