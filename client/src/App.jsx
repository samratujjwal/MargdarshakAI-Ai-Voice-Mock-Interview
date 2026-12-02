import { useEffect, useState } from 'react';
import Interview from './components/Interview.jsx';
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
  useEffect(() => {
    const savedId = window.localStorage.getItem(STORAGE_KEY);
    if (!savedId) {
      return;
    }
    async function loadSavedSession() {
      setLoading(true);
      try {
        const sessionResponse = await fetch(`${API_URL}/api/sessions/${savedId}`);
        if (!sessionResponse.ok) {
          window.localStorage.removeItem(STORAGE_KEY);
          return;
        }
        const sessionData = await sessionResponse.json();
        const questionsResponse = await fetch(`${API_URL}/api/sessions/${savedId}/questions`);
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
      const response = await fetch(`${API_URL}/api/sessions`, {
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
      setError('Server could not be reached. Please check that the server is running and try again.');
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
  if (screen === 'interview' && session) {
    return <Interview session={session} questions={questions} apiUrl={API_URL} onExit={() => setScreen('created')} onSetup={startNewInterview} />;
  }
  if (screen === 'created' && session) {
    return (
      <div className="container">
        <h1>AI Voice Mock Interview</h1>
        <h2>Session Created</h2>
        <p>Session id: {session._id}</p>
        <p>Topics: {session.topics.join(', ')}</p>
        <p>Difficulty: {session.difficulty}</p>
        <p>Questions: {session.questionCount}</p>
        <ol>
          {questions.map((question) => (
            <li key={question._id || question.questionId}>{question.questionText}</li>
          ))}
        </ol>
        <button type="button" onClick={() => setScreen('interview')}>Start Interview</button>
        <button type="button" onClick={startNewInterview}>Start a new interview</button>
      </div>
    );
  }
  if (screen === 'summary') {
    return (
      <div className="container">
        <h1>AI Voice Mock Interview</h1>
        <h2>Summary</h2>
        <p>Topics: {topics.join(', ')}</p>
        <p>Difficulty: {difficulty}</p>
        <p>Question count: {count}</p>
        <p>Questions come from the mock provider.</p>
        {error && <p role="alert" className="error">{error}</p>}
        <button type="button" onClick={confirmStart} disabled={loading}>{loading ? 'Creating...' : 'Confirm Start'}</button>
        <button type="button" onClick={() => setScreen('setup')} disabled={loading}>Back / Edit</button>
      </div>
    );
  }
  return (
    <div className="container">
      <h1>AI Voice Mock Interview</h1>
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
      <button type="button" onClick={() => setScreen('summary')} disabled={topics.length === 0}>Start</button>
    </div>
  );
}
export default App;
