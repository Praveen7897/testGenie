import { NextResponse } from 'next/server';
import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import Project from '../../../models/Project';
import OpenAI from 'openai';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { v4 as uuidv4 } from 'uuid';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/* ----------------------- Helper: Mock Test Case ----------------------- */
function createISTQBMockCase(
  title,
  objective,
  preconditions,
  steps,
  expected,
  flowName
) {
  return {
    testCaseId: uuidv4(),
    title,
    objective,
    preconditions,
    steps,
    expected,
    script: '',
    flowName,
  };
}

/* ----------------------- Helper: Extract Flow Name ----------------------- */
function extractFlowName(requirement) {
  if (!requirement || typeof requirement !== 'string') return 'General Flow';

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

/* ----------------------- Helper: OpenAI Retry Wrapper ----------------------- */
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

/* ----------------------- NEW Duplicate Detection (Primary) ----------------------- */
function isFullStepDuplicate(existingTC, newTC) {
  if (!existingTC || !newTC) return false;
  if (existingTC.flowName !== newTC.flowName) return false;

  if (!Array.isArray(existingTC.steps) || !Array.isArray(newTC.steps)) {
    return false;
  }

  if (existingTC.steps.length !== newTC.steps.length) return false;

  return existingTC.steps.every(
    (step, i) =>
      step.trim().toLowerCase() === newTC.steps[i].trim().toLowerCase()
  );
}

/* ----------------------- OLD Backwards Compatibility Check ----------------------- */
function isOldStyleDuplicate(existingTC, newTC) {
  return (
    existingTC.title?.trim().toLowerCase() ===
      newTC.title?.trim().toLowerCase() ||
    existingTC.expected?.trim().toLowerCase() ===
      newTC.expected?.trim().toLowerCase()
  );
}

/* =======================================================================
   POST — Generate Test Cases
======================================================================= */
export async function POST(req) {
  await dbConnect();

  try {
    /* ------------------------ Auth Check ------------------------ */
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

    /* ------------------------ Input Validation ------------------------ */
    const { requirement, projectId } = await req.json();

    if (!requirement) {
      return NextResponse.json(
        { success: false, error: 'Missing requirement' },
        { status: 400 }
      );
    }

    /* ------------------------ Project Validation ------------------------ */
    if (projectId) {
      const projectExists = await Project.findById(projectId);
      if (!projectExists) {
        return NextResponse.json(
          { success: false, error: 'Project does not exist' },
          { status: 404 }
        );
      }
    }

    const filter = projectId ? { projectId } : { userId, projectId: null };
    const previousDocs = await TestCase.find(filter);

    const flowName = extractFlowName(requirement);
    let candidateTestCases = [];

    /* ------------------------ Mock Mode ------------------------ */
    if (process.env.USE_OPENAI === 'false') {
      candidateTestCases = [
        createISTQBMockCase(
          'Successful Login with Valid Credentials',
          'Verify login works with valid credentials',
          ['Valid user exists', 'App accessible'],
          ['Open app', 'Enter credentials', 'Click login'],
          'User lands on dashboard',
          flowName
        ),
        createISTQBMockCase(
          'Invalid Login Attempt',
          'Verify system blocks incorrect credentials',
          ['User exists'],
          ['Open login', 'Enter wrong password', 'Click login'],
          'Error: Invalid credentials',
          flowName
        ),
      ];
    } else {
      /* ------------------------ Call OpenAI ------------------------ */
      const prompt = `
You are an ISTQB-certified QA engineer.
Generate 3–5 test cases for this requirement:
"${requirement}"

Each test case must include:
- **Title:**
- **Objective:**
- **Preconditions:**
- **Test Steps:**
- **Expected Result:**
Separate each test case with: "---"
`;

      const response = await callOpenAIWithRetry(prompt);
      const content = response.choices[0]?.message?.content || '';

      const blocks = content.split(/\n\s*---\s*\n/).filter(Boolean);

      candidateTestCases = blocks
        .map((block) => {
          const title = block.match(/\*\*Title:\*\*\s*(.*)/)?.[1]?.trim();
          const objective =
            block.match(/\*\*Objective:\*\*\s*(.*)/)?.[1]?.trim() || '';
          const preconditions =
            block
              .match(
                /\*\*Preconditions:\*\*\s*([\s\S]*?)\*\*Test Steps:\*\*/
              )?.[1]
              ?.split('\n')
              .map((p) => p.trim())
              .filter(Boolean) || [];
          const steps =
            block
              .match(
                /\*\*Test Steps:\*\*\s*([\s\S]*?)\*\*Expected Result:\*\*/
              )?.[1]
              ?.split('\n')
              .map((s) => s.replace(/^\d+\.\s*/, '').trim())
              .filter(Boolean) || [];
          const expected =
            block.match(/\*\*Expected Result:\*\*\s*(.*)/)?.[1]?.trim() || '';

          if (!title || !expected) return null;

          return {
            testCaseId: uuidv4(),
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

    /* ------------------------ Duplicate Removal ------------------------ */
    const allExistingTestCases = previousDocs.flatMap((d) => d.testCases || []);

    const nonDuplicateTestCases = [];

    for (const newTC of candidateTestCases) {
      const duplicate = allExistingTestCases.some(
        (existingTC) =>
          isFullStepDuplicate(existingTC, newTC) || // NEW strict step match
          isOldStyleDuplicate(existingTC, newTC) // old compatibility
      );

      if (!duplicate) nonDuplicateTestCases.push(newTC);
    }

    /* ------------------------ No New Test Cases ------------------------ */
    if (nonDuplicateTestCases.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No new test cases to add (duplicates filtered).',
        testCases: [],
      });
    }

    /* ------------------------ Insert or Update ------------------------ */
    const query = projectId
      ? { projectId, requirement }
      : { userId, requirement, projectId: null };

    let doc = await TestCase.findOne(query);

    if (doc) {
      doc.testCases = [...nonDuplicateTestCases, ...doc.testCases];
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
      {
        success: false,
        error: err.message || 'Failed to generate test cases',
      },
      { status: 500 }
    );
  }
}
