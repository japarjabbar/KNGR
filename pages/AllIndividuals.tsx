import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Activity, Mountain, Trophy } from 'lucide-react';
import { AggregatedMember, TrackingData, Period, ChallengeRules } from '../types';
import LeaderboardItem, { ProgressData } from '../components/LeaderboardItem';
import MemberDetailModal from '../components/MemberDetailModal';
import { checkIndividualEliminationStatus } from '../utils/logic';
import { WEEKLY_CHALLENGE } from '../constants';

interface AllIndividualsProps {
  individuals: AggregatedMember[];
  allData: TrackingData[];
  periods: Period[];
  rules?: ChallengeRules;
}

type SortMode = 'overall' | 'distance' | 'elevation';

const AllIndividuals: React.FC<AllIndividualsProps> = ({ individuals, allData, periods, rules }) => {
  const navigate = useNavigate();
  const [selectedMember, setSelectedMember] = useState<AggregatedMember | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>('overall');
  
  const activeRules = rules || WEEKLY_CHALLENGE;

  const getMemberSubmissions = (memberName: string) => {
    return allData.filter(d => d.nama === memberName);
  };

  const sortedIndividuals = useMemo(() => {
    // Create a shallow copy to sort
    const data = [...individuals];
    
    switch (sortMode) {
      case 'distance':
        data.sort((a, b) => b.jarak - a.jarak);
        break;
      case 'elevation':
        data.sort((a, b) => b.eg - a.eg);
        break;
      case 'overall':
      default:
        // Ensure score based sorting (Distance + Elev/100)
        data.sort((a, b) => b.score - a.score);
        break;
    }

    // Re-assign rank based on the current sort view
    return data.map((item, index) => ({
      ...item,
      rank: index + 1
    }));
  }, [individuals, sortMode]);

  return (
    <div className="max-w-2xl mx-auto">
      {selectedMember && (
        <MemberDetailModal 
          member={selectedMember}
          submissions={getMemberSubmissions(selectedMember.name)}
          onClose={() => setSelectedMember(null)}
        />
      )}

      <div className="sticky top-0 bg-slate-950/95 backdrop-blur-md py-4 z-20 border-b border-white/5 mb-4">
        <div className="flex items-center gap-4 mb-4">
          <button 
            onClick={() => navigate('/')} 
            className="p-2 rounded-full bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold text-white">Individual Ranking</h1>
        </div>

        {/* Sort Buttons */}
        <div className="grid grid-cols-3 gap-2 p-1 bg-slate-900 rounded-xl border border-slate-800">
          <button 
            onClick={() => setSortMode('overall')}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all ${
              sortMode === 'overall' 
                ? 'bg-slate-700 text-white shadow-sm' 
                : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Trophy className="w-3 h-3" /> Overall
          </button>
          <button 
            onClick={() => setSortMode('distance')}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all ${
              sortMode === 'distance' 
                ? 'bg-blue-600 text-white shadow-sm' 
                : 'text-slate-500 hover:text-blue-400 hover:bg-slate-800'
            }`}
          >
            <Activity className="w-3 h-3" /> Mileage
          </button>
          <button 
            onClick={() => setSortMode('elevation')}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all ${
              sortMode === 'elevation' 
                ? 'bg-purple-600 text-white shadow-sm' 
                : 'text-slate-500 hover:text-purple-400 hover:bg-slate-800'
            }`}
          >
            <Mountain className="w-3 h-3" /> Elevation
          </button>
        </div>
      </div>

      <div className="space-y-3 pb-8">
        {sortedIndividuals.map((person, idx) => {
          const elimination = checkIndividualEliminationStatus(person.name, allData, periods, activeRules);
          
          const badge = elimination.isEliminated ? (
             <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-red-600 text-white tracking-wide">
                ELIMINATED
              </span>
          ) : null;

          const progressData: ProgressData[] = [
             { current: person.jarak, target: activeRules.individual.distance, label: 'Dist', unit: 'km', colorClass: 'bg-blue-500' },
             { current: person.eg, target: activeRules.individual.elevation, label: 'Elev', unit: 'm', colorClass: 'bg-purple-500' },
             { current: person.activityCount, target: activeRules.individual.minSubmissions, label: 'Days', unit: 'd', colorClass: 'bg-orange-500' }
          ];

          return (
            <LeaderboardItem
              key={`${person.name}-${sortMode}`} // Force re-render on sort change to animate
              rank={person.rank}
              title={person.name}
              subtitle={person.team}
              isEliminated={elimination.isEliminated}
              badges={badge}
              progress={progressData}
              stats={[
                { icon: <Activity className="w-3 h-3" />, value: `${person.activityCount}d`, label: '' },
                { icon: <Activity className="w-3 h-3" />, value: person.jarak.toFixed(2), label: 'km' },
                { icon: <Mountain className="w-3 h-3" />, value: person.eg.toLocaleString(), label: 'm' },
              ]}
              onClick={() => setSelectedMember(person)}
            />
          );
        })}
         {individuals.length === 0 && (
          <div className="text-center py-12 text-slate-500">No individual data available.</div>
        )}
      </div>
    </div>
  );
};

export default AllIndividuals;