import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import Header from './Header.jsx';
function Interview({ apiUrl }) {
  const { id: sessionId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [typeMode, setTypeMode] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(() => {
    try {
      const saved = window.localStorage.getItem('aiVoiceMockInterviewAutoSpeak');
      return saved === null ? true : saved === 'true';
    } catch (err) {
      return true;
    }
  });
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [localQuestions, setLocalQuestions] = useState([]);
  const [answersMap, setAnswersMap] = useState({});
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState('Ready');
  const [interim, setInterim] = useState('');
  const [finalText, setFinalText] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [speechSupported] = useState(() => Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
  const recognitionRef = useRef(null);
  const headingRef = useRef(null);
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
  function toggleAutoSpeak() {
    const next = !autoSpeak;
    setAutoSpeak(next);
    try {
      window.localStorage.setItem('aiVoiceMockInterviewAutoSpeak', String(next));
    } catch (err) {
      return;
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
    recognition.continuous = true;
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
  function moveToNextAfterSave(map) {
    if (index + 1 < localQuestions.length) {
      goTo(index + 1);
      return;
    }
    const next = firstPendingIndex(localQuestions, map);
    if (next === -1) {
      navigate('/session/' + sessionId + '/complete');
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
      moveToNextAfterSave(nextMap);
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
      setStatusBoth('Ready');
      navigate('/session/' + sessionId + '/complete');
    } catch (err) {
      setError(err.message || 'Server could not be reached. Please check that the server is running and try again.');
      setStatusBoth('Ready');
    } finally {
      setSaving(false);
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
        navigate('/session/' + sessionId + '/complete', { replace: true });
        return;
      }
      const firstPending = firstPendingIndex(list, map);
      if (firstPending === -1 && list.length > 0) {
        navigate('/session/' + sessionId + '/complete', { replace: true });
        return;
      }
      const requestedIndex = location.state && typeof location.state.questionIndex === 'number' ? location.state.questionIndex : null;
      const target = requestedIndex !== null && requestedIndex >= 0 && requestedIndex < list.length ? requestedIndex : (firstPending > 0 ? firstPending : 0);
      setIndex(target);
      const targetQuestion = list[target];
      if (targetQuestion) {
        const saved = map[targetQuestion.questionId];
        setFinalText(saved && saved.status === 'answered' ? saved.transcript : readDraft(targetQuestion.questionId));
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
    if (loaded && headingRef.current) {
      headingRef.current.focus();
    }
  }, [loaded]);
  useEffect(() => {
    if (!loaded || !question || answersMap[question.questionId]) {
      return;
    }
    const draft = finalText + (interim ? (finalText ? ' ' + interim : interim) : '');
    writeDraft(question.questionId, draft);
  }, [finalText, interim, index, loaded]);
  useEffect(() => {
    if (!session || !session.createdAt) {
      return;
    }
    function updateElapsed() {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - new Date(session.createdAt).getTime()) / 1000)));
    }
    updateElapsed();
    const timer = window.setInterval(updateElapsed, 1000);
    return () => window.clearInterval(timer);
  }, [session]);
  useEffect(() => {
    if (!loaded || !question || !autoSpeak) {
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
  }, [index, loaded, autoSpeak]);
  if (!loaded) {
    return (
      <>
        <Header info={null} />
        <div className="container">
          <div className="card">
            <h2 ref={headingRef} tabIndex={-1}>Interview</h2>
            <div className="skeleton"></div>
            <div className="skeleton"></div>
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
            <h2 ref={headingRef} tabIndex={-1}>Interview</h2>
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
            <h2 ref={headingRef} tabIndex={-1}>Interview</h2>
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
  const wordCount = finalText.trim() === '' ? 0 : finalText.trim().split(/\s+/).length;
  const elapsedText = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0') + ':' + String(elapsedSeconds % 60).padStart(2, '0');
  const headerInfo = session.topics.join(', ') + ' — Question ' + (index + 1) + ' of ' + localQuestions.length + ' — ' + status;
  return (
    <>
      <Header info={headerInfo} />
      <div className="container with-action-bar">
        <h2 ref={headingRef} tabIndex={-1}>Interview</h2>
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
            <p>Elapsed: {elapsedText}</p>
            <button type="button" className="btn-secondary" onClick={toggleAutoSpeak} disabled={saving}>Auto-speak: {autoSpeak ? 'On' : 'Off'}</button>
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
            <p>{wordCount} words</p>
            {wordCount > 0 && wordCount < 10 && <p>Answer is very short — add one more line?</p>}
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
