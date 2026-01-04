import { useEffect, useRef, useState } from 'react';
import { LoadingSpinner } from './LoadingSpinner';
import { apiClient } from '../services/QuestionnaireApiClient';

interface AudioPlayerProps {
  sessionId: string;
  questionId: number;
  onAudioEnded?: () => void;
  autoPlay?: boolean;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ 
  sessionId, 
  questionId, 
  onAudioEnded,
  autoPlay = true 
}) => {
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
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

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;

    const handleEnded = () => {
      setIsPlaying(false);
      if (onAudioEnded) {
        onAudioEnded();
      }
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);

    if (autoPlay) {
      const playTimeout = setTimeout(() => {
        audio.play().catch((err) => {
          console.log('Autoplay blocked:', err);
        });
      }, 500);

      return () => {
        clearTimeout(playTimeout);
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('play', handlePlay);
        audio.removeEventListener('pause', handlePause);
      };
    }

    return () => {
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
    };
  }, [audioUrl, autoPlay, onAudioEnded]);

  if (loading) return <LoadingSpinner message="Loading question..." />;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;
  if (!audioUrl) return null;

  return (
    <div style={{ marginBottom: '1rem' }}>
      <audio
        ref={audioRef}
        src={audioUrl}
        controls
        style={{ width: '100%' }}
      />
      {isPlaying && (
        <p style={{ color: '#007bff', fontSize: '0.9rem', marginTop: '0.5rem' }}>
          🔊 Playing question...
        </p>
      )}
    </div>
  );
};