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
