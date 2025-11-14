import { NextResponse } from 'next/server';
import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import OpenAI from 'openai';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// ---------------- Helper functions ----------------
function createIncrementalId(index) {
  return `TC-${String(index + 1).padStart(3, '0')}`;
}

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

function extractFlowName(requirement) {
  if (!requirement || typeof requirement !== 'string') return '';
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

async function callOpenAIWithRetry(prompt, retries = 3, delay = 2000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
      });
    } catch (err) {
      if (err.status === 429 && i < retries - 1) {
        console.warn(`⚠️ Rate limited. Retrying in ${delay / 1000}s...`);
        await new Promise((res) => setTimeout(res, delay));
        delay *= 2;
      } else {
        throw err;
      }
    }
  }
}

// ---------------- POST handler ----------------
export async function POST(req) {
  await dbConnect();

  try {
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
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const userId = decoded.userId;
    const { requirement, projectId } = await req.json();

    if (!requirement) {
      return NextResponse.json(
        { success: false, error: 'Missing requirement' },
        { status: 400 }
      );
    }

    // ✅ FIX #1: use `null` instead of `$exists: false`
    const filter = projectId ? { projectId } : { userId, projectId: null };

    const previousDocs = await TestCase.find(filter);
    const totalPreviousCases = previousDocs.reduce(
      (sum, doc) =>
        sum + (Array.isArray(doc.testCases) ? doc.testCases.length : 0),
      0
    );

    const flowName = extractFlowName(requirement);
    let candidateTestCases = [];

    // --- Use mock mode if AI disabled ---
    if (process.env.USE_OPENAI === 'false') {
      candidateTestCases = [
        createISTQBMockCase(
          totalPreviousCases,
          'Successful Login with Valid Credentials',
          'To verify login works with valid credentials',
          ['Active account', 'App is accessible'],
          ['Go to login page', 'Enter valid username/password', 'Click login'],
          'User redirected to dashboard'
        ),
        createISTQBMockCase(
          totalPreviousCases + 1,
          'Invalid Login Attempt',
          'To verify system blocks invalid credentials',
          ['User exists', 'App accessible'],
          ['Go to login', 'Enter wrong password', 'Click login'],
          'System shows "Invalid credentials"'
        ),
      ].map((tc) => ({ ...tc, flowName }));
    } else {
      // --- AI generation ---
      const prompt = `
You are a senior ISTQB-certified QA engineer.
Generate 3 to 5 professional test cases for this requirement:

"${requirement}"

Each test case must include:
Title, Objective, Preconditions, Test Steps, Expected Result
Format with **bold** section titles.
`;

      const response = await callOpenAIWithRetry(prompt);
      const content = response.choices[0]?.message?.content || '';
      const rawCases = content.split(/\n\s*---\s*\n/).filter(Boolean);

      candidateTestCases = rawCases
        .map((block, i) => {
          const title = block.match(/\*\*Title:\*\*\s*(.*)/)?.[1]?.trim();
          const objective =
            block.match(/\*\*Objective:\*\*\s*(.*)/)?.[1]?.trim() || '';
          const preconditions =
            block
              .match(
                /\*\*Preconditions:\*\*\s*([\s\S]*?)\*\*Test Steps:\*\*/
              )?.[1]
              ?.split('\n')
              .map((s) => s.trim())
              .filter(Boolean) || [];
          const steps =
            block
              .match(
                /\*\*Test Steps:\*\*\s*([\s\S]*?)\*\*Expected Result:\*\*/
              )?.[1]
              ?.split('\n')
              .map((s) => s.replace(/^\d+\.\s*/, '').trim())
              .filter(Boolean) || [];
          const expected = block
            .match(/\*\*Expected Result:\*\*\s*(.*)/)?.[1]
            ?.trim();

          if (!title || !expected) return null;

          return {
            testCaseId: createIncrementalId(totalPreviousCases + i),
            title,
            objective,
            preconditions,
            steps,
            expected,
            script: '',
            flowName,
          };
        })
        .filter(Boolean);
    }

    // Remove duplicates
    const nonDuplicateTestCases = [];
    for (const tc of candidateTestCases) {
      const dup = await TestCase.findOne({
        ...(projectId ? { projectId } : { userId, projectId: null }),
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

    // ✅ FIX #2: prepend new test cases & use projectId:null safely
    const query = projectId
      ? { projectId, requirement }
      : { userId, requirement, projectId: null };

    let doc = await TestCase.findOne(query);

    if (doc) {
      doc.testCases = nonDuplicateTestCases.concat(doc.testCases);
      await doc.save();
    } else {
      await TestCase.create({
        ...(projectId ? { projectId } : { userId }),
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
