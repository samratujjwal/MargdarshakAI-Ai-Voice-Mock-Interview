import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Header from '../components/Header.jsx';
import { apiFetch } from '../utils/api.js';
function CompletePage({ apiUrl }) {
  const { id: sessionId } = useParams();
  const navigate = useNavigate();
  const headingRef = useRef(null);
  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answersMap, setAnswersMap] = useState({});
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState('');
  const [evaluateProgress, setEvaluateProgress] = useState('');
  const [retryingId, setRetryingId] = useState(null);
  async function loadComplete() {
    setLoading(true);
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
      setQuestions(questionsData.questions || []);
      const answersResponse = await apiFetch(`${apiUrl}/api/sessions/${sessionId}/answers`);
      const answersData = await answersResponse.json();
      const map = {};
      (answersData.answers || []).forEach((item) => {
        map[item.questionId] = { transcript: item.transcript, status: item.status };
      });
      setAnswersMap(map);
      const evaluationsResponse = await apiFetch(`${apiUrl}/api/sessions/${sessionId}/evaluations`);
      const evaluationsData = await evaluationsResponse.json();
      if (evaluationsResponse.ok) {
        setEvaluations(evaluationsData.evaluations || []);
      }
    } catch (err) {
      setError(err.message || 'Interview result could not be loaded. Please check that the server is running and try again.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    loadComplete();
  }, [sessionId]);
  useEffect(() => {
    if (!loading && headingRef.current) {
      headingRef.current.focus();
    }
  }, [loading]);
  async function evaluateAnswers() {
    setEvaluating(true);
    setEvalError('');
    setEvaluateProgress('');
    const pendingIds = questions
      .filter((question) => {
        const saved = answersMap[question.questionId];
        const evaluation = evaluations.find((item) => item.questionId === question.questionId);
        return saved && saved.status === 'answered' && !(evaluation && evaluation.overallScore !== null && evaluation.overallScore !== undefined);
      })
      .map((question) => question.questionId);
    const total = pendingIds.length;
    let done = 0;
    let firstError = '';
    let queueIndex = 0;
    async function evaluateOne() {
      while (queueIndex < pendingIds.length) {
        const currentIndex = queueIndex;
        queueIndex += 1;
        const questionId = pendingIds[currentIndex];
        try {
          const response = await apiFetch(`${apiUrl}/api/sessions/${sessionId}/evaluations/retry`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ questionId }),
            timeoutMs: 180000
          });
          const data = await response.json();
          if (!response.ok) {
            if (!firstError) {
              firstError = data.error || 'Evaluation failed. Please try again.';
            }
          } else if (data.evaluation) {
            setEvaluations((previous) => {
              const exists = previous.some((item) => item.questionId === questionId);
              if (exists) {
                return previous.map((item) => (item.questionId === questionId ? data.evaluation : item));
              }
              return [...previous, data.evaluation];
            });
          }
        } catch (err) {
          if (!firstError) {
            firstError = err.message || 'Server could not be reached. Please check that the server is running and try again.';
          }
        } finally {
          done += 1;
          setEvaluateProgress('Evaluating ' + done + ' of ' + total + '...');
        }
      }
    }
    try {
      await Promise.all([evaluateOne(), evaluateOne(), evaluateOne()]);
      if (firstError) {
        setEvalError(firstError);
      }
    } catch (err) {
      setEvalError(err.message || 'Evaluation failed. Please try again.');
    } finally {
      setEvaluateProgress('');
      setEvaluating(false);
    }
  }
  async function retryEvaluation(questionId) {
    setRetryingId(questionId);
    setError('');
    try {
      const response = await apiFetch(`${apiUrl}/api/sessions/${sessionId}/evaluations/retry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId }),
        timeoutMs: 180000
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Evaluation could not be retried. Please try again.');
        return;
      }
      setEvaluations(evaluations.map((item) => (item.questionId === questionId ? data.evaluation : item)));
    } catch (err) {
      setError(err.message || 'Server could not be reached. Please check that the server is running and try again.');
    } finally {
      setRetryingId(null);
    }
  }
  function backToHome() {
    navigate('/');
  }
  if (loading) {
    return (
      <>
        <Header info={null} />
        <div className="container">
          <div className="card">
            <h2 ref={headingRef} tabIndex={-1}>Interview Complete</h2>
            <div className="skeleton"></div>
            <div className="skeleton"></div>
            <p>Loading result...</p>
          </div>
        </div>
      </>
    );
  }
  if (error && !session) {
    return (
      <>
        <Header info={null} />
        <div className="container">
          <div className="card">
            <h2 ref={headingRef} tabIndex={-1}>Interview Complete</h2>
            <p>Session id: <span className="session-id">{sessionId}</span></p>
            <p role="alert" className="error">{error}</p>
            <button type="button" onClick={loadComplete}>Retry</button>
            <button type="button" className="btn-secondary" onClick={backToHome}>Back to Home</button>
          </div>
        </div>
      </>
    );
  }
  const values = Object.values(answersMap);
  const answeredCount = values.filter((item) => item.status === 'answered').length;
  const skippedCount = values.filter((item) => item.status === 'skipped').length;
  const totalCount = questions.length;
  const evaluatedCount = evaluations.filter((item) => item.overallScore !== null && item.overallScore !== undefined).length;
  const pendingCount = answeredCount - evaluatedCount;
  const hasEvaluated = evaluatedCount > 0;
  const headerInfo = session.topics.join(', ') + ' — Completed';
  return (
    <>
      <Header info={headerInfo} />
      <div className="container">
        <div className="card">
          <h2 ref={headingRef} tabIndex={-1}>Interview Complete</h2>
          <p>Session id: <span className="session-id">{sessionId}</span></p>
          <p>Answered: {answeredCount}</p>
          <p>Skipped: {skippedCount}</p>
          <p>Total questions: {totalCount}</p>
          <p>Evaluated: {evaluatedCount} / Pending: {pendingCount}</p>
          {answeredCount === 0 ? (
            <p>No answers to evaluate yet — answer at least one question first</p>
          ) : (
            <button type="button" onClick={evaluateAnswers} disabled={evaluating}>{evaluating ? 'Evaluating...' : 'Evaluate Answers'}</button>
          )}
          {evaluating && evaluateProgress && <p aria-live="polite">{evaluateProgress}</p>}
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
              const itemQuestion = questions.find((entry) => entry.questionId === item.questionId);
              const itemAnswer = answersMap[item.questionId];
              const transcript = itemAnswer ? itemAnswer.transcript : '';
              const shortTranscript = transcript.length > 120 ? transcript.slice(0, 120) + '...' : transcript;
              return (
                <div key={item.questionId}>
                  <p className="question-text">{itemQuestion ? itemQuestion.questionText : item.questionId}</p>
                  {shortTranscript && <p>Your answer: {shortTranscript}</p>}
                  {item.overallScore === null || item.overallScore === undefined ? (
                    <div>
                      <p>{item.feedback}</p>
                      {itemAnswer && itemAnswer.status === 'answered' && (
                        <button type="button" className="btn-secondary" onClick={() => retryEvaluation(item.questionId)} disabled={retryingId === item.questionId}>{retryingId === item.questionId ? 'Retrying...' : 'Retry'}</button>
                      )}
                    </div>
                  ) : (
                    <div>
                      <p>Overall: {item.overallScore} / 10 — Accuracy: {item.scoreAccuracy}, Depth: {item.scoreDepth}, Clarity: {item.scoreClarity}, Relevance: {item.scoreRelevance}, Communication: {item.scoreCommunication}</p>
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
          <button type="button" className="btn-secondary" onClick={() => navigate('/session/' + sessionId + '/answers')}>View Answers</button>
          {hasEvaluated && (
            <button type="button" onClick={() => navigate('/report/' + sessionId, { state: { from: '/session/' + sessionId + '/complete' } })}>View Report</button>
          )}
          <button type="button" className="btn-secondary" onClick={backToHome}>Back to Home</button>
        </div>
      </div>
    </>
  );
}
export default CompletePage;
