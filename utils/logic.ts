import { 
  TrackingData, 
  Period, 
  ChallengeStatus, 
  EliminationStatus, 
  AggregatedTeam, 
  AggregatedMember,
  ProcessedPeriod,
  ChallengeRules
} from '../types';
import { WEEKLY_CHALLENGE } from '../constants';

export function isPeriodFinished(periodEndDate: string): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const endDate = new Date(periodEndDate);
  endDate.setHours(23, 59, 59, 999);
  return today > endDate;
}

export function checkChallengeStatus(
  jarak: number, 
  eg: number, 
  type: 'team' | 'individual', 
  submissionCount: number = 0,
  rules: ChallengeRules = WEEKLY_CHALLENGE // Default to constant if not provided
): ChallengeStatus {
  const target = type === 'team' ? rules.team : rules.individual;
  const distanceMet = jarak >= target.distance;
  const elevationMet = eg >= target.elevation;
  
  let passed = distanceMet && elevationMet;
  let submissionsMet = true;
  
  if (type === 'individual' && 'minSubmissions' in target) {
    submissionsMet = submissionCount >= (target as any).minSubmissions;
    passed = passed && submissionsMet;
  }
  
  return {
    passed,
    distanceMet,
    elevationMet,
    submissionsMet,
    distancePercent: Math.min(100, (jarak / target.distance * 100)).toFixed(1),
    elevationPercent: Math.min(100, (eg / target.elevation * 100)).toFixed(1),
    submissionCount
  };
}

export function checkIndividualEliminationStatus(
  nama: string, 
  allData: TrackingData[], 
  periods: Period[],
  rules: ChallengeRules = WEEKLY_CHALLENGE
): EliminationStatus {
  if (!periods || periods.length === 0) return { isEliminated: false };

  for (let period of periods) {
    if (!isPeriodFinished(period.end)) continue;

    const periodData = allData.filter(entry => {
      const entryDate = new Date(entry.tanggal);
      const startDate = new Date(period.start);
      const endDate = new Date(period.end);
      // Adjust to end of day
      endDate.setHours(23, 59, 59, 999);
      return entryDate >= startDate && entryDate <= endDate && entry.nama === nama;
    });

    // For elimination, we still use raw count or unique days? 
    // Usually consistency rules apply. Let's use unique days for fairness if multiple activities per day.
    const uniqueDays = new Set(periodData.map(e => e.tanggal)).size;
    
    let totalJarak = 0;
    let totalEg = 0;

    periodData.forEach(entry => {
      totalJarak += parseFloat(String(entry.jarak)) || 0;
      totalEg += parseInt(String(entry.eg)) || 0;
    });

    const status = checkChallengeStatus(totalJarak, totalEg, 'individual', uniqueDays, rules);
    
    if (!status.passed) {
      return {
        isEliminated: true,
        eliminatedPeriod: period.label,
        reason: !status.submissionsMet 
          ? `Active ${uniqueDays} days (min ${rules.individual.minSubmissions})`
          : `Target not reached`
      };
    }
  }

  return { isEliminated: false };
}

export function processLeaderboardData(allData: TrackingData[]) {
  const teamTotals: Record<string, { jarak: number; eg: number }> = {};
  const individualTotals: Record<string, { team: string; jarak: number; eg: number }> = {};
  const activeDaysMap: Record<string, Set<string>> = {};
  const lastSubmit: Record<string, TrackingData> = {};

  // Event Date Logic: 20/11/2025 - 20/12/2025
  const EVENT_START = new Date('2025-11-20');
  EVENT_START.setHours(0, 0, 0, 0);
  
  const EVENT_END = new Date('2025-12-20');
  EVENT_END.setHours(23, 59, 59, 999);

  allData.forEach(entry => {
    const entryDate = new Date(entry.tanggal);
    // Normalize time for strict comparison if needed, but entry.tanggal is normally YYYY-MM-DD
    // Check Date Range
    if (entryDate < EVENT_START || entryDate > EVENT_END) {
      return; // Skip entries outside the event period
    }

    // Check Monday (Day 1)
    if (entryDate.getDay() === 1) {
      return; // Skip Mondays
    }

    const jarak = parseFloat(String(entry.jarak)) || 0;
    const eg = parseInt(String(entry.eg)) || 0;

    // Team Totals
    if (!teamTotals[entry.team]) {
      teamTotals[entry.team] = { jarak: 0, eg: 0 };
    }
    teamTotals[entry.team].jarak += jarak;
    teamTotals[entry.team].eg += eg;

    // Individual Totals
    if (!individualTotals[entry.nama]) {
      individualTotals[entry.nama] = { team: entry.team, jarak: 0, eg: 0 };
      activeDaysMap[entry.nama] = new Set();
    }
    individualTotals[entry.nama].jarak += jarak;
    individualTotals[entry.nama].eg += eg;
    
    // Add unique day string (YYYY-MM-DD) to Set
    activeDaysMap[entry.nama].add(entry.tanggal);
    
    // Last Submit
    const entryTimestamp = entry.timestamp ? new Date(entry.timestamp).getTime() : new Date(entry.tanggal).getTime();
    const lastTimestamp = lastSubmit[entry.nama]?.timestamp 
      ? new Date(lastSubmit[entry.nama].timestamp!).getTime() 
      : (lastSubmit[entry.nama]?.tanggal ? new Date(lastSubmit[entry.nama].tanggal).getTime() : 0);
    
    if (!lastSubmit[entry.nama] || entryTimestamp > lastTimestamp) {
      lastSubmit[entry.nama] = entry;
    }
  });

  // Helper to calculate score: Distance + (Elevation / 100)
  const getScore = (jarak: number, eg: number) => jarak + (eg / 100);

  const sortedTeams: AggregatedTeam[] = Object.entries(teamTotals)
    .map(([team, stats]) => ({
      rank: 0, // Placeholder
      name: team,
      jarak: stats.jarak,
      eg: stats.eg,
      score: getScore(stats.jarak, stats.eg)
    }))
    .sort((a, b) => b.score - a.score) // Sort by calculated score
    .map((team, index) => ({ ...team, rank: index + 1 }));

  const sortedIndividuals: AggregatedMember[] = Object.entries(individualTotals)
    .map(([nama, stats]) => ({
      rank: 0, // Placeholder
      name: nama,
      team: stats.team,
      jarak: stats.jarak,
      eg: stats.eg,
      score: getScore(stats.jarak, stats.eg),
      activityCount: activeDaysMap[nama] ? activeDaysMap[nama].size : 0,
      lastSubmit: lastSubmit[nama]
    }))
    .sort((a, b) => b.score - a.score) // Sort by calculated score
    .map((indiv, index) => ({ ...indiv, rank: index + 1 }));

  const consistency: AggregatedMember[] = Object.entries(activeDaysMap)
    .map(([nama, daySet]) => {
       const stats = individualTotals[nama];
       return {
          name: nama,
          team: stats.team,
          activityCount: daySet.size,
          jarak: stats.jarak,
          eg: stats.eg,
          score: getScore(stats.jarak, stats.eg),
          lastSubmit: lastSubmit[nama]
       };
    })
    .sort((a, b) => {
      if (b.activityCount !== a.activityCount) return b.activityCount - a.activityCount;
      return b.score - a.score; // Tie breaker using score
    })
    .map((item, index) => ({...item, rank: index + 1}));

  return { sortedTeams, sortedIndividuals, consistency };
}

export function calculatePeriodStats(allData: TrackingData[], periods: Period[]): ProcessedPeriod[] {
  return periods.map(period => {
    const periodData = allData.filter(entry => {
      const entryDate = new Date(entry.tanggal);
      const startDate = new Date(period.start);
      const endDate = new Date(period.end);
      endDate.setHours(23, 59, 59, 999);
      return entryDate >= startDate && entryDate <= endDate;
    });

    const teamTotals: Record<string, { jarak: number; eg: number }> = {};
    
    periodData.forEach(entry => {
      if (!teamTotals[entry.team]) {
        teamTotals[entry.team] = { jarak: 0, eg: 0 };
      }
      teamTotals[entry.team].jarak += parseFloat(String(entry.jarak)) || 0;
      teamTotals[entry.team].eg += parseInt(String(entry.eg)) || 0;
    });

    const sortedTeams = Object.entries(teamTotals)
      .map(([team, stats]) => ({
        rank: 0,
        name: team,
        jarak: stats.jarak,
        eg: stats.eg,
        score: stats.jarak + (stats.eg / 100)
      }))
      .sort((a, b) => b.score - a.score)
      .map((team, index) => ({ ...team, rank: index + 1 }));

    return {
      label: period.label,
      start: period.start,
      end: period.end,
      teams: sortedTeams
    };
  });
}