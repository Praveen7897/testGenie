import { NextResponse } from 'next/server';
import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Create user-based test case IDs
function createUserBasedId(userId, index) {
  const prefix = userId.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return `${prefix}-TC-${String(index + 1).padStart(3, '0')}`;
}

// Generate mock steps for testing
function generateMockSteps(title) {
  return [
    `Open the application`,
    `Perform the action: ${title}`,
    `Verify the expected behavior for: ${title}`,
  ];
}

export async function POST(req) {
  await dbConnect();

  try {
    const { requirement, userId } = await req.json();

    if (!requirement || !userId) {
      return NextResponse.json(
        { success: false, error: 'Missing requirement or userId' },
        { status: 400 }
      );
    }

    let testCases = [];

    if (process.env.USE_OPENAI === 'false') {
      // --- Mock test cases ---
      const titles = [
        `Verify login with valid credentials`,
        `Verify login fails with invalid credentials`,
        `Check password reset functionality`,
      ];

      testCases = titles.map((t, i) => ({
        testCaseId: createUserBasedId(userId, i),
        title: t,
        steps: generateMockSteps(t),
        expected: `Application behaves correctly for: ${t}`,
        script: '', // ensure script key exists
      }));
    } else {
      // --- Generate using OpenAI ---
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'You are a QA test case generator.' },
          {
            role: 'user',
            content: `Generate 3-5 test cases with steps and expected results for: ${requirement}`,
          },
        ],
      });

      const text = response.choices[0].message.content;

      // Split AI output into individual test case titles
      testCases = text
        .split('\n')
        .filter(Boolean)
        .map((t, i) => ({
          testCaseId: createUserBasedId(userId, i),
          title: t,
          steps: generateMockSteps(t), // you can improve by parsing AI steps
          expected: `Expected behavior for: ${t}`,
          script: '', // placeholder script
        }));
    }

    // --- Save test cases to DB ---
    const newDoc = await TestCase.create({ userId, requirement, testCases });

    return NextResponse.json({ success: true, testCases: newDoc.testCases });
  } catch (err) {
    console.error('Generate testcases error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to generate test cases' },
      { status: 500 }
    );
  }
}
