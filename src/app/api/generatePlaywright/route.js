import { NextResponse } from 'next/server';
import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import OpenAI from 'openai';
import jwt from 'jsonwebtoken';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// --- 🔒 Verify JWT from cookies ---
function verifyAuthToken(req) {
  const cookieHeader = req.headers.get('cookie');
  if (!cookieHeader) return null;

  const match = cookieHeader.match(/token=([^;]+)/);
  if (!match) return null;

  try {
    return jwt.verify(match[1], process.env.JWT_SECRET);
  } catch (err) {
    console.error('Invalid or expired token:', err);
    return null;
  }
}

export async function POST(req) {
  try {
    const decoded = verifyAuthToken(req);
    if (!decoded || !decoded.userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized or missing token' },
        { status: 401 }
      );
    }

    const { testCase, projectId } = await req.json();
    if (!testCase) {
      return NextResponse.json(
        { success: false, error: 'Missing test case' },
        { status: 400 }
      );
    }

    await dbConnect();

    let script = '';

    if (process.env.USE_OPENAI === 'false') {
      // Mock fallback script
      script = `
import { test, expect } from '@playwright/test';

test('${testCase.title}', async ({ page }) => {
  ${testCase.steps
    .map((s, i) => `console.log('Step ${i + 1}: ${s}');`)
    .join('\n  ')}
  console.log('Expected: ${testCase.expected}');
});
      `;
    } else {
      // Use OpenAI to generate Playwright script
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a Playwright test script generator.',
          },
          {
            role: 'user',
            content: `Generate a Playwright E2E test for:
Title: ${testCase.title}
Steps:
${testCase.steps.join('\n')}
Expected: ${testCase.expected}
Use Playwright JavaScript syntax only. No explanation.`,
          },
        ],
      });

      script = response.choices[0].message.content;
    }

    // --- Update script in DB ---
    const query = projectId
      ? { projectId, 'testCases.testCaseId': testCase.testCaseId }
      : { userId: decoded.userId, 'testCases.testCaseId': testCase.testCaseId };

    const updated = await TestCase.findOneAndUpdate(
      query,
      { $set: { 'testCases.$.script': script } },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Test case not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, script });
  } catch (err) {
    console.error('generatePlaywright error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to generate script' },
      { status: 500 }
    );
  }
}
