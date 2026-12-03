import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../utils/api.js';
import Header from './Header.jsx';
function scoreBar(label, value) {
  return (
    <div>
      <p>{label}: {value} / 10</p>
      <div className="score-bar"><div className="score-bar-fill" style={{ width: (value * 10) + '%' }}></div></div>
    </div>
  );
}
function Report({ apiUrl }) {
  const { id: sessionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const headingRef = useRef(null);
  const backTo = location.state && location.state.from ? location.state.from : '/';
  function goBack() {
    navigate(backTo);
  }
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evaluateProgress, setEvaluateProgress] = useState('');
  const [retryingId, setRetryingId] = useState(null);
  async function loadReport() {
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch(`${apiUrl}/api/sessions/${sessionId}/report`);
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Report could not be loaded.');
        return;
      }
      setReport(data);
    } catch (err) {
      setError(err.message || 'Server could not be reached. Please check that the server is running and try again.');
    } finally {
      setLoading(false);
    }
  }
  async function evaluateAndReload() {
    setEvaluating(true);
    setError('');
    setEvaluateProgress('');
    const pendingIds = report.items
      .filter((item) => item.status === 'answered' && !item.scores)
      .map((item) => item.questionId);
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
          if (!response.ok && !firstError) {
            firstError = data.error || 'Evaluation failed. Please try again.';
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
        setError(firstError);
      }
      await loadReport();
    } catch (err) {
      setError(err.message || 'Server could not be reached. Please check that the server is running and try again.');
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
      await loadReport();
    } catch (err) {
      setError(err.message || 'Server could not be reached. Please check that the server is running and try again.');
    } finally {
      setRetryingId(null);
    }
  }
  useEffect(() => {
    loadReport();
  }, [sessionId]);
  useEffect(() => {
    if (!loading && headingRef.current) {
      headingRef.current.focus();
    }
  }, [loading]);
  if (loading) {
    return (
      <>
        <Header info={null} />
        <div className="container">
          <div className="card">
            <h2 ref={headingRef} tabIndex={-1}>Interview Report</h2>
            <div className="skeleton"></div>
            <div className="skeleton"></div>
            <p>Loading report...</p>
          </div>
        </div>
      </>
    );
  }
  if (error && !report) {
    return (
      <>
        <Header info={null} />
        <div className="container">
          <div className="card">
            <h2 ref={headingRef} tabIndex={-1}>Interview Report</h2>
            <p role="alert" className="error">{error}</p>
            <button type="button" onClick={loadReport}>Retry</button>
            <button type="button" className="btn-secondary" onClick={goBack}>Back</button>
          </div>
        </div>
      </>
    );
  }
  if (!report) {
    return (
      <>
        <Header info={null} />
        <div className="container">
          <div className="card">
            <h2 ref={headingRef} tabIndex={-1}>Interview Report</h2>
            <p>No report found for this session.</p>
            <button type="button" onClick={goBack}>Back</button>
          </div>
        </div>
      </>
    );
  }
  const date = new Date(report.session.createdAt).toLocaleString('en-IN');
  const headerInfo = report.session.topics.join(', ') + ' — ' + report.session.difficulty + ' — ' + date;
  return (
    <>
      <Header info={headerInfo} />
      <div className="container">
        <h2 ref={headingRef} tabIndex={-1}>Interview Report</h2>
        {!report.isComplete && <p role="alert" className="error">Incomplete interview</p>}
        <div className="card">
          <p>Topics: {report.session.topics.join(', ')}</p>
          <p>Difficulty: {report.session.difficulty}</p>
          <p>Date: {date}</p>
          <p>Answered: {report.counts.answered} of {report.counts.total}, Skipped: {report.counts.skipped}, Evaluated: {report.counts.evaluated}, Pending: {report.counts.pending}</p>
          {report.overallScore === null || report.overallScore === undefined ? (
            <div>
              <p>Not evaluated yet</p>
              <button type="button" onClick={evaluateAndReload} disabled={evaluating}>{evaluating ? 'Evaluating...' : 'Evaluate'}</button>
              {evaluating && evaluateProgress && <p aria-live="polite">{evaluateProgress}</p>}
            </div>
          ) : (
            <div>
              <p className="score-big">Overall score: {report.overallScore} / 10</p>
              <div className="score-bar"><div className="score-bar-fill" style={{ width: (report.overallScore * 10) + '%' }}></div></div>
            </div>
          )}
          {error && <p role="alert" className="error">{error}</p>}
        </div>
        <div className="card">
          <h3>Summary</h3>
          <p>{report.summary}</p>
        </div>
        {report.strengths.length > 0 && (
          <div className="card">
            <h3>Strengths</h3>
            <ul>
              {report.strengths.map((item) => (
                <li key={item.name}>{item.name}: {item.average} / 10</li>
              ))}
            </ul>
          </div>
        )}
        {report.overallScore !== null && report.overallScore !== undefined && report.strengths.length === 0 && (
          <div className="card">
            <h3>Strengths</h3>
            <p>No clear strengths yet — all areas are below 7 out of 10. Keep practising.</p>
          </div>
        )}
        {report.improvementAreas.length > 0 && (
          <div className="card">
            <h3>Areas to improve</h3>
            <ul>
              {report.improvementAreas.map((item) => (
                <li key={item.name}>{item.name}: {item.average} / 10 — {item.tip}</li>
              ))}
            </ul>
          </div>
        )}
        {report.items.length === 0 ? (
          <p>No questions in this session.</p>
        ) : (
          <div className="report-cards">
            {report.items.map((item) => (
              <div key={item.questionId} className="report-card">
                <p className="question-text">{item.questionText}</p>
                <p>
                  <span className="tag">Topic: {item.topic}</span>
                  <span className="tag">Difficulty: {item.difficulty}</span>
                  <span className="tag">Status: {item.status}</span>
                </p>
                {item.transcript && <p>Your answer: {item.transcript}</p>}
                {item.scores ? (
                  <div>
                    <p>Overall: {item.scores.overall} / 10</p>
                    {scoreBar('Accuracy', item.scores.accuracy)}
                    {scoreBar('Depth', item.scores.depth)}
                    {scoreBar('Clarity', item.scores.clarity)}
                    {scoreBar('Relevance', item.scores.relevance)}
                    {scoreBar('Communication', item.scores.communication)}
                    <p>{item.feedback}</p>
                    <p>Confidence: {item.confidence}</p>
                  </div>
                ) : (
                  <div>
                    <p>{item.feedback || 'Not evaluated yet.'}</p>
                    {item.status === 'answered' && (
                      <button type="button" className="btn-secondary" onClick={() => retryEvaluation(item.questionId)} disabled={retryingId === item.questionId}>{retryingId === item.questionId ? 'Retrying...' : 'Retry'}</button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        <div className="card-actions">
          <button type="button" onClick={goBack}>Back</button>
          <button type="button" className="btn-secondary" onClick={() => window.print()}>Print</button>
        </div>
      </div>
    </>
  );
}
export default Report;
