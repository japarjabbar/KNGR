
import React from 'react';
import { Trophy, Medal, ChevronRight } from 'lucide-react';

export interface ProgressData {
  current: number;
  target: number;
  label: string;
  unit: string;
  colorClass: string;
}

export interface MemberStats {
  name: string;
  distance: number;
  elevation: number;
  days: number;
}

interface LeaderboardItemProps {
  rank: number;
  title: string;
  subtitle?: string;
  stats: {
    icon?: React.ReactNode;
    label: string;
    value: string | number;
  }[];
  progress?: ProgressData[];
  members?: MemberStats[];
  badges?: React.ReactNode;
  isEliminated?: boolean;
  isExpanded?: boolean;
  onClick?: () => void;
  onMemberClick?: (memberName: string) => void;
}

const LeaderboardItem: React.FC<LeaderboardItemProps> = ({ 
  rank, 
  title, 
  subtitle, 
  stats, 
  progress,
  members,
  badges,
  isEliminated,
  isExpanded,
  onClick,
  onMemberClick
}) => {
  let rankIcon;
  let borderClass = 'border-l-slate-300';
  let bgClass = 'bg-slate-800/40';

  if (rank === 1) {
    rankIcon = <Trophy className="w-5 h-5 text-yellow-400" />;
    borderClass = 'border-l-yellow-500';
    bgClass = 'bg-gradient-to-r from-yellow-500/10 to-transparent';
  } else if (rank === 2) {
    rankIcon = <Medal className="w-5 h-5 text-slate-300" />;
    borderClass = 'border-l-slate-400';
    bgClass = 'bg-gradient-to-r from-slate-400/10 to-transparent';
  } else if (rank === 3) {
    rankIcon = <Medal className="w-5 h-5 text-amber-600" />;
    borderClass = 'border-l-amber-600';
    bgClass = 'bg-gradient-to-r from-amber-600/10 to-transparent';
  } else {
    rankIcon = <span className="text-lg font-bold text-slate-400">#{rank}</span>;
  }

  if (isEliminated) {
    borderClass = 'border-l-red-500';
    bgClass = 'bg-red-900/20 opacity-75 grayscale-[0.3]';
  }

  const formatValue = (val: number, unit: string) => {
    if (unit === 'km') {
      return val.toFixed(1).replace(/\.0$/, '');
    }
    return Math.floor(val).toLocaleString();
  };

  return (
    <div 
      className={`relative rounded-lg border border-white/5 border-l-4 ${borderClass} ${bgClass} backdrop-blur-sm mb-2 transition-all hover:translate-x-1 hover:bg-white/10 cursor-pointer group overflow-hidden`}
      onClick={onClick}
    >
      <div className="p-4 flex items-center">
        <div className="flex items-center justify-center w-10 mr-4 shrink-0">
          {rankIcon}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center flex-wrap gap-2 mb-1">
            <h3 className={`font-semibold text-white truncate ${isEliminated ? 'line-through decoration-red-500' : ''}`}>
              {title}
            </h3>
            {subtitle && <span className="text-xs text-slate-400 font-normal">({subtitle})</span>}
            {badges}
          </div>
          
          {/* Stats Row */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
            {stats.map((stat, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                {stat.icon}
                <span className="font-medium">{stat.value}</span>
                <span className="text-slate-500">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`ml-2 text-slate-600 group-hover:text-white transition-transform duration-300 ${isExpanded ? 'rotate-90' : ''}`}>
            <ChevronRight className="w-5 h-5" />
        </div>
      </div>

      {/* Progress Bars Section */}
      {progress && progress.length > 0 && (
        <div className={`px-4 pb-3 pt-0 grid gap-3 border-t border-white/5 mt-1 bg-black/20 ${progress.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {progress.map((prog, idx) => {
             const percent = Math.min(100, (prog.current / prog.target) * 100);
             const isCompleted = prog.current >= prog.target;

             return (
               <div key={idx} className="pt-2">
                 <div className="flex justify-between items-end mb-1">
                    <span className="text-[10px] text-slate-400 font-medium">{prog.label}</span>
                    <span className={`text-[10px] font-bold ${isCompleted ? 'text-green-400' : 'text-slate-300'}`}>
                      {formatValue(prog.current, prog.unit)}{prog.unit} / {formatValue(prog.target, prog.unit)}{prog.unit}
                    </span>
                 </div>
                 <div className="h-1.5 bg-slate-700/50 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${prog.colorClass} transition-all duration-500`} 
                      style={{ width: `${percent}%` }}
                    ></div>
                 </div>
               </div>
             );
          })}
        </div>
      )}

      {/* Members Details Section */}
      {members && members.length > 0 && (
        <div className="px-4 pb-3 pt-2 border-t border-white/5 bg-black/10 animate-slide-down">
          <div className="grid grid-cols-12 gap-1 text-[10px] font-bold text-slate-500 uppercase mb-1.5 px-1">
            <div className="col-span-5">Member</div>
            <div className="col-span-2 text-right">Dist</div>
            <div className="col-span-3 text-right">Elev</div>
            <div className="col-span-2 text-right">Days</div>
          </div>
          <div className="space-y-0.5">
            {members.map((m, i) => (
              <div 
                key={i} 
                className={`grid grid-cols-12 gap-1 text-xs px-1 py-1 rounded items-center transition-colors ${onMemberClick ? 'hover:bg-white/10 cursor-pointer' : ''}`}
                onClick={(e) => {
                    if (onMemberClick) {
                        e.stopPropagation();
                        onMemberClick(m.name);
                    }
                }}
              >
                <div className="col-span-5 truncate font-medium text-slate-300">{m.name}</div>
                <div className="col-span-2 text-right text-blue-200 font-mono">{m.distance.toFixed(1)}</div>
                <div className="col-span-3 text-right text-purple-200 font-mono">{m.elevation}</div>
                <div className="col-span-2 text-right text-orange-200 font-mono">{m.days}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default LeaderboardItem;
