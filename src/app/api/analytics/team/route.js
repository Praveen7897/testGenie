import { NextResponse } from 'next/server';
import dbConnect from '../../../../lib/mongoose';
import TestCase from '../../../../models/testcase';
import jwt from 'jsonwebtoken';

export async function GET(req) {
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
    } catch {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Invalid token' },
        { status: 401 }
      );
    }

    // Remove filtering by userId if you want all users' stats
    const teamStats = await TestCase.aggregate([
      { $unwind: '$testCases' },
      {
        $group: {
          _id: '$userId', // this becomes the key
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

    return NextResponse.json({ success: true, teamStats });
  } catch (err) {
    console.error('Team API Error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch team data' },
      { status: 500 }
    );
  }
}
