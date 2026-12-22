const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');

// Isolate tests in a temporary directory so they never touch real portal data
const tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-test-'));
process.env.DATA_DIR = tempDataDir;

const app = require('../app');

describe('CSC418 DevOps: Assignment Submission Portal Test Suite', () => {
  beforeEach(() => {
    app.__resetSubmissions();
  });

  afterAll(() => {
    fs.rmSync(tempDataDir, { recursive: true, force: true });
  });

  // TEST CASE 1: Complete details and a valid submission URL
  test('TestCase 1: Complete details and a valid submission URL saves and appears in list', async () => {
    const validPayload = {
      studentName: 'Muhammad Sheraz',
      regNo: 'FA23-BSE-065',
      assignmentTitle: 'CSC418 DevOps Final Lab',
      submissionUrl: 'https://github.com/sherazijaz5041-glitch/devops-midterm'
    };

    const postRes = await request(app)
      .post('/api/submissions')
      .send(validPayload);

    expect(postRes.status).toBe(201);
    expect(postRes.body.success).toBe(true);
    expect(postRes.body.submission).toBeDefined();
    expect(postRes.body.submission.regNo).toBe('FA23-BSE-065');
    expect(postRes.body.submission.submissionUrl).toBe('https://github.com/sherazijaz5041-glitch/devops-midterm');

    const getRes = await request(app).get('/api/submissions');

    expect(getRes.status).toBe(200);
    expect(getRes.body.success).toBe(true);
    expect(getRes.body.count).toBe(1);

    const saved = getRes.body.submissions.find(s => s.regNo === 'FA23-BSE-065');
    expect(saved).toBeDefined();
    expect(saved.studentName).toBe('Muhammad Sheraz');
    expect(saved.submissionUrl).toBe('https://github.com/sherazijaz5041-glitch/devops-midterm');
  });

  // TEST CASE 2: Missing registration number
  test('TestCase 2: Missing registration number is rejected with a validation message', async () => {
    const invalidPayload = {
      studentName: 'Muhammad Sheraz',
      assignmentTitle: 'CSC418 DevOps Final Lab',
      submissionUrl: 'https://github.com/sherazijaz5041-glitch/devops-midterm'
    };

    const postRes = await request(app)
      .post('/api/submissions')
      .send(invalidPayload);

    expect(postRes.status).toBe(400);
    expect(postRes.body.success).toBe(false);
    expect(postRes.body.error).toBe('Registration number is required');

    const getRes = await request(app).get('/api/submissions');
    expect(getRes.body.count).toBe(0);
  });

  // TEST CASE 3: Invalid submission URL
  test('TestCase 3: Invalid submission URL is rejected and is not saved', async () => {
    const invalidUrlPayload = {
      studentName: 'Muhammad Sheraz',
      regNo: 'FA23-BSE-065',
      assignmentTitle: 'CSC418 DevOps Final Lab',
      submissionUrl: 'ht!tp://invalid-link-without-scheme'
    };

    const postRes = await request(app)
      .post('/api/submissions')
      .send(invalidUrlPayload);

    expect(postRes.status).toBe(400);
    expect(postRes.body.success).toBe(false);
    expect(postRes.body.error).toContain('Invalid submission URL');

    const getRes = await request(app).get('/api/submissions');
    expect(getRes.body.count).toBe(0);
  });
});
