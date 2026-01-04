import { ErrorBoundary } from './components/ErrorBoundary';
import { QuestionnairePage } from './components/QuestionnairePage';
import './App.css';

function App() {
  return (
    <ErrorBoundary>
      <div className="App">
        <QuestionnairePage />
      </div>
    </ErrorBoundary>
  );
}

export default App;