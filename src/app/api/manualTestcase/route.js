import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

// --- 🔒 Verify JWT from cookies ---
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

// --- Helper: generate TC-### ids ---
function createIncrementalId(index) {
  return `TC-${String(index + 1).padStart(3, '0')}`;
}

// --- Helper: extract flow name from requirement/title/expected ---
function extractFlowName(requirement = '', title = '', expected = '') {
  const text = `${requirement || ''} ${title || ''} ${
    expected || ''
  }`.toLowerCase();

  if (!text.trim()) return 'General Flow';

  const explicit1 = text.match(/flow\s*[:\-]\s*([a-z0-9\s]+)/i);
  if (explicit1 && explicit1[1]) return explicit1[1].trim();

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

  for (const kw of keywords) {
    if (text.includes(kw)) {
      const name = kw
        .split(' ')
        .map((w) => (w.length ? w[0].toUpperCase() + w.slice(1) : w))
        .join(' ');
      return name.toLowerCase().includes('flow') ? name : `${name} Flow`;
    }
  }

  const words = (requirement || title || expected)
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

// --- 📦 Main POST handler ---
export async function POST(req) {
  await dbConnect();

  try {
    // ✅ Verify JWT authentication
    const decoded = verifyAuthToken(req);
    if (!decoded || !decoded.userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized or missing token' },
        { status: 401 }
      );
    }

    const { requirement = '', testCase } = await req.json();

    if (!testCase || !testCase.title) {
      return NextResponse.json(
        { success: false, error: 'testCase.title is required' },
        { status: 400 }
      );
    }

    const userId = decoded.userId; // ✅ fixed field name

    const previousDocs = await TestCase.find({ userId });
    const totalPreviousCases = previousDocs.reduce(
      (sum, doc) =>
        sum + (Array.isArray(doc.testCases) ? doc.testCases.length : 0),
      0
    );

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
      flowName: '',
      createdAt: new Date(),
      updatedAt: new Date(),
      source: 'manual',
    };

    tcToInsert.flowName = extractFlowName(
      requirement,
      tcToInsert.title,
      tcToInsert.expected
    );

    const dup = await TestCase.findOne({
      userId,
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

    let doc = await TestCase.findOne({ userId, requirement });
    if (doc) {
      const currentCount = doc.testCases.length;
      tcToInsert.testCaseId = createIncrementalId(
        totalPreviousCases + currentCount
      );
      doc.testCases.push(tcToInsert);
      await doc.save();
    } else {
      doc = await TestCase.create({
        userId,
        requirement,
        testCases: [tcToInsert],
      });
    }

    return NextResponse.json({ success: true, testCase: tcToInsert });
  } catch (err) {
    console.error('manualTestcase error:', err);
    return NextResponse.json(
      {
        success: false,
        error: err.message || 'Failed to save manual testcase',
      },
      { status: 500 }
    );
  }
}
