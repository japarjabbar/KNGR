
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, UserX, Users, ShieldAlert } from 'lucide-react';
import { ProcessedPeriod, AggregatedMember, TrackingData, Period, ChallengeRules } from '../types';
import { checkIndividualEliminationStatus, isPeriodFinished, checkChallengeStatus } from '../utils/logic';
import { WEEKLY_CHALLENGE } from '../constants';

interface EliminationPageProps {
  periodStats: ProcessedPeriod[];
  individuals: AggregatedMember[];
  allData: TrackingData[];
  periods: Period[];
  rules?: ChallengeRules;
}

const EliminationPage: React.FC<EliminationPageProps> = ({
  periodStats,
  individuals,
  allData,
  periods,
  rules
}) => {
  const navigate = useNavigate();
  const activeRules = rules || WEEKLY_CHALLENGE;

  // 1. Find Eliminated Teams
  const eliminatedTeams: { name: string; period: string; reason: string }[] = [];
  
  periodStats.forEach(period => {
    if (isPeriodFinished(period.end)) {
      period.teams.forEach(team => {
        const status = checkChallengeStatus(team.jarak, team.eg, 'team', 0, activeRules);
        if (!status.passed) {
          eliminatedTeams.push({
            name: team.name,
            period: period.label,
            reason: `Failed targets: ${team.jarak.toFixed(1)}/${activeRules.team.distance}km, ${team.eg}/${activeRules.team.elevation}m`
          });
        }
      });
    }
  });

  // 2. Find Eliminated Individuals
  const eliminatedIndividuals: { name: string; team: string; period: string; reason: string }[] = [];

  individuals.forEach(indiv => {
    const status = checkIndividualEliminationStatus(indiv.name, allData, periods, activeRules);
    if (status.isEliminated) {
      eliminatedIndividuals.push({
        name: indiv.name,
        team: indiv.team,
        period: status.eliminatedPeriod || 'Unknown',
        reason: status.reason || 'Targets not met'
      });
    }
  });

  return (
    <div className="max-w-2xl mx-auto">
       <div className="flex items-center gap-4 mb-6 sticky top-0 bg-slate-950/80 backdrop-blur-md py-4 z-10">
        <button 
          onClick={() => navigate('/')} 
          className="p-2 rounded-full bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <ShieldAlert className="w-6 h-6 text-red-500" /> Elimination Zone
        </h1>
      </div>

      <div className="space-y-8">
        {/* Teams Section */}
        <div>
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2 border-b border-slate-800 pb-2">
            <Users className="w-5 h-5 text-orange-500" /> Eliminated Teams
          </h2>
          {eliminatedTeams.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/50 rounded-xl border border-slate-800 text-slate-500">
              No teams eliminated yet. Keep pushing!
            </div>
          ) : (
            <div className="grid gap-3">
              {eliminatedTeams.map((team, idx) => (
                <div key={idx} className="bg-slate-900/80 border border-red-900/50 rounded-xl p-4 flex justify-between items-center shadow-lg shadow-red-900/5">
                  <div>
                    <h3 className="font-bold text-white text-lg">{team.name}</h3>
                    <p className="text-xs text-red-300 mt-1 flex items-center gap-1">
                       <AlertTriangle className="w-3 h-3" /> {team.reason}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs font-bold rounded border border-red-500/20">
                      {team.period}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Individuals Section */}
        <div>
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2 border-b border-slate-800 pb-2">
            <UserX className="w-5 h-5 text-red-500" /> Eliminated Individuals
          </h2>
          {eliminatedIndividuals.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/50 rounded-xl border border-slate-800 text-slate-500">
              No individuals eliminated yet. Great job!
            </div>
          ) : (
            <div className="grid gap-3">
              {eliminatedIndividuals.map((indiv, idx) => (
                <div key={idx} className="bg-slate-900/80 border border-red-900/50 rounded-xl p-4 relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1 h-full bg-red-600"></div>
                  <div className="pl-3 flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-white">{indiv.name}</h3>
                      <p className="text-xs text-slate-400">{indiv.team}</p>
                      <p className="text-xs text-red-300 mt-2 flex items-center gap-1">
                         <AlertTriangle className="w-3 h-3" /> {indiv.reason}
                      </p>
                    </div>
                    <div className="text-right">
                       <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs font-bold rounded border border-red-500/20 block mb-1">
                        {indiv.period}
                       </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EliminationPage;
