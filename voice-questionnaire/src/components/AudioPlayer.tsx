
import { useEffect, useRef, useState } from 'react';
import { LoadingSpinner } from './LoadingSpinner';
import { apiClient } from '../services/QuestionnaireApiClient';

interface AudioPlayerProps {
  sessionId: string;
  questionId: number;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ sessionId, questionId }) => {
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    let mounted = true;

    const loadAudio = async () => {
      try {
        setLoading(true);
        setError(null);
        const blob = await apiClient.getQuestionAudio(sessionId);
        
        if (mounted) {
          const url = URL.createObjectURL(blob);
          setAudioUrl(url);
          setLoading(false);

          setTimeout(() => {
            audioRef.current?.play().catch((err) => {
              console.log('Autoplay blocked:', err);
            });
          }, 100);
        }
      } catch (err) {
        if (mounted) {
          console.error('Failed to load audio:', err);
          setError('Failed to load audio');
          setLoading(false);
        }
      }
    };

    loadAudio();

    return () => {
      mounted = false;
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [sessionId, questionId]);

  if (loading) return <LoadingSpinner message="Loading audio..." />;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;
  if (!audioUrl) return null;

  return (
    <audio
      ref={audioRef}
      src={audioUrl}
      controls
      style={{ width: '100%', marginBottom: '1rem' }}
    />
  );
};