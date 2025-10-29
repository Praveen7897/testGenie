import { NextResponse } from 'next/server';
import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Create user-based test case IDs
function createUserBasedId(userId, index) {
  const prefix = userId.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return `${prefix}-TC-${String(index + 1).padStart(3, '0')}`;
}

// Mock structured ISTQB-style test case
function createISTQBMockCase(
  userId,
  index,
  title,
  objective,
  preconditions,
  steps,
  expected
) {
  return {
    testCaseId: createUserBasedId(userId, index),
    title,
    objective,
    preconditions,
    steps,
    expected,
    script: '',
  };
}

export async function POST(req) {
  await dbConnect();

  try {
    const { requirement, userId } = await req.json();

    if (!requirement || !userId) {
      return NextResponse.json(
        { success: false, error: 'Missing requirement or userId' },
        { status: 400 }
      );
    }

    let testCases = [];

    // 🧩 Mock Data (when USE_OPENAI=false)
    if (process.env.USE_OPENAI === 'false') {
      testCases = [
        createISTQBMockCase(
          userId,
          0,
          'Successful Login with Valid Credentials',
          'To verify that a user can successfully log in with valid username and password.',
          [
            'User must have an active account with valid credentials.',
            'Application is accessible.',
          ],
          [
            'Navigate to the login page.',
            'Enter a valid username in the username field.',
            'Enter the correct password in the password field.',
            'Click the "Login" button.',
          ],
          'User is redirected to the dashboard and sees a welcome message.'
        ),
        createISTQBMockCase(
          userId,
          1,
          'Login Failure with Invalid Password',
          'To verify that the system displays an appropriate error message when incorrect credentials are entered.',
          ['User has an existing account.', 'Application is accessible.'],
          [
            'Navigate to the login page.',
            'Enter a valid username.',
            'Enter an incorrect password.',
            'Click the "Login" button.',
          ],
          'System displays "Invalid credentials" and remains on the login page.'
        ),
        createISTQBMockCase(
          userId,
          2,
          'Password Reset Functionality',
          'To verify that users can successfully reset their password through the "Forgot Password" flow.',
          [
            'User has a registered email address.',
            'Application supports password reset.',
          ],
          [
            'Click on "Forgot Password" link on the login page.',
            'Enter registered email and click "Submit".',
            'Check for reset password email in inbox.',
            'Click the link in the email and set a new password.',
          ],
          'User is able to log in successfully with the new password.'
        ),
      ];
    }
    // 🧠 OpenAI ISTQB-style generation
    else {
      const prompt = `
You are a senior ISTQB-certified QA engineer. 
Generate 3 to 5 professional test cases for the following requirement:

"${requirement}"

Each test case must be structured as:
---
**Test Case ID:** <ID>
**Title:** <short descriptive title>
**Objective:** <what this test case aims to verify>
**Preconditions:** <conditions that must be true before execution>
**Test Steps:**
1. <step 1>
2. <step 2>
...
**Expected Result:** <what should happen if the system works correctly>
---

Output in plain text, well formatted.
`;

      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
      });

      const content = response.choices[0].message.content;

      // Split and clean each test case block
      const rawCases = content.split(/\n\s*---\s*\n/).filter(Boolean);
      testCases = rawCases.map((block, i) => ({
        testCaseId: createUserBasedId(userId, i),
        title:
          block.match(/\*\*Title:\*\*\s*(.*)/)?.[1]?.trim() ||
          `Test Case ${i + 1}`,
        objective: block.match(/\*\*Objective:\*\*\s*(.*)/)?.[1]?.trim() || '',
        preconditions:
          block
            .match(
              /\*\*Preconditions:\*\*\s*([\s\S]*?)\*\*Test Steps:\*\*/
            )?.[1]
            ?.trim()
            .split('\n') || [],
        steps: (
          block.match(
            /\*\*Test Steps:\*\*\s*([\s\S]*?)\*\*Expected Result:\*\*/
          )?.[1] || ''
        )
          .trim()
          .split('\n')
          .map((s) => s.replace(/^\d+\.\s*/, '').trim())
          .filter(Boolean),
        expected:
          block.match(/\*\*Expected Result:\*\*\s*(.*)/)?.[1]?.trim() ||
          'Expected behavior not defined.',
        script: '',
      }));
    }

    // Save to MongoDB
    const newDoc = await TestCase.create({ userId, requirement, testCases });

    return NextResponse.json({ success: true, testCases: newDoc.testCases });
  } catch (err) {
    console.error('Generate testcases error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to generate test cases' },
      { status: 500 }
    );
  }
}
