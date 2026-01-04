class AudioRecordingService {
  private mediaStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private silenceDetectionInterval: number | null = null;
  private consecutiveSilenceChecks: number = 0;
  private onSilenceCallback: ((blob: Blob) => void) | null = null;
  private analyser: AnalyserNode | null = null;
  private microphone: MediaStreamAudioSourceNode | null = null;

  // Simpler thresholds
  private readonly SILENCE_THRESHOLD = 100; // Energy threshold (0-255 scale)
  private readonly CONSECUTIVE_SILENCE_CHECKS = 10; // 20 checks * 100ms = 2 seconds
  private readonly MIN_RECORDING_CHECKS = 10; // 10 checks * 100ms = 1 second minimum
  private readonly CHECK_INTERVAL = 100; // Check every 100ms
  
  private recordingChecks: number = 0;
  private hasDetectedSound: boolean = false;
  private isStopping: boolean = false;

  async startRecording(onSilenceDetected?: (blob: Blob) => void): Promise<void> {
    try {
      console.log('🎙️ Starting recording...');
      this.isStopping = false;
      this.recordingChecks = 0;
      this.consecutiveSilenceChecks = 0;
      this.hasDetectedSound = false;

      // Request microphone access
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      // Create audio context for silence detection
      this.audioContext = new AudioContext({ sampleRate: 16000 });
      this.microphone = this.audioContext.createMediaStreamSource(this.mediaStream);
      
      // Create analyser for volume detection
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.5;
      this.microphone.connect(this.analyser);

      // Create MediaRecorder for actual recording
      const options = { mimeType: 'audio/webm' };
      this.mediaRecorder = new MediaRecorder(this.mediaStream, options);
      this.audioChunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = async () => {
        if (this.audioChunks.length === 0) {
          console.warn('⚠️ No audio chunks recorded');
          return;
        }

        const webmBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
        console.log('⏹️ Recording stopped, WebM size:', webmBlob.size, 'bytes');
        
        try {
          const wavBlob = await this.convertToWav(webmBlob);
          console.log('✅ Converted to WAV, size:', wavBlob.size, 'bytes');
          
          if (this.onSilenceCallback && wavBlob.size > 1000) {
            console.log('📤 Calling silence callback');
            this.onSilenceCallback(wavBlob);
          } else {
            console.warn('⚠️ WAV blob too small or no callback');
          }
        } catch (error) {
          console.error('❌ Error converting audio:', error);
        }
      };

      // Start recording
      this.mediaRecorder.start(100);
      this.onSilenceCallback = onSilenceDetected || null;

      console.log('✅ Recording active');

      // Start silence detection if callback provided
      if (onSilenceDetected) {
        this.startSilenceDetection();
      }
    } catch (error) {
      console.error('❌ Failed to start recording:', error);
      throw new Error('Failed to access microphone. Please check permissions.');
    }
  }

  private startSilenceDetection(): void {
    console.log('👂 Starting silence detection');
    
    this.silenceDetectionInterval = window.setInterval(() => {
      if (!this.analyser || this.isStopping) return;

      this.recordingChecks++;

      // Get audio data
      const bufferLength = this.analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      this.analyser.getByteFrequencyData(dataArray);

      // Calculate average energy level (simpler method)
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += dataArray[i];
      }
      const averageEnergy = sum / bufferLength;

      // Log every 20 checks (every 2 seconds)
      if (this.recordingChecks % 20 === 0) {
        console.log(
          `📊 Energy: ${averageEnergy.toFixed(2)} | ` +
          `Silence checks: ${this.consecutiveSilenceChecks} | ` +
          `Has sound: ${this.hasDetectedSound} | ` +
          `Duration: ${(this.recordingChecks * this.CHECK_INTERVAL / 1000).toFixed(1)}s`
        );
      }

      // Check if we have sound
      if (averageEnergy > this.SILENCE_THRESHOLD) {
        // Sound detected!
        this.consecutiveSilenceChecks = 0;
        
        if (!this.hasDetectedSound) {
          console.log('🔊 First sound detected! Energy:', averageEnergy.toFixed(2));
          this.hasDetectedSound = true;
        }
      } else {
        // Silence detected
        this.consecutiveSilenceChecks++;
      }

      // Check if we should stop
      if (
        this.hasDetectedSound && 
        this.recordingChecks >= this.MIN_RECORDING_CHECKS &&
        this.consecutiveSilenceChecks >= this.CONSECUTIVE_SILENCE_CHECKS
      ) {
        const silenceDuration = (this.consecutiveSilenceChecks * this.CHECK_INTERVAL / 1000).toFixed(1);
        console.log(`🤫 Silence detected for ${silenceDuration}s - stopping recording`);
        this.handleSilenceDetected();
      }
    }, this.CHECK_INTERVAL);
  }

  private async handleSilenceDetected(): Promise<void> {
    if (this.isStopping) {
      console.log('⚠️ Already stopping, ignoring duplicate call');
      return;
    }

    this.isStopping = true;
    console.log('🛑 Handling silence detection - stopping recording');

    if (this.silenceDetectionInterval) {
      clearInterval(this.silenceDetectionInterval);
      this.silenceDetectionInterval = null;
    }

    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.stop();
    }

    // Don't cleanup here - let onstop handle it
  }

  async stopRecording(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      console.log('✋ Manual stop recording called');

      if (this.silenceDetectionInterval) {
        clearInterval(this.silenceDetectionInterval);
        this.silenceDetectionInterval = null;
      }

      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        reject(new Error('No active recording'));
        return;
      }

      this.mediaRecorder.onstop = async () => {
        try {
          const webmBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
          console.log('⏹️ Manual stop - WebM blob size:', webmBlob.size);
          
          const wavBlob = await this.convertToWav(webmBlob);
          console.log('✅ Manual stop - WAV blob size:', wavBlob.size);
          
          this.cleanupResources();
          resolve(wavBlob);
        } catch (error) {
          console.error('❌ Error processing audio:', error);
          this.cleanupResources();
          reject(error);
        }
      };

      this.mediaRecorder.stop();
    });
  }

  private async convertToWav(webmBlob: Blob): Promise<Blob> {
    const audioContext = new AudioContext({ sampleRate: 16000 });
    
    try {
      const arrayBuffer = await webmBlob.arrayBuffer();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      
      console.log(`⏱️ Audio duration: ${audioBuffer.duration.toFixed(2)}s`);
      
      const channelData = audioBuffer.getChannelData(0);
      const pcm16 = this.floatTo16BitPCM(channelData);
      const wavBlob = this.encodeWAV(pcm16, audioBuffer.sampleRate);
      
      await audioContext.close();
      return wavBlob;
    } catch (error) {
      await audioContext.close();
      throw error;
    }
  }

  private floatTo16BitPCM(float32Array: Float32Array): ArrayBuffer {
    const buffer = new ArrayBuffer(float32Array.length * 2);
    const view = new DataView(buffer);
    let offset = 0;

    for (let i = 0; i < float32Array.length; i++, offset += 2) {
      const sample = Math.max(-1, Math.min(1, float32Array[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    }

    return buffer;
  }

  private encodeWAV(samples: ArrayBuffer, sampleRate: number): Blob {
    const buffer = new ArrayBuffer(44 + samples.byteLength);
    const view = new DataView(buffer);

    this.writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + samples.byteLength, true);
    this.writeString(view, 8, 'WAVE');
    this.writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    this.writeString(view, 36, 'data');
    view.setUint32(40, samples.byteLength, true);

    const samplesView = new Uint8Array(samples);
    new Uint8Array(buffer, 44).set(samplesView);

    return new Blob([buffer], { type: 'audio/wav' });
  }

  private writeString(view: DataView, offset: number, text: string): void {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  }

  private cleanupResources(): void {
    console.log('🧹 Cleaning up resources');

    if (this.microphone) {
      this.microphone.disconnect();
      this.microphone = null;
    }

    if (this.analyser) {
      this.analyser.disconnect();
      this.analyser = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }

    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
      this.audioContext = null;
    }

    this.audioChunks = [];
    this.onSilenceCallback = null;
    this.hasDetectedSound = false;
    this.isStopping = false;
    this.recordingChecks = 0;
    this.consecutiveSilenceChecks = 0;
  }
}

export const audioRecordingService = new AudioRecordingService();