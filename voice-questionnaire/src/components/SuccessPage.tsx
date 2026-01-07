import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { apiClient } from '../services/QuestionnaireApiClient';

export const SuccessPage: React.FC = () => {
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
    backgroundColor: '#d4edda',
    border: '2px solid #28a745',
    borderRadius: '12px',
    boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
    }}>
    <div style={{ fontSize: '5rem', marginBottom: '1rem' }}>✅</div>
    <h1 style={{ color: '#28a745', marginBottom: '1rem' }}>
    Success!
    </h1>
    <p style={{ fontSize: '1.2rem', color: '#155724', marginBottom: '2rem' }}>
    Thank you for completing the health questionnaire.
    </p>
        <div style={{
        backgroundColor: '#ffffff',
        padding: '2rem',
        borderRadius: '8px',
        marginBottom: '2rem',
        textAlign: 'left'
        }}>
        <h2 style={{ marginBottom: '1.5rem', color: '#333' }}>Your Responses</h2>
        {Object.entries(responses).length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {Object.entries(responses).map(([questionId, answer]) => (
                <div 
                key={questionId}
                style={{
                    padding: '1rem',
                    backgroundColor: '#f8f9fa',
                    borderRadius: '6px',
                    borderLeft: '4px solid #28a745'
                }}
                >
                <strong style={{ color: '#333' }}>Question {questionId}:</strong>
                <span style={{ marginLeft: '0.5rem', color: '#666' }}>{answer}</span>
                </div>
            ))}
            </div>
        ) : (
            <p style={{ color: '#666' }}>No responses recorded.</p>
        )}
        </div>

        {/* <button
        onClick={() => navigate('/')}
        style={{
            padding: '1rem 2rem',
            fontSize: '1.1rem',
            fontWeight: '600',
            backgroundColor: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            transition: 'all 0.3s ease'
        }}
        >
        Start New Questionnaire
        </button> */}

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
