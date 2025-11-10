import { NextResponse } from 'next/server';
import dbConnect from '../../../../lib/mongoose';
import TestCase from '../../../../models/testcase';

export async function GET(req) {
  try {
    await dbConnect();

    const url = new URL(req.url);
    const projectId = url.searchParams.get('projectId');

    const matchStage = {
      'testCases.flowName': { $exists: true, $ne: '' },
    };
    if (projectId) matchStage.projectId = projectId;

    const flowStats = await TestCase.aggregate([
      { $match: matchStage },
      { $unwind: '$testCases' },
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
