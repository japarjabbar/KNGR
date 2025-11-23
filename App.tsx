
import React, { useEffect, useState, useMemo } from 'react';
import { HashRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import { SCRIPT_URL, WEEKLY_CHALLENGE } from './constants';
import { TrackingData, APIResponse, TeamsMap, Period, InformationData, Sponsor, ChallengeRules } from './types';
import { processLeaderboardData, calculatePeriodStats } from './utils/logic';
import Dashboard from './components/Dashboard';
import InputForm from './pages/InputForm';
import AllTeams from './pages/AllTeams';
import AllIndividuals from './pages/AllIndividuals';
import PeriodDetails from './pages/PeriodDetails';
import ChallengeRulesPage from './pages/ChallengeRulesPage';
import EliminationPage from './pages/EliminationPage';
import Login from './pages/Login';
import AdminPanel from './pages/AdminPanel';
import Alert from './components/Alert';

function App() {
  const [loading, setLoading] = useState(true);
  // Changed key to 'scriptUrl_v5' to force a reset for users with cached old URLs
  const [scriptUrl, setScriptUrl] = useState(() => localStorage.getItem('scriptUrl_v5') || SCRIPT_URL);
  const [data, setData] = useState<TrackingData[]>([]);
  const [teams, setTeams] = useState<TeamsMap>({});
  const [periods, setPeriods] = useState<Period[]>([]);
  const [info, setInfo] = useState<InformationData | null>(null);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [rules, setRules] = useState<ChallengeRules>(WEEKLY_CHALLENGE);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${scriptUrl}?action=getAllData&timestamp=${Date.now()}`);
      if (!response.ok) throw new Error("Network response was not ok");
      
      const text = await response.text();
      
      // Robust parsing logic
      let cleanText = text.trim();
      cleanText = cleanText.replace(/^\uFEFF/, '');
      
      const firstBrace = cleanText.indexOf('{');
      const lastBrace = cleanText.lastIndexOf('}');
      
      if (firstBrace === -1 || lastBrace === -1) {
        throw new Error('Invalid JSON: No valid JSON object found');
      }
      
      cleanText = cleanText.substring(firstBrace, lastBrace + 1);
      
      let json: APIResponse;
      try {
        json = JSON.parse(cleanText);
      } catch (e) {
        throw new Error('Failed to parse JSON response');
      }
      
      if (json.error) {
        throw new Error(json.error);
      }

      const safeData = Array.isArray(json.data) ? json.data : [];
      setData(safeData);
      setTeams(json.teams || {});
      setPeriods(json.periods || []);
      setInfo(json.information || null);
      
      if (json.sponsors) setSponsors(json.sponsors);
      if (json.challengeRules) setRules(json.challengeRules);

    } catch (err: any) {
      console.error("Fetch error:", err);
      let errorMessage = err.message || "Failed to load data";
      
      // Detect specifically the uninitialized sheet error
      if (errorMessage.includes("getDataRange") || errorMessage.includes("null")) {
        errorMessage = "Spreadsheet not initialized. Please update Code.gs with the latest script (v3) provided in the chat to fix this automatically.";
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [scriptUrl]);

  // Derived State
  const processedData = useMemo(() => processLeaderboardData(data), [data]);
  const periodStats = useMemo(() => calculatePeriodStats(data, periods), [data, periods]);

  return (
    <HashRouter>
      <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-900 via-slate-950 to-slate-950 pb-10 relative">
        
        <div className="max-w-3xl mx-auto px-4 py-6">
          
          {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

          <Routes>
            <Route path="/" element={
              <Dashboard 
                allData={data}
                periods={periods}
                info={info!}
                teams={teams}
                isLoading={loading}
                onRefresh={fetchData}
                processedData={processedData}
                periodStats={periodStats}
                sponsors={sponsors}
                rules={rules}
              />
            } />
            <Route path="/input" element={
              <InputForm 
                teams={teams} 
                refreshData={fetchData} 
                allData={data}
                periods={periods}
                rules={rules}
              />
            } />
            <Route path="/teams" element={
              <AllTeams 
                teams={processedData.sortedTeams}
                teamsMap={teams}
                individuals={processedData.sortedIndividuals} 
                rules={rules}
                allData={data}
              />
            } />
            <Route path="/individuals" element={
              <AllIndividuals 
                individuals={processedData.sortedIndividuals} 
                allData={data}
                periods={periods}
                rules={rules}
              />
            } />
            <Route path="/elimination" element={
              <EliminationPage
                periodStats={periodStats}
                individuals={processedData.sortedIndividuals}
                allData={data}
                periods={periods}
                rules={rules}
              />
            } />
            <Route path="/period/:periodLabel" element={
              <PeriodDetails periodStats={periodStats} rules={rules} />
            } />
            <Route path="/rules" element={
              <ChallengeRulesPage rules={rules} />
            } />
            <Route path="/login" element={<Login />} />
            <Route path="/admin" element={
              <AdminPanel 
                scriptUrl={scriptUrl}
                setScriptUrl={setScriptUrl}
                refreshData={fetchData}
                teams={teams}
                data={data}
                info={info}
                periods={periods}
                sponsors={sponsors}
                rules={rules}
              />
            } />
            {/* Catch all route to prevent accidental login view */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          <footer className="mt-12 text-center text-xs text-slate-600">
            <p>Tracking System v2.5 • React & Tailwind</p>
          </footer>
        </div>
      </div>
    </HashRouter>
  );
}

export default App;
