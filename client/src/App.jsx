import { useEffect, useState } from 'react';
import Interview from './components/Interview.jsx';
import Report from './components/Report.jsx';
import Header from './components/Header.jsx';
import { apiFetch } from './utils/api.js';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const ALL_TOPICS = ['React', 'Node.js', 'DSA', 'System Design', 'SQL'];
const ALL_DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Mixed'];
const ALL_COUNTS = [3, 5, 8, 10];
const STORAGE_KEY = 'aiVoiceMockInterviewSessionId';
function App() {
  const [topics, setTopics] = useState([]);
  const [difficulty, setDifficulty] = useState('Mixed');
  const [count, setCount] = useState(5);
  const [screen, setScreen] = useState('setup');
  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reportSessionId, setReportSessionId] = useState(null);
  const [reportBack, setReportBack] = useState('setup');
  const [pastSessions, setPastSessions] = useState([]);
  const [pastLoading, setPastLoading] = useState(false);
  useEffect(() => {
    const savedId = window.localStorage.getItem(STORAGE_KEY);
    if (!savedId) {
      return;
    }
    async function loadSavedSession() {
      setLoading(true);
      try {
        const sessionResponse = await apiFetch(`${API_URL}/api/sessions/${savedId}`);
        if (!sessionResponse.ok) {
          window.localStorage.removeItem(STORAGE_KEY);
          return;
        }
        const sessionData = await sessionResponse.json();
        const questionsResponse = await apiFetch(`${API_URL}/api/sessions/${savedId}/questions`);
        const questionsData = await questionsResponse.json();
        setSession(sessionData.session);
        setQuestions(questionsData.questions || []);
        setTopics(sessionData.session.topics || []);
        setDifficulty(sessionData.session.difficulty || 'Mixed');
        setCount(sessionData.session.questionCount || 5);
        setScreen('created');
      } catch (err) {
        setError('Saved session could not be loaded. Please start a new interview.');
      } finally {
        setLoading(false);
      }
    }
    loadSavedSession();
  }, []);
  useEffect(() => {
    if (screen !== 'setup') {
      return;
    }
    async function loadPastSessions() {
      setPastLoading(true);
      try {
        const response = await apiFetch(`${API_URL}/api/sessions`);
        const data = await response.json();
        const list = data.sessions || [];
        const withScores = await Promise.all(list.map(async (item) => {
          try {
            const reportResponse = await apiFetch(`${API_URL}/api/sessions/${item._id}/report`);
            const reportData = await reportResponse.json();
            return { ...item, overallScore: reportData.overallScore === undefined ? null : reportData.overallScore };
          } catch (err) {
            return { ...item, overallScore: null };
          }
        }));
        setPastSessions(withScores);
      } catch (err) {
        setPastSessions([]);
      } finally {
        setPastLoading(false);
      }
    }
    loadPastSessions();
  }, [screen]);
  function toggleTopic(topic) {
    if (topics.includes(topic)) {
      setTopics(topics.filter((item) => item !== topic));
    } else {
      setTopics([...topics, topic]);
    }
  }
  async function confirmStart() {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch(`${API_URL}/api/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topics, difficulty, count })
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Session could not be created.');
        return;
      }
      setSession(data.session);
      setQuestions(data.questions || []);
      window.localStorage.setItem(STORAGE_KEY, data.session._id);
      setScreen('created');
    } catch (err) {
      setError(err.message || 'Server could not be reached. Please check that the server is running and try again.');
    } finally {
      setLoading(false);
    }
  }
  function startNewInterview() {
    window.localStorage.removeItem(STORAGE_KEY);
    setSession(null);
    setQuestions([]);
    setError('');
    setScreen('setup');
  }
  function openReport(id, backScreen) {
    setReportSessionId(id);
    setReportBack(backScreen);
    setScreen('report');
  }
  if (screen === 'report' && reportSessionId) {
    return <Report sessionId={reportSessionId} apiUrl={API_URL} onBack={() => setScreen(reportBack)} />;
  }
  if (screen === 'interview' && session) {
    return <Interview session={session} questions={questions} apiUrl={API_URL} onExit={() => setScreen('created')} onSetup={startNewInterview} onViewReport={() => openReport(session._id, 'created')} />;
  }
  if (screen === 'created' && session) {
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
              <button type="button" onClick={() => setScreen('interview')}>Start Interview</button>
              <button type="button" className="btn-secondary" onClick={startNewInterview}>Start a new interview</button>
            </div>
          </div>
        </div>
      </>
    );
  }
  if (screen === 'summary') {
    return (
      <>
        <Header info={topics.join(', ') + ' — ' + count + ' questions'} />
        <div className="container">
          <div className="card">
            <h2>Summary</h2>
            <p>Topics: {topics.join(', ')}</p>
            <p>Difficulty: {difficulty}</p>
            <p>Question count: {count}</p>
            <p>Questions come from the mock provider.</p>
            {error && <p role="alert" className="error">{error}</p>}
            <div className="card-actions">
              <button type="button" onClick={confirmStart} disabled={loading}>{loading ? 'Creating...' : 'Confirm Start'}</button>
              <button type="button" className="btn-secondary" onClick={() => setScreen('setup')} disabled={loading}>Back / Edit</button>
            </div>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <Header info={null} />
      <div className="container">
        <div className="card">
          <h2>Setup your interview</h2>
          {loading && <p>Loading saved session...</p>}
          {error && <p role="alert" className="error">{error}</p>}
          <fieldset>
            <legend>Topics</legend>
            <div className="chips">
              {ALL_TOPICS.map((topic) => (
                <label key={topic} className="chip">
                  <input type="checkbox" checked={topics.includes(topic)} onChange={() => toggleTopic(topic)} />
                  {topic}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Difficulty</legend>
            <div className="chips">
              {ALL_DIFFICULTIES.map((level) => (
                <label key={level} className="chip">
                  <input type="radio" name="difficulty" value={level} checked={difficulty === level} onChange={() => setDifficulty(level)} />
                  {level}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="count">Question count</label>
            <select id="count" value={count} onChange={(event) => setCount(Number(event.target.value))}>
              {ALL_COUNTS.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
          </div>
          <div className="card-actions">
            <button type="button" onClick={() => setScreen('summary')} disabled={topics.length === 0}>Start</button>
          </div>
        </div>
        <div className="card">
          <h3>Past Interviews</h3>
          {pastLoading ? (
            <p>Loading past interviews...</p>
          ) : pastSessions.length === 0 ? (
            <p>No interviews yet — start your first one.</p>
          ) : (
            pastSessions.map((item) => (
              <div key={item._id} className="history-row">
                <p>{new Date(item.createdAt).toLocaleString('en-IN')} — Topics: {item.topics.join(', ')}, Difficulty: {item.difficulty}, Status: {item.status}, Questions: {item.questionCount}, Overall: {item.overallScore === null || item.overallScore === undefined ? 'Not evaluated' : item.overallScore + ' / 10'}</p>
                <button type="button" onClick={() => openReport(item._id, 'setup')}>View Report</button>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
export default App;
