import { NextResponse } from 'next/server';
import dbConnect from '../../../../lib/mongoose';
import TestCase from '../../../../models/testcase';

export async function GET() {
  try {
    await dbConnect();

    const teamStats = await TestCase.aggregate([
      { $unwind: '$testCases' },
      {
        $group: {
          _id: '$userId',
          totalCases: { $sum: 1 },
          aiCases: {
            $sum: { $cond: [{ $eq: ['$testCases.source', 'ai'] }, 1, 0] },
          },
          manualCases: {
            $sum: { $cond: [{ $eq: ['$testCases.source', 'manual'] }, 1, 0] },
          },
          lastUpdated: { $max: '$updatedAt' },
        },
      },
      { $sort: { totalCases: -1 } },
    ]);

    return NextResponse.json(teamStats);
  } catch (err) {
    console.error('Team API Error:', err);
    return NextResponse.json(
      { error: 'Failed to fetch team data' },
      { status: 500 }
    );
  }
}
