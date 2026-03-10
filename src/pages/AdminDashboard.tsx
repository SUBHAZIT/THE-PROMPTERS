import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Shield, Users, HelpCircle, Play, Square, Eye, Download, Trash2, Plus, Trophy, AlertTriangle, LogOut, CheckCircle, XCircle, Image, RotateCcw, UserCheck, UserX, Zap, Upload, Database } from 'lucide-react';
import { QuestionManager } from '@/components/admin/QuestionManager';
import { ReviewPopup } from '@/components/admin/ReviewPopup';
import { Textarea } from '@/components/ui/textarea';

const roundConfig: Record<number, { topN: number; label: string }> = {
  1: { topN: 50, label: 'Round 1 - Image Search' },
  2: { topN: 20, label: 'Round 2 - Hints + Search' },
  3: { topN: 5, label: 'Round 3 - AI Recreation' },
  4: { topN: 3, label: 'Final Round' },
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [teams, setTeams] = useState<any[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [roundStates, setRoundStates] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [qualifiedTeams, setQualifiedTeams] = useState<any[]>([]);

  // Review state
  const [reviewRound, setReviewRound] = useState('1');
  const [reviewQuestion, setReviewQuestion] = useState('1');
  const [reviewSection, setReviewSection] = useState('ALL');
  const [selectedSub, setSelectedSub] = useState<any>(null);

  // New team form
  const [newTeamId, setNewTeamId] = useState('');
  const [newLeaderName, setNewLeaderName] = useState('');
  const [newSection, setNewSection] = useState('A');

  // Bulk upload
  const [bulkText, setBulkText] = useState('');
  const [bulkUploading, setBulkUploading] = useState(false);

  // Manual qualification
  const [manualTeamId, setManualTeamId] = useState('');
  const [manualRound, setManualRound] = useState('1');

  const fetchAll = useCallback(async () => {
    const [t, q, r, l, s, qt] = await Promise.all([
      supabase.from('teams').select('*').order('team_id'),
      supabase.from('questions').select('*').order('round_number').order('question_number'),
      supabase.from('round_state').select('*').order('round_number'),
      supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('submissions').select('*').order('submitted_at'),
      supabase.from('qualified_teams').select('*'),
    ]);
    if (t.data) setTeams(t.data);
    if (q.data) setQuestions(q.data);
    if (r.data) setRoundStates(r.data);
    if (l.data) setLogs(l.data);
    if (s.data) setSubmissions(s.data);
    if (qt.data) setQualifiedTeams(qt.data);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) navigate('/admin');
    });
    fetchAll();

    // Realtime subscriptions for live updates
    const channel = supabase
      .channel('admin_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teams' }, () => fetchAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'submissions' }, () => fetchAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'round_state' }, () => fetchAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'qualified_teams' }, () => fetchAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'questions' }, () => fetchAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activity_logs' }, () => fetchAll())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [navigate, fetchAll]);

  // Team management
  const addTeam = async () => {
    if (!newTeamId || !newLeaderName) return;
    await supabase.from('teams').insert([{ team_id: newTeamId, leader_name: newLeaderName, section: newSection }]);
    setNewTeamId(''); setNewLeaderName('');
    fetchAll();
  };

  const bulkUploadTeams = async () => {
    if (!bulkText.trim()) return;
    setBulkUploading(true);
    const lines = bulkText.trim().split('\n').filter(l => l.trim());
    const teamsToInsert: { team_id: string; leader_name: string; section: string }[] = [];
    for (const line of lines) {
      const parts = line.split(',').map(p => p.trim());
      if (parts.length >= 3) {
        teamsToInsert.push({ team_id: parts[0], leader_name: parts[1], section: parts[2] });
      } else if (parts.length === 2) {
        teamsToInsert.push({ team_id: parts[0], leader_name: parts[1], section: 'A' });
      }
    }
    if (teamsToInsert.length > 0) {
      await supabase.from('teams').insert(teamsToInsert);
    }
    setBulkText('');
    setBulkUploading(false);
    fetchAll();
  };

  // Clear confirmation state
  const [showClearDialog, setShowClearDialog] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');
  const [clearing, setClearing] = useState(false);

  const clearImageStorage = async () => {
    if (clearConfirmText !== 'CLEAR') return;
    setClearing(true);
    // Delete all submissions & round3_submissions data
    await Promise.all([
      supabase.from('submissions').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
      supabase.from('round3_submissions').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
    ]);
    // Delete all storage files
    const { data: files } = await supabase.storage.from('competition-images').list('', { limit: 1000 });
    if (files && files.length > 0) {
      const allPaths: string[] = [];
      for (const prefix of ['r1', 'r2', 'r3', 'r4', 'questions']) {
        for (let q = 1; q <= 20; q++) {
          const { data: qFiles } = await supabase.storage.from('competition-images').list(`${prefix}/q${q}`, { limit: 1000 });
          if (qFiles) allPaths.push(...qFiles.map(f => `${prefix}/q${q}/${f.name}`));
        }
        const { data: prefixFiles } = await supabase.storage.from('competition-images').list(prefix, { limit: 1000 });
        if (prefixFiles) allPaths.push(...prefixFiles.map(f => `${prefix}/${f.name}`));
      }
      const rootFiles = files.filter(f => f.name && !f.id?.includes('/'));
      if (rootFiles.length > 0) allPaths.push(...rootFiles.map(f => f.name));
      if (allPaths.length > 0) {
        for (let i = 0; i < allPaths.length; i += 100) {
          await supabase.storage.from('competition-images').remove(allPaths.slice(i, i + 100));
        }
      }
    }
    setClearing(false);
    setShowClearDialog(false);
    setClearConfirmText('');
    alert('All images & submissions cleared!');
    fetchAll();
  };

  const deleteTeam = async (teamId: string) => {
    // Delete related records first to avoid FK constraint errors
    await Promise.all([
      supabase.from('submissions').delete().eq('team_id', teamId),
      supabase.from('qualified_teams').delete().eq('team_id', teamId),
      supabase.from('round3_submissions').delete().eq('team_id', teamId),
      supabase.from('activity_logs').delete().eq('team_id', teamId),
    ]);
    await supabase.from('teams').delete().eq('team_id', teamId);
    fetchAll();
  };

  const disqualifyTeam = async (teamId: string) => {
    await supabase.from('teams').update({ status: 'disqualified', suspicious_flag: true }).eq('team_id', teamId);
    fetchAll();
  };

  const requalifyTeam = async (teamId: string) => {
    await supabase.from('teams').update({ status: 'active', suspicious_flag: false, warning_count: 0 }).eq('team_id', teamId);
    fetchAll();
  };

  // Round control
  const startRound = async (roundNumber: number) => {
    const { error: e1 } = await supabase.from('round_state').update({
      status: 'countdown', started_at: new Date().toISOString(),
      current_question: 1, question_started_at: null, ended_at: null,
    }).eq('round_number', roundNumber);
    if (e1) { console.error('startRound error:', e1); alert('Failed to start round: ' + e1.message); return; }
    fetchAll();
    setTimeout(async () => {
      const { error: e2 } = await supabase.from('round_state').update({
        status: 'active', question_started_at: new Date().toISOString(),
      }).eq('round_number', roundNumber);
      if (e2) console.error('activate error:', e2);
      fetchAll();
    }, 5500);
  };

  const resetRound = async (roundNumber: number) => {
    const { error } = await supabase.from('round_state').update({
      status: 'pending', started_at: null, ended_at: null,
      current_question: 1, question_started_at: null,
    }).eq('round_number', roundNumber);
    if (error) { console.error('resetRound error:', error); alert('Failed to reset: ' + error.message); return; }
    fetchAll();
  };

  const nextQuestion = async (roundNumber: number) => {
    const round = roundStates.find(r => r.round_number === roundNumber);
    if (!round) return;
    const { error } = await supabase.from('round_state').update({
      current_question: (round.current_question || 1) + 1,
      question_started_at: new Date().toISOString(),
    }).eq('round_number', roundNumber);
    if (error) { console.error('nextQuestion error:', error); alert('Failed: ' + error.message); return; }
    fetchAll();
  };

  const endRound = async (roundNumber: number) => {
    const { error } = await supabase.from('round_state').update({
      status: 'completed', ended_at: new Date().toISOString(),
    }).eq('round_number', roundNumber);
    if (error) { console.error('endRound error:', error); alert('Failed to end: ' + error.message); return; }
    fetchAll();
  };

  // Approve / Reject submissions
  const approveSubmission = async (id: string) => {
    await supabase.from('submissions').update({ admin_approved: true }).eq('id', id);
    fetchAll();
  };

  const rejectSubmission = async (id: string) => {
    await supabase.from('submissions').update({ admin_approved: false }).eq('id', id);
    fetchAll();
  };

  // Auto-select winners
  const autoSelectWinners = async (roundNumber: number, topN: number) => {
    const roundSubs = submissions.filter(s => s.round_number === roundNumber && s.admin_approved && s.image_url);
    const teamApprovals: Record<string, { count: number; earliestTime: string; section: string }> = {};
    roundSubs.forEach(s => {
      const team = teams.find(t => t.team_id === s.team_id);
      if (!team) return;
      if (!teamApprovals[s.team_id]) {
        teamApprovals[s.team_id] = { count: 0, earliestTime: s.submitted_at, section: team.section };
      }
      teamApprovals[s.team_id].count++;
      if (new Date(s.submitted_at) < new Date(teamApprovals[s.team_id].earliestTime)) {
        teamApprovals[s.team_id].earliestTime = s.submitted_at;
      }
    });

    const ranked = Object.entries(teamApprovals)
      .sort(([, a], [, b]) => b.count !== a.count ? b.count - a.count : new Date(a.earliestTime).getTime() - new Date(b.earliestTime).getTime());

    await supabase.from('qualified_teams').delete().eq('qualified_from_round', roundNumber);

    if (roundNumber <= 3) {
      const sectionA = ranked.filter(([, v]) => v.section === 'A').slice(0, topN);
      const sectionB = ranked.filter(([, v]) => v.section === 'B').slice(0, topN);
      for (const [teamId] of [...sectionA, ...sectionB]) {
        await supabase.from('qualified_teams').insert([{ team_id: teamId, qualified_from_round: roundNumber }]);
      }
    } else {
      for (const [teamId] of ranked.slice(0, topN)) {
        await supabase.from('qualified_teams').insert([{ team_id: teamId, qualified_from_round: roundNumber }]);
      }
    }
    fetchAll();
  };

  const addQualifiedTeam = async (teamId: string, roundNumber: number) => {
    await supabase.from('qualified_teams').insert([{ team_id: teamId, qualified_from_round: roundNumber }]);
    fetchAll();
  };

  const removeQualifiedTeam = async (id: string) => {
    await supabase.from('qualified_teams').delete().eq('id', id);
    fetchAll();
  };

  const exportCSV = (data: any[], filename: string) => {
    if (!data.length) return;
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(row => Object.values(row).map(v => JSON.stringify(v ?? '')).join(',')).join('\n');
    const blob = new Blob([headers + '\n' + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/admin');
  };

  // Filtered submissions for review - team-wise grouped
  const filteredSubs = submissions.filter(s => {
    if (s.round_number !== Number(reviewRound)) return false;
    if (s.question_number !== Number(reviewQuestion)) return false;
    if (reviewSection !== 'ALL') {
      const team = teams.find(t => t.team_id === s.team_id);
      if (!team || team.section !== reviewSection) return false;
    }
    return true;
  }).filter(s => s.image_url || s.answer);

  // Get question image for comparison
  const getQuestionImage = (roundNum: number, qNum: number) => {
    const q = questions.find(q => q.round_number === roundNum && q.question_number === qNum);
    return q?.image_url || null;
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between p-4 border-b border-border/50">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-accent" />
          <span className="font-display text-sm uppercase tracking-wider text-accent">Admin Control Center</span>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => window.open('/projector', '_blank')} className="font-mono text-xs">
            <Eye className="w-4 h-4 mr-1" /> Projector
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.open('/winners', '_blank')} className="font-mono text-xs">
            <Trophy className="w-4 h-4 mr-1" /> Winners
          </Button>
          <Button variant="ghost" size="sm" onClick={handleLogout}><LogOut className="w-4 h-4" /></Button>
        </div>
      </header>

      <div className="p-6">
        <Tabs defaultValue="teams" className="w-full">
          <TabsList className="bg-secondary mb-6 flex-wrap h-auto gap-1">
            <TabsTrigger value="teams" className="font-mono text-xs"><Users className="w-4 h-4 mr-1" /> Teams</TabsTrigger>
            <TabsTrigger value="questions" className="font-mono text-xs"><HelpCircle className="w-4 h-4 mr-1" /> Questions</TabsTrigger>
            <TabsTrigger value="rounds" className="font-mono text-xs"><Play className="w-4 h-4 mr-1" /> Rounds</TabsTrigger>
            <TabsTrigger value="review" className="font-mono text-xs"><Image className="w-4 h-4 mr-1" /> Review</TabsTrigger>
            <TabsTrigger value="winners" className="font-mono text-xs"><Trophy className="w-4 h-4 mr-1" /> Winners</TabsTrigger>
            <TabsTrigger value="logs" className="font-mono text-xs"><AlertTriangle className="w-4 h-4 mr-1" /> Logs</TabsTrigger>
          </TabsList>

          {/* TEAMS TAB */}
          <TabsContent value="teams">
            <div className="glass-panel p-6 mb-6">
              <h3 className="font-display text-sm uppercase tracking-wider text-primary mb-4">Add Team</h3>
              <div className="flex gap-3 flex-wrap">
                <Input value={newTeamId} onChange={e => setNewTeamId(e.target.value)} placeholder="Team ID" className="bg-secondary font-mono w-40" />
                <Input value={newLeaderName} onChange={e => setNewLeaderName(e.target.value)} placeholder="Leader Name" className="bg-secondary font-mono w-48" />
                <Select value={newSection} onValueChange={setNewSection}>
                  <SelectTrigger className="w-24 bg-secondary font-mono"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="A">A</SelectItem><SelectItem value="B">B</SelectItem></SelectContent>
                </Select>
                <Button onClick={addTeam} size="sm" className="bg-primary text-primary-foreground font-mono"><Plus className="w-4 h-4 mr-1" /> Add</Button>
              </div>
            </div>

            {/* Bulk Upload */}
            <div className="glass-panel p-6 mb-6">
              <h3 className="font-display text-sm uppercase tracking-wider text-primary mb-4">
                <Upload className="w-4 h-4 inline mr-2" />Bulk Team Upload
              </h3>
              <p className="font-mono text-xs text-muted-foreground mb-3">
                Paste teams or upload a CSV file. Format: <code className="bg-secondary px-1 rounded">TeamID, LeaderName, Section</code>
              </p>
              <div className="flex gap-3 mb-3">
                <label className="cursor-pointer shrink-0">
                  <span className="bg-secondary px-4 py-2 rounded font-mono text-xs border border-border hover:border-primary transition-colors inline-flex items-center gap-1">
                    <Upload className="w-3 h-3" /> Upload CSV
                  </span>
                  <input type="file" accept=".csv,.txt" className="hidden" onChange={e => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                      const text = ev.target?.result as string;
                      setBulkText(text);
                    };
                    reader.readAsText(file);
                    e.target.value = '';
                  }} />
                </label>
              </div>
              <Textarea
                value={bulkText}
                onChange={e => setBulkText(e.target.value)}
                placeholder={`T001, Alice, A\nT002, Bob, B\nT003, Charlie, A`}
                className="bg-secondary font-mono text-sm min-h-[120px] mb-3"
              />
              <Button onClick={bulkUploadTeams} disabled={bulkUploading || !bulkText.trim()} className="bg-primary text-primary-foreground font-mono">
                <Upload className="w-4 h-4 mr-1" /> {bulkUploading ? 'Uploading...' : 'Upload Teams'}
              </Button>
            </div>

            {/* Storage Clear */}
            <div className="glass-panel p-6 mb-6">
              <h3 className="font-display text-sm uppercase tracking-wider text-destructive mb-4">
                <Database className="w-4 h-4 inline mr-2" />Storage Management
              </h3>
              <p className="font-mono text-xs text-muted-foreground mb-3">
                Clear all uploaded competition images AND submissions data to free up space.
              </p>
              <Button onClick={() => setShowClearDialog(true)} variant="destructive" className="font-mono">
                <Trash2 className="w-4 h-4 mr-1" /> Clear All Images & Submissions
              </Button>
            </div>

            {/* Clear Confirmation Dialog */}
            {showClearDialog && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={() => setShowClearDialog(false)}>
                <div className="glass-panel neon-border p-6 rounded-xl max-w-md w-full mx-4" onClick={e => e.stopPropagation()}>
                  <h3 className="font-display text-lg text-destructive mb-3">⚠ Confirm Clear All</h3>
                  <p className="font-mono text-sm text-muted-foreground mb-4">
                    This will permanently delete ALL uploaded images AND all submission records. Type <strong className="text-destructive">CLEAR</strong> to confirm.
                  </p>
                  <Input
                    value={clearConfirmText}
                    onChange={e => setClearConfirmText(e.target.value)}
                    placeholder='Type "CLEAR" to confirm'
                    className="bg-secondary font-mono mb-4"
                  />
                  <div className="flex gap-3 justify-end">
                    <Button variant="outline" onClick={() => { setShowClearDialog(false); setClearConfirmText(''); }} className="font-mono">Cancel</Button>
                    <Button
                      variant="destructive"
                      onClick={clearImageStorage}
                      disabled={clearConfirmText !== 'CLEAR' || clearing}
                      className="font-mono"
                    >
                      {clearing ? 'Clearing...' : 'Confirm Clear'}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <div className="glass-panel overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead><tr className="border-b border-border text-left">
                    <th className="p-3 font-mono text-xs text-muted-foreground">Team ID</th>
                    <th className="p-3 font-mono text-xs text-muted-foreground">Leader</th>
                    <th className="p-3 font-mono text-xs text-muted-foreground">Section</th>
                    <th className="p-3 font-mono text-xs text-muted-foreground">Status</th>
                    <th className="p-3 font-mono text-xs text-muted-foreground">Warnings</th>
                    <th className="p-3 font-mono text-xs text-muted-foreground">Actions</th>
                  </tr></thead>
                  <tbody>
                    {teams.map(t => (
                      <tr key={t.team_id} className={`border-b border-border/30 ${t.suspicious_flag ? 'bg-destructive/10' : ''}`}>
                        <td className="p-3 font-mono text-sm">{t.team_id}</td>
                        <td className="p-3 font-mono text-sm">{t.leader_name}</td>
                        <td className="p-3 font-mono text-sm">{t.section}</td>
                        <td className="p-3"><span className={`font-mono text-xs px-2 py-1 rounded ${t.status === 'active' ? 'bg-primary/20 text-primary' : 'bg-destructive/20 text-destructive'}`}>{t.status}</span></td>
                        <td className="p-3 font-mono text-sm">{t.warning_count}</td>
                        <td className="p-3 flex gap-2">
                          {t.status === 'active' ? (
                            <Button variant="ghost" size="sm" onClick={() => disqualifyTeam(t.team_id)} className="text-destructive font-mono text-xs">
                              <UserX className="w-3 h-3 mr-1" /> DQ
                            </Button>
                          ) : (
                            <Button variant="ghost" size="sm" onClick={() => requalifyTeam(t.team_id)} className="text-primary font-mono text-xs">
                              <UserCheck className="w-3 h-3 mr-1" /> Requalify
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" onClick={() => deleteTeam(t.team_id)} className="text-destructive font-mono text-xs"><Trash2 className="w-3 h-3" /></Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p-3 border-t border-border flex justify-between items-center">
                <span className="font-mono text-xs text-muted-foreground">{teams.length} teams</span>
                <Button variant="ghost" size="sm" onClick={() => exportCSV(teams, 'teams.csv')} className="font-mono text-xs"><Download className="w-4 h-4 mr-1" /> Export</Button>
              </div>
            </div>
          </TabsContent>

          {/* QUESTIONS TAB - Round-wise */}
          <TabsContent value="questions">
            <QuestionManager questions={questions} onRefresh={fetchAll} />
          </TabsContent>

          {/* ROUNDS TAB */}
          <TabsContent value="rounds">
            <div className="space-y-6">
              {roundStates.map(round => {
                const cfg = roundConfig[round.round_number];
                const qCount = questions.filter(q => q.round_number === round.round_number).length;
                const isPending = round.status === 'pending';
                const isCountdown = round.status === 'countdown';
                const isActive = round.status === 'active';
                const isCompleted = round.status === 'completed';
                const currentQ = round.current_question || 1;
                const isLastQuestion = currentQ >= qCount;

                return (
                  <motion.div
                    key={round.round_number}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`rounded-xl border-2 p-6 transition-all duration-300 ${
                      isActive ? 'border-primary bg-primary/5 shadow-[0_0_30px_hsl(var(--primary)/0.15)]' :
                      isCountdown ? 'border-accent bg-accent/5 shadow-[0_0_20px_hsl(var(--accent)/0.1)]' :
                      isCompleted ? 'border-muted bg-muted/10' :
                      'border-border bg-secondary/30'
                    }`}
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-5">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          isActive ? 'bg-primary/20' :
                          isCountdown ? 'bg-accent/20' :
                          isCompleted ? 'bg-muted/30' :
                          'bg-secondary'
                        }`}>
                          {isActive ? <Play className="w-5 h-5 text-primary fill-primary" /> :
                           isCountdown ? <Zap className="w-5 h-5 text-accent animate-pulse" /> :
                           isCompleted ? <CheckCircle className="w-5 h-5 text-muted-foreground" /> :
                           <Square className="w-5 h-5 text-muted-foreground" />}
                        </div>
                        <div>
                          <h3 className="font-display text-lg">{cfg?.label || `Round ${round.round_number}`}</h3>
                          <p className="font-mono text-xs text-muted-foreground">
                            {qCount} questions • Top {cfg?.topN} advance
                          </p>
                        </div>
                      </div>
                      <span className={`font-mono text-xs px-4 py-1.5 rounded-full font-bold uppercase tracking-wider ${
                        isActive ? 'bg-primary text-primary-foreground animate-pulse' :
                        isCountdown ? 'bg-accent text-accent-foreground animate-pulse' :
                        isCompleted ? 'bg-muted text-muted-foreground' :
                        'bg-secondary text-secondary-foreground'
                      }`}>
                        {round.status}
                      </span>
                    </div>

                    {/* Progress bar for active rounds */}
                    {isActive && qCount > 0 && (
                      <div className="mb-5">
                        <div className="flex justify-between items-center mb-2">
                          <span className="font-mono text-xs text-muted-foreground">Question Progress</span>
                          <span className="font-mono text-sm font-bold text-primary">{currentQ} / {qCount}</span>
                        </div>
                        <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                          <motion.div
                            className="h-full bg-primary rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${(currentQ / qCount) * 100}%` }}
                            transition={{ duration: 0.5 }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Countdown indicator */}
                    {isCountdown && (
                      <div className="mb-5 flex items-center gap-2 p-3 rounded-lg bg-accent/10 border border-accent/20">
                        <Zap className="w-4 h-4 text-accent animate-bounce" />
                        <span className="font-mono text-sm text-accent">Countdown in progress... Round starting soon!</span>
                      </div>
                    )}

                    {/* Action buttons — ALL always visible */}
                    <div className="flex gap-3 flex-wrap">
                      {/* START / RESTART — always available */}
                      <Button
                        onClick={() => startRound(round.round_number)}
                        className={`font-mono gap-2 ${
                          isActive || isCountdown
                            ? 'bg-primary/60 text-primary-foreground'
                            : 'bg-primary text-primary-foreground'
                        }`}
                        disabled={qCount === 0}
                      >
                        <Play className="w-4 h-4" />
                        {isCompleted ? 'Restart' : isActive || isCountdown ? 'Restart' : 'Start'}
                      </Button>

                      {/* NEXT QUESTION — always visible, disabled when not active */}
                      <Button
                        onClick={() => nextQuestion(round.round_number)}
                        className="bg-accent text-accent-foreground font-mono gap-2"
                        disabled={!isActive}
                      >
                        <Play className="w-4 h-4" />
                        Next Q {isActive ? `(${currentQ + 1})` : ''}
                      </Button>

                      {/* END — always visible, disabled when not running */}
                      <Button
                        onClick={() => endRound(round.round_number)}
                        variant="destructive"
                        className="font-mono gap-2"
                        disabled={!isActive && !isCountdown}
                      >
                        <Square className="w-4 h-4" />
                        End
                      </Button>

                      {/* RESET — always visible, disabled when already pending */}
                      <Button
                        onClick={() => resetRound(round.round_number)}
                        variant="outline"
                        className="font-mono gap-2"
                        disabled={isPending}
                      >
                        <RotateCcw className="w-4 h-4" />
                        Reset
                      </Button>

                      {/* AUTO-SELECT */}
                      <Button
                        onClick={() => autoSelectWinners(round.round_number, cfg?.topN || 3)}
                        variant="outline"
                        className="font-mono gap-2"
                      >
                        <Trophy className="w-4 h-4" />
                        Auto-Select Top {cfg?.topN}
                      </Button>
                    </div>

                    {/* No questions warning */}
                    {qCount === 0 && isPending && (
                      <p className="mt-3 font-mono text-xs text-destructive flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> No questions added yet. Go to Questions tab first.
                      </p>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </TabsContent>

          {/* REVIEW TAB - Team-wise with popup */}
          <TabsContent value="review">
            <div className="glass-panel p-6 mb-6">
              <h3 className="font-display text-sm uppercase tracking-wider text-primary mb-4">Review Submissions</h3>
              <div className="flex gap-3 flex-wrap mb-4">
                <Select value={reviewRound} onValueChange={setReviewRound}>
                  <SelectTrigger className="w-32 bg-secondary font-mono"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Round 1</SelectItem><SelectItem value="2">Round 2</SelectItem>
                    <SelectItem value="3">Round 3</SelectItem><SelectItem value="4">Final</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={reviewQuestion} onValueChange={setReviewQuestion}>
                  <SelectTrigger className="w-28 bg-secondary font-mono"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 10 }, (_, i) => (
                      <SelectItem key={i + 1} value={String(i + 1)}>Q{i + 1}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={reviewSection} onValueChange={setReviewSection}>
                  <SelectTrigger className="w-28 bg-secondary font-mono"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All</SelectItem><SelectItem value="A">Section A</SelectItem><SelectItem value="B">Section B</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="font-mono text-xs text-muted-foreground">
                {filteredSubs.length} submissions • Approved: {filteredSubs.filter(s => s.admin_approved).length}
              </p>
            </div>

            {/* Team-wise list */}
            <div className="glass-panel overflow-hidden rounded-xl">
              <div className="divide-y divide-border/30">
                {filteredSubs.length > 0 ? filteredSubs.map(sub => {
                  const team = teams.find(t => t.team_id === sub.team_id);
                  const question = questions.find(q => q.round_number === Number(reviewRound) && q.question_number === Number(reviewQuestion));
                  const isMcqSub = question?.question_type === 'image_mcq';
                  return (
                    <div key={sub.id} className="flex items-center justify-between p-4 hover:bg-secondary/30 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${sub.admin_approved ? 'bg-primary/20' : sub.is_correct === false && isMcqSub ? 'bg-destructive/20' : 'bg-secondary'}`}>
                          {sub.admin_approved ? <CheckCircle className="w-5 h-5 text-primary" /> : <XCircle className="w-5 h-5 text-destructive" />}
                        </div>
                        <div>
                          <p className="font-mono text-sm font-bold">{sub.team_id}</p>
                          <p className="font-mono text-xs text-muted-foreground">{team?.leader_name} • {team?.section}</p>
                        </div>
                        {isMcqSub && (
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-muted-foreground">Ans: <strong className="text-foreground">{sub.answer || '—'}</strong></span>
                            <span className={`font-mono text-xs px-2 py-0.5 rounded-full ${sub.is_correct ? 'bg-primary/20 text-primary' : 'bg-destructive/20 text-destructive'}`}>
                              {sub.is_correct ? '✓ Correct' : '✗ Wrong'}
                            </span>
                          </div>
                        )}
                        <span className="font-mono text-xs text-muted-foreground">{new Date(sub.submitted_at).toLocaleTimeString()}</span>
                      </div>
                      <div className="flex gap-2">
                        {isMcqSub ? (
                          <span className={`font-mono text-xs px-3 py-1.5 rounded ${sub.admin_approved ? 'bg-primary/20 text-primary' : 'bg-destructive/20 text-destructive'}`}>
                            {sub.admin_approved ? '✓ Auto-Approved' : '✗ Auto-Rejected'}
                          </span>
                        ) : (
                          <Button variant="outline" size="sm" onClick={() => setSelectedSub(sub)} className="font-mono text-xs">
                            <Eye className="w-4 h-4 mr-1" /> View Upload
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                }) : (
                  <div className="p-8 text-center">
                    <p className="font-mono text-sm text-muted-foreground">No submissions for this question yet.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Review Popup */}
            {selectedSub && (
              <ReviewPopup
                submission={selectedSub}
                questionImage={getQuestionImage(Number(reviewRound), Number(reviewQuestion))}
                teamName={teams.find(t => t.team_id === selectedSub.team_id)?.leader_name || ''}
                teamSection={teams.find(t => t.team_id === selectedSub.team_id)?.section || ''}
                onApprove={() => { approveSubmission(selectedSub.id); setSelectedSub({ ...selectedSub, admin_approved: true }); }}
                onReject={() => { rejectSubmission(selectedSub.id); setSelectedSub({ ...selectedSub, admin_approved: false }); }}
                onClose={() => setSelectedSub(null)}
              />
            )}
          </TabsContent>

          {/* WINNERS TAB */}
          <TabsContent value="winners">
            <div className="space-y-6">
              <div className="glass-panel p-6">
                <h3 className="font-display text-sm uppercase tracking-wider text-primary mb-4">Manual Qualification</h3>
                <div className="flex gap-3 flex-wrap items-end">
                  <div>
                    <label className="font-mono text-xs text-muted-foreground block mb-1">Team ID</label>
                    <Input value={manualTeamId} onChange={e => setManualTeamId(e.target.value)} placeholder="Team ID" className="bg-secondary font-mono w-40" />
                  </div>
                  <div>
                    <label className="font-mono text-xs text-muted-foreground block mb-1">Round</label>
                    <Select value={manualRound} onValueChange={setManualRound}>
                      <SelectTrigger className="w-32 bg-secondary font-mono"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Round 1</SelectItem><SelectItem value="2">Round 2</SelectItem>
                        <SelectItem value="3">Round 3</SelectItem><SelectItem value="4">Final</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={() => { if (manualTeamId) { addQualifiedTeam(manualTeamId, Number(manualRound)); setManualTeamId(''); } }} className="bg-primary text-primary-foreground font-mono">
                    <UserCheck className="w-4 h-4 mr-1" /> Add Qualified
                  </Button>
                </div>
              </div>

              {[1, 2, 3, 4].map(rn => {
                const cfg2 = roundConfig[rn];
                const qualified = qualifiedTeams.filter(q => q.qualified_from_round === rn);
                return (
                  <div key={rn} className="glass-panel p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-display text-lg text-primary">{cfg2?.label}</h3>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => autoSelectWinners(rn, cfg2?.topN || 3)} className="bg-primary text-primary-foreground font-mono text-xs">
                          <Trophy className="w-4 h-4 mr-1" /> Re-Select Top {cfg2?.topN}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => exportCSV(qualified, `round${rn}_qualified.csv`)} className="font-mono text-xs">
                          <Download className="w-4 h-4 mr-1" /> Export
                        </Button>
                      </div>
                    </div>
                    {qualified.length > 0 ? (
                      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                        {qualified.map((q, i) => {
                          const team = teams.find(t => t.team_id === q.team_id);
                          return (
                            <div key={q.id} className={`glass-panel p-3 rounded-lg text-center relative group ${i < 3 && rn === 4 ? 'neon-border neon-box-glow' : ''}`}>
                              {i < 3 && rn === 4 && <Trophy className="w-5 h-5 text-primary mx-auto mb-1" />}
                              <p className="font-mono text-sm font-bold">{q.team_id}</p>
                              <p className="font-mono text-xs text-muted-foreground">{team?.section || ''}</p>
                              {rn === 4 && <p className="font-display text-xs text-primary mt-1">#{i + 1}</p>}
                              <button onClick={() => removeQualifiedTeam(q.id)} className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity text-destructive"><XCircle className="w-4 h-4" /></button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="font-mono text-sm text-muted-foreground">No qualifications announced yet.</p>
                    )}
                  </div>
                );
              })}
            </div>
          </TabsContent>

          {/* LOGS TAB */}
          <TabsContent value="logs">
            <div className="glass-panel overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-border">
                <h3 className="font-display text-sm uppercase tracking-wider text-primary">Activity Logs</h3>
                <Button variant="ghost" size="sm" onClick={() => exportCSV(logs, 'activity_logs.csv')} className="font-mono text-xs"><Download className="w-4 h-4 mr-1" /> Export</Button>
              </div>
              <div className="max-h-[600px] overflow-y-auto">
                <table className="w-full">
                  <thead><tr className="border-b border-border text-left sticky top-0 bg-card">
                    <th className="p-3 font-mono text-xs text-muted-foreground">Time</th>
                    <th className="p-3 font-mono text-xs text-muted-foreground">Team</th>
                    <th className="p-3 font-mono text-xs text-muted-foreground">Event</th>
                    <th className="p-3 font-mono text-xs text-muted-foreground">Details</th>
                  </tr></thead>
                  <tbody>
                    {logs.map(log => (
                      <tr key={log.id} className={`border-b border-border/30 ${log.event_type.includes('disqualification') ? 'bg-destructive/10' : log.event_type === 'tab_switch' ? 'bg-accent/10' : ''}`}>
                        <td className="p-3 font-mono text-xs">{new Date(log.created_at).toLocaleTimeString()}</td>
                        <td className="p-3 font-mono text-xs">{log.team_id}</td>
                        <td className="p-3 font-mono text-xs">{log.event_type}</td>
                        <td className="p-3 font-mono text-xs text-muted-foreground max-w-[200px] truncate">{JSON.stringify(log.metadata)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;
