import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header.jsx';
import { apiFetch } from '../utils/api.js';
import { STORAGE_KEY } from '../config.js';
const ALL_TOPICS = ['React', 'Node.js', 'DSA', 'System Design', 'SQL'];
const ALL_DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Mixed'];
const ALL_COUNTS = [3, 5, 8, 10];
function SetupPage({ apiUrl }) {
  const navigate = useNavigate();
  const [topics, setTopics] = useState([]);
  const [difficulty, setDifficulty] = useState('Mixed');
  const [count, setCount] = useState(5);
  const [view, setView] = useState('setup');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pastSessions, setPastSessions] = useState([]);
  const [pastLoading, setPastLoading] = useState(false);
  useEffect(() => {
    const savedId = window.localStorage.getItem(STORAGE_KEY);
    if (savedId) {
      navigate('/session/' + savedId, { replace: true });
    }
  }, [navigate]);
  useEffect(() => {
    if (view !== 'setup') {
      return;
    }
    async function loadPastSessions() {
      setPastLoading(true);
      try {
        const response = await apiFetch(`${apiUrl}/api/sessions`);
        const data = await response.json();
        const list = data.sessions || [];
        const withScores = await Promise.all(list.map(async (item) => {
          try {
            const reportResponse = await apiFetch(`${apiUrl}/api/sessions/${item._id}/report`);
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
  }, [view, apiUrl]);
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
      const response = await apiFetch(`${apiUrl}/api/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topics, difficulty, count })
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
            {error && <p role="alert" className="error">{error}</p>}
            <div className="card-actions">
              <button type="button" onClick={confirmStart} disabled={loading}>{loading ? 'Creating...' : 'Confirm Start'}</button>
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
            <button type="button" onClick={() => setView('summary')} disabled={topics.length === 0}>Start</button>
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
                <button type="button" onClick={() => navigate('/report/' + item._id, { state: { from: '/' } })}>View Report</button>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
export default SetupPage;
