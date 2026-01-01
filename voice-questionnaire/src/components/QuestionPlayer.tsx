import { useEffect, useRef, useState } from "react";
import { getQuestionAudio } from "../api/questionnaireApi";

interface Props {
  sessionId: string;
  questionId: number; // add this
}

export default function QuestionPlayer({ sessionId, questionId }: Props) {
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    async function loadAudio() {
      const blob = await getQuestionAudio(sessionId);
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);

      // Attempt to play automatically
      setTimeout(() => {
        audioRef.current?.play().catch(() => {
          console.log("Autoplay blocked. Will play on user interaction.");
        });
      }, 100);
    }

    if (questionId) loadAudio();
  }, [sessionId, questionId]);

  if (!audioUrl) return <p>Loading question audio…</p>;

  return (
    <audio
      ref={audioRef}
      src={audioUrl}
      controls
      onEnded={() => console.log("Question audio finished")}
    />
  );
}
