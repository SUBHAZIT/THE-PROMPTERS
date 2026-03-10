import { ImageUploadQuestion } from './ImageUploadQuestion';
import { MCQQuestion } from './MCQQuestion';

interface Round2Props {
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

export function Round2({ question, questionStartedAt, totalQuestions, onSubmitted }: Round2Props) {
  if (question.question_type === 'image_mcq') {
    return (
      <MCQQuestion
        roundNumber={2}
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
      roundNumber={2}
      questionNumber={question.question_number}
      totalQuestions={totalQuestions}
      questionStartedAt={questionStartedAt}
      timerSeconds={question.timer_seconds}
      questionText={question.question_type === 'text_hint' ? question.question_text : undefined}
      onSubmitted={onSubmitted}
    />
  );
}
