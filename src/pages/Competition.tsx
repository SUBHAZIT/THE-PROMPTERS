import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useTeamSession } from '@/hooks/useTeamSession';
import { useRoundState } from '@/hooks/useRoundState';
import { useAntiCheat } from '@/hooks/useAntiCheat';
import { useBackgroundMusic } from '@/hooks/useBackgroundMusic';
import { CountdownOverlay } from '@/components/competition/CountdownOverlay';
import { WaitingScreen } from '@/components/competition/WaitingScreen';
import { EliminationOverlay } from '@/components/competition/EliminationOverlay';
import { DisqualifiedOverlay } from '@/components/competition/DisqualifiedOverlay';
import { IntroVideo } from '@/components/competition/IntroVideo';
import { MuteButton } from '@/components/competition/MuteButton';
import { WarningNotice } from '@/components/competition/WarningNotice';
import { Round1 } from '@/components/competition/Round1';
import { Round2 } from '@/components/competition/Round2';
import { Round3 } from '@/components/competition/Round3';
import { FinalRound } from '@/components/competition/FinalRound';
import { Zap, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';

const Competition = () => {
  const navigate = useNavigate();
  const { session, logout } = useTeamSession();
  const { activeRound, rounds, loading } = useRoundState();
  useAntiCheat();
  const { isMuted, toggleMute, play } = useBackgroundMusic();

  const [showIntro, setShowIntro] = useState(true);
  const [showCountdown, setShowCountdown] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [eliminationState, setEliminationState] = useState<{ eliminated: boolean; qualified: boolean; round: number } | null>(null);
  const [warningCount, setWarningCount] = useState(0);
  const [qualifiedTeams, setQualifiedTeams] = useState<any[]>([]);
  const [isDisqualified, setIsDisqualified] = useState(false);

  useEffect(() => {
    if (!session) navigate('/');
  }, [session, navigate]);

  // Realtime team status (warnings + disqualification + existence check)
  useEffect(() => {
    if (!session) return;
    const fetchTeamStatus = async () => {
      const { data } = await supabase.from('teams').select('warning_count, status, suspicious_flag').eq('team_id', session.teamId).maybeSingle();
      if (!data) {
        // Team doesn't exist in DB — invalid session, force logout
        logout();
        navigate('/');
        return;
      }
      setWarningCount(data.warning_count);
      if (data.status === 'disqualified' || data.suspicious_flag) {
        setIsDisqualified(true);
      }
    };
    fetchTeamStatus();
    const channel = supabase
      .channel('team_status_watch')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'teams', filter: `team_id=eq.${session.teamId}` }, (payload: any) => {
        setWarningCount(payload.new.warning_count);
        if (payload.new.status === 'disqualified' || payload.new.suspicious_flag) {
          setIsDisqualified(true);
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [session, logout, navigate]);

  // Realtime qualified_teams — auto-refresh elimination status
  useEffect(() => {
    if (!session) return;
    const fetchQualified = async () => {
      const { data } = await supabase.from('qualified_teams').select('*');
      if (data) setQualifiedTeams(data);
    };
    fetchQualified();
    const channel = supabase
      .channel('qualified_teams_watch')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'qualified_teams' }, () => {
        fetchQualified();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [session]);

  const handleIntroEnd = useCallback(() => {
    setShowIntro(false);
    play();
  }, [play]);

  // Check elimination based on realtime qualifiedTeams + rounds
  useEffect(() => {
    if (!session || qualifiedTeams.length === 0) return;
    const completedRounds = rounds.filter(r => r.status === 'completed');
    if (completedRounds.length === 0) {
      setEliminationState(null);
      return;
    }

    const lastCompleted = completedRounds[completedRounds.length - 1];

    const qualifiedForRound = qualifiedTeams.filter(q => q.qualified_from_round === lastCompleted.round_number);
    if (qualifiedForRound.length === 0) {
      // No qualifications announced yet
      setEliminationState(null);
      return;
    }

    const isQualified = qualifiedForRound.some(q => q.team_id === session.teamId);
    setEliminationState({
      eliminated: !isQualified,
      qualified: isQualified,
      round: lastCompleted.round_number,
    });
  }, [session, qualifiedTeams, rounds]);

  // Only clear elimination for QUALIFIED teams when next round starts
  useEffect(() => {
    if (activeRound?.status === 'countdown' || activeRound?.status === 'active') {
      setEliminationState(prev => {
        // Only clear if the team was qualified, not eliminated
        if (prev && prev.qualified) return null;
        return prev; // Keep eliminated teams eliminated
      });
    }
  }, [activeRound?.status, activeRound?.round_number]);

  useEffect(() => {
    if (activeRound?.status === 'countdown') {
      setShowCountdown(true);
    }
  }, [activeRound?.status, activeRound?.round_number]);

  // Fetch current question + total count
  const [totalQuestions, setTotalQuestions] = useState(0);
  useEffect(() => {
    if (!activeRound || activeRound.status !== 'active') {
      setCurrentQuestion(null);
      return;
    }
    supabase.from('questions')
      .select('*')
      .eq('round_number', activeRound.round_number)
      .eq('question_number', activeRound.current_question || 1)
      .maybeSingle()
      .then(({ data }) => setCurrentQuestion(data));
    supabase.from('questions')
      .select('id', { count: 'exact', head: true })
      .eq('round_number', activeRound.round_number)
      .then(({ count }) => setTotalQuestions(count || 0));
  }, [activeRound?.round_number, activeRound?.current_question, activeRound?.status]);

  const handleCountdownComplete = useCallback(() => {
    setShowCountdown(false);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (!session) return null;
  if (isDisqualified) return <DisqualifiedOverlay />;
  if (showIntro) return <IntroVideo onVideoEnd={handleIntroEnd} />;
  if (loading) return <div className="min-h-screen flex items-center justify-center"><WaitingScreen message="Loading..." /></div>;

  // Eliminated teams ALWAYS see elimination overlay, qualified teams see it only between rounds
  if (eliminationState?.eliminated) {
    return <EliminationOverlay isEliminated={true} isQualified={false} roundNumber={eliminationState.round} />;
  }
  if (eliminationState?.qualified && (!activeRound || activeRound.status === 'completed' || activeRound.status === 'pending')) {
    return <EliminationOverlay isEliminated={false} isQualified={true} roundNumber={eliminationState.round} />;
  }

  return (
    <div className="min-h-screen relative">
      <div className="absolute inset-0 grid-bg opacity-10" />
      <MuteButton isMuted={isMuted} onToggle={toggleMute} />

      <header className="relative z-10 flex items-center justify-between p-4 border-b border-border/50">
        <div className="flex items-center gap-3">
          <Zap className="w-6 h-6 text-primary" />
          <span className="font-display text-sm uppercase tracking-wider text-gradient-neon">The Prompters</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-mono text-xs text-muted-foreground">{session.teamId} • Section {session.section}</span>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-muted-foreground hover:text-destructive">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <WarningNotice warningCount={warningCount} />

      {activeRound && (
        <CountdownOverlay isVisible={showCountdown} onComplete={handleCountdownComplete} roundNumber={activeRound.round_number} />
      )}

      <main className="relative z-10 p-6">
        {!activeRound && <WaitingScreen />}
        {activeRound?.status === 'countdown' && !showCountdown && <WaitingScreen message="Round starting..." />}

        {activeRound?.status === 'active' && activeRound.round_number === 1 && currentQuestion && (
          <Round1 question={currentQuestion} questionStartedAt={activeRound.question_started_at} totalQuestions={totalQuestions} onSubmitted={() => {}} />
        )}
        {activeRound?.status === 'active' && activeRound.round_number === 2 && currentQuestion && (
          <Round2 question={currentQuestion} questionStartedAt={activeRound.question_started_at} totalQuestions={totalQuestions} onSubmitted={() => {}} />
        )}
        {activeRound?.status === 'active' && activeRound.round_number === 3 && currentQuestion && (
          <Round3 question={currentQuestion} questionStartedAt={activeRound.question_started_at} totalQuestions={totalQuestions} onSubmitted={() => {}} />
        )}
        {activeRound?.status === 'active' && activeRound.round_number === 4 && currentQuestion && (
          <FinalRound question={currentQuestion} questionStartedAt={activeRound.question_started_at} totalQuestions={totalQuestions} onSubmitted={() => {}} />
        )}

        {activeRound?.status === 'completed' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
            <h2 className="font-display text-2xl text-primary neon-glow uppercase">
              {activeRound.round_number === 4 ? 'Final Round' : `Round ${activeRound.round_number}`} Complete
            </h2>
            <p className="font-mono text-sm text-muted-foreground">Results are being evaluated...</p>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default Competition;
