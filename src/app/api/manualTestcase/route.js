import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

// ---------------- Helper: verify JWT ----------------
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

// ---------------- Helper: generate TC-### per project ----------------
function createIncrementalId(index) {
  return `TC-${String(index + 1).padStart(3, '0')}`;
}

// ---------------- Helper: extract flow name ----------------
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

// ---------------- 📦 Main POST handler ----------------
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

    // ✅ Scope filter per project or user
    const filter = projectId ? { projectId } : { userId, projectId: null };

    // ✅ Count all existing testcases in the same project/user scope
    const previousDocs = await TestCase.find(filter);
    const totalPreviousCases = previousDocs.reduce(
      (sum, doc) =>
        sum + (Array.isArray(doc.testCases) ? doc.testCases.length : 0),
      0
    );

    // ✅ Prepare new testcase data
    const tcToInsert = {
      testCaseId: createIncrementalId(totalPreviousCases),
      title: testCase.title,
      objective: testCase.objective || '',
      preconditions: Array.isArray(testCase.preconditions)
        ? testCase.preconditions
        : [],
      steps: Array.isArray(testCase.steps)
        ? testCase.steps
        : testCase.stepsText
        ? testCase.stepsText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
      expected: testCase.expected || '',
      script: testCase.script || '',
      flowName: extractFlowName(requirement, testCase.title, testCase.expected),
      createdAt: new Date(),
      updatedAt: new Date(),
      source: 'manual',
      userId,
      projectId: projectId || null,
    };

    // ✅ Duplicate check per project scope
    const dup = await TestCase.findOne({
      ...(projectId ? { projectId } : { userId, projectId: null }),
      $or: [
        { 'testCases.title': tcToInsert.title },
        { 'testCases.expected': tcToInsert.expected },
      ],
    });

    if (dup) {
      return NextResponse.json(
        { success: false, error: 'Duplicate test case detected' },
        { status: 409 }
      );
    }

    // ✅ Find doc for the same requirement & scope
    let doc = await TestCase.findOne(
      projectId
        ? { projectId, requirement }
        : { userId, projectId: null, requirement }
    );

    if (doc) {
      // ✅ Always insert new testcase on top (like AI route)
      doc.testCases.unshift(tcToInsert);
      await doc.save();
    } else {
      // ✅ If no doc for requirement, create a new one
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
