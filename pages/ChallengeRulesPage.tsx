
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Target, Mountain, Activity, Users, User, Info, CalendarX, AlertTriangle, UserX, Users2, Clock } from 'lucide-react';
import { ChallengeRules } from '../types';

interface ChallengeRulesPageProps {
  rules: ChallengeRules;
}

const ChallengeRulesPage: React.FC<ChallengeRulesPageProps> = ({ rules }) => {
  const navigate = useNavigate();

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-6 sticky top-0 bg-slate-950/80 backdrop-blur-md py-4 z-10">
        <button 
          onClick={() => navigate('/')} 
          className="p-2 rounded-full bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-white">Peraturan Tantangan</h1>
      </div>

      <div className="space-y-6">
        
        {/* Rule 1: Rest Day */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 backdrop-blur-sm">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <CalendarX className="w-5 h-5 text-red-400" /> 1. Hari Istirahat (Rest Day)
          </h2>
          <div className="p-4 bg-slate-900/50 rounded-lg border border-slate-800">
             <p className="text-slate-300 text-sm">
                Hari <strong>Senin</strong> adalah Rest Day wajib. 
                <br/>
                <span className="text-red-400 text-xs mt-2 block font-bold">⛔ Dilarang submit aktivitas pada hari Senin.</span>
             </p>
          </div>
        </div>

        {/* Rule 2: Daily Limit */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 backdrop-blur-sm">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-orange-400" /> 2. Batas Submit Harian
          </h2>
          <div className="p-4 bg-slate-900/50 rounded-lg border border-slate-800">
             <p className="text-slate-300 text-sm">
                Setiap peserta dibatasi maksimal <strong>3 kali submit aktivitas</strong> per hari.
                <br/>
                <span className="text-orange-400 text-xs mt-2 block font-bold">⚠️ Jika melebihi batas, sistem akan menolak submit Anda.</span>
             </p>
          </div>
        </div>

        {/* Rule 3: Individual Target */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 backdrop-blur-sm">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <User className="w-5 h-5 text-accent-500" /> 3. Target Individu
          </h2>
          <div className="grid gap-4">
            <div className="flex items-center gap-4 p-4 bg-slate-900/50 rounded-lg border border-slate-800">
              <div className="p-3 bg-blue-500/20 text-blue-400 rounded-full shrink-0">
                <Activity className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Minimal Mileage</p>
                <p className="text-2xl font-bold text-white">{rules.individual.distance} km <span className="text-sm font-normal text-slate-500">/ periode</span></p>
              </div>
            </div>
            
            <div className="flex items-center gap-4 p-4 bg-slate-900/50 rounded-lg border border-slate-800">
              <div className="p-3 bg-green-500/20 text-green-400 rounded-full shrink-0">
                <Target className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Minimal Aktivitas</p>
                <p className="text-2xl font-bold text-white">{rules.individual.minSubmissions} Hari <span className="text-sm font-normal text-slate-500">/ periode</span></p>
              </div>
            </div>
          </div>
        </div>

        {/* Rule 4: Team Target */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 backdrop-blur-sm">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-500" /> 4. Target Tim
          </h2>
          <div className="grid gap-4">
            <div className="flex items-center gap-4 p-4 bg-slate-900/50 rounded-lg border border-slate-800">
              <div className="p-3 bg-blue-500/20 text-blue-400 rounded-full shrink-0">
                <Activity className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Total Mileage Tim</p>
                <p className="text-2xl font-bold text-white">{rules.team.distance} km</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4 p-4 bg-slate-900/50 rounded-lg border border-slate-800">
              <div className="p-3 bg-purple-500/20 text-purple-400 rounded-full shrink-0">
                <Mountain className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Total Elevasi Tim</p>
                <p className="text-2xl font-bold text-white">{rules.team.elevation} m</p>
              </div>
            </div>
          </div>
        </div>

        {/* Rule 5: Individual Elimination */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 backdrop-blur-sm">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <UserX className="w-5 h-5 text-red-500" /> 5. Eliminasi Individu
          </h2>
          <div className="p-4 bg-red-900/20 border border-red-500/30 rounded-lg flex gap-3 items-start">
             <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
             <p className="text-sm text-red-200 leading-relaxed">
               Individu yang <strong>tidak mencapai target</strong> (25km atau 3 hari aktif) dalam satu periode akan <strong className="underline">dieliminasi</strong>.
               <br/><br/>
               <span className="text-xs bg-red-500/20 px-2 py-1 rounded font-bold border border-red-500/30">Konsekuensi: Tidak dapat submit aktivitas untuk periode berikutnya.</span>
             </p>
          </div>
        </div>

        {/* Rule 6: Team Elimination */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 backdrop-blur-sm">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <Users2 className="w-5 h-5 text-orange-500" /> 6. Eliminasi Tim
          </h2>
          <div className="p-4 bg-orange-900/20 border border-orange-500/30 rounded-lg flex gap-3 items-start">
             <Info className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
             <p className="text-sm text-orange-200 leading-relaxed">
               Tim yang <strong>tidak mencapai target kolektif</strong> (175km & 3500m gain) pada akhir periode akan dinyatakan <strong>Tereliminasi (Gugur)</strong>.
             </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ChallengeRulesPage;
