import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Header from '../components/Header.jsx';
import { apiFetch } from '../utils/api.js';
import { STORAGE_KEY } from '../config.js';
function SessionPage({ apiUrl }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const headingRef = useRef(null);
  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  useEffect(() => {
    async function loadSession() {
      setLoading(true);
      setError('');
      setNotFound(false);
      try {
        const sessionResponse = await apiFetch(`${apiUrl}/api/sessions/${id}`);
        const sessionData = await sessionResponse.json();
        if (!sessionResponse.ok) {
          if (sessionResponse.status === 404) {
            setNotFound(true);
          } else {
            setError(sessionData.error || 'Session could not be loaded.');
          }
          window.localStorage.removeItem(STORAGE_KEY);
          return;
        }
        const questionsResponse = await apiFetch(`${apiUrl}/api/sessions/${id}/questions`);
        const questionsData = await questionsResponse.json();
        setSession(sessionData.session);
        setQuestions(questionsData.questions || []);
        const answersResponse = await apiFetch(`${apiUrl}/api/sessions/${id}/answers`);
        const answersData = await answersResponse.json();
        if (answersResponse.ok) {
          setAnswers(answersData.answers || []);
        }
      } catch (err) {
        setError(err.message || 'Server could not be reached. Please check that the server is running and try again.');
      } finally {
        setLoading(false);
      }
    }
    loadSession();
  }, [id, apiUrl]);
  function backToHome() {
    navigate('/');
  }
  useEffect(() => {
    if (!loading && headingRef.current) {
      headingRef.current.focus();
    }
  }, [loading]);
  if (loading) {
    return (
      <>
        <Header info={null} />
        <div className="container">
          <div className="card">
            <h2 ref={headingRef} tabIndex={-1}>Session Created</h2>
            <div className="skeleton"></div>
            <div className="skeleton"></div>
            <p>Loading session...</p>
          </div>
        </div>
      </>
    );
  }
  if (notFound) {
    return (
      <>
        <Header info={null} />
        <div className="container">
          <div className="card">
            <h2 ref={headingRef} tabIndex={-1}>Session Created</h2>
            <p>Session id: <span className="session-id">{id}</span></p>
            <p role="alert" className="error">Session not found</p>
            <div className="card-actions">
              <button type="button" onClick={backToHome}>Back to Home</button>
            </div>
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
            <h2 ref={headingRef} tabIndex={-1}>Session Created</h2>
            <p>Session id: <span className="session-id">{id}</span></p>
            <p role="alert" className="error">{error || 'Session could not be loaded.'}</p>
            <div className="card-actions">
              <button type="button" onClick={backToHome}>Back to Home</button>
            </div>
          </div>
        </div>
      </>
    );
  }
  const isCompleted = session.status === 'completed';
  const inProgress = !isCompleted && answers.length > 0;
  return (
    <>
      <Header info={session.topics.join(', ') + ' — ' + session.questionCount + ' questions'} />
      <div className="container">
        <div className="card">
          <h2 ref={headingRef} tabIndex={-1}>Session Created</h2>
          <p>Session id: <span className="session-id">{session._id}</span></p>
          <p>Topics: {session.topics.join(', ')}</p>
          <p>Difficulty: {session.difficulty}</p>
          <p>Questions: {session.questionCount}</p>
          <p>Created: {new Date(session.createdAt).toLocaleString('en-IN')}</p>
          <p>Status: {isCompleted ? 'Completed' : inProgress ? 'In Progress' : 'Not started'}</p>
          <ol>
            {questions.map((question, questionIndex) => (
              <li key={question._id || question.questionId}>Q{questionIndex + 1} — Topic: {question.topic} — Difficulty: {question.difficulty} — {question.questionText}</li>
            ))}
          </ol>
          <div className="card-actions">
            {!isCompleted && (
              <button type="button" onClick={() => navigate('/interview/' + session._id)}>{inProgress ? 'Resume' : 'Start Interview'}</button>
            )}
            <button type="button" className="btn-secondary" onClick={() => navigate('/session/' + session._id + '/answers')}>View Answers</button>
            <button type="button" className="btn-secondary" onClick={backToHome}>Back to Home</button>
          </div>
        </div>
      </div>
    </>
  );
}
export default SessionPage;
