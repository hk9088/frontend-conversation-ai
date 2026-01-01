import { useEffect, useState } from "react";
import {
  startSession,
  getCurrentQuestion,
  sendVoiceResponse,
} from "../api/questionnaireApi";
import QuestionPlayer from "../components/QuestionPlayer";
import VoiceRecorder from "../components/VoiceRecorder";

export default function QuestionnairePage() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [question, setQuestion] = useState<any>(null);
  const [completed, setCompleted] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function init() {
      const id = await startSession();
      setSessionId(id);

      const q = await getCurrentQuestion(id);
      setQuestion(q);
    }
    init();
  }, []);

  async function handleRecorded(audio: Blob) {
    if (!sessionId) return;
    setLoading(true);

    const result = await sendVoiceResponse(sessionId, audio);

    setTranscript(result.transcript || null);

    if (result.completed) {
      setCompleted(true);
    } else {
      const q = await getCurrentQuestion(sessionId);
      setQuestion(q);
    }

    setLoading(false);
  }

  if (!sessionId) return <p>Starting session…</p>;
  if (completed) return <h2>✅ Questionnaire Completed</h2>;

  return (
    <div>
      <h2>Health Questionnaire</h2>

      {question?.question && (
        <>
            <QuestionPlayer sessionId={sessionId} questionId={question.question.id} />
            <p>{question.question.text}</p>
        </>
        )}

      <VoiceRecorder onRecorded={handleRecorded} />

      {loading && <p>Processing your answer…</p>}

      {transcript && (
        <p>
          <strong>You said:</strong> {transcript}
        </p>
      )}
    </div>
  );
}
