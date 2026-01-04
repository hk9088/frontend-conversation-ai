import { useState, useCallback } from 'react';
import { audioRecordingService } from '../services/AudioRecordingService';

interface UseAudioRecorderOptions {
  onSilenceDetected?: (blob: Blob) => void;
}

export const useAudioRecorder = (options?: UseAudioRecorderOptions) => {
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startRecording = useCallback(async () => {
    try {
      setError(null);
      await audioRecordingService.startRecording(
        options?.onSilenceDetected 
          ? async (blob) => {
              setIsRecording(false);
              if (options.onSilenceDetected) {
                options.onSilenceDetected(blob);
              }
            }
          : undefined
      );
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording:', err);
      setError(
        err instanceof Error ? err.message : 'Failed to start recording'
      );
      setIsRecording(false);
    }
  }, [options]);

  const stopRecording = useCallback(async (): Promise<Blob> => {
    try {
      const audioBlob = await audioRecordingService.stopRecording();
      setIsRecording(false);
      return audioBlob;
    } catch (err) {
      console.error('Failed to stop recording:', err);
      setError(err instanceof Error ? err.message : 'Failed to stop recording');
      setIsRecording(false);
      throw err;
    }
  }, []);

  const resetError = useCallback(() => {
    setError(null);
  }, []);

  return {
    isRecording,
    error,
    startRecording,
    stopRecording,
    resetError,
  };
};