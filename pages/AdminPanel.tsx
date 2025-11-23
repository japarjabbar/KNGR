
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Save, RefreshCw, Plus, Trash2, Edit2, Settings, Users, 
  FileText, Info, Calendar, DollarSign, Link as LinkIcon, LogOut, X, ImageIcon, Layout,
  Bold, Italic, List, Heading1, Heading2, Type, LayoutDashboard,
  ChevronLeft, ChevronRight, Filter, Search, Target, ArrowLeft
} from 'lucide-react';
import Alert from '../components/Alert';
import { 
  TrackingData, TeamsMap, InformationData, Period, 
  Sponsor, ChallengeRules 
} from '../types';

interface AdminPanelProps {
  scriptUrl: string;
  setScriptUrl: (url: string) => void;
  refreshData: () => Promise<void>;
  teams: TeamsMap;
  data: TrackingData[];
  info: InformationData | null;
  periods: Period[];
  sponsors: Sponsor[];
  rules: ChallengeRules;
}

const AdminPanel: React.FC<AdminPanelProps> = ({
  scriptUrl,
  setScriptUrl,
  refreshData,
  teams,
  data,
  info,
  periods,
  sponsors,
  rules
}) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'config' | 'teams' | 'submissions' | 'info' | 'rules' | 'sponsors'>('config');
  const [alert, setAlert] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Check Auth
  useEffect(() => {
    if (!sessionStorage.getItem('isAdmin')) {
      navigate('/login');
    }
  }, [navigate]);

  const handleLogout = () => {
    sessionStorage.removeItem('isAdmin');
    navigate('/');
  };

  const sendToBackend = async (action: string, payload: any, skipRefresh = false) => {
    setIsSaving(true);
    try {
      // Using text/plain to avoid CORS preflight and simple request handling
      await fetch(scriptUrl, {
        method: 'POST',
        mode: 'no-cors', 
        cache: 'no-cache',
        credentials: 'omit',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ action, ...payload })
      });
      
      setAlert({ type: 'success', message: 'Request sent successfully.' });

      if (!skipRefresh) {
        // Small delay to allow GAS to process write before we read
        setTimeout(() => {
          refreshData();
        }, 1500);
      }

    } catch (e) {
      console.error(e);
      setAlert({ type: 'error', message: 'Failed to send request due to network error.' });
    } finally {
      setIsSaving(false);
    }
  };

  // --- Tab Components ---

  const ConfigTab = () => {
    const [url, setUrl] = useState(scriptUrl);
    
    // Sync local state if prop updates (e.g. from App.tsx initialization)
    useEffect(() => {
        setUrl(scriptUrl);
    }, [scriptUrl]);

    return (
      <div className="space-y-6">
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><Settings className="w-5 h-5" /> Data Source Configuration</h3>
          <label className="block text-sm text-slate-400 mb-2">Google Script Web App URL</label>
          <div className="flex gap-2">
            <input 
              type="text" 
              value={url} 
              onChange={(e) => setUrl(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white text-sm font-mono"
            />
            <button 
              onClick={() => { setScriptUrl(url); localStorage.setItem('scriptUrl_v5', url); setAlert({type:'success', message:'URL Saved locally'}); }}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-lg font-bold"
            >
              Save
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-3">
            Ensure your Google Script is deployed as "Web App", executed as "Me", and accessible by "Anyone".
          </p>
        </div>
        
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><RefreshCw className="w-5 h-5" /> Sync Data</h3>
          <p className="text-slate-400 text-sm mb-4">Fetch the latest data, teams, and configuration from the spreadsheet database.</p>
          <button 
            onClick={() => refreshData().then(() => setAlert({type:'success', message:'Data Synced!'}))}
            className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold flex items-center gap-2"
          >
            <RefreshCw className="w-5 h-5" /> Force Sync Now
          </button>
        </div>
      </div>
    );
  };

  const TeamsTab = () => {
    const [inputTeam, setInputTeam] = useState('');
    const [inputMembers, setInputMembers] = useState('');

    const existingTeams = Object.keys(teams || {}).sort();
    const cleanTeamName = inputTeam.trim();
    const isNewTeam = cleanTeamName && !existingTeams.includes(cleanTeamName);

    const handleSave = async () => {
      if (!cleanTeamName) return;
      
      const membersArray = inputMembers.split(',').map(m => m.trim()).filter(m => m);
      
      await sendToBackend('addMembers', { team: cleanTeamName, members: membersArray });

      setInputTeam('');
      setInputMembers('');
    };

    const handleDeleteTeam = (teamName: string) => {
      if(confirm(`Are you sure you want to delete team "${teamName}" and all its members from DataTim?`)) {
        sendToBackend('deleteTeam', { team: teamName });
      }
    };

    const handleDeleteMember = (teamName: string, memberName: string) => {
      if(confirm(`Hapus "${memberName}" dari tim ${teamName}? Ini akan menghapusnya dari sheet DataTim.`)) {
        sendToBackend('deleteMember', { team: teamName, member: memberName });
      }
    };

    return (
      <div className="space-y-6">
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
          <h3 className="text-lg font-bold text-white mb-4">Manage Teams & Members</h3>
          <div className="mb-4 text-xs text-blue-300 bg-blue-900/20 border border-blue-500/30 p-3 rounded">
             <p className="font-semibold mb-1 flex items-center gap-1"><Info className="w-3 h-3"/> Note:</p>
             Adding members here will save them to the <strong>DataTim</strong> sheet (Column A: Team, Column B: Name).
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-slate-400 mb-1">Team Name</label>
              <div className="relative">
                <input 
                  list="team-options"
                  placeholder="Select existing or type new team name..."
                  value={inputTeam}
                  onChange={(e) => setInputTeam(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white placeholder-slate-600"
                />
                <datalist id="team-options">
                  {existingTeams.map(t => <option key={t} value={t} />)}
                </datalist>
              </div>
              {isNewTeam && cleanTeamName && (
                 <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
                   <Plus className="w-3 h-3" /> New team will be created in DataTim sheet
                 </p>
              )}
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-1">Add Members <span className="text-slate-500 text-xs">(Comma separated)</span></label>
              <textarea 
                placeholder="e.g. John Doe, Jane Smith, Runner X"
                value={inputMembers}
                onChange={e => setInputMembers(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white h-24 placeholder-slate-600"
              />
            </div>

            <button 
              onClick={handleSave}
              disabled={!cleanTeamName || isSaving}
              className="w-full py-3 bg-primary-600 hover:bg-primary-500 text-white rounded-lg font-bold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : <><Save className="w-4 h-4" /> Save Team & Members</>}
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {existingTeams.map((teamName) => (
            <div key={teamName} className="bg-slate-800 p-4 rounded-xl border border-slate-700">
               <div className="flex justify-between items-center mb-3">
                 <h4 className="font-bold text-white">{teamName}</h4>
                 <button 
                   onClick={() => handleDeleteTeam(teamName)}
                   className="p-1 text-red-400 hover:bg-red-500/20 rounded transition"
                   title="Delete Team"
                 >
                   <Trash2 className="w-4 h-4" />
                 </button>
               </div>
               <div className="flex flex-wrap gap-2">
                 {teams[teamName]?.map((member, idx) => (
                    <span key={idx} className="text-xs bg-slate-700 text-slate-200 px-2 py-1 rounded flex items-center gap-1">
                      {member}
                      <button onClick={() => handleDeleteMember(teamName, member)} className="hover:text-red-400"><X className="w-3 h-3" /></button>
                    </span>
                 ))}
                 {(!teams[teamName] || teams[teamName].length === 0) && (
                    <span className="text-xs text-slate-500 italic">No members</span>
                 )}
               </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const SubmissionsTab = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [activityDateFilter, setActivityDateFilter] = useState('');
    const [submissionDateFilter, setSubmissionDateFilter] = useState('');
    const [editingItem, setEditingItem] = useState<TrackingData | null>(null);
    
    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 50;

    const filteredData = data.filter(item => {
      const matchesSearch = 
        item.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.team.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesActivityDate = activityDateFilter ? item.tanggal === activityDateFilter : true;
      
      // Timestamp might be ISO string, extract YYYY-MM-DD
      const itemSubmissionDate = item.timestamp ? new Date(item.timestamp).toISOString().split('T')[0] : '';
      const matchesSubmissionDate = submissionDateFilter ? itemSubmissionDate === submissionDateFilter : true;

      return matchesSearch && matchesActivityDate && matchesSubmissionDate;
    });

    // Sort by timestamp descending (latest first)
    filteredData.sort((a, b) => {
      const tA = new Date(a.timestamp || a.tanggal).getTime();
      const tB = new Date(b.timestamp || b.tanggal).getTime();
      return tB - tA;
    });

    const totalPages = Math.ceil(filteredData.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const visibleData = filteredData.slice(startIndex, startIndex + itemsPerPage);

    const handleDeleteSubmission = (id: string, rowIndex: number) => {
       if(confirm('Are you sure you want to delete this submission?')) {
          sendToBackend('deleteSubmission', { id, rowIndex }); 
       }
    };

    const handleSaveEdit = async (e: React.FormEvent) => {
      e.preventDefault();
      if(!editingItem) return;
      
      await sendToBackend('updateSubmission', {
          id: editingItem.id,
          data: editingItem
      });
      setEditingItem(null);
    };

    // Helper to safely format date for input (YYYY-MM-DD)
    const formatDateForInput = (dateStr: string) => {
        if (!dateStr) return '';
        
        // Return YYYY-MM-DD if already in that format
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
        
        // Handle DD/MM/YYYY (common in some regions)
        if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}$/.test(dateStr)) {
             const parts = dateStr.split(/[\/\-]/);
             // Assume DD/MM/YYYY -> Convert to YYYY-MM-DD
             return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
        
        // Handle ISO strings or other formats
        try {
            const d = new Date(dateStr);
            if (!isNaN(d.getTime())) {
                return d.toISOString().split('T')[0];
            }
        } catch (e) { console.error('Date parse error', e); }
        return '';
    };

    // Helper to safely format date for display (DD MMM YYYY)
    const formatDateDisplay = (dateStr: string) => {
        if (!dateStr) return '-';
        
        // Check if it looks like DD/MM/YYYY already
        if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}$/.test(dateStr)) {
            const parts = dateStr.split(/[\/\-]/);
            const d = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
            if (!isNaN(d.getTime())) {
                return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
            }
            return dateStr;
        }

        try {
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return dateStr;
            return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        } catch (e) { return dateStr; }
    };

    return (
      <div className="space-y-4">
         <div className="flex gap-4 mb-4 flex-wrap">
           <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              <input 
                type="text" 
                placeholder="Search Name or Team..." 
                value={searchTerm}
                onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-white"
              />
           </div>
           <div className="flex gap-2">
             <div className="flex flex-col">
               <label className="text-[10px] text-slate-400 font-semibold uppercase">Activity Date</label>
               <input 
                  type="date" 
                  value={activityDateFilter}
                  onChange={e => { setActivityDateFilter(e.target.value); setCurrentPage(1); }}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white"
               />
             </div>
             <div className="flex flex-col">
               <label className="text-[10px] text-slate-400 font-semibold uppercase">Submission Date</label>
                <input 
                  type="date" 
                  value={submissionDateFilter}
                  onChange={e => { setSubmissionDateFilter(e.target.value); setCurrentPage(1); }}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white"
               />
             </div>
           </div>
         </div>

         <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-900 text-slate-400 uppercase font-semibold text-xs">
                  <tr>
                    <th className="px-4 py-3">Activity Date</th>
                    <th className="px-4 py-3">Submit Time</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Team</th>
                    <th className="px-4 py-3 text-right">Dist</th>
                    <th className="px-4 py-3 text-right">Elev</th>
                    <th className="px-4 py-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700">
                  {visibleData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-700/50 transition">
                      <td className="px-4 py-3 text-slate-300 whitespace-nowrap">{formatDateDisplay(row.tanggal)}</td>
                      <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">
                        {row.timestamp ? new Date(row.timestamp).toLocaleString() : '-'}
                      </td>
                      <td className="px-4 py-3 font-medium text-white">{row.nama}</td>
                      <td className="px-4 py-3 text-slate-400">{row.team}</td>
                      <td className="px-4 py-3 text-right font-mono text-blue-300">{parseFloat(String(row.jarak)).toFixed(2)}</td>
                      <td className="px-4 py-3 text-right font-mono text-purple-300">{row.eg}</td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button 
                            onClick={() => setEditingItem({
                                ...row, 
                                tanggal: formatDateForInput(row.tanggal)
                            })}
                            className="text-blue-400 hover:bg-blue-500/20 p-1.5 rounded transition"
                            title="Edit Entry"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDeleteSubmission(row.id || '', idx)}
                            className="text-red-400 hover:bg-red-500/20 p-1.5 rounded transition"
                            title="Delete Entry"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {visibleData.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500">No matching records found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            
            {/* Pagination Controls */}
            {filteredData.length > 0 && (
              <div className="flex justify-between items-center px-4 py-3 bg-slate-900/50 border-t border-slate-700">
                 <div className="text-xs text-slate-400">
                    Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, filteredData.length)} of {filteredData.length} entries
                 </div>
                 <div className="flex gap-1">
                    <button 
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300"
                    >
                       <ChevronLeft className="w-5 h-5" />
                    </button>
                    <span className="px-3 py-1 text-sm text-white font-medium flex items-center bg-slate-800 rounded">
                       Page {currentPage} of {totalPages}
                    </span>
                    <button 
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300"
                    >
                       <ChevronRight className="w-5 h-5" />
                    </button>
                 </div>
              </div>
            )}
         </div>

         {/* Edit Modal */}
         {editingItem && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                <div className="bg-slate-900 border border-slate-700 rounded-xl w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xl font-bold text-white">Edit Submission</h3>
                        <button onClick={() => setEditingItem(null)} className="text-slate-400 hover:text-white"><X className="w-5 h-5"/></button>
                    </div>
                    <form onSubmit={handleSaveEdit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                             <div>
                                <label className="block text-xs text-slate-500 mb-1">Date</label>
                                <input 
                                    type="date" 
                                    required
                                    value={editingItem.tanggal}
                                    onChange={e => setEditingItem({...editingItem, tanggal: e.target.value})}
                                    className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white text-sm"
                                />
                             </div>
                             <div>
                                <label className="block text-xs text-slate-500 mb-1">Team</label>
                                <select 
                                    value={editingItem.team}
                                    onChange={e => setEditingItem({...editingItem, team: e.target.value})}
                                    className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white text-sm"
                                >
                                    {Object.keys(teams).map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                             </div>
                        </div>
                        
                        <div>
                            <label className="block text-xs text-slate-500 mb-1">Name</label>
                             <select 
                                    value={editingItem.nama}
                                    onChange={e => setEditingItem({...editingItem, nama: e.target.value})}
                                    className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white text-sm"
                                >
                                    {teams[editingItem.team]?.map(m => <option key={m} value={m}>{m}</option>)}
                                    {!teams[editingItem.team]?.includes(editingItem.nama) && <option value={editingItem.nama}>{editingItem.nama}</option>}
                            </select>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                             <div>
                                <label className="block text-xs text-slate-500 mb-1">Distance (km)</label>
                                <input 
                                    type="number" 
                                    step="0.01"
                                    required
                                    value={editingItem.jarak}
                                    onChange={e => setEditingItem({...editingItem, jarak: parseFloat(e.target.value)})}
                                    className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white text-sm"
                                />
                             </div>
                             <div>
                                <label className="block text-xs text-slate-500 mb-1">Elevation (m)</label>
                                <input 
                                    type="number" 
                                    step="1"
                                    required
                                    value={editingItem.eg}
                                    onChange={e => setEditingItem({...editingItem, eg: parseInt(e.target.value)})}
                                    className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white text-sm"
                                />
                             </div>
                        </div>

                         <div>
                            <label className="block text-xs text-slate-500 mb-1">Strava Link</label>
                            <input 
                                type="text"
                                value={editingItem.linkstrava || ''}
                                onChange={e => setEditingItem({...editingItem, linkstrava: e.target.value})}
                                className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white text-sm"
                            />
                         </div>

                        <div className="flex justify-end gap-3 pt-4">
                            <button type="button" onClick={() => setEditingItem(null)} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm font-bold text-white">Cancel</button>
                            <button type="submit" className="px-4 py-2 bg-primary-600 hover:bg-primary-500 rounded-lg text-sm font-bold text-white">Save Changes</button>
                        </div>
                    </form>
                </div>
            </div>
         )}
      </div>
    );
  };

  const InfoTab = () => {
    const [title, setTitle] = useState(info?.judul || '');
    const [content, setContent] = useState(info?.isi || '');
    const [periodLabel, setPeriodLabel] = useState(info?.periode_label || '');
    const [periodDetail, setPeriodDetail] = useState(info?.periode_detail || '');
    const [headerImage, setHeaderImage] = useState(info?.header_image || '');

    const handleSave = () => {
      sendToBackend('updateInfo', { 
        judul: title, 
        isi: content, 
        periode_label: periodLabel, 
        periode_detail: periodDetail,
        header_image: headerImage
      });
    };

    return (
      <div className="space-y-6">
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
           <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><FileText className="w-5 h-5" /> Dashboard Information</h3>
           
           <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Announcement Title</label>
                <input className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white" value={title} onChange={e => setTitle(e.target.value)} />
              </div>

              <div>
                 <label className="block text-sm text-slate-400 mb-1 flex justify-between">
                   Content (Markdown Supported)
                   <a href="https://www.markdownguide.org/basic-syntax/" target="_blank" rel="noreferrer" className="text-xs text-blue-400 hover:underline flex items-center gap-1"><Info className="w-3 h-3"/> Syntax Help</a>
                 </label>
                 <div className="text-xs text-slate-500 mb-2 flex gap-2 border-b border-slate-700 pb-2">
                    <span className="font-bold"># H1</span>
                    <span className="font-bold">## H2</span>
                    <span className="font-bold">**bold**</span>
                    <span className="italic">*italic*</span>
                    <span>- list</span>
                 </div>
                 <textarea className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white h-40 font-mono text-sm" value={content} onChange={e => setContent(e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Period Label</label>
                  <input className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white" value={periodLabel} onChange={e => setPeriodLabel(e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Period Detail</label>
                  <input className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white" value={periodDetail} onChange={e => setPeriodDetail(e.target.value)} />
                </div>
              </div>

              <div>
                 <label className="block text-sm text-slate-400 mb-1 flex items-center gap-2"><ImageIcon className="w-4 h-4" /> Header Image URL</label>
                 <input 
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white" 
                    value={headerImage} 
                    onChange={e => setHeaderImage(e.target.value)} 
                    placeholder="https://..."
                 />
                 {headerImage && (
                   <div className="mt-2 h-32 w-full overflow-hidden rounded-lg border border-slate-700">
                     <img src={headerImage} alt="Preview" className="w-full h-full object-cover" onError={(e) => (e.target as HTMLImageElement).style.display = 'none'} />
                   </div>
                 )}
              </div>

              <button onClick={handleSave} className="w-full py-3 bg-primary-600 hover:bg-primary-500 text-white rounded-lg font-bold disabled:opacity-50" disabled={isSaving}>
                 {isSaving ? 'Saving...' : 'Update Info'}
              </button>
           </div>
        </div>
      </div>
    );
  };

  const RulesTab = () => {
    const [tempPeriods, setTempPeriods] = useState<Period[]>(periods || []);
    
    const handlePeriodChange = (idx: number, field: keyof Period, value: string) => {
       const newPeriods = [...tempPeriods];
       newPeriods[idx] = { ...newPeriods[idx], [field]: value };
       setTempPeriods(newPeriods);
    };

    const addPeriod = () => {
       setTempPeriods([...tempPeriods, { label: 'New Period', start: '', end: '' }]);
    };

    const removePeriod = (idx: number) => {
       setTempPeriods(tempPeriods.filter((_, i) => i !== idx));
    };

    const savePeriods = () => {
       sendToBackend('updatePeriods', { periods: tempPeriods });
    };

    // Challenge Rules
    const [indivDist, setIndivDist] = useState(rules.individual.distance);
    const [indivElev, setIndivElev] = useState(rules.individual.elevation);
    const [indivMinDays, setIndivMinDays] = useState(rules.individual.minSubmissions);
    const [teamDist, setTeamDist] = useState(rules.team.distance);
    const [teamElev, setTeamElev] = useState(rules.team.elevation);

    const saveRules = () => {
       sendToBackend('updateRules', { 
          individual: { distance: Number(indivDist), elevation: Number(indivElev), minSubmissions: Number(indivMinDays) },
          team: { distance: Number(teamDist), elevation: Number(teamElev) }
       });
    };

    return (
      <div className="space-y-6">
        {/* Periods Configuration */}
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
           <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><Calendar className="w-5 h-5" /> Manage Periods</h3>
           <div className="space-y-3 mb-4">
             {tempPeriods.map((p, idx) => (
               <div key={idx} className="flex gap-2 items-center bg-slate-900/50 p-2 rounded-lg">
                  <input className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-sm flex-1" placeholder="Label" value={p.label} onChange={e => handlePeriodChange(idx, 'label', e.target.value)} />
                  <input className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-sm w-32" type="date" value={p.start} onChange={e => handlePeriodChange(idx, 'start', e.target.value)} />
                  <span className="text-slate-500">-</span>
                  <input className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-sm w-32" type="date" value={p.end} onChange={e => handlePeriodChange(idx, 'end', e.target.value)} />
                  <button onClick={() => removePeriod(idx)} className="text-red-400 hover:bg-red-500/20 p-1 rounded"><Trash2 className="w-4 h-4" /></button>
               </div>
             ))}
           </div>
           <div className="flex gap-2">
             <button onClick={addPeriod} className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-bold flex items-center gap-1"><Plus className="w-4 h-4"/> Add Period</button>
             <button onClick={savePeriods} disabled={isSaving} className="px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-sm font-bold ml-auto">Save Periods</button>
           </div>
        </div>

        {/* Targets Configuration */}
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
           <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><Target className="w-5 h-5" /> Challenge Targets</h3>
           
           <div className="grid md:grid-cols-2 gap-6">
             <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-800">
                <h4 className="font-bold text-slate-300 mb-3 uppercase text-xs tracking-wider">Individual Rules</h4>
                <div className="space-y-3">
                   <div>
                      <label className="block text-xs text-slate-500 mb-1">Min Distance (km)</label>
                      <input type="number" className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white" value={indivDist} onChange={e => setIndivDist(Number(e.target.value))} />
                   </div>
                   <div>
                      <label className="block text-xs text-slate-500 mb-1">Min Elevation (m)</label>
                      <input type="number" className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white" value={indivElev} onChange={e => setIndivElev(Number(e.target.value))} />
                   </div>
                   <div>
                      <label className="block text-xs text-slate-500 mb-1">Min Active Days</label>
                      <input type="number" className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white" value={indivMinDays} onChange={e => setIndivMinDays(Number(e.target.value))} />
                   </div>
                </div>
             </div>

             <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-800">
                <h4 className="font-bold text-slate-300 mb-3 uppercase text-xs tracking-wider">Team Rules</h4>
                <div className="space-y-3">
                   <div>
                      <label className="block text-xs text-slate-500 mb-1">Total Distance (km)</label>
                      <input type="number" className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white" value={teamDist} onChange={e => setTeamDist(Number(e.target.value))} />
                   </div>
                   <div>
                      <label className="block text-xs text-slate-500 mb-1">Total Elevation (m)</label>
                      <input type="number" className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white" value={teamElev} onChange={e => setTeamElev(Number(e.target.value))} />
                   </div>
                </div>
             </div>
           </div>
           
           <button onClick={saveRules} disabled={isSaving} className="w-full mt-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-lg font-bold">Update Rules</button>
        </div>
      </div>
    );
  };

  const SponsorsTab = () => {
     const [sponsorList, setSponsorList] = useState<Sponsor[]>(sponsors || []);
     
     const updateSponsor = (idx: number, field: keyof Sponsor, val: string) => {
        const newList = [...sponsorList];
        newList[idx] = { ...newList[idx], [field]: val };
        setSponsorList(newList);
     };

     const addSponsor = () => setSponsorList([...sponsorList, { name: '', logoUrl: '', website: '' }]);
     const removeSponsor = (idx: number) => setSponsorList(sponsorList.filter((_, i) => i !== idx));
     const saveSponsors = () => sendToBackend('updateSponsors', { sponsors: sponsorList });

     return (
       <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><DollarSign className="w-5 h-5" /> Sponsors Management</h3>
          <div className="space-y-4 mb-4">
             {sponsorList.map((s, idx) => (
               <div key={idx} className="grid grid-cols-12 gap-2 items-start bg-slate-900/50 p-3 rounded-lg">
                  <div className="col-span-3">
                     <label className="text-[10px] text-slate-500 block mb-1">Name</label>
                     <input className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-xs" value={s.name} onChange={e => updateSponsor(idx, 'name', e.target.value)} />
                  </div>
                  <div className="col-span-4">
                     <label className="text-[10px] text-slate-500 block mb-1">Logo URL</label>
                     <input className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-xs" value={s.logoUrl} onChange={e => updateSponsor(idx, 'logoUrl', e.target.value)} />
                     {s.logoUrl && <img src={s.logoUrl} alt="preview" className="h-6 mt-1 object-contain opacity-50" />}
                  </div>
                  <div className="col-span-4">
                     <label className="text-[10px] text-slate-500 block mb-1">Website</label>
                     <input className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-xs" value={s.website} onChange={e => updateSponsor(idx, 'website', e.target.value)} />
                  </div>
                  <div className="col-span-1 flex items-end justify-center pb-1">
                     <button onClick={() => removeSponsor(idx)} className="text-red-400 hover:bg-red-500/20 p-1 rounded"><Trash2 className="w-4 h-4" /></button>
                  </div>
               </div>
             ))}
          </div>
          <div className="flex gap-2">
             <button onClick={addSponsor} className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-bold flex items-center gap-1"><Plus className="w-4 h-4"/> Add Sponsor</button>
             <button onClick={saveSponsors} disabled={isSaving} className="px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-sm font-bold ml-auto">Save Sponsors</button>
          </div>
       </div>
     );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-8">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}
      
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
             <button onClick={() => navigate('/')} className="p-2 bg-slate-800 rounded-full hover:bg-slate-700 text-slate-400 hover:text-white transition">
               <ArrowLeft className="w-5 h-5" />
             </button>
             <div>
               <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                 <LayoutDashboard className="w-6 h-6 text-primary-500" /> Admin Panel
               </h1>
               <p className="text-sm text-slate-400">Manage Leaderboard System</p>
             </div>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg font-medium transition"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>

        {/* Navigation */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2 mb-6">
          <button onClick={() => setActiveTab('config')} className={`p-3 rounded-lg text-sm font-bold flex flex-col items-center gap-1 transition ${activeTab === 'config' ? 'bg-primary-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>
            <Settings className="w-4 h-4" /> Config
          </button>
          <button onClick={() => setActiveTab('teams')} className={`p-3 rounded-lg text-sm font-bold flex flex-col items-center gap-1 transition ${activeTab === 'teams' ? 'bg-primary-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>
            <Users className="w-4 h-4" /> Teams
          </button>
          <button onClick={() => setActiveTab('submissions')} className={`p-3 rounded-lg text-sm font-bold flex flex-col items-center gap-1 transition ${activeTab === 'submissions' ? 'bg-primary-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>
            <List className="w-4 h-4" /> Data
          </button>
          <button onClick={() => setActiveTab('info')} className={`p-3 rounded-lg text-sm font-bold flex flex-col items-center gap-1 transition ${activeTab === 'info' ? 'bg-primary-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>
            <FileText className="w-4 h-4" /> Info
          </button>
          <button onClick={() => setActiveTab('rules')} className={`p-3 rounded-lg text-sm font-bold flex flex-col items-center gap-1 transition ${activeTab === 'rules' ? 'bg-primary-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>
            <Calendar className="w-4 h-4" /> Rules
          </button>
          <button onClick={() => setActiveTab('sponsors')} className={`p-3 rounded-lg text-sm font-bold flex flex-col items-center gap-1 transition ${activeTab === 'sponsors' ? 'bg-primary-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>
            <DollarSign className="w-4 h-4" /> Sponsors
          </button>
        </div>

        {/* Content */}
        <div className="animate-fade-in">
          {activeTab === 'config' && <ConfigTab />}
          {activeTab === 'teams' && <TeamsTab />}
          {activeTab === 'submissions' && <SubmissionsTab />}
          {activeTab === 'info' && <InfoTab />}
          {activeTab === 'rules' && <RulesTab />}
          {activeTab === 'sponsors' && <SponsorsTab />}
        </div>

      </div>
    </div>
  );
};

export default AdminPanel;
