import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle, AlertTriangle } from 'lucide-react';
import { ProcessedPeriod, ChallengeRules } from '../types';
import { checkChallengeStatus, isPeriodFinished } from '../utils/logic';
import { WEEKLY_CHALLENGE } from '../constants';

interface PeriodDetailsProps {
  periodStats: ProcessedPeriod[];
  rules?: ChallengeRules;
}

const PeriodDetails: React.FC<PeriodDetailsProps> = ({ periodStats, rules }) => {
  const navigate = useNavigate();
  const { periodLabel } = useParams();
  
  const activeRules = rules || WEEKLY_CHALLENGE;
  
  const period = periodStats.find(p => p.label === decodeURIComponent(periodLabel || ''));

  if (!period) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl text-white mb-4">Period Not Found</h2>
        <button onClick={() => navigate('/')} className="text-primary-400">Back Home</button>
      </div>
    );
  }

  const isFinished = isPeriodFinished(period.end);
  const dateRange = `${new Date(period.start).toLocaleDateString('en-GB')} - ${new Date(period.end).toLocaleDateString('en-GB')}`;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-6 sticky top-0 bg-slate-950/80 backdrop-blur-md py-4 z-10">
        <button 
          onClick={() => navigate('/')} 
          className="p-2 rounded-full bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
           <h1 className="text-xl font-bold text-white">{period.label}</h1>
           <p className="text-xs text-slate-400">{dateRange}</p>
        </div>
      </div>

      {isFinished && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-200 p-3 rounded-lg mb-6 text-sm text-center font-medium">
          ⏰ Period Ended - Eliminations Applied
        </div>
      )}

      <div className="space-y-4">
        {period.teams.length === 0 && <div className="text-center text-slate-500 py-8">No data for this period</div>}
        
        {period.teams.map((team, idx) => {
           const status = checkChallengeStatus(team.jarak, team.eg, 'team', 0, activeRules);
           const isEliminated = isFinished && !status.passed;

           let borderColor = 'border-l-slate-500';
           let bgColor = 'bg-slate-800/40';
           
           if (isEliminated) {
             borderColor = 'border-l-red-500';
             bgColor = 'bg-red-900/10 opacity-80';
           } else if (status.passed) {
             borderColor = 'border-l-green-500';
             bgColor = 'bg-green-900/10';
           } else {
             borderColor = 'border-l-amber-500';
             bgColor = 'bg-amber-900/10';
           }

           return (
             <div key={idx} className={`p-4 rounded-lg border border-white/5 border-l-4 ${borderColor} ${bgColor} backdrop-blur-sm`}>
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-400">#{team.rank}</span>
                    <h3 className="font-bold text-white text-lg">{team.name}</h3>
                    {isEliminated && <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold">ELIMINATED</span>}
                    {status.passed && !isEliminated && <span className="px-2 py-0.5 rounded bg-green-600 text-white text-[10px] font-bold">PASSED</span>}
                  </div>
                </div>

                {/* Progress Bars */}
                <div className="space-y-3 mt-4">
                  {/* Distance */}
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Distance ({activeRules.team.distance} km)</span>
                      <span className={status.distanceMet ? "text-green-400" : "text-slate-300"}>
                        {team.jarak.toFixed(2)} km
                      </span>
                    </div>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${status.distanceMet ? 'bg-green-500' : 'bg-blue-500'}`} 
                        style={{ width: `${Math.min(100, (team.jarak / activeRules.team.distance) * 100)}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Elevation */}
                  <div>
                     <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Elevation ({activeRules.team.elevation} m)</span>
                      <span className={status.elevationMet ? "text-green-400" : "text-slate-300"}>
                        {team.eg.toLocaleString()} m
                      </span>
                    </div>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${status.elevationMet ? 'bg-green-500' : 'bg-purple-500'}`} 
                        style={{ width: `${Math.min(100, (team.eg / activeRules.team.elevation) * 100)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                {/* Status Text */}
                {!status.passed && (
                  <div className={`mt-4 p-2 rounded text-xs font-medium flex items-start gap-2 ${isFinished ? 'bg-red-500/20 text-red-200' : 'bg-amber-500/10 text-amber-200'}`}>
                     <AlertTriangle className="w-4 h-4 shrink-0" />
                     {isFinished 
                        ? "Target not reached. Team eliminated." 
                        : "In Progress. Keep pushing to reach the targets!"}
                  </div>
                )}
                {status.passed && (
                   <div className="mt-4 p-2 rounded bg-green-500/20 text-green-200 text-xs font-medium flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" /> Targets Achieved!
                   </div>
                )}

             </div>
           );
        })}
      </div>
    </div>
  );
};

export default PeriodDetails;