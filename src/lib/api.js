// ✅ Utility to handle fetch with credentials
export async function fetchWithAuth(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    credentials: 'include', // send cookies (JWT)
  });

  let data;
  try {
    data = await res.json();
  } catch (e) {
    data = null;
  }

  if (!res.ok) {
    // Throw the backend error message if available
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  return data;
}

export async function logoutUser() {
  return fetch('/api/logout', {
    method: 'POST',
    credentials: 'include',
  });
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

// ------------------------------
// Flow APIs
// ------------------------------

/**
 * Fetch flows for a project or independent flows for user
 * @param {string|null} projectId - project ID or null for independent flows
 */
export async function fetchFlows(projectId = null) {
  const url = projectId
    ? `/api/projects/flows?projectId=${projectId}`
    : `/api/projects/flows`;

  return fetchWithAuth(url);
}

export async function fetchCoverageScout(projectId = null) {
  const url = projectId
    ? `/api/coverageScout?projectId=${projectId}`
    : `/api/coverageScout`;
  return fetchWithAuth(url);
}
