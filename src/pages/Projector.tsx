import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useRoundState } from '@/hooks/useRoundState';
import { useBackgroundMusic } from '@/hooks/useBackgroundMusic';
import { CircularTimer } from '@/components/competition/CircularTimer';
import { IntroVideo } from '@/components/competition/IntroVideo';
import { MuteButton } from '@/components/competition/MuteButton';
import { useServerTimer } from '@/hooks/useServerTimer';
import { Zap } from 'lucide-react';

const Projector = () => {
  const { activeRound } = useRoundState();
  const { isMuted, toggleMute, play } = useBackgroundMusic();
  const [showIntro, setShowIntro] = useState(true);
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);

  const handleIntroEnd = useCallback(() => {
    setShowIntro(false);
    play();
  }, [play]);

  // Auto-fetch question whenever round state changes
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
  }, [activeRound?.round_number, activeRound?.current_question, activeRound?.status]);

  const roundLabel = (n: number) => n === 4 ? 'Final Round' : `Round ${n}`;

  if (showIntro) {
    return <IntroVideo onVideoEnd={handleIntroEnd} />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-10" />
      <div className="absolute inset-0 scanline" />

      <MuteButton isMuted={isMuted} onToggle={toggleMute} />

      <AnimatePresence mode="wait">
        {!activeRound && (
          <motion.div key="waiting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center">
            <Zap className="w-24 h-24 text-primary mx-auto mb-8" style={{ filter: 'drop-shadow(0 0 30px hsl(var(--primary)))' }} />
            <h1 className="font-display text-7xl md:text-8xl font-black uppercase text-gradient-neon mb-6">The Prompters</h1>
            <p className="font-mono text-2xl text-muted-foreground animate-pulse-neon">Competition will begin shortly...</p>
          </motion.div>
        )}

        {activeRound?.status === 'countdown' && (
          <motion.div key="countdown" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center">
            <h2 className="font-display text-6xl md:text-7xl text-primary neon-glow uppercase mb-6">{roundLabel(activeRound.round_number)}</h2>
            <p className="font-mono text-3xl text-muted-foreground animate-pulse-neon">Starting...</p>
          </motion.div>
        )}

        {activeRound?.status === 'active' && currentQuestion && (
          <ProjectorQuestion question={currentQuestion} round={activeRound} />
        )}

        {activeRound?.status === 'completed' && (
          <motion.div key="completed" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="text-center">
            <h2 className="font-display text-6xl md:text-7xl text-primary neon-glow uppercase mb-6">{roundLabel(activeRound.round_number)} Complete</h2>
            <p className="font-mono text-2xl text-muted-foreground animate-pulse-neon mt-4">Results are being evaluated...</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

function ProjectorQuestion({ question, round }: { question: any; round: any }) {
  const { timeLeft } = useServerTimer({
    questionStartedAt: round.question_started_at,
    timerSeconds: question.timer_seconds,
    isActive: true,
  });

  const roundLabel = round.round_number === 4 ? 'Final' : `Round ${round.round_number}`;
  const isAIRound = round.round_number === 3 || round.round_number === 4;

  return (
    <motion.div
      key={`q-${round.round_number}-${question.question_number}`}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -30 }}
      className="text-center w-full max-w-6xl px-8"
    >
      <div className="flex items-center justify-between mb-10">
        <span className="font-mono text-2xl text-muted-foreground">
          {roundLabel} • Question {question.question_number}
        </span>
        <CircularTimer timeLeft={timeLeft} totalTime={question.timer_seconds} size={120} />
      </div>

      {/* MCQ: Show 4 images as A/B/C/D grid */}
      {question.question_type === 'image_mcq' && question.options && (
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mb-10">
          {question.question_text && (
            <div className="glass-panel neon-border p-8 rounded-3xl mb-8 max-w-4xl mx-auto">
              <h2 className="font-display text-4xl md:text-5xl text-foreground leading-tight text-center">{question.question_text}</h2>
            </div>
          )}
          <div className="grid grid-cols-2 gap-6 max-w-5xl mx-auto">
            {['A', 'B', 'C', 'D'].map(label => (
              <div key={label} className="relative">
                <div className="absolute -top-4 -left-4 z-10 w-12 h-12 rounded-full bg-primary flex items-center justify-center shadow-lg">
                  <span className="font-display text-2xl font-black text-primary-foreground">{label}</span>
                </div>
                <img
                  src={(question.options as any)[label]}
                  alt={`Option ${label}`}
                  className="w-full h-[30vh] object-cover rounded-2xl border-2 border-border shadow-xl"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                />
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Standard single image */}
      {question.question_type !== 'image_mcq' && question.image_url && (
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mb-10">
          <img
            src={question.image_url}
            alt="Question"
            className="max-h-[65vh] mx-auto rounded-3xl border-2 border-border shadow-2xl"
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
          />
        </motion.div>
      )}

      {question.question_type === 'text_hint' && question.question_text && (
        <div className="glass-panel neon-border p-10 rounded-3xl mb-10 max-w-4xl mx-auto">
          <p className="font-mono text-sm text-muted-foreground uppercase tracking-wider mb-4">Text Hint</p>
          <h2 className="font-display text-5xl md:text-6xl text-foreground leading-tight">{question.question_text}</h2>
        </div>
      )}

      <div className="glass-panel p-6 rounded-xl inline-block">
        <p className="font-mono text-lg text-muted-foreground">
          {question.question_type === 'image_mcq' ? '🔲 Select the correct option (A, B, C, or D)' :
           isAIRound ? '🤖 Use AI to recreate this image & upload' : '🔍 Search & upload this image'}
        </p>
      </div>
    </motion.div>
  );
}

export default Projector;
