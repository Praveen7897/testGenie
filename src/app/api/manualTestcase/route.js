// /src/app/api/manualTestcase/route.js
import { NextResponse } from 'next/server';
import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';

// helper to generate TC-### ids (same as generate route)
function createIncrementalId(index) {
  return `TC-${String(index + 1).padStart(3, '0')}`;
}

// flow detection (copy of your generator's logic, tuned for small text)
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

  // fallback: take first two meaningful words from title/requirement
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

export async function POST(req) {
  await dbConnect();
  try {
    const { userId, requirement = '', testCase } = await req.json();

    if (!userId || !testCase || !testCase.title) {
      return NextResponse.json(
        { success: false, error: 'userId and testCase.title are required' },
        { status: 400 }
      );
    }

    // Get count of existing testcases for this user to create a consistent incremental id
    const previousDocs = await TestCase.find({ userId });
    const totalPreviousCases = previousDocs.reduce(
      (sum, doc) =>
        sum + (Array.isArray(doc.testCases) ? doc.testCases.length : 0),
      0
    );

    // Build the test case to insert
    const tcToInsert = {
      testCaseId: createIncrementalId(totalPreviousCases), // single test case at the next index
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
      flowName: '', // will be set below
      createdAt: new Date(),
      updatedAt: new Date(),
      source: 'manual',
    };

    // Detect flowName using requirement/title/expected
    tcToInsert.flowName = extractFlowName(
      requirement,
      tcToInsert.title,
      tcToInsert.expected
    );

    // Duplicate check (title or expected) for this user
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

    // Append to an existing doc matching userId + requirement, or create a new doc
    let doc = await TestCase.findOne({ userId, requirement });
    if (doc) {
      // if multiple testcases are added concurrently, ensure unique id by recalculating
      const currentCount =
        doc.testCases.length +
        previousDocs.reduce(
          (s, d) =>
            s +
            (d._id.equals(doc._id)
              ? 0
              : Array.isArray(d.testCases)
              ? d.testCases.length
              : 0),
          0
        );
      // recompute id if necessary (safe-guard)
      tcToInsert.testCaseId = createIncrementalId(totalPreviousCases);
      doc.testCases.push(tcToInsert);
      await doc.save();
    } else {
      doc = await TestCase.create({
        userId,
        requirement,
        testCases: [tcToInsert],
      });
    }

    // Return the inserted testcase (last in the doc)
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
