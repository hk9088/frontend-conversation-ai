import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { apiClient } from '../services/QuestionnaireApiClient';

export const FailedPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const sessionId = searchParams.get('sessionId');
  const [responses, setResponses] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) {
      navigate('/');
      return;
    }

    const loadResponses = async () => {
      try {
        const data = await apiClient.getSessionResponses(sessionId);
        setResponses(data);
      } catch (error) {
        console.error('Failed to load responses:', error);
      } finally {
        setLoading(false);
      }
    };

    loadResponses();
  }, [sessionId, navigate]);

  if (loading) {
    return (
      <div style={{ 
        maxWidth: '800px', 
        margin: '0 auto', 
        padding: '2rem',
        textAlign: 'center'
      }}>
        <p>Loading your results...</p>
      </div>
    );
  }

  return (
    <div style={{ 
      maxWidth: '800px', 
      margin: '0 auto', 
      padding: '2rem',
      textAlign: 'center'
    }}>
      <div style={{
        padding: '3rem 2rem',
        backgroundColor: '#fff3cd',
        border: '2px solid #ffc107',
        borderRadius: '12px',
        boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
      }}>
        <div style={{ fontSize: '5rem', marginBottom: '1rem' }}>⚠️</div>
        <h1 style={{ color: '#856404', marginBottom: '1rem' }}>
          Questionnaire Cancelled
        </h1>
        <p style={{ fontSize: '1.2rem', color: '#856404', marginBottom: '2rem' }}>
          You cancelled the questionnaire. Here are the questions you answered before cancelling.
        </p>
        
        {Object.entries(responses).length > 0 ? (
          <div style={{
            backgroundColor: '#ffffff',
            padding: '2rem',
            borderRadius: '8px',
            marginBottom: '2rem',
            textAlign: 'left'
          }}>
            <h2 style={{ marginBottom: '1.5rem', color: '#333' }}>
              Answered Questions ({Object.entries(responses).length})
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {Object.entries(responses).map(([questionId, answer]) => (
                <div 
                  key={questionId}
                  style={{
                    padding: '1rem',
                    backgroundColor: '#f8f9fa',
                    borderRadius: '6px',
                    borderLeft: '4px solid #ffc107'
                  }}
                >
                  <strong style={{ color: '#333' }}>Question {questionId}:</strong>
                  <span style={{ marginLeft: '0.5rem', color: '#666' }}>{answer}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{
            backgroundColor: '#ffffff',
            padding: '2rem',
            borderRadius: '8px',
            marginBottom: '2rem'
            }}>
            <p style={{ color: '#666' }}>No questions were answered before cancellation.</p>
            </div>
            )}
          <div style={{ 
      display: 'flex', 
      gap: '1rem', 
      justifyContent: 'center',
      flexWrap: 'wrap'
    }}>
      {/* <button
        onClick={() => navigate('/')}
        style={{
          padding: '1rem 2rem',
          fontSize: '1.1rem',
          fontWeight: '600',
          backgroundColor: '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          cursor: 'pointer',
          transition: 'all 0.3s ease'
        }}
      >
        Start New Questionnaire
      </button> */}
    </div>

    <p style={{ 
      marginTop: '1.5rem', 
      fontSize: '0.9rem', 
      color: '#666' 
    }}>
      Session ID: {sessionId}
    </p>
  </div>
</div>
);
};