export interface Question {
  id: number;
  text: string;
  validCategories: string[];
}

export interface SessionStartResponse {
  sessionId: string;
  message: string;
  expiresInSeconds: number;
}

export interface QuestionResponse {
  question: Question | null;
  message: string;
  completed: boolean;
  totalQuestions: number;
  currentQuestionNumber: number;
}

export interface ResponseSubmissionResult {
  status: string;
  message: string;
  transcript: string | null;
  nextQuestion: Question | null;
  completed: boolean;
  retriesRemaining: number;
  confidence: number;
  retryMessage: string | null;
  isSuccessful: boolean;
}

export interface ErrorResponse {
  error: string;
  message: string;
  timestamp: string;
  path: string;
}