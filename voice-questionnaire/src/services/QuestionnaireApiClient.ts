import axios, { AxiosInstance, AxiosError } from 'axios';
import { environment } from '../config/environment';
import {
  SessionStartResponse,
  QuestionResponse,
  ResponseSubmissionResult,
  ErrorResponse,
} from '../types/questionnaire';

class QuestionnaireApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: `${environment.apiBaseUrl}/questionnaire`,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError<ErrorResponse>) => {
        if (error.response?.data) {
          console.error('API Error:', error.response.data);
          throw new Error(error.response.data.message || 'An error occurred');
        }
        throw error;
      }
    );
  }

  async startSession(): Promise<SessionStartResponse> {
    const response = await this.client.post<SessionStartResponse>('/start');
    return response.data;
  }

  async getCurrentQuestion(sessionId: string): Promise<QuestionResponse> {
    const response = await this.client.get<QuestionResponse>(
      `/question/${sessionId}`
    );
    return response.data;
  }

  async getQuestionAudio(sessionId: string): Promise<Blob> {
    const response = await this.client.get(`/question/${sessionId}/audio`, {
      responseType: 'blob',
    });
    return response.data;
  }

  async getRetryAudio(sessionId: string, message: string): Promise<Blob> {
    const response = await this.client.get(`/retry/${sessionId}/audio`, {
      params: { message },
      responseType: 'blob',
    });
    return response.data;
  }

  async submitVoiceResponse(
    sessionId: string,
    audioBlob: Blob
  ): Promise<ResponseSubmissionResult> {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'response.wav');

    const response = await this.client.post<ResponseSubmissionResult>(
      `/response/${sessionId}`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  }

  async cancelSession(sessionId: string): Promise<Record<number, string>> {
    const response = await this.client.post<{ responses: Record<number, string> }>(
      `/cancel/${sessionId}`
    );
    return response.data.responses;
  }

  async getSessionResponses(sessionId: string): Promise<Record<number, string>> {
    const response = await this.client.get<Record<number, string>>(
      `/responses/${sessionId}`
    );
    return response.data;
  }
}

export const apiClient = new QuestionnaireApiClient();