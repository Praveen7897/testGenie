import { NextResponse } from 'next/server';
import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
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

// ---------------- Helper: extract flow name ----------------
function extractFlowName(requirement = '', title = '', expected = '') {
  const text = `${requirement} ${title} ${expected}`.toLowerCase().trim();
  if (!text) return 'General Flow';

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

// ---------------- Main PATCH handler ----------------
export async function PATCH(req) {
  try {
    await dbConnect();

    const decoded = verifyAuthToken(req);
    if (!decoded) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const userId = decoded.userId;
    const { testCaseId, updatedTestCase, projectId } = await req.json();

    if (!testCaseId || !updatedTestCase) {
      return NextResponse.json(
        { success: false, error: 'Missing data' },
        { status: 400 }
      );
    }

    // ---------------- Find document based on scope ----------------
    const query = projectId
      ? { projectId, 'testCases.testCaseId': testCaseId }
      : { userId, projectId: null, 'testCases.testCaseId': testCaseId };

    const doc = await TestCase.findOne(query);
    if (!doc) {
      return NextResponse.json(
        { success: false, error: 'Test case not found' },
        { status: 404 }
      );
    }

    // ---------------- Find index of the test case ----------------
    const index = doc.testCases.findIndex((tc) => tc.testCaseId === testCaseId);
    if (index === -1) {
      return NextResponse.json(
        { success: false, error: 'Test case not found' },
        { status: 404 }
      );
    }

    // ---------------- Update editable fields ----------------
    const tc = doc.testCases[index];

    if (!tc.testCaseId) tc.testCaseId = testCaseId; // safety for older docs
    if (updatedTestCase.title !== undefined) tc.title = updatedTestCase.title;
    if (updatedTestCase.steps !== undefined) tc.steps = updatedTestCase.steps;
    if (updatedTestCase.expected !== undefined)
      tc.expected = updatedTestCase.expected;
    if (updatedTestCase.flowName !== undefined)
      tc.flowName = updatedTestCase.flowName;
    if (updatedTestCase.objective !== undefined)
      tc.objective = updatedTestCase.objective;
    if (updatedTestCase.preconditions !== undefined)
      tc.preconditions = updatedTestCase.preconditions;
    if (updatedTestCase.script !== undefined)
      tc.script = updatedTestCase.script;

    tc.updatedAt = new Date();

    // ---------------- Safe sorting for backward compatibility ----------------
    doc.testCases.sort((a, b) => {
      // Old numeric IDs TC-### => sort numerically
      if (a.testCaseId.startsWith('TC-') && b.testCaseId.startsWith('TC-')) {
        const numA = parseInt(a.testCaseId.split('-')[1], 10);
        const numB = parseInt(b.testCaseId.split('-')[1], 10);
        return numA - numB;
      }
      // Otherwise, sort by creation date for UUIDs
      return new Date(a.createdAt) - new Date(b.createdAt);
    });

    await doc.save();

    return NextResponse.json({ success: true, testCase: tc });
  } catch (err) {
    console.error('❌ manualTestcase PATCH error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to update test case' },
      { status: 500 }
    );
  }
}
