import { NextResponse } from 'next/server';
import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import jwt from 'jsonwebtoken';

export async function PATCH(req) {
  try {
    await dbConnect();

    const token = req.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Missing token' },
        { status: 401 }
      );
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Invalid token' },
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

    // ✅ Find the correct document
    const query = projectId
      ? { userId, projectId, 'testCases.testCaseId': testCaseId }
      : { userId, 'testCases.testCaseId': testCaseId };

    const doc = await TestCase.findOne(query);
    if (!doc)
      return NextResponse.json(
        { success: false, error: 'Test case not found' },
        { status: 404 }
      );

    // ✅ Update only editable fields
    const index = doc.testCases.findIndex((tc) => tc.testCaseId === testCaseId);
    if (index === -1)
      return NextResponse.json(
        { success: false, error: 'Test case not found' },
        { status: 404 }
      );

    doc.testCases[index] = {
      ...doc.testCases[index],
      title: updatedTestCase.title,
      steps: updatedTestCase.steps,
      expected: updatedTestCase.expected,
      flowName: updatedTestCase.flowName || '',
      updatedAt: new Date(),
    };

    // ✅ Re-sort to maintain consistent order across edits
    doc.testCases.sort((a, b) => {
      const numA = parseInt(a.testCaseId?.split('-')[1] || 0, 10);
      const numB = parseInt(b.testCaseId?.split('-')[1] || 0, 10);
      return numA - numB;
    });

    await doc.save();

    return NextResponse.json({
      success: true,
      modifiedCount: 1,
    });
  } catch (err) {
    console.error('Error updating test case:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to update test case' },
      { status: 500 }
    );
  }
}
