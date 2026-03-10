import { ImageUploadQuestion } from './ImageUploadQuestion';
import { MCQQuestion } from './MCQQuestion';

interface FinalRoundProps {
  question: {
    question_number: number;
    timer_seconds: number;
    question_text: string | null;
    question_type: string;
    correct_answer: string | null;
    options: any;
  };
  questionStartedAt: string | null;
  totalQuestions: number;
  onSubmitted: () => void;
}

export function FinalRound({ question, questionStartedAt, totalQuestions, onSubmitted }: FinalRoundProps) {
  if (question.question_type === 'image_mcq') {
    return (
      <MCQQuestion
        roundNumber={4}
        questionNumber={question.question_number}
        totalQuestions={totalQuestions}
        questionStartedAt={questionStartedAt}
        timerSeconds={question.timer_seconds}
        questionText={question.question_text}
        correctAnswer={question.correct_answer}
        onSubmitted={onSubmitted}
      />
    );
  }
  return (
    <ImageUploadQuestion
      roundNumber={4}
      questionNumber={question.question_number}
      totalQuestions={totalQuestions}
      questionStartedAt={questionStartedAt}
      timerSeconds={question.timer_seconds}
      showPromptField
      onSubmitted={onSubmitted}
    />
  );
}
