import { ImageUploadQuestion } from './ImageUploadQuestion';
import { MCQQuestion } from './MCQQuestion';

interface Round1Props {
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

export function Round1({ question, questionStartedAt, totalQuestions, onSubmitted }: Round1Props) {
  if (question.question_type === 'image_mcq') {
    return (
      <MCQQuestion
        roundNumber={1}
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
      roundNumber={1}
      questionNumber={question.question_number}
      totalQuestions={totalQuestions}
      questionStartedAt={questionStartedAt}
      timerSeconds={question.timer_seconds}
      onSubmitted={onSubmitted}
    />
  );
}
