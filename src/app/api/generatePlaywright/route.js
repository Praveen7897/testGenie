import { NextResponse } from 'next/server';
import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req) {
  try {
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
      // Mock fallback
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

    // Update only script in the DB
    const updated = await TestCase.findOneAndUpdate(
      { 'testCases.testCaseId': testCase.testCaseId },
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
