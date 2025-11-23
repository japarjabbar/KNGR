import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Activity, Mountain } from 'lucide-react';
import { AggregatedTeam, TeamsMap, AggregatedMember, ChallengeRules, TrackingData } from '../types';
import LeaderboardItem, { MemberStats, ProgressData } from '../components/LeaderboardItem';
import { WEEKLY_CHALLENGE } from '../constants';
import MemberDetailModal from '../components/MemberDetailModal';

interface AllTeamsProps {
  teams: AggregatedTeam[];
  teamsMap: TeamsMap;
  individuals: AggregatedMember[];
  rules?: ChallengeRules;
  allData?: TrackingData[];
}

const AllTeams: React.FC<AllTeamsProps> = ({ teams, teamsMap, individuals, rules, allData }) => {
  const navigate = useNavigate();
  const activeRules = rules || WEEKLY_CHALLENGE;
  const [selectedMember, setSelectedMember] = useState<AggregatedMember | null>(null);

  const handleMemberClick = (name: string) => {
    const member = individuals.find(m => m.name === name);
    if (member) setSelectedMember(member);
  };

  const getMemberSubmissions = (memberName: string) => {
    return allData ? allData.filter(d => d.nama === memberName) : [];
  };

  return (
    <div className="max-w-2xl mx-auto">
      {selectedMember && allData && (
        <MemberDetailModal 
          member={selectedMember}
          submissions={getMemberSubmissions(selectedMember.name)}
          onClose={() => setSelectedMember(null)}
        />
      )}

      <div className="flex items-center gap-4 mb-6 sticky top-0 bg-slate-950/80 backdrop-blur-md py-4 z-10">
        <button 
          onClick={() => navigate('/')} 
          className="p-2 rounded-full bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-white">All Teams Ranking</h1>
      </div>

      <div className="space-y-3">
        {teams.map((team, idx) => {
          // Construct member stats for this team
          const teamMembers = teamsMap[team.name] || [];
          const memberStats: MemberStats[] = teamMembers.map(memberName => {
             const stats = individuals.find(i => i.name === memberName);
             return {
                 name: memberName,
                 distance: stats?.jarak || 0,
                 elevation: stats?.eg || 0,
                 days: stats?.activityCount || 0
             };
          }).sort((a, b) => {
             // Sort by Score: Dist + Elev/100
             const scoreA = a.distance + (a.elevation / 100);
             const scoreB = b.distance + (b.elevation / 100);
             return scoreB - scoreA;
          });

          const progressData: ProgressData[] = [
            { current: team.jarak, target: activeRules.team.distance, label: 'Dist', unit: 'km', colorClass: 'bg-blue-500' },
            { current: team.eg, target: activeRules.team.elevation, label: 'Elev', unit: 'm', colorClass: 'bg-purple-500' }
          ];

          return (
            <LeaderboardItem
              key={idx}
              rank={team.rank}
              title={team.name}
              members={memberStats}
              progress={progressData}
              stats={[
                { icon: <Activity className="w-3 h-3" />, value: team.jarak.toFixed(2), label: 'km' },
                { icon: <Mountain className="w-3 h-3" />, value: team.eg.toLocaleString(), label: 'm' },
              ]}
              onMemberClick={handleMemberClick}
            />
          );
        })}
        {teams.length === 0 && (
          <div className="text-center py-12 text-slate-500">No team data available.</div>
        )}
      </div>
    </div>
  );
};

export default AllTeams;