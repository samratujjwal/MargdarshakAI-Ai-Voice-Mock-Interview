import { useEffect, useRef, useState } from 'react';
function Interview({ session, questions, onExit }) {
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState('Ready');
  const [interim, setInterim] = useState('');
  const [finalText, setFinalText] = useState('');
  const [error, setError] = useState('');
  const [speechSupported] = useState(() => Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
  const recognitionRef = useRef(null);
  const statusRef = useRef('Ready');
  const timerRef = useRef(null);
  const question = questions[index];
  function setStatusBoth(value) {
    statusRef.current = value;
    setStatus(value);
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
        setFinalText((previous) => (previous ? previous + ' ' + finalChunk : finalChunk));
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
  function nextQuestion() {
    stopListening();
    cancelSpeaking();
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setInterim('');
    setFinalText('');
    setError('');
    setStatusBoth('Ready');
    setIndex(index + 1);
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
    speakQuestion();
    return () => {
      cancelSpeaking();
      stopListening();
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [index]);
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
  return (
    <div className="container">
      <h1>AI Voice Mock Interview</h1>
      <h2>Interview</h2>
      <p>Session id: {session._id}</p>
      <p>Question {index + 1} of {questions.length}</p>
      <p className="question-text">{question.questionText}</p>
      <p>
        <span className="tag">Topic: {question.topic}</span>
        <span className="tag">Difficulty: {question.difficulty}</span>
      </p>
      <p className="status-line">Status: {status}</p>
      {!speechSupported && <p role="alert" className="error">Voice recognition is not supported in this browser. Please use Chrome on desktop.</p>}
      {error && (
        <div>
          <p role="alert" className="error">{error}</p>
          <button type="button" onClick={startListening}>Retry</button>
        </div>
      )}
      <button type="button" onClick={speakQuestion} disabled={status === 'Speaking' || status === 'Listening'}>Speak Question</button>
      <button type="button" onClick={startListening} disabled={status === 'Speaking' || status === 'Listening' || !speechSupported}>Start Listening</button>
      <button type="button" onClick={stopListening} disabled={status !== 'Listening'}>Stop Listening</button>
      <button type="button" onClick={nextQuestion} disabled={index >= questions.length - 1}>Next question</button>
      <button type="button" onClick={exitInterview}>Back to session</button>
      {index >= questions.length - 1 && <p>This is the last question.</p>}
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
