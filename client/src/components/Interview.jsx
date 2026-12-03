import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import { STORAGE_KEY } from '../config.js';
import Header from './Header.jsx';
function Interview({ apiUrl }) {
  const { id: sessionId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [typeMode, setTypeMode] = useState(false);
  const [localQuestions, setLocalQuestions] = useState([]);
  const [answersMap, setAnswersMap] = useState({});
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState('Ready');
  const [interim, setInterim] = useState('');
  const [finalText, setFinalText] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [completed, setCompleted] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState('');
  const [speechSupported] = useState(() => Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
  const recognitionRef = useRef(null);
  const statusRef = useRef('Ready');
  const timerRef = useRef(null);
  const draftsRef = useRef({});
  const question = localQuestions[index];
  function draftKey(questionId) {
    return 'aiVoiceMockInterviewDraft:' + sessionId + ':' + questionId;
  }
  function readDraft(questionId) {
    try {
      return window.localStorage.getItem(draftKey(questionId)) || '';
    } catch (err) {
      return '';
    }
  }
  function writeDraft(questionId, value) {
    try {
      if (value && value.trim() !== '') {
        window.localStorage.setItem(draftKey(questionId), value);
      } else {
        window.localStorage.removeItem(draftKey(questionId));
      }
    } catch (err) {
      return;
    }
  }
  function clearDraft(questionId) {
    try {
      window.localStorage.removeItem(draftKey(questionId));
    } catch (err) {
      return;
    }
  }
  function setStatusBoth(value) {
    statusRef.current = value;
    setStatus(value);
  }
  function countsFrom(map, total) {
    const values = Object.values(map);
    return {
      answeredCount: values.filter((item) => item.status === 'answered').length,
      skippedCount: values.filter((item) => item.status === 'skipped').length,
      totalCount: total
    };
  }
  function firstPendingIndex(list, map) {
    for (let i = 0; i < list.length; i += 1) {
      if (!map[list[i].questionId]) {
        return i;
      }
    }
    return -1;
  }
  function stopListening() {
    const recognition = recognitionRef.current;
    if (recognition) {
      try {
        recognition.stop();
      } catch (err) {
        recognitionRef.current = null;
      }
      recognitionRef.current = null;
    }
  }
  function cancelSpeaking() {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }
  function speakQuestion() {
    if (!window.speechSynthesis || !question) {
      return;
    }
    stopListening();
    cancelSpeaking();
    const utterance = new SpeechSynthesisUtterance(question.questionText);
    utterance.lang = 'en-IN';
    utterance.rate = 1;
    utterance.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find((voice) => voice.lang === 'en-IN') || voices.find((voice) => voice.lang && voice.lang.toLowerCase().startsWith('en'));
    if (preferred) {
      utterance.voice = preferred;
    }
    utterance.onend = () => setStatusBoth('Ready');
    utterance.onerror = (event) => {
      if (event.error !== 'canceled' && event.error !== 'interrupted') {
        setError('Speech failed. Press Retry to hear the question again.');
      }
      setStatusBoth('Ready');
    };
    try {
      setStatusBoth('Speaking');
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      setError('Speech failed. Press Retry to hear the question again.');
      setStatusBoth('Ready');
    }
  }
  function retrySpeak() {
    cancelSpeaking();
    speakQuestion();
  }
  function startListening() {
    if (!speechSupported) {
      setError('Voice recognition is not supported in this browser. Please use Chrome on desktop.');
      return;
    }
    cancelSpeaking();
    setError('');
    setInterim('');
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new Recognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      let interimText = '';
      let finalChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) {
          finalChunk += result[0].transcript;
        } else {
          interimText += result[0].transcript;
        }
      }
      if (interimText) {
        setInterim(interimText);
      }
      if (finalChunk) {
        setFinalText((previous) => {
          const next = previous ? previous + ' ' + finalChunk : finalChunk;
          if (question) {
            draftsRef.current[question.questionId] = next;
          }
          return next;
        });
        setInterim('');
      }
    };
    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setError('Microphone permission denied. Allow microphone access in the browser address bar, then press Retry.');
      } else if (event.error === 'audio-capture') {
        setError('No microphone found. Please connect a microphone and try again.');
      } else if (event.error === 'no-speech') {
        setError('No speech detected. Please speak and try again.');
      } else {
        setError('Speech recognition failed. Please check your microphone and try again.');
      }
      setStatusBoth('Ready');
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      if (statusRef.current === 'Listening') {
        setStatusBoth('Processing');
        timerRef.current = window.setTimeout(() => {
          if (statusRef.current === 'Processing') {
            setStatusBoth('Ready');
          }
        }, 500);
      }
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setStatusBoth('Listening');
    } catch (err) {
      recognitionRef.current = null;
      setError('Speech recognition could not start. Please try again.');
      setStatusBoth('Ready');
    }
  }
  function goTo(nextIndex) {
    if (nextIndex < 0 || nextIndex >= localQuestions.length) {
      return;
    }
    stopListening();
    cancelSpeaking();
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (question && !answersMap[question.questionId]) {
      draftsRef.current[question.questionId] = finalText;
    }
    const nextQuestion = localQuestions[nextIndex];
    const saved = answersMap[nextQuestion.questionId];
    setFinalText(saved && saved.status === 'answered' ? saved.transcript : draftsRef.current[nextQuestion.questionId] || readDraft(nextQuestion.questionId));
    setInterim('');
    setError('');
    setStatusBoth('Ready');
    setIndex(nextIndex);
  }
  function moveToNextPending(map) {
    const next = firstPendingIndex(localQuestions, map);
    if (next === -1) {
      setCompleted(countsFrom(map, localQuestions.length));
      return;
    }
    goTo(next);
  }
  async function saveAnswer(answerStatus) {
    if (!question || saving) {
      return;
    }
    const transcript = answerStatus === 'skipped' ? '' : finalText.trim();
    if (answerStatus === 'answered' && transcript === '') {
      return;
    }
    stopListening();
    cancelSpeaking();
    setSaving(true);
    setStatusBoth('Saving');
    setError('');
    const idempotencyKey = window.crypto.randomUUID();
    try {
      const response = await apiFetch(`${apiUrl}/api/sessions/${sessionId}/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ questionId: question.questionId, transcript, status: answerStatus }),
        idempotencyKey
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Answer could not be saved. Please try again.');
        setStatusBoth('Ready');
        return;
      }
      const nextMap = { ...answersMap, [question.questionId]: { transcript: data.answer.transcript, status: data.answer.status } };
      setAnswersMap(nextMap);
      delete draftsRef.current[question.questionId];
      clearDraft(question.questionId);
      setSaving(false);
      setStatusBoth('Ready');
      moveToNextPending(nextMap);
    } catch (err) {
      setError(err.message || 'Server could not be reached. Please check that the server is running and try again.');
      setStatusBoth('Ready');
    } finally {
      setSaving(false);
    }
  }
  async function endInterview() {
    stopListening();
    cancelSpeaking();
    setShowConfirm(false);
    setSaving(true);
    setStatusBoth('Saving');
    setError('');
    try {
      const response = await apiFetch(`${apiUrl}/api/sessions/${sessionId}/complete`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Interview could not be ended. Please try again.');
        setStatusBoth('Ready');
        return;
      }
      setCompleted({ answeredCount: data.answeredCount, skippedCount: data.skippedCount, totalCount: data.totalCount });
      setStatusBoth('Ready');
    } catch (err) {
      setError(err.message || 'Server could not be reached. Please check that the server is running and try again.');
      setStatusBoth('Ready');
    } finally {
      setSaving(false);
    }
  }
  async function evaluateAnswers() {
    setEvaluating(true);
    setEvalError('');
    try {
      const response = await apiFetch(`${apiUrl}/api/sessions/${sessionId}/evaluate`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) {
        setEvalError(data.error || 'Evaluation failed. Please try again.');
        return;
      }
      setEvaluations(data.evaluations || []);
    } catch (err) {
      setEvalError(err.message || 'Server could not be reached. Please check that the server is running and try again.');
    } finally {
      setEvaluating(false);
    }
  }
  function exitInterview() {
    stopListening();
    cancelSpeaking();
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    navigate('/session/' + sessionId);
  }
  function backToSetup() {
    stopListening();
    cancelSpeaking();
    window.localStorage.removeItem(STORAGE_KEY);
    navigate('/');
  }
  async function loadInterview() {
    setLoadFailed(false);
    setError('');
    try {
      const sessionResponse = await apiFetch(`${apiUrl}/api/sessions/${sessionId}`);
      const sessionData = await sessionResponse.json();
      if (!sessionResponse.ok) {
        throw new Error(sessionData.error || 'Session could not be loaded.');
      }
      setSession(sessionData.session);
      const questionsResponse = await apiFetch(`${apiUrl}/api/sessions/${sessionId}/questions`);
      const questionsData = await questionsResponse.json();
      const fetchedQuestions = questionsData.questions || [];
      if (fetchedQuestions.length > 0) {
        setLocalQuestions(fetchedQuestions);
      }
      const answersResponse = await apiFetch(`${apiUrl}/api/sessions/${sessionId}/answers`);
      const answersData = await answersResponse.json();
      const map = {};
      (answersData.answers || []).forEach((item) => {
        map[item.questionId] = { transcript: item.transcript, status: item.status };
      });
      setAnswersMap(map);
      const list = fetchedQuestions;
      if (sessionData.session.status === 'completed') {
        setCompleted(countsFrom(map, list.length));
      } else {
        const firstPending = firstPendingIndex(list, map);
        if (firstPending === -1 && list.length > 0) {
          setCompleted(countsFrom(map, list.length));
        } else {
          const target = firstPending > 0 ? firstPending : 0;
          setIndex(target);
          const targetQuestion = list[target];
          if (targetQuestion) {
            const saved = map[targetQuestion.questionId];
            setFinalText(saved && saved.status === 'answered' ? saved.transcript : readDraft(targetQuestion.questionId));
          }
        }
      }
    } catch (err) {
      setLoadFailed(true);
      setError(err.message || 'Saved answers could not be loaded. Please check that the server is running.');
    } finally {
      setLoaded(true);
    }
  }
  useEffect(() => {
    loadInterview();
    return () => {
      cancelSpeaking();
      stopListening();
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);
  useEffect(() => {
    if (!loaded || !question || answersMap[question.questionId]) {
      return;
    }
    const draft = finalText + (interim ? (finalText ? ' ' + interim : interim) : '');
    writeDraft(question.questionId, draft);
  }, [finalText, interim, index, loaded]);
  useEffect(() => {
    if (!completed) {
      return;
    }
    async function loadEvaluations() {
      try {
        const response = await apiFetch(`${apiUrl}/api/sessions/${sessionId}/evaluations`);
        const data = await response.json();
        if (response.ok) {
          setEvaluations(data.evaluations || []);
        }
      } catch (err) {
        setEvaluations([]);
      }
    }
    loadEvaluations();
  }, [completed]);
  useEffect(() => {
    if (!loaded || completed || !question) {
      return;
    }
    speakQuestion();
    return () => {
      cancelSpeaking();
      stopListening();
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [index, loaded]);
  if (completed) {
    return (
      <>
        <Header info={session.topics.join(', ') + ' — Completed'} />
        <div className="container">
          <div className="card">
            <h2>Interview Complete</h2>
            <p>Session id: <span className="session-id">{sessionId}</span></p>
            <p>Answered: {completed.answeredCount}</p>
            <p>Skipped: {completed.skippedCount}</p>
            <p>Total questions: {completed.totalCount}</p>
            <button type="button" onClick={evaluateAnswers} disabled={evaluating}>{evaluating ? 'Evaluating...' : 'Evaluate Answers'}</button>
            {evalError && (
              <div>
                <p role="alert" className="error">{evalError}</p>
                <button type="button" onClick={evaluateAnswers} disabled={evaluating}>Retry</button>
              </div>
            )}
          </div>
          {evaluations.length > 0 && (
            <div className="card">
              <h3>Evaluation</h3>
              {evaluations.map((item) => {
                const itemQuestion = localQuestions.find((entry) => entry.questionId === item.questionId);
                const itemAnswer = answersMap[item.questionId];
                const transcript = itemAnswer ? itemAnswer.transcript : '';
                const shortTranscript = transcript.length > 120 ? transcript.slice(0, 120) + '...' : transcript;
                return (
                  <div key={item.questionId}>
                    <p className="question-text">{itemQuestion ? itemQuestion.questionText : item.questionId}</p>
                    {shortTranscript && <p>Your answer: {shortTranscript}</p>}
                    {item.overallScore === null || item.overallScore === undefined ? (
                      <p>{item.feedback}</p>
                    ) : (
                      <div>
                        <p>Accuracy: {item.scoreAccuracy} / 10, Depth: {item.scoreDepth} / 10, Clarity: {item.scoreClarity} / 10, Relevance: {item.scoreRelevance} / 10, Communication: {item.scoreCommunication} / 10</p>
                        <p>Overall: {item.overallScore} / 10</p>
                        <p>{item.feedback}</p>
                        <p>Confidence: {item.confidence}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          <div className="card-actions">
            <button type="button" onClick={() => navigate('/report/' + sessionId, { state: { from: '/session/' + sessionId } })}>View Report</button>
            <button type="button" className="btn-secondary" onClick={backToSetup}>Back to Setup</button>
          </div>
        </div>
      </>
    );
  }
  if (!loaded) {
    return (
      <>
        <Header info={null} />
        <div className="container">
          <div className="card">
            <h2>Interview</h2>
            <p>Loading interview...</p>
          </div>
        </div>
      </>
    );
  }
  if (loadFailed) {
    return (
      <>
        <Header info={null} />
        <div className="container">
          <div className="card">
            <h2>Interview</h2>
            <p>Session id: <span className="session-id">{sessionId}</span></p>
            <p role="alert" className="error">{error || 'Interview could not be loaded. Please check that the server is running and try again.'}</p>
            <button type="button" onClick={loadInterview}>Retry</button>
            <button type="button" className="btn-secondary" onClick={exitInterview}>Back to session</button>
          </div>
        </div>
      </>
    );
  }
  if (!question) {
    return (
      <>
        <Header info={session.topics.join(', ')} />
        <div className="container">
          <div className="card">
            <h2>Interview</h2>
            <p>No questions in this session.</p>
            <button type="button" onClick={exitInterview}>Back to session</button>
          </div>
        </div>
      </>
    );
  }
  const saved = answersMap[question.questionId];
  const isAnswered = saved && saved.status === 'answered';
  const isSkipped = saved && saved.status === 'skipped';
  const headerInfo = session.topics.join(', ') + ' — Question ' + (index + 1) + ' of ' + localQuestions.length + ' — ' + status;
  return (
    <>
      <Header info={headerInfo} />
      <div className="container with-action-bar">
        <h2>Interview</h2>
        <p>Session id: <span className="session-id">{sessionId}</span></p>
        <div className="interview-grid">
          <div className="card">
            <p className="question-meta">Question {index + 1} of {localQuestions.length} — Topic: {question.topic} — Difficulty: {question.difficulty}</p>
            <p className="question-text">{question.questionText}</p>
            <p>
              {isAnswered && <span className="tag saved-tag">Saved</span>}
              {isSkipped && <span className="tag">Skipped</span>}
            </p>
            <p className="status-line" aria-live="polite">Status: {status}</p>
            {!speechSupported && <p role="alert" className="error">Voice recognition is not supported in this browser. Please use Chrome on desktop.</p>}
            {error && (
              <div>
                <p role="alert" className="error">{error}</p>
                <button type="button" onClick={startListening}>Retry</button>
              </div>
            )}
            {showConfirm && (
              <div className="confirm">
                <p>End the interview? Your saved answers will stay saved.</p>
                <button type="button" onClick={endInterview} disabled={saving}>Yes, end interview</button>
                <button type="button" className="btn-secondary" onClick={() => setShowConfirm(false)} disabled={saving}>Cancel</button>
              </div>
            )}
            <button type="button" className="btn-text" onClick={retrySpeak} disabled={status === 'Listening' || saving}>Retry Speech</button>
            <div>
              <button type="button" className="btn-secondary" onClick={() => goTo(index - 1)} disabled={index <= 0 || saving}>Previous question</button>
              <button type="button" className="btn-secondary" onClick={() => goTo(index + 1)} disabled={index >= localQuestions.length - 1 || saving}>Next question</button>
            </div>
            {index >= localQuestions.length - 1 && <p>This is the last question.</p>}
            <button type="button" className="btn-text" onClick={exitInterview}>Back to session</button>
          </div>
          <div className="card">
            <h3>Your answer (transcript)</h3>
            <button type="button" className="btn-secondary" onClick={() => setTypeMode(!typeMode)} disabled={saving}>{typeMode ? 'Use voice instead' : 'Type instead'}</button>
            {typeMode ? (
              <div>
                <label htmlFor="typed-answer">Your answer</label>
                <textarea
                  id="typed-answer"
                  value={finalText}
                  onChange={(event) => {
                    setFinalText(event.target.value);
                    if (question) {
                      draftsRef.current[question.questionId] = event.target.value;
                    }
                  }}
                  rows={4}
                />
              </div>
            ) : (
              <div className="transcript">
                {finalText && <p>{finalText}</p>}
                {interim && <p className="transcript-interim">{interim}</p>}
                {!finalText && !interim && <p>Your spoken answer will appear here.</p>}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="action-bar">
        <div className="action-bar-inner">
          <div className="action-group">
            <button type="button" className="btn-secondary" onClick={speakQuestion} disabled={status === 'Speaking' || status === 'Listening' || saving}>Repeat Question</button>
          </div>
          <div className="action-group">
            <button type="button" className={status === 'Listening' ? 'mic-button listening' : 'mic-button'} onClick={status === 'Listening' ? stopListening : startListening} disabled={status === 'Speaking' || !speechSupported || saving}>{status === 'Listening' ? 'Stop Listening' : 'Start Listening'}</button>
          </div>
          <div className="action-group">
            <button type="button" onClick={() => saveAnswer('answered')} disabled={finalText.trim() === '' || saving || isAnswered}>{isAnswered ? 'Saved' : 'Submit Answer'}</button>
            <button type="button" className="btn-text" onClick={() => saveAnswer('skipped')} disabled={saving}>Skip</button>
            <button type="button" className="btn-text action-end" onClick={() => setShowConfirm(true)} disabled={saving}>End Interview</button>
          </div>
        </div>
      </div>
    </>
  );
}
export default Interview;
