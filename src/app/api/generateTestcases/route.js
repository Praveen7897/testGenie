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
      // If rate limited, retry with exponential backoff
      if (
        (err.status === 429 || err.code === 'RateLimitError') &&
        i < retries - 1
      ) {
        console.warn(`⚠️ Rate limited. Retrying in ${delay / 1000}s...`);
        await new Promise((res) => setTimeout(res, delay));
        delay *= 2;
      } else {
        throw err;
      }
    }
  }
}

/* ----------------------- Normalization & Duplicate Helpers ----------------------- */
function normalize(str) {
  return (str || '').toString().toLowerCase().replace(/\s+/g, ' ').trim();
}

function normalizeArray(arrOrString) {
  if (!arrOrString) return [];
  if (Array.isArray(arrOrString)) {
    return arrOrString.map((s) => normalize(String(s))).filter(Boolean);
  }
  // If stored as a long string, split by newlines or numbered steps
  const asStr = String(arrOrString);
  const lines = asStr
    .split(/\r?\n|\.|;|\u2022|\-|\*|\d+\./)
    .map((l) => normalize(l))
    .filter(Boolean);
  return lines;
}

/* NEW Strict Step-by-Step Duplicate */
function isFullStepDuplicate(existingTC, newTC) {
  if (!existingTC || !newTC) return false;
  if (normalize(existingTC.flowName) !== normalize(newTC.flowName))
    return false;

  const oldSteps = normalizeArray(existingTC.steps);
  const newSteps = normalizeArray(newTC.steps);

  if (oldSteps.length === 0 || newSteps.length === 0) return false;
  if (oldSteps.length !== newSteps.length) return false;

  return oldSteps.every((s, i) => s === newSteps[i]);
}

/* Soft Duplicate Check (Backwards Compatibility) */
function isSoftDuplicate(existingTC, newTC) {
  return (
    normalize(existingTC.title) === normalize(newTC.title) ||
    normalize(existingTC.expected) === normalize(newTC.expected)
  );
}

/* Fuzzy Duplicate Check (Even older data) */
function isFuzzyDuplicate(existingTC, newTC) {
  const titleA = normalize(existingTC.title);
  const titleB = normalize(newTC.title);

  if (!titleA || !titleB) return false;

  // If one title contains the other or they share long common substrings
  if (titleA.includes(titleB) || titleB.includes(titleA)) return true;

  // Check overlap of words (>=60% common words)
  const wordsA = new Set(titleA.split(' '));
  const wordsB = new Set(titleB.split(' '));
  const intersection = [...wordsA].filter((w) => wordsB.has(w));
  const ratio = intersection.length / Math.max(wordsA.size, wordsB.size);
  return ratio >= 0.6;
}

/* ----------------------- Junk Requirement Detector ----------------------- */
function isJunkRequirement(text) {
  if (!text || typeof text !== 'string') return true;

  const cleaned = text.trim().toLowerCase();

  // Very short = junk
  if (cleaned.length < 5) return true;

  // Numeric or symbol only = junk
  if (!/[a-zA-Z]/.test(cleaned)) return true;

  // Common junk terms or single generic short words
  const junkList = [
    'hi',
    'hello',
    'test',
    'ok',
    'done',
    'hey',
    'sample',
    'check',
    'proceed',
    'asdfgh',
    '12345',
  ];

  if (junkList.includes(cleaned)) return true;

  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 1 && cleaned.length < 8) return true;

  // If the requirement is a single generic noun like "login" or "button",
  // treat it as junk (too ambiguous) unless there's more context.
  const commonSingleWords = ['login', 'button', 'submit', 'form', 'page'];
  if (words.length === 1 && commonSingleWords.includes(words[0])) return true;

  // If there are fewer than two "meaningful" words (no verbs/nouns), consider junk
  const meaningful = words.filter((w) => w.length > 2);
  if (meaningful.length < 2) return true;

  return false;
}

/* ----------------------- Junk Test Case Detector ----------------------- */
function isJunkTestCase(tc) {
  if (!tc) return true;
  if (!tc.title || normalize(tc.title).length < 5) return true;
  if (!tc.expected || normalize(tc.expected).length < 3) return true;

  const steps = normalizeArray(tc.steps);
  // require at least 1 meaningful step
  if (steps.length === 0) return true;

  // if title is too generic
  const genericTitles = ['sanity', 'smoke', 'test', 'verify'];
  if (genericTitles.includes(normalize(tc.title))) return true;

  return false;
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

    // Junk requirement guard
    if (isJunkRequirement(requirement)) {
      return NextResponse.json(
        {
          success: false,
          error:
            'The requirement appears incomplete or invalid. Please provide a meaningful functional requirement.',
        },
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
      const content = response?.choices?.[0]?.message?.content || '';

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
              ?.split(/\r?\n|;|\u2022|\-|\*|\d+\./)
              .map((p) => p.trim())
              .filter(Boolean) || [];
          const steps =
            block
              .match(
                /\*\*Test Steps:\*\*\s*([\s\S]*?)\*\*Expected Result:\*\*/
              )?.[1]
              ?.split(/\r?\n|;|\u2022|\-|\*|\d+\./)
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
      // Skip junk test cases produced by the model
      if (isJunkTestCase(newTC)) continue;

      const duplicate = allExistingTestCases.some(
        (existingTC) =>
          isFullStepDuplicate(existingTC, newTC) || // strict
          isSoftDuplicate(existingTC, newTC) || // title/expected
          isFuzzyDuplicate(existingTC, newTC) // fuzzy/back-compat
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
      // prepend new non-duplicate cases so newest are first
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
