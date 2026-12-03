import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Header from '../components/Header.jsx';
import { apiFetch } from '../utils/api.js';
function AnswersPage({ apiUrl }) {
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
  const [editId, setEditId] = useState(null);
  const [editText, setEditText] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  async function loadAnswers() {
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
      setError(err.message || 'Answers could not be loaded. Please check that the server is running and try again.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    loadAnswers();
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
  async function saveEdit(questionId) {
    const transcript = editText.trim();
    if (transcript === '' || savingEdit) {
      return;
    }
    setSavingEdit(true);
    setError('');
    const idempotencyKey = window.crypto.randomUUID();
    try {
      const response = await apiFetch(`${apiUrl}/api/sessions/${sessionId}/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ questionId, transcript, status: 'answered' }),
        idempotencyKey
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Answer could not be saved. Please try again.');
        return;
      }
      setAnswersMap({ ...answersMap, [questionId]: { transcript: data.answer.transcript, status: data.answer.status } });
      setEvaluations((previous) => previous.filter((item) => item.questionId !== questionId));
      setEditId(null);
      setEditText('');
      try {
        const evaluationsResponse = await apiFetch(`${apiUrl}/api/sessions/${sessionId}/evaluations`);
        const evaluationsData = await evaluationsResponse.json();
        if (evaluationsResponse.ok) {
          setEvaluations(evaluationsData.evaluations || []);
        }
      } catch (err) {
        setEvaluations((previous) => previous.filter((item) => item.questionId !== questionId));
      }
    } catch (err) {
      setError(err.message || 'Server could not be reached. Please check that the server is running and try again.');
    } finally {
      setSavingEdit(false);
    }
  }
  function openEdit(questionId) {
    const saved = answersMap[questionId];
    setEditId(questionId);
    setEditText(saved ? saved.transcript : '');
    setError('');
  }
  function closeEdit() {
    setEditId(null);
    setEditText('');
  }
  function goToQuestion(questionIndex) {
    navigate('/interview/' + sessionId, { state: { questionIndex } });
  }
  if (loading) {
    return (
      <>
        <Header info={null} />
        <div className="container">
          <div className="card">
            <h2 ref={headingRef} tabIndex={-1}>Answers</h2>
            <div className="skeleton"></div>
            <div className="skeleton"></div>
            <p>Loading answers...</p>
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
            <h2 ref={headingRef} tabIndex={-1}>Answers</h2>
            <p>Session id: <span className="session-id">{sessionId}</span></p>
            <p role="alert" className="error">{error}</p>
            <button type="button" onClick={loadAnswers}>Retry</button>
            <button type="button" className="btn-secondary" onClick={() => navigate('/session/' + sessionId)}>Back to Session</button>
          </div>
        </div>
      </>
    );
  }
  const values = Object.values(answersMap);
  const answeredCount = values.filter((item) => item.status === 'answered').length;
  const skippedCount = values.filter((item) => item.status === 'skipped').length;
  const totalCount = questions.length;
  const hasEvaluated = evaluations.some((item) => item.overallScore !== null && item.overallScore !== undefined);
  const evaluatedCount = evaluations.filter((item) => item.overallScore !== null && item.overallScore !== undefined).length;
  const pendingCount = answeredCount - evaluatedCount;
  const headerInfo = session.topics.join(', ') + ' — Answers';
  return (
    <>
      <Header info={headerInfo} />
      <div className="container">
        <h2 ref={headingRef} tabIndex={-1}>Answers</h2>
        <p>Session id: <span className="session-id">{sessionId}</span></p>
        <div className="card">
          <p>Answered: {answeredCount} / Skipped: {skippedCount} / Total: {totalCount}</p>
          {answeredCount === 0 ? (
            <p>No answers yet — answer at least one question first</p>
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
          {hasEvaluated && (
            <div>
              <p>Evaluated: {evaluatedCount} / Pending: {pendingCount}</p>
              <button type="button" onClick={() => navigate('/report/' + sessionId, { state: { from: '/session/' + sessionId + '/answers' } })}>View Report</button>
            </div>
          )}
          {error && <p role="alert" className="error">{error}</p>}
        </div>
        {questions.length === 0 ? (
          <p>No questions in this session.</p>
        ) : (
          <div className="report-cards">
            {questions.map((question, questionIndex) => {
              const saved = answersMap[question.questionId];
              const status = saved ? saved.status : 'pending';
              const transcript = saved && saved.status === 'answered' ? saved.transcript : '';
              const isEditing = editId === question.questionId;
              const evaluation = evaluations.find((item) => item.questionId === question.questionId);
              const hasScore = evaluation && evaluation.overallScore !== null && evaluation.overallScore !== undefined;
              return (
                <div key={question.questionId} className="report-card">
                  <p className="question-meta">Question {questionIndex + 1} of {totalCount} — Topic: {question.topic} — Difficulty: {question.difficulty}</p>
                  <p className="question-text">{question.questionText}</p>
                  <p>
                    {status === 'answered' && <span className="tag saved-tag">Answered</span>}
                    {status === 'skipped' && <span className="tag">Skipped</span>}
                    {status === 'pending' && <span className="tag">Pending</span>}
                  </p>
                  {isEditing ? (
                    <div>
                      <label htmlFor={'edit-' + question.questionId}>Your answer</label>
                      <textarea
                        id={'edit-' + question.questionId}
                        value={editText}
                        onChange={(event) => setEditText(event.target.value)}
                        rows={4}
                      />
                      <button type="button" onClick={() => saveEdit(question.questionId)} disabled={editText.trim() === '' || savingEdit}>{savingEdit ? 'Saving...' : 'Save'}</button>
                      <button type="button" className="btn-secondary" onClick={closeEdit} disabled={savingEdit}>Cancel</button>
                    </div>
                  ) : (
                    <div>
                      {status === 'answered' ? (
                        <p>{transcript}</p>
                      ) : (
                        <p>Skipped — no answer</p>
                      )}
                      <p>{transcript.length} characters</p>
                      {status === 'answered' && (
                        <div>
                          <button type="button" className="btn-secondary" onClick={() => openEdit(question.questionId)}>Edit Transcript</button>
                          <button type="button" className="btn-secondary" onClick={() => goToQuestion(questionIndex)}>Re-record</button>
                        </div>
                      )}
                      {status === 'answered' && hasScore && (
                        <div>
                          <p>Overall: {evaluation.overallScore} / 10 — Accuracy: {evaluation.scoreAccuracy}, Depth: {evaluation.scoreDepth}, Clarity: {evaluation.scoreClarity}, Relevance: {evaluation.scoreRelevance}, Communication: {evaluation.scoreCommunication}</p>
                          <p>{evaluation.feedback}</p>
                        </div>
                      )}
                      {status === 'answered' && evaluation && !hasScore && (
                        <div>
                          <p>{evaluation.feedback}</p>
                          <button type="button" className="btn-secondary" onClick={() => retryEvaluation(question.questionId)} disabled={retryingId === question.questionId}>{retryingId === question.questionId ? 'Retrying...' : 'Retry'}</button>
                        </div>
                      )}
                      {status !== 'answered' && (
                        <button type="button" className="btn-secondary" onClick={() => goToQuestion(questionIndex)}>Answer now</button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <div className="card-actions">
          <button type="button" className="btn-secondary" onClick={() => navigate('/session/' + sessionId)}>Back to Session</button>
        </div>
      </div>
    </>
  );
}
export default AnswersPage;
