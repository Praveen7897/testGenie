import { NextResponse } from 'next/server';
import dbConnect from '../../../../lib/mongoose';
import TestCase from '../../../../models/testcase';

export async function GET() {
  try {
    await dbConnect();

    const flowStats = await TestCase.aggregate([
      { $unwind: '$testCases' },
      {
        $match: {
          'testCases.flowName': { $exists: true, $ne: '' }, // ✅ Only flows with names
        },
      },
      {
        $group: {
          _id: '$testCases.flowName',
          totalCases: { $sum: 1 },
          avgSteps: { $avg: { $size: { $ifNull: ['$testCases.steps', []] } } },
        },
      },
      { $sort: { totalCases: -1 } },
    ]);

    return NextResponse.json(flowStats);
  } catch (err) {
    console.error('Error in /analytics/flows:', err);
    return NextResponse.json(
      { error: 'Failed to fetch flow analytics' },
      { status: 500 }
    );
  }
}
