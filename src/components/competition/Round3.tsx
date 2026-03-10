import { ImageUploadQuestion } from './ImageUploadQuestion';
import { MCQQuestion } from './MCQQuestion';

interface Round3Props {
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

export function Round3({ question, questionStartedAt, totalQuestions, onSubmitted }: Round3Props) {
  if (question.question_type === 'image_mcq') {
    return (
      <MCQQuestion
        roundNumber={3}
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
      roundNumber={3}
      questionNumber={question.question_number}
      totalQuestions={totalQuestions}
      questionStartedAt={questionStartedAt}
      timerSeconds={question.timer_seconds}
      showPromptField
      onSubmitted={onSubmitted}
    />
  );
}
