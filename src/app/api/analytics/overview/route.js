import { NextResponse } from 'next/server';
import dbConnect from '../../../../lib/mongoose';
import TestCase from '../../../../models/testcase';

export async function GET() {
  try {
    await dbConnect();

    const cases = await TestCase.find();
    const allTestCases = cases.flatMap((c) => c.testCases || []);

    const totalCases = allTestCases.length;

    const totalFlows = new Set(
      allTestCases.map((tc) => tc.flowName).filter(Boolean)
    ).size;

    const avgSteps =
      totalCases > 0
        ? allTestCases.reduce((sum, t) => sum + (t.steps?.length || 0), 0) /
          totalCases
        : 0;

    // Count by source
    const aiGenerated = allTestCases.filter((tc) => tc.source === 'ai').length;
    const manualCases = allTestCases.filter(
      (tc) => tc.source === 'manual'
    ).length;

    return NextResponse.json({
      totalCases,
      totalFlows,
      avgSteps,
      aiGenerated,
      manualCases,
    });
  } catch (err) {
    console.error('Overview API Error:', err);
    return NextResponse.json(
      { error: 'Failed to fetch overview' },
      { status: 500 }
    );
  }
}
