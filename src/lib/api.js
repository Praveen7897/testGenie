// src/lib/api.js
export async function fetchTestCases(userId) {
  const res = await fetch(`/api/getTestcases?userId=${userId}`);
  return res.json();
}

export async function generateTestCases(requirement, userId) {
  const res = await fetch('/api/generateTestcases', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requirement, userId }),
  });
  return res.json();
}

export async function updateTestCase(tc) {
  const res = await fetch('/api/updateTestcase', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      testCaseId: tc.testCaseId,
      updatedTestCase: {
        title: tc.title,
        steps: tc.steps,
        expected: tc.expected,
        flowName: tc.flowName || '', // new field sent to backend
      },
    }),
  });
  return res.json();
}

export async function deleteSingleTestCase(id, userId) {
  const res = await fetch(
    `/api/deleteSingleTestcase?testCaseId=${id}&userId=${userId}`,
    {
      method: 'DELETE',
    }
  );
  return res.json();
}

export async function deleteAllTestCases(userId) {
  const res = await fetch(`/api/deleteAllTestcases?userId=${userId}`, {
    method: 'DELETE',
  });
  return res.json();
}

export async function generatePlaywrightScript(tc) {
  const res = await fetch('/api/generatePlaywright', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ testCase: tc }),
  });
  return res.json();
}

export const signupUser = async (email, password) => {
  const res = await fetch('/api/login/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return res.json();
};

export const loginUser = async (email, password) => {
  const res = await fetch('/api/login/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json();
  console.log('Login response:', data); // <-- add this to see response
  return data;
};

// add to src/lib/api.js
export async function createManualTestCase(userId, requirement, testCase) {
  const res = await fetch('/api/manualTestcase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, requirement, testCase }),
  });
  return res.json();
}
