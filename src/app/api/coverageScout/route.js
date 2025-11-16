import { NextResponse } from 'next/server';
import dbConnect from '../../../lib/mongoose';
import ScoutSuggestion from '../../../models/ScoutSuggestion';
import TestCase from '../../../models/testcase';
import OpenAI from 'openai';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { v4 as uuidv4 } from 'uuid';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// ---------------- Helper functions ----------------
function createISTQBMockCase(
  title,
  objective,
  preconditions,
  steps,
  expected,
  flowName
) {
  return {
    testCaseId: uuidv4(),
    title,
    objective,
    preconditions,
    steps,
    expected,
    script: '',
    flowName,
  };
}

function extractFlowName(requirement) {
  if (!requirement) return 'General Flow';

  // If requirement already includes the word "Flow", use it directly (UI already formats)
  if (requirement.toLowerCase().includes('flow')) {
    return requirement.trim();
  }

  const words = requirement
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return 'General Flow';

  if (words.length === 1)
    return `${words[0][0].toUpperCase()}${words[0].slice(1)} Flow`;

  return `${words[0][0].toUpperCase()}${words[0].slice(
    1
  )} ${words[1][0].toUpperCase()}${words[1].slice(1)} Flow`;
}

async function callOpenAIWithRetry(prompt, retries = 3, delay = 2000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
      });
    } catch (err) {
      if (err.status === 429 && i < retries - 1) {
        await new Promise((res) => setTimeout(res, delay));
        delay *= 2;
      } else {
        throw err;
      }
    }
  }
}

// ---------------- POST handler ----------------
export async function POST(req) {
  await dbConnect();

  try {
    const cookieStore = cookies();
    const token = cookieStore.get('token')?.value;
    if (!token)
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid token' },
        { status: 401 }
      );
    }

    const userId = decoded.userId;
    const { requirement, projectId } = await req.json();
    if (!requirement)
      return NextResponse.json(
        { success: false, error: 'Missing requirement' },
        { status: 400 }
      );

    const flowName = requirement.trim();

    // ---------------- Gather existing test cases ----------------
    const existingDocs = await TestCase.find(
      projectId ? { projectId } : { userId, projectId: null }
    );

    const existingTestCasesSet = new Set();
    for (const doc of existingDocs) {
      for (const tc of doc.testCases) {
        existingTestCasesSet.add(`${tc.title}|||${tc.expected}`);
      }
    }

    let candidateTestCases = [];

    // ---------------- Mock fallback ----------------
    if (process.env.USE_OPENAI === 'false') {
      candidateTestCases = [
        createISTQBMockCase(
          'Successful Login',
          'Verify login with valid credentials',
          ['Active account'],
          ['Go to login', 'Enter credentials', 'Click login'],
          'Dashboard shown',
          flowName
        ),
        createISTQBMockCase(
          'Invalid Login',
          'Verify login blocks invalid credentials',
          ['User exists'],
          ['Go to login', 'Enter wrong password', 'Click login'],
          'Error shown',
          flowName
        ),
      ];
    } else {
      // ---------------- GPT prompt with RAG context ----------------
      let contextText = '';
      for (const doc of existingDocs) {
        contextText += doc.testCases
          .map(
            (tc) =>
              `- ${tc.title}: ${tc.steps.join(', ')}. Expected: ${tc.expected}`
          )
          .join('\n');
      }
      if (!contextText) contextText = 'No previous test cases.';

      const prompt = `
You are an ISTQB-certified QA engineer.
Generate 3-5 test cases for the requirement:

"${requirement}"

Consider the following existing test cases for context (do not duplicate):
${contextText}

Return the test cases in professional ISTQB format including:
**Title, Objective, Preconditions, Test Steps, Expected Result**
Use bold for section titles.
      `;

      const response = await callOpenAIWithRetry(prompt);
      const content = response.choices[0]?.message?.content || '';

      // ---------------- Parse GPT output ----------------
      const rawCases = content.split(/\n\s*---\s*\n/).filter(Boolean);
      candidateTestCases = rawCases
        .map((block) => {
          const title = block.match(/\*\*Title:\*\*\s*(.*)/)?.[1]?.trim();
          const objective =
            block.match(/\*\*Objective:\*\*\s*(.*)/)?.[1]?.trim() || '';
          const preconditions = (
            block.match(
              /\*\*Preconditions:\*\*\s*([\s\S]*?)\*\*Test Steps:\*\*/
            )?.[1] || ''
          )
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean);
          const steps = (
            block.match(
              /\*\*Test Steps:\*\*\s*([\s\S]*?)\*\*Expected Result:\*\*/
            )?.[1] || ''
          )
            .split('\n')
            .map((s) => s.replace(/^\d+\.\s*/, '').trim())
            .filter(Boolean);
          const expected = block
            .match(/\*\*Expected Result:\*\*\s*(.*)/)?.[1]
            ?.trim();

          if (!title || !expected) return null;
          return {
            testCaseId: uuidv4(),
            title,
            objective,
            preconditions,
            steps,
            expected,
            script: '',
            flowName,
          };
        })
        .filter(Boolean);
    }

    // ---------------- Filter duplicates ----------------
    const uniqueSuggestions = candidateTestCases.filter(
      (tc) => !existingTestCasesSet.has(`${tc.title}|||${tc.expected}`)
    );
    // ---------------- Save suggestions to ScoutSuggestion ----------------
    // ---------------- Save or Append Suggestions ----------------
    if (uniqueSuggestions.length > 0) {
      const existingSuggestion = await ScoutSuggestion.findOne({
        userId,
        projectId: projectId || null,
        flowName,
      });

      if (existingSuggestion) {
        // Append new suggestions
        existingSuggestion.suggestions.push(
          ...uniqueSuggestions.map((tc) => ({
            testCaseId: tc.testCaseId,
            title: tc.title,
            objective: tc.objective,
            preconditions: tc.preconditions,
            steps: tc.steps,
            expected: tc.expected,
            script: tc.script,
            flowName: tc.flowName,
          }))
        );

        await existingSuggestion.save();
      } else {
        // Create new entry
        await ScoutSuggestion.create({
          userId,
          projectId: projectId || null,
          flowName,
          suggestions: uniqueSuggestions.map((tc) => ({
            testCaseId: tc.testCaseId,
            title: tc.title,
            objective: tc.objective,
            preconditions: tc.preconditions,
            steps: tc.steps,
            expected: tc.expected,
            script: tc.script,
            flowName: tc.flowName,
          })),
        });
      }
    }

    return NextResponse.json({
      success: true,
      testCases: uniqueSuggestions,
    });
  } catch (err) {
    console.error('❌ CoverageScout RAG error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed' },
      { status: 500 }
    );
  }
}

// ---------------- GET handler: return saved suggestions ----------------
export async function GET(req) {
  await dbConnect();

  try {
    const cookieStore = cookies();
    const token = cookieStore.get('token')?.value;

    if (!token)
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId') || null;
    const flowName = searchParams.get('flowName');

    if (!flowName) {
      return NextResponse.json(
        { success: false, error: 'Missing flowName' },
        { status: 400 }
      );
    }

    const doc = await ScoutSuggestion.findOne({
      userId,
      projectId: projectId || null,
      flowName,
    });

    return NextResponse.json({
      success: true,
      suggestions: doc?.suggestions || [],
    });
  } catch (err) {
    console.error('❌ GET CoverageScout error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed' },
      { status: 500 }
    );
  }
}

// ---------------- DELETE handler ----------------
export async function DELETE(req) {
  await dbConnect();

  try {
    const cookieStore = cookies();
    const token = cookieStore.get('token')?.value;

    if (!token)
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    const { testCaseId, projectId, flowName } = await req.json();

    if (!testCaseId || !flowName) {
      return NextResponse.json(
        { success: false, error: 'Missing testCaseId or flowName' },
        { status: 400 }
      );
    }

    const doc = await ScoutSuggestion.findOne({
      userId,
      projectId: projectId || null,
      flowName,
    });

    if (!doc) {
      return NextResponse.json(
        { success: false, error: 'Suggestion not found' },
        { status: 404 }
      );
    }

    // Remove the test case from suggestions
    doc.suggestions = doc.suggestions.filter(
      (tc) => tc.testCaseId !== testCaseId
    );

    // If no suggestions remain → delete the entire document
    if (doc.suggestions.length === 0) {
      await ScoutSuggestion.deleteOne({ _id: doc._id });
      return NextResponse.json({
        success: true,
        deletedDocument: true,
        suggestions: [],
      });
    }

    // Otherwise → save normally
    await doc.save();

    return NextResponse.json({
      success: true,
      deletedDocument: false,
      suggestions: doc.suggestions,
    });
  } catch (err) {
    console.error('❌ DELETE CoverageScout error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed' },
      { status: 500 }
    );
  }
}
