// src/lib/api.js

// ✅ Utility to handle fetch with credentials
export async function fetchWithAuth(url, options = {}) {
  try {
    const res = await fetch(url, {
      ...options,
      credentials: 'include', // send cookies (JWT)
    });

    if (!res.ok) {
      console.error(`❌ API Error: ${res.status} ${res.statusText} for ${url}`);
      throw new Error(`Request failed with status ${res.status}`);
    }

    return res.json();
  } catch (err) {
    console.error('❌ fetchWithAuth failed:', err);
    throw err;
  }
}

// ------------------------------
// Test Case APIs (project-aware)
// ------------------------------

/**
 * @param {Object} params - { userId, projectId (optional) }
 */
export async function fetchTestCases({ userId, projectId = null }) {
  const url = projectId
    ? `/api/getTestcases?projectId=${projectId}`
    : `/api/getTestcases?userId=${userId}`;
  return fetchWithAuth(url);
}

/**
 * Generate AI test cases
 */
export async function generateTestCases({
  requirement,
  userId,
  projectId = null,
}) {
  return fetchWithAuth('/api/generateTestcases', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requirement, userId, projectId }),
  });
}

/**
 * Update a single test case
 */
export async function updateTestCase({ testCase, userId, projectId = null }) {
  return fetchWithAuth('/api/updateTestcase', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      testCaseId: testCase.testCaseId,
      updatedTestCase: {
        title: testCase.title,
        steps: testCase.steps,
        expected: testCase.expected,
        flowName: testCase.flowName || '',
      },
      userId,
      projectId,
    }),
  });
}

/**
 * Delete single test case
 */
export async function deleteSingleTestCase({
  testCaseId,
  userId,
  projectId = null,
}) {
  const url = projectId
    ? `/api/deleteSingleTestcase?testCaseId=${testCaseId}&projectId=${projectId}`
    : `/api/deleteSingleTestcase?testCaseId=${testCaseId}&userId=${userId}`;
  return fetchWithAuth(url, { method: 'DELETE' });
}

/**
 * Delete all test cases
 */
export async function deleteAllTestCases({ userId, projectId = null }) {
  const url = projectId
    ? `/api/deleteAllTestcases?projectId=${projectId}`
    : `/api/deleteAllTestcases?userId=${userId}`;
  return fetchWithAuth(url, { method: 'DELETE' });
}

/**
 * Generate Playwright script
 */
export async function generatePlaywrightScript({
  testCase,
  userId,
  projectId = null,
}) {
  return fetchWithAuth('/api/generatePlaywright', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ testCase, userId, projectId }),
  });
}

// ------------------------------
// Auth APIs
// ------------------------------

export const signupUser = async (email, password) => {
  const res = await fetch('/api/login/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    credentials: 'include',
  });
  return res.json();
};

export const loginUser = async (email, password) => {
  const res = await fetch('/api/login/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    credentials: 'include',
  });
  return res.json();
};

// ------------------------------
// Manual Test Case
// ------------------------------
export async function createManualTestCase({
  requirement,
  testCase,
  userId,
  projectId = null,
}) {
  return fetchWithAuth('/api/manualTestcase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requirement, testCase, userId, projectId }),
  });
}

// ------------------------------
// Project APIs
// ------------------------------
export async function fetchProjects() {
  return fetchWithAuth('/api/projects/list');
}

export async function createProject(name, description) {
  return fetchWithAuth('/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, description }),
  });
}

export async function addProjectMember(projectId, memberEmail) {
  return fetchWithAuth('/api/projects/addMember', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId, memberEmail }),
  });
}

export async function removeProjectMember(projectId, memberEmail) {
  return fetchWithAuth('/api/projects/removeMember', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId, memberEmail }),
  });
}
