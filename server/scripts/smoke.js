const API_URL = process.env.API_URL || 'http://localhost:5000';
let failures = 0;
function report(name, passed, detail) {
  if (passed) {
    console.log('PASS ' + name + (detail ? ' — ' + detail : ''));
  } else {
    failures += 1;
    console.log('FAIL ' + name + (detail ? ' — ' + detail : ''));
  }
}
async function main() {
  try {
    const healthResponse = await fetch(API_URL + '/health');
    const healthData = await healthResponse.json().catch(() => ({}));
    report('health', healthResponse.status === 200 && healthData.status === 'ok', 'status ' + healthResponse.status);
  } catch (err) {
    report('health', false, err.message);
  }
  let sessionId = null;
  try {
    const createResponse = await fetch(API_URL + '/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topics: ['React'], difficulty: 'Easy', count: 2 })
    });
    const createData = await createResponse.json().catch(() => ({}));
    if (createResponse.status === 201 && createData.session && createData.session._id) {
      sessionId = createData.session._id;
    }
    report('create session', createResponse.status === 201 && Boolean(sessionId), 'status ' + createResponse.status);
  } catch (err) {
    report('create session', false, err.message);
  }
  if (sessionId) {
    try {
      const questionsResponse = await fetch(API_URL + '/api/sessions/' + sessionId + '/questions');
      const questionsData = await questionsResponse.json().catch(() => ({}));
      const count = questionsData.questions ? questionsData.questions.length : 0;
      report('fetch questions', questionsResponse.status === 200 && count === 2, 'status ' + questionsResponse.status + ', questions ' + count);
    } catch (err) {
      report('fetch questions', false, err.message);
    }
  } else {
    report('fetch questions', false, 'no session id from create step');
  }
  if (failures > 0) {
    console.log(failures + ' check(s) failed');
    process.exit(1);
  }
  console.log('All smoke checks passed');
}
main();
