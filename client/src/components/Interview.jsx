import { useEffect, useRef, useState } from 'react';
function Interview({ session, questions, apiUrl, onExit, onSetup }) {
  const [loaded, setLoaded] = useState(false);
  const [localQuestions, setLocalQuestions] = useState(questions);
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
    utterance.onerror = () => setStatusBoth('Ready');
    try {
      setStatusBoth('Speaking');
      window.speechSynthesis.speak(utterance);
    } catch (err) {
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
    setFinalText(saved && saved.status === 'answered' ? saved.transcript : draftsRef.current[nextQuestion.questionId] || '');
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
    try {
      const response = await fetch(`${apiUrl}/api/sessions/${session._id}/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId: question.questionId, transcript, status: answerStatus })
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
      setSaving(false);
      setStatusBoth('Ready');
      moveToNextPending(nextMap);
    } catch (err) {
      setError('Server could not be reached. Please check that the server is running and try again.');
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
      const response = await fetch(`${apiUrl}/api/sessions/${session._id}/complete`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Interview could not be ended. Please try again.');
        setStatusBoth('Ready');
        return;
      }
      setCompleted({ answeredCount: data.answeredCount, skippedCount: data.skippedCount, totalCount: data.totalCount });
      setStatusBoth('Ready');
    } catch (err) {
      setError('Server could not be reached. Please check that the server is running and try again.');
      setStatusBoth('Ready');
    } finally {
      setSaving(false);
    }
  }
  async function evaluateAnswers() {
    setEvaluating(true);
    setEvalError('');
    try {
      const response = await fetch(`${apiUrl}/api/sessions/${session._id}/evaluate`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) {
        setEvalError(data.error || 'Evaluation failed. Please try again.');
        return;
      }
      setEvaluations(data.evaluations || []);
    } catch (err) {
      setEvalError('Server could not be reached. Please check that the server is running and try again.');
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
    onExit();
  }
  useEffect(() => {
    async function loadInterview() {
      try {
        const questionsResponse = await fetch(`${apiUrl}/api/sessions/${session._id}/questions`);
        const questionsData = await questionsResponse.json();
        const fetchedQuestions = questionsData.questions || [];
        if (fetchedQuestions.length > 0) {
          setLocalQuestions(fetchedQuestions);
        }
        const answersResponse = await fetch(`${apiUrl}/api/sessions/${session._id}/answers`);
        const answersData = await answersResponse.json();
        const map = {};
        (answersData.answers || []).forEach((item) => {
          map[item.questionId] = { transcript: item.transcript, status: item.status };
        });
        setAnswersMap(map);
        const list = fetchedQuestions.length > 0 ? fetchedQuestions : questions;
        if (session.status === 'completed') {
          setCompleted(countsFrom(map, list.length));
        } else {
          const firstPending = firstPendingIndex(list, map);
          if (firstPending === -1 && list.length > 0) {
            setCompleted(countsFrom(map, list.length));
          } else if (firstPending > 0) {
            setIndex(firstPending);
          }
        }
      } catch (err) {
        setError('Saved answers could not be loaded. Please check that the server is running.');
      } finally {
        setLoaded(true);
      }
    }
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
    if (!completed) {
      return;
    }
    async function loadEvaluations() {
      try {
        const response = await fetch(`${apiUrl}/api/sessions/${session._id}/evaluations`);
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
      <div className="container">
        <h1>AI Voice Mock Interview</h1>
        <h2>Interview Complete</h2>
        <p>Session id: {session._id}</p>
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
        {evaluations.length > 0 && (
          <div>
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
        <button type="button" onClick={onSetup}>Back to Setup</button>
      </div>
    );
  }
  if (!loaded) {
    return (
      <div className="container">
        <h1>AI Voice Mock Interview</h1>
        <h2>Interview</h2>
        <p>Loading interview...</p>
      </div>
    );
  }
  if (!question) {
    return (
      <div className="container">
        <h1>AI Voice Mock Interview</h1>
        <h2>Interview</h2>
        <p>No questions in this session.</p>
        <button type="button" onClick={exitInterview}>Back to session</button>
      </div>
    );
  }
  const saved = answersMap[question.questionId];
  const isAnswered = saved && saved.status === 'answered';
  const isSkipped = saved && saved.status === 'skipped';
  return (
    <div className="container">
      <h1>AI Voice Mock Interview</h1>
      <h2>Interview</h2>
      <p>Session id: {session._id}</p>
      <p>Question {index + 1} of {localQuestions.length}</p>
      <p className="question-text">{question.questionText}</p>
      <p>
        <span className="tag">Topic: {question.topic}</span>
        <span className="tag">Difficulty: {question.difficulty}</span>
        {isAnswered && <span className="tag">Saved</span>}
        {isSkipped && <span className="tag">Skipped</span>}
      </p>
      <p className="status-line">Status: {status}</p>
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
          <button type="button" onClick={() => setShowConfirm(false)} disabled={saving}>Cancel</button>
        </div>
      )}
      <button type="button" onClick={speakQuestion} disabled={status === 'Speaking' || status === 'Listening' || saving}>Speak Question</button>
      <button type="button" onClick={startListening} disabled={status === 'Speaking' || status === 'Listening' || !speechSupported || saving}>Start Listening</button>
      <button type="button" onClick={stopListening} disabled={status !== 'Listening'}>Stop Listening</button>
      <button type="button" onClick={() => saveAnswer('answered')} disabled={finalText.trim() === '' || saving || isAnswered}>{isAnswered ? 'Saved' : 'Submit Answer'}</button>
      <button type="button" onClick={() => saveAnswer('skipped')} disabled={saving}>Skip</button>
      <button type="button" onClick={() => goTo(index - 1)} disabled={index <= 0 || saving}>Previous question</button>
      <button type="button" onClick={() => goTo(index + 1)} disabled={index >= localQuestions.length - 1 || saving}>Next question</button>
      <button type="button" onClick={() => setShowConfirm(true)} disabled={saving}>End Interview</button>
      <button type="button" onClick={exitInterview}>Back to session</button>
      {index >= localQuestions.length - 1 && <p>This is the last question.</p>}
      <h3>Your answer (transcript)</h3>
      <div className="transcript">
        {finalText && <p>{finalText}</p>}
        {interim && <p className="transcript-interim">{interim}</p>}
        {!finalText && !interim && <p>Your spoken answer will appear here.</p>}
      </div>
    </div>
  );
}
export default Interview;
