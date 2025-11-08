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

// ✅ Fetch all test cases (no userId manually needed)
export async function fetchTestCases() {
  return fetchWithAuth('/api/getTestcases');
}

// ✅ Generate test cases
export async function generateTestCases(requirement) {
  return fetchWithAuth('/api/generateTestcases', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requirement }),
  });
}

// ✅ Update a single test case
export async function updateTestCase(tc) {
  return fetchWithAuth('/api/updateTestcase', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      testCaseId: tc.testCaseId,
      updatedTestCase: {
        title: tc.title,
        steps: tc.steps,
        expected: tc.expected,
        flowName: tc.flowName || '',
      },
    }),
  });
}

// ✅ Delete single test case
export async function deleteSingleTestCase(id) {
  return fetchWithAuth(`/api/deleteSingleTestcase?testCaseId=${id}`, {
    method: 'DELETE',
  });
}

// ✅ Delete all test cases
export async function deleteAllTestCases() {
  return fetchWithAuth('/api/deleteAllTestcases', { method: 'DELETE' });
}

// ✅ Generate Playwright script
export async function generatePlaywrightScript(tc) {
  return fetchWithAuth('/api/generatePlaywright', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ testCase: tc }),
  });
}

// ✅ Signup user (stores cookie if backend sets it)
export const signupUser = async (email, password) => {
  const res = await fetch('/api/login/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    credentials: 'include', // allow setting cookies
  });
  return res.json();
};

// ✅ Login user (backend sets JWT cookie)
export const loginUser = async (email, password) => {
  const res = await fetch('/api/login/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    credentials: 'include', // include cookies
  });
  const data = await res.json();
  console.log('Login response:', data);
  return data;
};

// ✅ Manual test case creation
export async function createManualTestCase(requirement, testCase) {
  return fetchWithAuth('/api/manualTestcase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requirement, testCase }),
  });
}

// ✅ Project APIs
export async function fetchProjects() {
  return fetchWithAuth('/api/projects');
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
