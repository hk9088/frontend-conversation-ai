export const LoadingSpinner: React.FC<{ message?: string }> = ({ message }) => (
  <div style={{ textAlign: 'center', padding: '2rem' }}>
    <div className="spinner"></div>
    {message && <p>{message}</p>}
  </div>
);
