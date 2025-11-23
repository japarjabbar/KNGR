
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, Calendar, Activity, Mountain, Link as LinkIcon, Users, User, AlertTriangle, Wand2 } from 'lucide-react';
import { SCRIPT_URL } from '../constants';
import { TeamsMap, TrackingData, Period, ChallengeRules } from '../types';
import { checkIndividualEliminationStatus } from '../utils/logic';
import Alert from '../components/Alert';

interface InputFormProps {
  teams: TeamsMap;
  refreshData: () => void;
  allData: TrackingData[];
  periods: Period[];
  rules: ChallengeRules;
}

const InputForm: React.FC<InputFormProps> = ({ teams, refreshData, allData, periods, rules }) => {
  const navigate = useNavigate();
  const [team, setTeam] = useState('');
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [distance, setDistance] = useState('');
  const [elevation, setElevation] = useState('');
  const [stravaLink, setStravaLink] = useState('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error' | 'info', message: string } | null>(null);
  const [eliminationStatus, setEliminationStatus] = useState<{ isEliminated: boolean, reason?: string }>({ isEliminated: false });

  useEffect(() => {
    // Set default date to today
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    setDate(`${yyyy}-${mm}-${dd}`);
  }, []);

  // Check for elimination status when name changes
  useEffect(() => {
    if (name && allData && periods) {
      const status = checkIndividualEliminationStatus(name, allData, periods, rules);
      setEliminationStatus(status);
      if (status.isEliminated) {
        setAlert({ type: 'error', message: `⛔ You are eliminated (Period: ${status.eliminatedPeriod}). Submissions disabled.` });
      } else {
        // Clear only if it was an elimination error
        if (alert?.message.includes('eliminated')) {
          setAlert(null);
        }
      }
    } else {
      setEliminationStatus({ isEliminated: false });
    }
  }, [name, allData, periods, rules]);

  const handleAutoFill = async () => {
    if (!stravaLink) {
      setAlert({ type: 'error', message: '⚠️ Please paste a Strava link first' });
      return;
    }

    // Basic check for Strava URL (Web or App Link)
    const isWebLink = stravaLink.includes('strava.com/activities/');
    const isAppLink = stravaLink.includes('strava.app.link');

    if (!isWebLink && !isAppLink) {
      setAlert({ type: 'info', message: 'ℹ️ Tip: Use a valid Strava activity URL (web or app link)' });
    }

    setIsAutoFilling(true);
    try {
      const encodedUrl = encodeURIComponent(stravaLink);
      // disableCache helps avoid stale responses
      const response = await fetch(`https://api.allorigins.win/get?url=${encodedUrl}&disableCache=true`);
      const data = await response.json();
      
      if (!data.contents) throw new Error('No content found');
      
      const html = data.contents;
      
      // Regex for Distance (Twitter card is usually reliable on Strava web)
      // <meta name="twitter:data1" content="10.55 km">
      const distMatch = html.match(/<meta\s+name="twitter:data1"\s+content="([0-9,.]+)\s*km"/i);
      
      // Regex for Elevation
      // <meta name="twitter:data2" content="123 m">
      const elevMatch = html.match(/<meta\s+name="twitter:data2"\s+content="([0-9,.]+)\s*m"/i);

      // Regex for Date
      // Priority 1: startDateLocal in JSON props (React apps)
      let dateMatch = html.match(/"startDateLocal":"(\d{4}-\d{2}-\d{2})/);
      
      // Priority 2: Microdata time tag <time itemprop="startDate" datetime="2023-10-25...">
      if (!dateMatch) {
         dateMatch = html.match(/<time\s+[^>]*itemprop="startDate"[^>]*datetime="(\d{4}-\d{2}-\d{2})/i);
      }

      let found = false;

      if (distMatch && distMatch[1]) {
        setDistance(distMatch[1].replace(',', '.')); // Handle comma decimal
        found = true;
      }

      if (elevMatch && elevMatch[1]) {
        // Remove comma thousand separators if any
        setElevation(elevMatch[1].replace(/,/g, ''));
        found = true;
      }

      if (dateMatch && dateMatch[1]) {
        setDate(dateMatch[1]);
        found = true;
      }

      if (found) {
        setAlert({ type: 'success', message: '✨ Activity details auto-filled!' });
      } else {
        setAlert({ type: 'error', message: '❌ Could not extract data. Ensure the activity is public.' });
      }

    } catch (error) {
      console.error(error);
      setAlert({ type: 'error', message: '❌ Auto-fill failed. Please enter details manually.' });
    } finally {
      setIsAutoFilling(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);

    if (eliminationStatus.isEliminated) {
      setAlert({ type: 'error', message: '⛔ You are eliminated and cannot submit new activities.' });
      return;
    }

    // 1. Monday Check (Rest Day)
    const selectedDate = new Date(date);
    if (selectedDate.getDay() === 1) { // 0 = Sunday, 1 = Monday
        setAlert({ type: 'error', message: '🚫 Monday is Rest Day. You cannot submit activity for Mondays.' });
        return;
    }

    // 2. Daily Limit Check (Max 3)
    const submissionsToday = allData.filter(item => {
      if (item.nama !== name) return false;
      
      const itemDate = new Date(item.tanggal);
      const formDate = new Date(date);
      
      // Compare Year, Month, Day
      return itemDate.getFullYear() === formDate.getFullYear() &&
             itemDate.getMonth() === formDate.getMonth() &&
             itemDate.getDate() === formDate.getDate();
    });

    if (submissionsToday.length >= 3) {
      setAlert({ type: 'error', message: '⚠️ Daily limit reached. You can only submit 3 activities per day.' });
      return;
    }

    if (parseFloat(distance) < 2.5) {
      setAlert({ type: 'error', message: '⚠️ Minimum distance is 2.5 km' });
      return;
    }

    setIsSubmitting(true);

    const formData = {
      team,
      nama: name,
      tanggal: date,
      jarak: parseFloat(distance),
      eg: parseInt(elevation),
      linkstrava: stravaLink
    };

    try {
      // Using text/plain to avoid CORS preflight request which GAS does not support
      // redirect: 'follow' to ensure we don't lose the request if GAS redirects
      await fetch(SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(formData)
      });

      setAlert({ type: 'success', message: '✅ Data submitted successfully!' });
      
      // Reset form partially
      setDistance('');
      setElevation('');
      setStravaLink('');
      
      // Trigger refresh in background then navigate back
      refreshData();
      setTimeout(() => {
        navigate('/');
      }, 2000);

    } catch (error) {
      console.error(error);
      setAlert({ type: 'error', message: '❌ Failed to send data. Please try again.' });
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}
      
      <button 
        onClick={() => navigate('/')} 
        className="flex items-center gap-2 text-slate-300 hover:text-white mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Leaderboard
      </button>

      <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-2xl p-6 shadow-2xl">
        <h1 className="text-2xl font-bold text-white mb-2 text-center">Submit Activity</h1>
        <p className="text-slate-400 text-center text-sm mb-8">Record your progress for the team</p>

        {eliminationStatus.isEliminated && (
          <div className="mb-6 bg-red-500/10 border border-red-500/50 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-red-400 text-sm uppercase">ELIMINATED</h3>
              <p className="text-xs text-red-200 mt-1">
                You failed to meet targets in previous period. You cannot submit new activities.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          
          {/* Team Selection */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-300 uppercase tracking-wider">
              <Users className="w-4 h-4" /> Select Team
            </label>
            <select 
              required
              value={team}
              onChange={(e) => { setTeam(e.target.value); setName(''); }}
              className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
            >
              <option value="">-- Select Team --</option>
              {Object.keys(teams).sort().map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {/* Name Selection */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-300 uppercase tracking-wider">
              <User className="w-4 h-4" /> Select Name
            </label>
            <select 
              required
              disabled={!team}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">{team ? '-- Select Name --' : '-- Select Team First --'}</option>
              {team && teams[team]?.map(n => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>

          {/* Strava Link - Moved Up */}
          <div className="space-y-1.5">
            <label className="flex items-center justify-between text-sm font-semibold text-slate-300 uppercase tracking-wider">
              <div className="flex items-center gap-2">
                <LinkIcon className="w-4 h-4" /> Strava Activity URL
              </div>
              {stravaLink && (
                <button 
                  type="button" 
                  onClick={handleAutoFill}
                  disabled={isAutoFilling}
                  className="text-[10px] bg-accent-600 hover:bg-accent-500 text-white px-2 py-1 rounded flex items-center gap-1 disabled:opacity-50 transition-colors"
                >
                   {isAutoFilling ? <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"/> : <Wand2 className="w-3 h-3" />}
                   Auto-fill
                </button>
              )}
            </label>
            <div className="flex gap-2">
              <input 
                type="url" 
                required
                placeholder="https://strava.app.link/..."
                value={stravaLink}
                onChange={(e) => setStravaLink(e.target.value)}
                disabled={eliminationStatus.isEliminated}
                className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all placeholder-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
            <p className="text-[10px] text-slate-500">
              Paste link and click "Auto-fill" to fetch details automatically.
            </p>
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-300 uppercase tracking-wider">
              <Calendar className="w-4 h-4" /> Date
            </label>
            <input 
              type="date" 
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
            />
             {new Date(date).getDay() === 1 && (
               <p className="text-xs text-red-400 mt-1 font-bold flex items-center gap-1">
                 <AlertTriangle className="w-3 h-3" /> Monday is Rest Day!
               </p>
             )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Distance */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-300 uppercase tracking-wider">
                <Activity className="w-4 h-4" /> Distance (km)
              </label>
              <input 
                type="number" 
                step="0.01" 
                min="0"
                required
                placeholder="e.g., 10.5"
                value={distance}
                onChange={(e) => setDistance(e.target.value)}
                disabled={eliminationStatus.isEliminated}
                className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all placeholder-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>

            {/* Elevation */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-300 uppercase tracking-wider">
                <Mountain className="w-4 h-4" /> Elevation (m)
              </label>
              <input 
                type="number" 
                step="1" 
                min="0"
                required
                placeholder="e.g., 250"
                value={elevation}
                onChange={(e) => setElevation(e.target.value)}
                disabled={eliminationStatus.isEliminated}
                className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all placeholder-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isSubmitting || eliminationStatus.isEliminated}
            className="w-full mt-4 bg-gradient-to-r from-accent-600 to-accent-500 hover:from-accent-500 hover:to-accent-400 text-white font-bold py-4 rounded-xl shadow-lg shadow-accent-900/20 transform transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 grayscale disabled:grayscale-0"
          >
            {isSubmitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                Sending...
              </>
            ) : eliminationStatus.isEliminated ? (
              <>
                <AlertTriangle className="w-5 h-5" /> Submission Blocked
              </>
            ) : (
              <>
                <Send className="w-5 h-5" /> Submit Activity
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default InputForm;
