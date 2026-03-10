import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useTeamSession } from '@/hooks/useTeamSession';
import { CircularTimer } from './CircularTimer';
import { useServerTimer } from '@/hooks/useServerTimer';
import { Check } from 'lucide-react';

interface MCQQuestionProps {
  roundNumber: number;
  questionNumber: number;
  totalQuestions: number;
  questionStartedAt: string | null;
  timerSeconds: number;
  questionText?: string | null;
  correctAnswer?: string | null;
  onSubmitted: () => void;
}

const optionLabels = ['A', 'B', 'C', 'D'];

export function MCQQuestion({
  roundNumber,
  questionNumber,
  totalQuestions,
  questionStartedAt,
  timerSeconds,
  questionText,
  correctAnswer,
  onSubmitted,
}: MCQQuestionProps) {
  const { session } = useTeamSession();
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const submittedRef = useRef(false);

  const { timeLeft, isExpired } = useServerTimer({
    questionStartedAt,
    timerSeconds,
    isActive: true,
  });

  // Reset on question change
  useEffect(() => {
    setSelected(null);
    setSubmitted(false);
    submittedRef.current = false;
  }, [questionNumber, roundNumber]);

  // Check if already submitted
  useEffect(() => {
    if (!session) return;
    supabase
      .from('submissions')
      .select('id')
      .eq('team_id', session.teamId)
      .eq('round_number', roundNumber)
      .eq('question_number', questionNumber)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setSubmitted(true);
          submittedRef.current = true;
        }
      });
  }, [session, roundNumber, questionNumber]);

  const handleSubmit = async (option: string | null) => {
    if (!session || submittedRef.current) return;
    submittedRef.current = true;

    const isCorrect = option === correctAnswer;
    await supabase.from('submissions').insert([{
      team_id: session.teamId,
      round_number: roundNumber,
      question_number: questionNumber,
      answer: option,
      image_url: null,
      is_correct: isCorrect,
      score: isCorrect ? 1 : 0,
      admin_approved: isCorrect,
    }]);

    setSubmitted(true);
    onSubmitted();
  };

  const handleSelect = (option: string) => {
    if (submitted || isExpired) return;
    setSelected(option);
    handleSubmit(option);
  };

  // Auto-submit on expire
  useEffect(() => {
    if (isExpired && !submittedRef.current) {
      handleSubmit(selected);
    }
  }, [isExpired]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center gap-6 w-full max-w-2xl mx-auto"
    >
      <div className="flex items-center justify-between w-full">
        <span className="font-mono text-sm text-muted-foreground">
          Question {questionNumber}/{totalQuestions}
        </span>
        <CircularTimer timeLeft={timeLeft} totalTime={timerSeconds} />
      </div>

      {/* Question text */}
      {questionText && (
        <div className="glass-panel neon-border p-6 w-full rounded-xl">
          <p className="font-mono text-xs text-muted-foreground uppercase tracking-wider mb-2">Question</p>
          <h3 className="font-display text-xl text-center text-foreground">{questionText}</h3>
        </div>
      )}

      <div className="glass-panel p-4 w-full rounded-xl text-center">
        <p className="font-mono text-xs text-muted-foreground mb-1">📺 Look at the projector screen for the images</p>
        <p className="font-mono text-xs text-primary">Select the correct option below</p>
      </div>

      {!submitted ? (
        <div className="grid grid-cols-2 gap-4 w-full">
          {optionLabels.map(label => (
            <motion.button
              key={label}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleSelect(label)}
              disabled={isExpired || submitted}
              className={`glass-panel p-6 rounded-xl text-center transition-all border-2 ${
                selected === label
                  ? 'border-primary bg-primary/10 neon-glow'
                  : 'border-border hover:border-primary/50'
              } ${isExpired ? 'opacity-50' : 'cursor-pointer'}`}
            >
              <span className="font-display text-4xl font-black text-foreground">{label}</span>
            </motion.button>
          ))}
        </div>
      ) : (
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="glass-panel neon-border p-8 rounded-xl text-center w-full"
        >
          <Check className="w-12 h-12 text-primary mx-auto mb-3" />
          <p className="font-display text-xl text-primary neon-glow">
            {selected ? `Selected: ${selected}` : 'Time expired'}
          </p>
          <p className="font-mono text-sm text-muted-foreground mt-2">Waiting for next question...</p>
        </motion.div>
      )}
    </motion.div>
  );
}
