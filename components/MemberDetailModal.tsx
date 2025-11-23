import React from 'react';
import { X, Calendar, Activity, Mountain, Link as LinkIcon, MapPin } from 'lucide-react';
import { TrackingData } from '../types';

interface MemberDetailModalProps {
  member: {
    name: string;
    team: string;
    jarak: number;
    eg: number;
    activityCount: number;
  };
  submissions: TrackingData[];
  onClose: () => void;
}

const MemberDetailModal: React.FC<MemberDetailModalProps> = ({ member, submissions, onClose }) => {
  // Sort submissions by date descending
  const sortedSubmissions = [...submissions].sort((a, b) => 
    new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime()
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div 
        className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden" 
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex justify-between items-start bg-slate-800/50">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              {member.name}
            </h2>
            <div className="flex items-center gap-2 text-slate-400 mt-1 text-sm">
              <UsersIcon className="w-4 h-4" /> {member.team}
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 bg-slate-800 rounded-full text-slate-400 hover:text-white hover:bg-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4 p-6 bg-slate-800/30 border-b border-slate-800">
          <div className="text-center">
            <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">Distance</div>
            <div className="text-xl font-bold text-white">{member.jarak.toFixed(2)} <span className="text-sm font-normal text-slate-500">km</span></div>
          </div>
          <div className="text-center border-l border-slate-700">
            <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">Elevation</div>
            <div className="text-xl font-bold text-white">{member.eg.toLocaleString()} <span className="text-sm font-normal text-slate-500">m</span></div>
          </div>
          <div className="text-center border-l border-slate-700">
            <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">Active Days</div>
            <div className="text-xl font-bold text-white">{member.activityCount} <span className="text-sm font-normal text-slate-500">days</span></div>
          </div>
        </div>

        {/* History List */}
        <div className="flex-1 overflow-y-auto p-0">
           <div className="sticky top-0 bg-slate-800/90 backdrop-blur text-xs font-bold text-slate-400 uppercase tracking-wider px-6 py-3 border-b border-slate-700 flex justify-between z-10">
              <span>Submission History</span>
              <span>{sortedSubmissions.length} Activities</span>
           </div>
           
           {sortedSubmissions.length === 0 ? (
             <div className="p-8 text-center text-slate-500">No submissions found.</div>
           ) : (
             <div className="divide-y divide-slate-800">
               {sortedSubmissions.map((item, idx) => (
                 <div key={idx} className="p-4 px-6 hover:bg-slate-800/30 transition flex items-center justify-between group">
                    <div className="flex items-center gap-4">
                       <div className="bg-slate-800 p-2 rounded-lg text-center min-w-[60px]">
                          <div className="text-xs text-slate-500 font-bold uppercase">{new Date(item.tanggal).toLocaleDateString('en-US', { month: 'short' })}</div>
                          <div className="text-lg font-bold text-white">{new Date(item.tanggal).getDate()}</div>
                       </div>
                       <div>
                          <div className="flex items-center gap-3 mb-1">
                             <span className="flex items-center gap-1 text-sm font-bold text-blue-100">
                                <Activity className="w-3 h-3 text-blue-400" /> {parseFloat(String(item.jarak)).toFixed(2)} km
                             </span>
                             <span className="flex items-center gap-1 text-sm font-bold text-purple-100">
                                <Mountain className="w-3 h-3 text-purple-400" /> {item.eg} m
                             </span>
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-1">
                             {new Date(item.tanggal).toLocaleDateString('en-US', { weekday: 'long' })}
                          </div>
                       </div>
                    </div>
                    
                    {item.linkstrava && (
                      <a 
                        href={item.linkstrava} 
                        target="_blank" 
                        rel="noreferrer"
                        className="p-2 bg-slate-800 text-accent-500 rounded-lg hover:bg-accent-600 hover:text-white transition group-hover:scale-105"
                        title="View on Strava"
                      >
                        <LinkIcon className="w-4 h-4" />
                      </a>
                    )}
                 </div>
               ))}
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

function UsersIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
}

export default MemberDetailModal;