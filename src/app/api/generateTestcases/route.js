import { NextResponse } from 'next/server';
import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import OpenAI from 'openai';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers'; // ✅ to access cookie

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Generate incremental IDs (no username prefix)
function createIncrementalId(index) {
  return `TC-${String(index + 1).padStart(3, '0')}`;
}

// Create structured mock test case
function createISTQBMockCase(
  index,
  title,
  objective,
  preconditions,
  steps,
  expected
) {
  return {
    testCaseId: createIncrementalId(index),
    title,
    objective,
    preconditions,
    steps,
    expected,
    script: '',
  };
}

// Extract flow name (unchanged)
function extractFlowName(requirement) {
  if (!requirement || typeof requirement !== 'string') return '';

  const explicit1 = requirement.match(/flow\s*[:\-]\s*([A-Za-z0-9\s]+)/i);
  if (explicit1 && explicit1[1]) return explicit1[1].trim();

  const explicit2 = requirement.match(/([A-Za-z0-9\s]+?)\s+flow\b/i);
  if (explicit2 && explicit2[1]) return explicit2[1].trim();

  const keywords = [
    'login',
    'signin',
    'signup',
    'register',
    'checkout',
    'payment',
    'cart',
    'add to cart',
    'reset password',
    'password reset',
    'profile',
    'search',
    'logout',
    'upload',
    'download',
    'subscribe',
    'purchase',
    'order',
  ];
  const text = requirement.toLowerCase();
  for (const kw of keywords) {
    if (text.includes(kw)) {
      const name = kw
        .split(' ')
        .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : w))
        .join(' ');
      return name.toLowerCase().includes('flow') ? name : `${name} Flow`;
    }
  }

  const actionMatch = requirement.match(
    /(?:as a .*?,?\s*)?(?:i|user)\s+(?:should|must|can|want to|want)\s+(?:be able to\s+)?([a-zA-Z0-9\s]{2,80})/i
  );
  if (actionMatch && actionMatch[1]) {
    const words = actionMatch[1].trim().split(/\s+/).slice(0, 3);
    return `${words
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(' ')} Flow`;
  }

  const words = requirement
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
  if (words.length === 0) return 'General Flow';
  if (words.length === 1)
    return `${words[0][0].toUpperCase() + words[0].slice(1)} Flow`;
  return `${words[0][0].toUpperCase() + words[0].slice(1)} ${
    words[1][0].toUpperCase() + words[1].slice(1)
  } Flow`;
}

// 🔁 Retry logic for OpenAI calls
async function callOpenAIWithRetry(prompt, retries = 3, delay = 2000) {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
      });
      return response;
    } catch (err) {
      if (err.status === 429 && i < retries - 1) {
        console.warn(
          `⚠️ Rate limit hit (attempt ${i + 1}/${retries}). Retrying in ${
            delay / 1000
          }s...`
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay *= 2; // exponential backoff
      } else {
        throw err;
      }
    }
  }
}

export async function POST(req) {
  await dbConnect();

  try {
    // ✅ Extract JWT from cookies instead of body
    const cookieStore = cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: No token provided' },
        { status: 401 }
      );
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const userId = decoded.userId; // ✅ from token payload
    const { requirement } = await req.json();

    if (!requirement) {
      return NextResponse.json(
        { success: false, error: 'Missing requirement' },
        { status: 400 }
      );
    }

    // Count previous testcases for incremental IDs
    const previousDocs = await TestCase.find({ userId });
    const totalPreviousCases = previousDocs.reduce(
      (sum, doc) =>
        sum + (Array.isArray(doc.testCases) ? doc.testCases.length : 0),
      0
    );

    const flowName = extractFlowName(requirement);
    let candidateTestCases = [];

    // Mock mode if OpenAI disabled
    if (process.env.USE_OPENAI === 'false') {
      candidateTestCases = [
        createISTQBMockCase(
          totalPreviousCases + 0,
          'Successful Login with Valid Credentials',
          'To verify that a user can successfully log in with valid username and password.',
          [
            'User must have an active account with valid credentials.',
            'Application is accessible.',
          ],
          [
            'Navigate to the login page.',
            'Enter valid username.',
            'Enter password.',
            'Click "Login".',
          ],
          'User is redirected to dashboard with welcome message.'
        ),
        createISTQBMockCase(
          totalPreviousCases + 1,
          'Login Failure with Invalid Password',
          'To verify system shows an error when invalid credentials are entered.',
          ['User has an existing account.', 'Application is accessible.'],
          [
            'Navigate to the login page.',
            'Enter valid username.',
            'Enter wrong password.',
            'Click "Login".',
          ],
          'System displays "Invalid credentials".'
        ),
      ].map((tc) => ({ ...tc, flowName }));
    } else {
      // OpenAI case generation with retry
      const prompt = `
You are a senior ISTQB-certified QA engineer. 
Generate 3 to 5 professional test cases for the following requirement:

"${requirement}"

Each test case must be structured as:
---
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

      const response = await callOpenAIWithRetry(prompt);
      const content = response.choices[0].message.content;
      const rawCases = content.split(/\n\s*---\s*\n/).filter(Boolean);

      candidateTestCases = rawCases.map((block, i) => ({
        testCaseId: createIncrementalId(totalPreviousCases + i),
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
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean) || [],
        steps:
          (block.match(
            /\*\*Test Steps:\*\*\s*([\s\S]*?)\*\*Expected Result:\*\*/
          ) || [])[1]
            ?.trim()
            .split('\n')
            .map((s) => s.replace(/^\d+\.\s*/, '').trim())
            .filter(Boolean) || [],
        expected:
          block.match(/\*\*Expected Result:\*\*\s*(.*)/)?.[1]?.trim() || '',
        script: '',
        flowName,
      }));
    }

    // Ensure defaults
    candidateTestCases.forEach((tc, idx) => {
      tc.script = tc.script || '';
      tc.flowName = tc.flowName || flowName;
      if (!tc.testCaseId)
        tc.testCaseId = createIncrementalId(totalPreviousCases + idx);
    });

    // Remove duplicates
    const nonDuplicateTestCases = [];
    for (const tc of candidateTestCases) {
      const dup = await TestCase.findOne({
        userId,
        $or: [
          { 'testCases.title': tc.title },
          { 'testCases.expected': tc.expected },
        ],
      });

      if (!dup) nonDuplicateTestCases.push(tc);
    }

    if (nonDuplicateTestCases.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No new test cases to add (duplicates filtered).',
        testCases: [],
      });
    }

    // Append or create new doc
    let targetDoc = await TestCase.findOne({ userId, requirement });
    if (targetDoc) {
      targetDoc.testCases = targetDoc.testCases.concat(nonDuplicateTestCases);
      await targetDoc.save();
    } else {
      targetDoc = await TestCase.create({
        userId,
        requirement,
        testCases: nonDuplicateTestCases,
      });
    }

    return NextResponse.json({
      success: true,
      testCases: nonDuplicateTestCases,
    });
  } catch (err) {
    console.error('❌ Generate testcases error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to generate test cases' },
      { status: 500 }
    );
  }
}
