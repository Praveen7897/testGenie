import { NextResponse } from 'next/server';
import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import OpenAI from 'openai';
import jwt from 'jsonwebtoken';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// --- 🔒 Helper: verify JWT from cookie ---
function verifyAuthToken(req) {
  const cookieHeader = req.headers.get('cookie');
  if (!cookieHeader) return null;

  const match = cookieHeader.match(/token=([^;]+)/);
  if (!match) return null;

  try {
    const decoded = jwt.verify(match[1], process.env.JWT_SECRET);
    return decoded; // contains userId and email
  } catch (err) {
    console.error('Invalid or expired token:', err);
    return null;
  }
}

export async function POST(req) {
  try {
    // --- Verify user authentication ---
    const decoded = verifyAuthToken(req);
    if (!decoded || !decoded.userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized or missing token' },
        { status: 401 }
      );
    }

    const { testCase } = await req.json();
    if (!testCase) {
      return NextResponse.json(
        { success: false, error: 'Missing test case' },
        { status: 400 }
      );
    }

    await dbConnect();

    let script = '';

    if (process.env.USE_OPENAI === 'false') {
      // 🧪 Mock fallback if OpenAI is off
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
      // 🧠 Use OpenAI for Playwright script generation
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

    // --- 🧩 Update only the script field in DB ---
    const updated = await TestCase.findOneAndUpdate(
      {
        userId: decoded.userId, // ✅ fixed field
        'testCases.testCaseId': testCase.testCaseId,
      },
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
    console.error('Error generating Playwright script:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to generate script' },
      { status: 500 }
    );
  }
}
