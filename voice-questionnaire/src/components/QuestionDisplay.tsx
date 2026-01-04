import { Question } from '../types/questionnaire';

interface QuestionDisplayProps {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
}

export const QuestionDisplay: React.FC<QuestionDisplayProps> = ({
  question,
  questionNumber,
  totalQuestions,
}) => (
  <div style={{ marginBottom: '1.5rem' }}>
    <p style={{ color: '#666', fontSize: '0.9rem' }}>
      Question {questionNumber} of {totalQuestions}
    </p>
    <h3 style={{ marginBottom: '1rem', lineHeight: '1.5' }}>{question.text}</h3>
  </div>
);