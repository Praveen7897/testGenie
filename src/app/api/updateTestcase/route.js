import { NextResponse } from 'next/server';
import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';

export async function PATCH(req) {
  try {
    await dbConnect();

    const { testCaseId, updatedTestCase } = await req.json();
    if (!testCaseId || !updatedTestCase) {
      return NextResponse.json(
        { success: false, error: 'Missing data' },
        { status: 400 }
      );
    }

    // Update only editable fields — keep script and id intact
    const result = await TestCase.updateOne(
      { 'testCases.testCaseId': testCaseId },
      {
        $set: {
          'testCases.$.title': updatedTestCase.title,
          'testCases.$.steps': updatedTestCase.steps,
          'testCases.$.expected': updatedTestCase.expected,
          // include flowName without changing other behavior
          'testCases.$.flowName': updatedTestCase.flowName || '',
        },
      }
    );

    return NextResponse.json({
      success: true,
      modifiedCount: result.modifiedCount,
    });
  } catch (err) {
    console.error('Error updating test case:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to update test case' },
      { status: 500 }
    );
  }
}
