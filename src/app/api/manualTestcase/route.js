import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import Project from '../../../models/Project'; // Project model
import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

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

    // ⭐ FIX: Ensure project exists AND belongs to the user
    if (projectId) {
      const project = await Project.findById(projectId);

      if (!project) {
        return NextResponse.json(
          { success: false, error: 'Project does not exist' },
          { status: 404 }
        );
      }

      // ⭐ NEW: Check ownership — BACKWARDS COMPAT SAFE
      if (project.userId.toString() !== userId) {
        return NextResponse.json(
          {
            success: false,
            error: 'You do not have access to this project',
          },
          { status: 403 }
        );
      }
    }

    // Scope filter per project or user
    const filter = projectId ? { projectId } : { userId, projectId: null };

    // Count previous testcases
    const previousDocs = await TestCase.find(filter);
    const totalPreviousCases = previousDocs.reduce(
      (sum, doc) =>
        sum + (Array.isArray(doc.testCases) ? doc.testCases.length : 0),
      0
    );

    const isUUID = (id) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        id
      );

    // Pick ID (UUID → AI, Timestamp → Manual)
    const id = testCase.testCaseId || Date.now().toString();

    // Auto detect source
    const source = isUUID(id) ? 'ai' : 'manual';

    // Build steps cleanly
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

    // Duplicate check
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

    // Find existing document for the requirement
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
