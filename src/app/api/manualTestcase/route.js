import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import Project from '../../../models/Project';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

/* ----------------------- Helper: verify JWT ----------------------- */
function verifyAuthToken(req) {
  const cookieHeader = req.headers.get('cookie');
  if (!cookieHeader) return null;

  const match = cookieHeader.match(/token=([^;]+)/);
  if (!match) return null;

  try {
    const decoded = jwt.verify(match[1], process.env.JWT_SECRET);
    return decoded;
  } catch (err) {
    console.error('Invalid or expired token:', err);
    return null;
  }
}

/* ----------------------- Helper: extract flow name ----------------------- */
function extractFlowName(requirement = '', title = '', expected = '') {
  const text = `${requirement} ${title} ${expected}`.toLowerCase().trim();
  if (!text) return 'General Flow';

  const explicit = text.match(/flow\s*[:\-]\s*([a-z0-9\s]+)/i);
  if (explicit && explicit[1]) return explicit[1].trim();

  const keywords = [
    'login',
    'signup',
    'checkout',
    'payment',
    'cart',
    'reset password',
    'profile',
    'search',
    'logout',
    'upload',
    'download',
    'subscribe',
    'purchase',
    'order',
  ];

  for (const kw of keywords) {
    if (text.includes(kw)) {
      const name = kw
        .split(' ')
        .map((w) => w[0].toUpperCase() + w.slice(1))
        .join(' ');
      return name.includes('Flow') ? name : `${name} Flow`;
    }
  }

  const words = (requirement || title || expected)
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);

  if (!words.length) return 'General Flow';
  if (words.length === 1)
    return `${words[0][0].toUpperCase() + words[0].slice(1)} Flow`;

  return `${words[0][0].toUpperCase() + words[0].slice(1)} ${
    words[1][0].toUpperCase() + words[1].slice(1)
  } Flow`;
}

/* =======================================================================
   POST — Create Manual Test Case
======================================================================= */
export async function POST(req) {
  await dbConnect();

  try {
    const decoded = verifyAuthToken(req);
    const { requirement = '', testCase, projectId } = await req.json();

    if (!testCase || !testCase.title) {
      return NextResponse.json(
        { success: false, error: 'testCase.title is required' },
        { status: 400 }
      );
    }

    const userId = decoded?.userId || null;

    if (!userId && !projectId) {
      return NextResponse.json(
        {
          success: false,
          error: 'Either userId or projectId must be provided',
        },
        { status: 400 }
      );
    }

    /* ---------------------- Validate Project Ownership ---------------------- */
    if (projectId) {
      const project = await Project.findById(projectId);

      if (!project) {
        return NextResponse.json(
          { success: false, error: 'Project does not exist' },
          { status: 404 }
        );
      }
    }

    /* ---------------------- Clean and prepare incoming test case ---------------------- */

    const isUUID = (id) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        id
      );

    const id = testCase.testCaseId || Date.now().toString();
    const source = isUUID(id) ? 'ai' : 'manual';

    const steps = Array.isArray(testCase.steps)
      ? testCase.steps
      : testCase.stepsText
      ? testCase.stepsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const tcToInsert = {
      testCaseId: id,
      title: testCase.title,
      objective: testCase.objective || '',
      preconditions: Array.isArray(testCase.preconditions)
        ? testCase.preconditions
        : [],
      steps,
      expected: testCase.expected || '',
      script: testCase.script || '',
      flowName:
        testCase.flowName && testCase.flowName.trim().length > 0
          ? testCase.flowName.trim()
          : extractFlowName(requirement, testCase.title, testCase.expected),
      createdAt: new Date(),
      updatedAt: new Date(),
      source,
      userId,
      projectId: projectId || null,
    };

    /* =======================================================================
       🔍 STRONG DUPLICATE DETECTION (with backward compatibility)
       Conditions:
       1. ✔ FULL steps match (all steps identical)
       2. ✔ Title match (old behavior)
       3. ✔ Expected result match (old behavior)
    ======================================================================== */

    const existingDocs = await TestCase.find(
      projectId ? { projectId } : { userId, projectId: null }
    );

    let duplicateFound = false;

    for (const doc of existingDocs) {
      for (const existingTC of doc.testCases || []) {
        const titleMatch =
          existingTC.title?.trim().toLowerCase() ===
          tcToInsert.title.trim().toLowerCase();

        const expectedMatch =
          existingTC.expected?.trim().toLowerCase() ===
          tcToInsert.expected.trim().toLowerCase();

        const stepsMatch =
          Array.isArray(existingTC.steps) &&
          Array.isArray(tcToInsert.steps) &&
          existingTC.steps.length === tcToInsert.steps.length &&
          existingTC.steps.every(
            (s, i) =>
              s.trim().toLowerCase() ===
              tcToInsert.steps[i].trim().toLowerCase()
          );

        // 🔥 New: Strong duplicate rule — ALL steps must match
        if (stepsMatch) {
          duplicateFound = true;
          break;
        }

        // 🧩 Backward compatibility — title OR expected
        if (titleMatch || expectedMatch) {
          duplicateFound = true;
          break;
        }
      }

      if (duplicateFound) break;
    }

    if (duplicateFound) {
      return NextResponse.json(
        { success: false, error: 'Duplicate test case detected' },
        { status: 409 }
      );
    }

    /* ----------------------- Insert or Update Document ----------------------- */
    let doc = await TestCase.findOne(
      projectId
        ? { projectId, requirement }
        : { userId, projectId: null, requirement }
    );

    if (doc) {
      doc.testCases.unshift(tcToInsert);
      await doc.save();
    } else {
      const newDoc = projectId
        ? { projectId, requirement, testCases: [tcToInsert] }
        : { userId, projectId: null, requirement, testCases: [tcToInsert] };

      doc = await TestCase.create(newDoc);
    }

    return NextResponse.json({ success: true, testCase: tcToInsert });
  } catch (err) {
    console.error('❌ manualTestcase error:', err);
    return NextResponse.json(
      {
        success: false,
        error: err.message || 'Failed to save manual testcase',
      },
      { status: 500 }
    );
  }
}
