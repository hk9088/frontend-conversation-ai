import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { QuestionnairePage } from './components/QuestionnairePage';
import { SuccessPage } from './components/SuccessPage';
import { FailedPage } from './components/FailedPage';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <div className="App">
          <Routes>
            <Route path="/" element={<QuestionnairePage />} />
            <Route path="/success" element={<SuccessPage />} />
            <Route path="/failed" element={<FailedPage />} />
          </Routes>
        </div>
      </ErrorBoundary>
    </BrowserRouter>
  );
}

export default App;