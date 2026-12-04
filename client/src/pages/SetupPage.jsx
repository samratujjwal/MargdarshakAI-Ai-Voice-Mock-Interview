import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header.jsx';
import { apiFetch } from '../utils/api.js';
import { STORAGE_KEY } from '../config.js';
const ALL_TOPICS = ['React', 'Node.js', 'DSA', 'System Design', 'SQL'];
const ALL_DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Mixed'];
const ALL_COUNTS = [3, 5, 8, 10];
function SetupPage({ apiUrl }) {
  const navigate = useNavigate();
  const headingRef = useRef(null);
  useEffect(() => {
    if (headingRef.current) {
      headingRef.current.focus();
    }
  }, []);
  const [topics, setTopics] = useState([]);
  const [difficulty, setDifficulty] = useState('Mixed');
  const [count, setCount] = useState(5);
  const [view, setView] = useState('setup');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pastSessions, setPastSessions] = useState([]);
  const [pastLoading, setPastLoading] = useState(false);
  const [pastError, setPastError] = useState('');
  const [savedSession, setSavedSession] = useState(null);
  const [available, setAvailable] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [backendStatus, setBackendStatus] = useState('starting');
  const healthAttempts = useRef(0);
  const healthTimer = useRef(null);
  const healthActive = useRef(false);
  const healthCycle = useRef(0);
  useEffect(() => {
    if (view !== 'summary') {
      return;
    }
    async function loadAvailable() {
      try {
        const response = await apiFetch(`${apiUrl}/api/questions/available?topics=${encodeURIComponent(topics.join(','))}&difficulty=${encodeURIComponent(difficulty)}`);
        const data = await response.json();
        if (response.ok) {
          setAvailable(data.available);
        } else {
          setAvailable(null);
        }
      } catch (err) {
        setAvailable(null);
      }
    }
    loadAvailable();
  }, [view, apiUrl, topics, difficulty]);
  useEffect(() => {
    const savedId = window.localStorage.getItem(STORAGE_KEY);
    if (!savedId) {
      return;
    }
    async function loadSavedSession() {
      try {
        const response = await apiFetch(`${apiUrl}/api/sessions/${savedId}`);
        const data = await response.json();
        if (!response.ok) {
          window.localStorage.removeItem(STORAGE_KEY);
          return;
        }
        setSavedSession(data.session);
      } catch (err) {
        setSavedSession(null);
      }
    }
    loadSavedSession();
  }, [apiUrl]);
  function stopHealthPolling() {
    if (healthTimer.current) {
      clearInterval(healthTimer.current);
      healthTimer.current = null;
    }
  }
  async function checkBackendHealth(cycle, attempt) {
    if (cycle !== healthCycle.current) {
      return;
    }
    setBackendStatus('starting');
    try {
      const response = await apiFetch(`${apiUrl}/health`, { timeoutMs: 90000 });
      const data = await response.json();
      if (cycle !== healthCycle.current) {
        return;
      }
      if (response.ok && data.status === 'ok') {
        healthActive.current = true;
        stopHealthPolling();
        setBackendStatus('active');
      } else if (attempt >= 5 && !healthActive.current) {
        setBackendStatus('failed');
      }
    } catch (err) {
      if (attempt >= 5 && cycle === healthCycle.current && !healthActive.current) {
        setBackendStatus('failed');
      }
    }
  }
  function startHealthPolling() {
    stopHealthPolling();
    healthCycle.current += 1;
    healthActive.current = false;
    healthAttempts.current = 1;
    const cycle = healthCycle.current;
    checkBackendHealth(cycle, 1);
    healthTimer.current = setInterval(() => {
      if (healthActive.current || healthAttempts.current >= 5) {
        stopHealthPolling();
        return;
      }
      healthAttempts.current += 1;
      checkBackendHealth(cycle, healthAttempts.current);
    }, 10000);
  }
  function retryConnection() {
    startHealthPolling();
    loadPastSessions();
  }
  useEffect(() => {
    startHealthPolling();
    return () => stopHealthPolling();
  }, [apiUrl]);
  async function loadPastSessions() {
    setPastLoading(true);
    setPastError('');
    try {
      const response = await apiFetch(`${apiUrl}/api/sessions`);
      const data = await response.json();
      const list = data.sessions || [];
      setPastSessions(list.map((item) => ({
        ...item,
        overallScore: item.overallScore === undefined ? null : item.overallScore,
        answeredCount: item.answeredCount || 0,
        skippedCount: item.skippedCount || 0
      })));
    } catch (err) {
      setPastError(err.message || 'Past interviews could not be loaded. Please check that the server is running and try again.');
      setPastSessions([]);
    } finally {
      setPastLoading(false);
    }
  }
  async function deleteSession(sessionId) {
    try {
      const response = await apiFetch(`${apiUrl}/api/sessions/${sessionId}`, { method: 'DELETE' });
      if (!response.ok) {
        setPastError('Interview could not be deleted. Please try again.');
        return;
      }
      setPastSessions(pastSessions.filter((item) => item._id !== sessionId));
      if (savedSession && savedSession._id === sessionId) {
        setSavedSession(null);
      }
      if (window.localStorage.getItem(STORAGE_KEY) === sessionId) {
        window.localStorage.removeItem(STORAGE_KEY);
      }
      setDeleteId(null);
    } catch (err) {
      setPastError(err.message || 'Interview could not be deleted. Please try again.');
    }
  }
  useEffect(() => {
    if (view !== 'setup') {
      return;
    }
    loadPastSessions();
  }, [view, apiUrl]);
  function toggleTopic(topic) {
    if (topics.includes(topic)) {
      setTopics(topics.filter((item) => item !== topic));
    } else {
      setTopics([...topics, topic]);
    }
  }
  const trendSessions = pastSessions.filter((item) => item.overallScore !== null && item.overallScore !== undefined).slice(0, 5);
  async function confirmStart(override) {
    const createTopics = override ? override.topics : topics;
    const createDifficulty = override ? override.difficulty : difficulty;
    const createCount = override ? override.count : count;
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch(`${apiUrl}/api/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topics: createTopics, difficulty: createDifficulty, count: createCount })
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Session could not be created.');
        return;
      }
      window.localStorage.setItem(STORAGE_KEY, data.session._id);
      navigate('/session/' + data.session._id);
    } catch (err) {
      setError(err.message || 'Server could not be reached. Please check that the server is running and try again.');
    } finally {
      setLoading(false);
    }
  }
  if (view === 'summary') {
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
            {available !== null && available < count && (
              <p className="error">Only {available} questions are available for this selection (you asked for {count}).</p>
            )}
            {error && <p role="alert" className="error">{error}</p>}
            <div className="card-actions">
              <button type="button" onClick={() => confirmStart()} disabled={loading}>{loading ? 'Creating...' : 'Confirm Start'}</button>
              <button type="button" className="btn-secondary" onClick={() => setView('setup')} disabled={loading}>Back / Edit</button>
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
          <h3>How it works</h3>
          <ol>
            <li>Choose topics, difficulty and question count.</li>
            <li>Answer each question by voice (or type instead).</li>
            <li>Get scores, feedback and a full report.</li>
          </ol>
          <div className="card-actions">
            <button type="button" className="btn-secondary" onClick={() => confirmStart({ topics: ['React'], difficulty: 'Easy', count: 3 })} disabled={loading}>{loading ? 'Creating...' : 'Try a demo interview'}</button>
          </div>
        </div>
        <div className="card">
          <h3>Backend status</h3>
          {backendStatus === 'starting' && (
            <p aria-live="polite">Starting the backend — please wait, it can take up to a minute.</p>
          )}
          {backendStatus === 'active' && (
            <p aria-live="polite">Backend is active — you can start your mock interview.</p>
          )}
          {backendStatus === 'failed' && (
            <div>
              <p role="alert" className="error">Server could not be reached. Check that the server is running, then press Retry.</p>
              <button type="button" onClick={retryConnection}>Retry</button>
            </div>
          )}
        </div>
        <div className="card">
          <h2 ref={headingRef} tabIndex={-1}>Setup your interview</h2>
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
            <button type="button" onClick={() => setView('summary')} disabled={topics.length === 0}>Start</button>
          </div>
        </div>
        {savedSession && (
          <div className="card">
            <h3>Resume last interview</h3>
            <p>{new Date(savedSession.createdAt).toLocaleString('en-IN')} — Topics: {savedSession.topics.join(', ')}, Difficulty: {savedSession.difficulty}, Questions: {savedSession.questionCount}, Status: {savedSession.status}</p>
            <div className="card-actions">
              <button type="button" onClick={() => navigate('/session/' + savedSession._id)}>Resume last interview</button>
            </div>
          </div>
        )}
        <div className="card">
          <h3>Score trend</h3>
          {trendSessions.length < 2 ? (
            <p>No trend yet — complete at least 2 interviews to see your trend.</p>
          ) : (
            trendSessions.map((item) => (
              <div key={item._id}>
                <p>{new Date(item.createdAt).toLocaleString('en-IN')} — Overall {item.overallScore} / 10</p>
                <div className="score-bar"><div className="score-bar-fill" style={{ width: (item.overallScore * 10) + '%' }}></div></div>
              </div>
            ))
          )}
        </div>
        <div className="card">
          <h3>Past Interviews</h3>
          {pastLoading ? (
            <div>
              <div className="skeleton"></div>
              <div className="skeleton"></div>
              <p>Loading past interviews...</p>
            </div>
          ) : pastError && backendStatus !== 'failed' ? (
            <div>
              <p role="alert" className="error">{pastError}</p>
              <button type="button" onClick={retryConnection}>Retry</button>
            </div>
          ) : pastSessions.length === 0 ? (
            backendStatus === 'failed' ? null : <p>No interviews yet — start your first one.</p>
          ) : (
            pastSessions.map((item) => {
              const isCompleted = item.status === 'completed';
              const inProgress = !isCompleted && (item.answeredCount + item.skippedCount) > 0;
              const statusLabel = isCompleted ? 'Completed' : inProgress ? 'In Progress' : 'Not evaluated';
              const isEvaluated = item.overallScore !== null && item.overallScore !== undefined;
              return (
                <div key={item._id} className="history-row">
                  <p>{new Date(item.createdAt).toLocaleString('en-IN')} — Topics: {item.topics.join(', ')}, Difficulty: {item.difficulty}, Status: {statusLabel}, Questions: {item.questionCount}, Overall: {isEvaluated ? item.overallScore + ' / 10' : 'Not evaluated'}</p>
                  {isEvaluated && (
                    <button type="button" onClick={() => navigate('/report/' + item._id, { state: { from: '/' } })}>View Report</button>
                  )}
                  <button type="button" onClick={() => navigate('/session/' + item._id + '/answers')}>View Answers</button>
                  {inProgress && (
                    <button type="button" onClick={() => navigate('/interview/' + item._id)}>Resume</button>
                  )}
                  {deleteId === item._id ? (
                    <div>
                      <p>Delete this interview? This cannot be undone.</p>
                      <button type="button" onClick={() => deleteSession(item._id)}>Delete</button>
                      <button type="button" className="btn-secondary" onClick={() => setDeleteId(null)}>Cancel</button>
                    </div>
                  ) : (
                    <button type="button" className="btn-secondary" onClick={() => setDeleteId(item._id)}>Delete</button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </>
  );
}
export default SetupPage;
