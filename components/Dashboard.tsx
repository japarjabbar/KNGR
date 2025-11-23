import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, Plus, ChevronRight, Calendar, BookOpen, Users, User, ShieldAlert, Lock, Infinity, Trophy } from 'lucide-react';
import { 
  TrackingData, 
  Period, 
  InformationData, 
  TeamsMap,
  AggregatedTeam,
  AggregatedMember,
  ProcessedPeriod,
  Sponsor,
  ChallengeRules
} from '../types';
import LeaderboardItem, { ProgressData, MemberStats } from './LeaderboardItem';
import MemberDetailModal from './MemberDetailModal';
import { Activity, Mountain } from 'lucide-react';
import { checkIndividualEliminationStatus } from '../utils/logic';
import { WEEKLY_CHALLENGE } from '../constants';

interface DashboardProps {
  allData: TrackingData[];
  periods: Period[];
  info: InformationData;
  teams: TeamsMap;
  isLoading: boolean;
  onRefresh: () => void;
  processedData: {
    sortedTeams: AggregatedTeam[];
    sortedIndividuals: AggregatedMember[];
    consistency: AggregatedMember[];
  };
  periodStats: ProcessedPeriod[];
  sponsors?: Sponsor[];
  rules?: ChallengeRules;
}

const Dashboard: React.FC<DashboardProps> = ({ 
  allData, 
  periods, 
  info, 
  teams,
  isLoading, 
  onRefresh,
  processedData,
  periodStats,
  sponsors,
  rules
}) => {
  const navigate = useNavigate();
  const [filterTeam, setFilterTeam] = useState('');
  const [filterName, setFilterName] = useState('');
  const [selectedMember, setSelectedMember] = useState<AggregatedMember | null>(null);
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);
  
  // New state for All Time Card toggle
  const [allTimeType, setAllTimeType] = useState<'team' | 'individual'>('team');

  const activeRules = rules || WEEKLY_CHALLENGE;

  // Calculate specialized leaderboards
  const topDistance = useMemo(() => {
    return [...processedData.sortedIndividuals]
      .sort((a, b) => b.jarak - a.jarak)
      .slice(0, 3);
  }, [processedData.sortedIndividuals]);

  const topElevation = useMemo(() => {
    return [...processedData.sortedIndividuals]
      .sort((a, b) => b.eg - a.eg)
      .slice(0, 3);
  }, [processedData.sortedIndividuals]);

  // Filtering Logic
  const filteredStats = useMemo(() => {
    if (!filterTeam) return null;
    
    // If only team selected
    if (!filterName) {
      const teamStats = processedData.sortedTeams.find(t => t.name === filterTeam);
      const members = processedData.sortedIndividuals
        .filter(m => m.team === filterTeam)
        .sort((a, b) => b.score - a.score); // Sort by score
        
      return { type: 'team', stats: teamStats, members };
    }

    // If individual selected
    const memberStats = processedData.sortedIndividuals.find(m => m.name === filterName);
    return { type: 'individual', stats: memberStats };

  }, [filterTeam, filterName, processedData]);

  // All Time Calculations
  const allTimeCalculations = useMemo(() => {
    const activePeriodCount = Math.max(1, periods.filter(p => new Date(p.start) <= new Date()).length);
    
    // Calculate Max Possible Active Days (20/11/2025 - Today, excluding Mondays)
    const start = new Date('2025-11-20');
    start.setHours(0,0,0,0);
    
    const end = new Date();
    end.setHours(23,59,59,999);
    
    const eventEnd = new Date('2025-12-20');
    eventEnd.setHours(23,59,59,999);

    // Clamp end date to event end
    const actualEnd = end > eventEnd ? eventEnd : end;

    let maxActiveDays = 0;
    let curr = new Date(start);
    while (curr <= actualEnd) {
      if (curr.getDay() !== 1) { // 1 is Monday
        maxActiveDays++;
      }
      curr.setDate(curr.getDate() + 1);
    }
    
    // Ensure we have at least 1 day to avoid division by zero if script runs before start date
    maxActiveDays = Math.max(1, maxActiveDays);

    // Accumulate targets based on how many periods have started
    const teamDistTarget = activeRules.team.distance * activePeriodCount;
    const teamElevTarget = activeRules.team.elevation * activePeriodCount;
    const indivDistTarget = activeRules.individual.distance * activePeriodCount;
    const indivElevTarget = activeRules.individual.elevation * activePeriodCount;

    return {
      maxActiveDays,
      teamDistTarget,
      teamElevTarget,
      indivDistTarget,
      indivElevTarget
    };
  }, [periods, activeRules]);

  const formatMarkdown = (text: string | undefined) => {
    if (!text || typeof text !== 'string') return '';
    let html = text;

    html = html.replace(/^### (.*$)/gim, '<h3 class="text-md font-bold text-blue-200 mt-2 mb-1">$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2 class="text-lg font-bold text-blue-100 mt-3 mb-1">$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1 class="text-xl font-bold text-white mt-4 mb-2">$1</h1>');
    html = html.replace(/^\s*-\s+(.*$)/gim, '<li class="ml-5 list-disc marker:text-blue-500">$1</li>');
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-bold">$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em class="text-slate-300">$1</em>');
    html = html.replace(/\n/g, '<br/>');

    return html;
  };

  const renderEliminationBadge = (isEliminated: boolean) => {
    if (!isEliminated) return null;
    return (
      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-red-600 text-white tracking-wide">
        ELIMINATED
      </span>
    );
  };

  const getMemberSubmissions = (memberName: string) => {
    return allData.filter(d => d.nama === memberName);
  };

  const handleMemberClick = (name: string) => {
    const member = processedData.sortedIndividuals.find(m => m.name === name);
    if (member) setSelectedMember(member);
  };

  const renderAllTimeCard = () => {
    const isTeam = allTimeType === 'team';
    const topEntry = isTeam ? processedData.sortedTeams[0] : processedData.sortedIndividuals[0];

    // Determine Progress Data based on type
    let progressData: ProgressData[] = [];
    
    if (topEntry) {
        if (isTeam) {
            progressData = [
                { current: topEntry.jarak, target: allTimeCalculations.teamDistTarget, label: 'Dist', unit: 'km', colorClass: 'bg-blue-500' },
                { current: topEntry.eg, target: allTimeCalculations.teamElevTarget, label: 'Elev', unit: 'm', colorClass: 'bg-purple-500' }
            ];
        } else {
            // Cast to Member to access activityCount
            const memberEntry = topEntry as AggregatedMember;
            progressData = [
                { current: memberEntry.jarak, target: allTimeCalculations.indivDistTarget, label: 'Dist', unit: 'km', colorClass: 'bg-blue-500' },
                { current: memberEntry.eg, target: allTimeCalculations.indivElevTarget, label: 'Elev', unit: 'm', colorClass: 'bg-purple-500' },
                // Important: Using maxActiveDays (accumulated days until today) as target for days
                { current: memberEntry.activityCount, target: allTimeCalculations.maxActiveDays, label: 'Days', unit: 'd', colorClass: 'bg-orange-500' }
            ];
        }
    }

    return (
      <div className="col-span-1 sm:col-span-2 bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-xl p-5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-2 opacity-5">
             <Trophy className="w-24 h-24 text-white" />
          </div>
          
          {/* Header & Toggles */}
          <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-3 relative z-10">
             <div className="flex items-center gap-2">
                <Infinity className="w-5 h-5 text-yellow-400" />
                <div>
                    <h3 className="font-bold text-white leading-none">All Time Achievement</h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">Accumulated Targets</p>
                </div>
             </div>
             <div className="flex bg-slate-950/50 p-1 rounded-lg border border-white/5">
                <button 
                   onClick={() => setAllTimeType('team')}
                   className={`px-3 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1 ${allTimeType === 'team' ? 'bg-slate-700 text-white shadow' : 'text-slate-500 hover:text-slate-300'}`}
                >
                   <Users className="w-3 h-3"/> Teams
                </button>
                <button 
                   onClick={() => setAllTimeType('individual')}
                   className={`px-3 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1 ${allTimeType === 'individual' ? 'bg-slate-700 text-white shadow' : 'text-slate-500 hover:text-slate-300'}`}
                >
                   <User className="w-3 h-3"/> Indiv
                </button>
             </div>
          </div>

          {/* Content */}
          <div className="relative z-10">
             {topEntry ? (
                <div>
                   <div className="mb-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Leading {isTeam ? 'Team' : 'Individual'}
                   </div>
                   <LeaderboardItem
                      rank={1}
                      title={topEntry.name}
                      subtitle={isTeam ? '' : (topEntry as AggregatedMember).team}
                      progress={progressData}
                      stats={[
                        { icon: <Activity className="w-3 h-3" />, value: topEntry.jarak.toFixed(2), label: 'km' },
                        { icon: <Mountain className="w-3 h-3" />, value: topEntry.eg.toLocaleString(), label: 'm' },
                      ]}
                      onClick={() => isTeam ? setExpandedTeam(topEntry.name === expandedTeam ? null : topEntry.name) : handleMemberClick(topEntry.name)}
                   />
                   
                   <button 
                      onClick={() => navigate(isTeam ? '/teams' : '/individuals')}
                      className="w-full py-2 mt-2 text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition flex items-center justify-center gap-1"
                   >
                      View Full {isTeam ? 'Teams' : 'Individual'} Ranking <ChevronRight className="w-3 h-3" />
                   </button>
                </div>
             ) : (
                <div className="text-center py-8 text-slate-500 bg-slate-950/30 rounded-lg">
                   No data available yet
                </div>
             )}
          </div>
      </div>
    );
  };

  const renderSearchContent = () => {
    if (!filteredStats) return null;

    if (filteredStats.type === 'team' && filteredStats.stats) {
      const { stats, members } = filteredStats as any;
      
      // Progress for the searched team
      const teamProgress: ProgressData[] = [
         { current: stats.jarak, target: activeRules.team.distance, label: 'Dist', unit: 'km', colorClass: 'bg-blue-500' },
         { current: stats.eg, target: activeRules.team.elevation, label: 'Elev', unit: 'm', colorClass: 'bg-purple-500' }
      ];

      // Sort members: Data available (by score) first, then No Data
      const teamMembers = teams[stats.name] || [];
      const sortedMemberNames = [...teamMembers].sort((a, b) => {
          const memberA = members.find((m: any) => m.name === a);
          const memberB = members.find((m: any) => m.name === b);
          const scoreA = memberA ? memberA.score : -1;
          const scoreB = memberB ? memberB.score : -1;
          return scoreB - scoreA;
      });

      return (
        <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700 backdrop-blur-sm mb-8 animate-fade-in">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                🏆 {stats.name}
              </h2>
              <div className="flex gap-4 text-sm text-slate-300 mt-1">
                <span className="font-bold">🏃 {stats.jarak.toFixed(2)} km</span>
                <span className="font-bold">⛰️ {stats.eg.toLocaleString()} m</span>
              </div>
              {/* Team Progress in Search View */}
              <div className="flex gap-3 mt-3">
                 {teamProgress.map((p, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                       <span className="text-slate-400">{p.label}:</span>
                       <div className="w-20 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${p.colorClass}`} style={{width: `${Math.min(100, p.current/p.target*100)}%`}}></div>
                       </div>
                    </div>
                 ))}
              </div>
            </div>
            <button 
              onClick={() => { setFilterTeam(''); setFilterName(''); }}
              className="px-3 py-1 bg-red-500/20 text-red-400 rounded-md text-xs font-bold hover:bg-red-500/30 transition"
            >
              CLOSE
            </button>
          </div>
          
          <div className="border-t border-slate-700 pt-4">
            <h3 className="text-sm font-semibold text-slate-400 mb-3 uppercase tracking-wider">Team Members</h3>
            {sortedMemberNames.map((memberName: string, idx: number) => {
               const memberData = members.find((m: any) => m.name === memberName);
               const elimination = checkIndividualEliminationStatus(memberName, allData, periods, activeRules);
               
               if (!memberData) {
                 return (
                   <div key={idx} className="flex items-center p-3 bg-slate-800/30 rounded-lg mb-2 border-l-4 border-slate-600 opacity-60">
                      <span className="w-6 text-center text-slate-500 text-sm">-</span>
                      <div>
                        <div className="text-sm font-medium text-slate-300">{memberName} <span className="ml-2 text-[10px] bg-slate-700 px-1.5 rounded text-slate-400">NO DATA</span></div>
                      </div>
                   </div>
                 );
               }

               const progressData: ProgressData[] = [
                 { current: memberData.jarak, target: activeRules.individual.distance, label: 'Dist', unit: 'km', colorClass: 'bg-blue-500' },
                 { current: memberData.eg, target: activeRules.individual.elevation, label: 'Elev', unit: 'm', colorClass: 'bg-purple-500' },
                 { current: memberData.activityCount, target: activeRules.individual.minSubmissions, label: 'Days', unit: 'd', colorClass: 'bg-orange-500' }
               ];

               return (
                  <LeaderboardItem
                    key={idx}
                    rank={idx + 1}
                    title={memberData.name}
                    isEliminated={elimination.isEliminated}
                    badges={renderEliminationBadge(elimination.isEliminated)}
                    progress={progressData}
                    stats={[
                      { icon: <Activity className="w-3 h-3" />, value: `${memberData.activityCount}d`, label: '' },
                      { icon: <Activity className="w-3 h-3" />, value: `${memberData.jarak.toFixed(2)}`, label: 'km' },
                      { icon: <Mountain className="w-3 h-3" />, value: `${memberData.eg.toLocaleString()}`, label: 'm' },
                    ]}
                    onClick={() => setSelectedMember(memberData)}
                  />
               );
            })}
          </div>
        </div>
      );
    }

    if (filteredStats.type === 'individual' && filteredStats.stats) {
       const stats = filteredStats.stats as any;
       if(!selectedMember && stats) {
           const elimination = checkIndividualEliminationStatus(stats.name, allData, periods, activeRules);
           const progressData: ProgressData[] = [
             { current: stats.jarak, target: activeRules.individual.distance, label: 'Distance', unit: 'km', colorClass: 'bg-blue-500' },
             { current: stats.eg, target: activeRules.individual.elevation, label: 'Elevation', unit: 'm', colorClass: 'bg-purple-500' },
             { current: stats.activityCount, target: activeRules.individual.minSubmissions, label: 'Active Days', unit: 'd', colorClass: 'bg-orange-500' }
           ];

           return (
            <div className="mb-8">
                 <div className="flex justify-end mb-2">
                    <button 
                      onClick={() => { setFilterName(''); }}
                      className="px-3 py-1 bg-red-500/20 text-red-400 rounded-md text-xs font-bold hover:bg-red-500/30 transition"
                    >
                      CLEAR SEARCH
                    </button>
                 </div>
                 <LeaderboardItem
                    rank={stats.rank}
                    title={stats.name}
                    subtitle={stats.team}
                    isEliminated={elimination.isEliminated}
                    badges={renderEliminationBadge(elimination.isEliminated)}
                    progress={progressData}
                    stats={[
                      { icon: <Activity className="w-3 h-3" />, value: `${stats.activityCount} days`, label: '' },
                      { icon: <Activity className="w-3 h-3" />, value: `${stats.jarak.toFixed(2)}`, label: 'km' },
                      { icon: <Mountain className="w-3 h-3" />, value: `${stats.eg.toLocaleString()}`, label: 'm' },
                    ]}
                    onClick={() => setSelectedMember(stats)}
                  />
            </div>
           );
       }
    }

    return null;
  };

  return (
    <div className="pb-12">
      {/* Modal */}
      {selectedMember && (
        <MemberDetailModal 
          member={selectedMember}
          submissions={getMemberSubmissions(selectedMember.name)}
          onClose={() => setSelectedMember(null)}
        />
      )}

      {/* Admin Login Button */}
      <div className="flex justify-end mb-4">
         <button 
           onClick={() => navigate('/login')} 
           className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/50 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg text-xs font-medium transition-colors border border-transparent hover:border-slate-700"
         >
           <Lock className="w-3 h-3" />
           <span>Admin Login</span>
         </button>
      </div>

      {/* Header Image */}
      <div className="mb-6 rounded-2xl overflow-hidden shadow-2xl border border-white/10 bg-slate-800 relative w-full">
        <img 
          src={info?.header_image || "https://i.imgur.com/EMZm2JF.jpeg"} 
          alt="Header" 
          className="w-full h-auto block"
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
        />
      </div>

      {/* Title */}
      <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight text-center mb-8 drop-shadow-lg">
         {info?.judul || "Team Tracker"}
      </h1>
      
      {/* Info Card */}
      {info && (
        <div className="bg-blue-900/20 border border-blue-500/30 rounded-xl p-4 mb-6 backdrop-blur-sm">
          <h3 className="text-blue-100 font-semibold text-sm uppercase tracking-wider mb-2">{info.judul}</h3>
          <div 
            className="text-blue-200/80 text-xs leading-relaxed space-y-2"
            dangerouslySetInnerHTML={{ __html: formatMarkdown(info.isi) }}
          />
          <div className="mt-3 pt-3 border-t border-blue-500/20 text-xs text-blue-300">
             <p><strong>{info.periode_label}:</strong> <span dangerouslySetInnerHTML={{__html: info.periode_detail}} /></p>
          </div>
        </div>
      )}

      {/* Sponsors Section */}
      {sponsors && sponsors.length > 0 && (
        <div className="mb-6">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 text-center">Supported By</h2>
          <div className="flex flex-wrap justify-center items-center gap-6 bg-white/5 rounded-xl p-6 border border-white/5">
            {sponsors.map((sponsor, idx) => (
              <a key={idx} href={sponsor.website || '#'} target="_blank" rel="noreferrer" className="opacity-80 hover:opacity-100 transition-opacity">
                <img src={sponsor.logoUrl} alt={sponsor.name} className="h-12 w-auto object-contain max-w-[120px]" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Main Menu Grid */}
      <div className="grid grid-cols-6 gap-2 mb-6">
        <button 
          onClick={() => navigate('/input')}
          className="col-span-6 flex items-center justify-center gap-2 p-4 bg-gradient-to-r from-accent-600 to-accent-500 hover:from-accent-500 hover:to-accent-400 text-white font-bold rounded-xl shadow-lg shadow-accent-900/20 transition-all active:scale-[0.98]"
        >
          <Plus className="w-5 h-5" /> SUBMIT ACTIVITY
        </button>

        <button 
          onClick={() => navigate('/rules')} 
          className="col-span-2 flex flex-col items-center justify-center p-3 bg-slate-800/40 border border-white/10 rounded-xl text-white hover:bg-slate-800 transition-all gap-1"
        >
          <BookOpen className="w-5 h-5 text-blue-400" />
          <span className="text-[10px] sm:text-xs font-medium uppercase tracking-wide">Rules</span>
        </button>

        <button 
          onClick={() => navigate('/teams')} 
          className="col-span-2 flex flex-col items-center justify-center p-3 bg-slate-800/40 border border-white/10 rounded-xl text-white hover:bg-slate-800 transition-all gap-1"
        >
          <Users className="w-5 h-5 text-green-400" />
          <span className="text-[10px] sm:text-xs font-medium uppercase tracking-wide">Teams</span>
        </button>

        <button 
          onClick={() => navigate('/individuals')} 
          className="col-span-2 flex flex-col items-center justify-center p-3 bg-slate-800/40 border border-white/10 rounded-xl text-white hover:bg-slate-800 transition-all gap-1"
        >
          <User className="w-5 h-5 text-purple-400" />
          <span className="text-[10px] sm:text-xs font-medium uppercase tracking-wide">Indiv</span>
        </button>

        <button 
          onClick={() => navigate('/elimination')} 
          className="col-span-3 flex flex-col items-center justify-center p-3 bg-slate-800/40 border border-white/10 rounded-xl text-white hover:bg-slate-800 transition-all gap-1"
        >
          <ShieldAlert className="w-5 h-5 text-red-400" />
          <span className="text-[10px] sm:text-xs font-medium uppercase tracking-wide">Eliminated</span>
        </button>

        <button 
          onClick={onRefresh} 
          disabled={isLoading}
          className="col-span-3 flex flex-col items-center justify-center p-3 bg-slate-800/40 border border-white/10 rounded-xl text-white hover:bg-slate-800 disabled:opacity-50 transition-all gap-1"
        >
          <RefreshCw className={`w-5 h-5 text-slate-400 ${isLoading ? 'animate-spin' : ''}`} />
          <span className="text-[10px] sm:text-xs font-medium uppercase tracking-wide">Refresh</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-slate-800/40 rounded-xl p-4 mb-6 border border-white/5">
        <div className="flex gap-3 flex-col sm:flex-row">
          <div className="flex-1">
             <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Find Team</label>
             <div className="relative">
                <select 
                  value={filterTeam}
                  onChange={(e) => { setFilterTeam(e.target.value); setFilterName(''); }}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-3 pr-8 py-2.5 text-sm text-white focus:ring-2 focus:ring-primary-500 outline-none appearance-none"
                >
                  <option value="">-- All Teams --</option>
                  {Object.keys(teams).sort().map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <ChevronRight className="absolute right-3 top-3 w-4 h-4 text-slate-500 rotate-90 pointer-events-none" />
             </div>
          </div>
          <div className="flex-1">
             <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Find Name</label>
             <div className="relative">
                <select 
                  value={filterName}
                  disabled={!filterTeam}
                  onChange={(e) => setFilterName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-3 pr-8 py-2.5 text-sm text-white focus:ring-2 focus:ring-primary-500 outline-none appearance-none disabled:opacity-50"
                >
                  <option value="">{filterTeam ? '-- Select Name --' : '-- Select Team First --'}</option>
                  {filterTeam && teams[filterTeam]?.map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <ChevronRight className="absolute right-3 top-3 w-4 h-4 text-slate-500 rotate-90 pointer-events-none" />
             </div>
          </div>
        </div>
      </div>

      {/* Filter Results Overlay */}
      {renderSearchContent()}

      {/* Consistency Leaderboard (Preview) */}
      <div className="mb-8">
        <h2 className="text-sm font-bold text-white uppercase tracking-widest mb-3 flex items-center gap-2">
          <span className="w-1 h-4 bg-gradient-to-b from-orange-500 to-yellow-500 rounded-full"></span>
          Most Consistent
        </h2>
        <div className="space-y-2">
          {processedData.consistency.slice(0, 3).map((person, idx) => (
            <LeaderboardItem
              key={idx}
              rank={idx + 1}
              title={person.name}
              subtitle={person.team}
              stats={[
                { icon: <Activity className="w-3 h-3" />, value: `${person.activityCount}x`, label: '' },
                { icon: <Activity className="w-3 h-3" />, value: person.jarak.toFixed(2), label: 'km' },
              ]}
              onClick={() => setSelectedMember(person)}
            />
          ))}
          {processedData.consistency.length === 0 && (
            <div className="text-center py-8 text-slate-500 bg-slate-900/30 rounded-lg">No data available</div>
          )}
        </div>
      </div>

      {/* Two Column Leaderboards (Overall) */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {/* Best Team */}
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-widest mb-3 flex items-center gap-2">
            <span className="w-1 h-4 bg-gradient-to-b from-blue-500 to-cyan-500 rounded-full"></span>
            Best Team
          </h2>
          <div className="space-y-2">
            {processedData.sortedTeams.slice(0, 3).map((team, idx) => {
               // Construct member stats for this team
               const teamMembers = teams[team.name] || [];
               const memberStats: MemberStats[] = teamMembers.map(memberName => {
                  const stats = processedData.sortedIndividuals.find(i => i.name === memberName);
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
               
               const isExpanded = expandedTeam === team.name;

               return (
                <LeaderboardItem
                  key={idx}
                  rank={idx + 1}
                  title={team.name}
                  members={isExpanded ? memberStats : undefined}
                  isExpanded={isExpanded}
                  progress={progressData}
                  stats={[
                    { icon: <Activity className="w-3 h-3" />, value: team.jarak.toFixed(2), label: 'km' },
                    { icon: <Mountain className="w-3 h-3" />, value: team.eg.toLocaleString(), label: 'm' },
                  ]}
                  onClick={() => setExpandedTeam(isExpanded ? null : team.name)}
                  onMemberClick={handleMemberClick}
                />
               );
            })}
             {processedData.sortedTeams.length === 0 && (
                <div className="text-center py-8 text-slate-500 bg-slate-900/30 rounded-lg">No data available</div>
              )}
            <button 
              onClick={() => navigate('/teams')}
              className="w-full py-2 mt-2 text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition"
            >
              VIEW ALL TEAMS
            </button>
          </div>
        </div>

        {/* Best Individual */}
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-widest mb-3 flex items-center gap-2">
            <span className="w-1 h-4 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full"></span>
            Best Individual
          </h2>
          <div className="space-y-2">
             {/* Map top 3 individuals based on overall score */}
             {processedData.sortedIndividuals.slice(0, 3).map((person, idx) => {
               const elimination = checkIndividualEliminationStatus(person.name, allData, periods, activeRules);
               const progressData: ProgressData[] = [
                 { current: person.jarak, target: activeRules.individual.distance, label: 'Dist', unit: 'km', colorClass: 'bg-blue-500' },
                 { current: person.eg, target: activeRules.individual.elevation, label: 'Elev', unit: 'm', colorClass: 'bg-purple-500' },
                 { current: person.activityCount, target: activeRules.individual.minSubmissions, label: 'Days', unit: 'd', colorClass: 'bg-orange-500' }
               ];

               return (
                 <LeaderboardItem
                   key={idx}
                   rank={idx + 1}
                   title={person.name}
                   subtitle={person.team}
                   isEliminated={elimination.isEliminated}
                   badges={renderEliminationBadge(elimination.isEliminated)}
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

             {processedData.sortedIndividuals.length === 0 && (
                <div className="text-center py-8 text-slate-500 bg-slate-900/30 rounded-lg">No data available</div>
              )}
            
            <button 
              onClick={() => navigate('/individuals')}
              className="w-full py-2 mt-2 text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition"
            >
              VIEW ALL INDIVIDUALS
            </button>
          </div>
        </div>
      </div>

      {/* Specific Category Leaderboards */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {/* Top Distance */}
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-widest mb-3 flex items-center gap-2">
            <span className="w-1 h-4 bg-blue-500 rounded-full"></span>
            Top Distance
          </h2>
          <div className="space-y-2">
            {topDistance.map((person, idx) => {
               const elimination = checkIndividualEliminationStatus(person.name, allData, periods, activeRules);
               const progressData: ProgressData[] = [
                 { current: person.jarak, target: activeRules.individual.distance, label: 'Dist', unit: 'km', colorClass: 'bg-blue-500' }
               ];
               return (
                 <LeaderboardItem
                   key={idx}
                   rank={idx + 1}
                   title={person.name}
                   subtitle={person.team}
                   isEliminated={elimination.isEliminated}
                   progress={progressData}
                   stats={[
                     { icon: <Activity className="w-3 h-3" />, value: person.jarak.toFixed(2), label: 'km' },
                     { icon: <Activity className="w-3 h-3" />, value: `${person.activityCount}d`, label: '' },
                   ]}
                   onClick={() => setSelectedMember(person)}
                 />
               );
            })}
             {topDistance.length === 0 && (
                <div className="text-center py-8 text-slate-500 bg-slate-900/30 rounded-lg">No data available</div>
              )}
          </div>
        </div>

        {/* Top Elevation */}
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-widest mb-3 flex items-center gap-2">
            <span className="w-1 h-4 bg-purple-500 rounded-full"></span>
            Top Elevation
          </h2>
           <div className="space-y-2">
            {topElevation.map((person, idx) => {
               const elimination = checkIndividualEliminationStatus(person.name, allData, periods, activeRules);
               const progressData: ProgressData[] = [
                 { current: person.eg, target: activeRules.individual.elevation, label: 'Elev', unit: 'm', colorClass: 'bg-purple-500' }
               ];
               return (
                 <LeaderboardItem
                   key={idx}
                   rank={idx + 1}
                   title={person.name}
                   subtitle={person.team}
                   isEliminated={elimination.isEliminated}
                   progress={progressData}
                   stats={[
                     { icon: <Mountain className="w-3 h-3" />, value: person.eg.toLocaleString(), label: 'm' },
                     { icon: <Activity className="w-3 h-3" />, value: `${person.activityCount}d`, label: '' },
                   ]}
                   onClick={() => setSelectedMember(person)}
                 />
               );
            })}
             {topElevation.length === 0 && (
                <div className="text-center py-8 text-slate-500 bg-slate-900/30 rounded-lg">No data available</div>
              )}
          </div>
        </div>
      </div>

      {/* Period Cards */}
      <div>
        <h2 className="text-sm font-bold text-white uppercase tracking-widest mb-4 text-center">
           Period Achievements
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          {/* All Time Summary Card (Enhanced) */}
          {renderAllTimeCard()}

          {periodStats.map((period, idx) => {
             const topTeam = period.teams[0];
             const startDate = new Date(period.start).toLocaleDateString('en-GB', {day: 'numeric', month: 'short'});
             const endDate = new Date(period.end).toLocaleDateString('en-GB', {day: 'numeric', month: 'short'});
             
             return (
               <button 
                key={idx}
                onClick={() => navigate(`/period/${encodeURIComponent(period.label)}`)}
                className="text-left bg-slate-800/40 hover:bg-slate-800/80 border border-slate-700 hover:border-primary-500/50 rounded-xl p-5 transition-all group"
               >
                 <div className="flex justify-between items-start mb-2">
                   <h3 className="font-bold text-white group-hover:text-primary-400 transition-colors">{period.label}</h3>
                   <Calendar className="w-4 h-4 text-slate-500" />
                 </div>
                 <p className="text-xs text-slate-400 mb-4">{startDate} - {endDate}</p>
                 
                 {topTeam ? (
                   <div className="pt-3 border-t border-slate-700/50">
                     <p className="text-xs text-slate-500 mb-1">Leading Team</p>
                     <div className="flex justify-between items-center">
                       <span className="font-semibold text-white text-sm">{topTeam.name}</span>
                       <span className="text-xs font-mono text-emerald-400">{topTeam.jarak.toFixed(0)}km</span>
                     </div>
                   </div>
                 ) : (
                    <div className="pt-3 border-t border-slate-700/50 text-xs text-slate-600">
                      No data yet
                    </div>
                 )}
               </button>
             );
          })}
        </div>
        {periodStats.length === 0 && allData.length === 0 && (
             <div className="text-center py-8 text-slate-500 bg-slate-900/30 rounded-lg mt-4">No periods defined</div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;