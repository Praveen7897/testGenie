import dbConnect from '../../../lib/mongoose';
import TestCase from '../../../models/testcase';
import { NextResponse } from 'next/server';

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

    const result = await TestCase.updateOne(
      { 'testCases.testCaseId': testCaseId },
      { $set: { 'testCases.$': updatedTestCase } }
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
