import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Header from '../components/Header.jsx';
import { apiFetch } from '../utils/api.js';
import { STORAGE_KEY } from '../config.js';
function SessionPage({ apiUrl }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    async function loadSession() {
      setLoading(true);
      setError('');
      try {
        const sessionResponse = await apiFetch(`${apiUrl}/api/sessions/${id}`);
        const sessionData = await sessionResponse.json();
        if (!sessionResponse.ok) {
          window.localStorage.removeItem(STORAGE_KEY);
          setError(sessionData.error || 'Session could not be loaded.');
          return;
        }
        const questionsResponse = await apiFetch(`${apiUrl}/api/sessions/${id}/questions`);
        const questionsData = await questionsResponse.json();
        setSession(sessionData.session);
        setQuestions(questionsData.questions || []);
      } catch (err) {
        setError(err.message || 'Server could not be reached. Please check that the server is running and try again.');
      } finally {
        setLoading(false);
      }
    }
    loadSession();
  }, [id, apiUrl]);
  function startNewInterview() {
    window.localStorage.removeItem(STORAGE_KEY);
    navigate('/');
  }
  if (loading) {
    return (
      <>
        <Header info={null} />
        <div className="container">
          <div className="card">
            <h2>Session Created</h2>
            <p>Loading session...</p>
          </div>
        </div>
      </>
    );
  }
  if (error || !session) {
    return (
      <>
        <Header info={null} />
        <div className="container">
          <div className="card">
            <h2>Session Created</h2>
            <p>Session id: <span className="session-id">{id}</span></p>
            <p role="alert" className="error">{error || 'Session could not be loaded.'}</p>
            <div className="card-actions">
              <button type="button" onClick={() => navigate('/')}>Back to Setup</button>
            </div>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <Header info={session.topics.join(', ') + ' — ' + session.questionCount + ' questions'} />
      <div className="container">
        <div className="card">
          <h2>Session Created</h2>
          <p>Session id: <span className="session-id">{session._id}</span></p>
          <p>Topics: {session.topics.join(', ')}</p>
          <p>Difficulty: {session.difficulty}</p>
          <p>Questions: {session.questionCount}</p>
          <ol>
            {questions.map((question) => (
              <li key={question._id || question.questionId}>{question.questionText}</li>
            ))}
          </ol>
          <div className="card-actions">
            <button type="button" onClick={() => navigate('/interview/' + session._id)}>Start Interview</button>
            <button type="button" className="btn-secondary" onClick={startNewInterview}>Start a new interview</button>
          </div>
        </div>
      </div>
    </>
  );
}
export default SessionPage;
