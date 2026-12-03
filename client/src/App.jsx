import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import SetupPage from './pages/SetupPage.jsx';
import SessionPage from './pages/SessionPage.jsx';
import Interview from './components/Interview.jsx';
import AnswersPage from './pages/AnswersPage.jsx';
import CompletePage from './pages/CompletePage.jsx';
import Report from './components/Report.jsx';
import { API_URL } from './config.js';
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SetupPage apiUrl={API_URL} />} />
        <Route path="/session/:id" element={<SessionPage apiUrl={API_URL} />} />
        <Route path="/interview/:id" element={<Interview apiUrl={API_URL} />} />
        <Route path="/session/:id/answers" element={<AnswersPage apiUrl={API_URL} />} />
        <Route path="/session/:id/complete" element={<CompletePage apiUrl={API_URL} />} />
        <Route path="/report/:id" element={<Report apiUrl={API_URL} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;
