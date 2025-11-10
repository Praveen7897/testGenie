import { NextResponse } from 'next/server';
import dbConnect from '../../../../lib/mongoose';
import TestCase from '../../../../models/testcase';
import User from '../../../../models/User';
import Project from '../../../../models/Project';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

export async function GET(req) {
  try {
    await dbConnect();

    const token = req.cookies.get('token')?.value;
    if (!token)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    jwt.verify(token, process.env.JWT_SECRET);

    const url = new URL(req.url);
    const projectIdFilter = url.searchParams.get('projectId');

    const userStats = await User.aggregate([
      // 🔹 Step 1: Find projects where the user is owner or member
      {
        $lookup: {
          from: 'projects',
          let: { userId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $or: [
                    { $eq: ['$ownerId', { $toString: '$$userId' }] },
                    { $in: ['$$userId', '$members'] },
                  ],
                },
              },
            },
            { $project: { _id: 1, name: 1 } },
          ],
          as: 'userProjects',
        },
      },

      // 🔹 Step 2: Collect project IDs this user has access to
      {
        $addFields: {
          projectIds: {
            $map: {
              input: '$userProjects',
              as: 'p',
              in: { $toString: '$$p._id' },
            },
          },
        },
      },

      // 🔹 Step 3: Lookup all relevant testcases (direct + project-linked)
      {
        $lookup: {
          from: 'testcases',
          let: { userId: { $toString: '$_id' }, projectIds: '$projectIds' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $or: [
                    { $eq: ['$userId', '$$userId'] },
                    { $in: ['$projectId', '$$projectIds'] },
                  ],
                },
                ...(projectIdFilter ? { projectId: projectIdFilter } : {}),
              },
            },
            { $unwind: '$testCases' },

            // 🔹 Step 4: Join project info for names
            {
              $lookup: {
                from: 'projects',
                localField: 'projectId',
                foreignField: '_id',
                as: 'projectInfo',
              },
            },
            {
              $addFields: {
                projectName: {
                  $cond: [
                    { $eq: ['$projectId', null] },
                    'No Project',
                    { $arrayElemAt: ['$projectInfo.name', 0] },
                  ],
                },
              },
            },

            // 🔹 Step 5: Group by project
            {
              $group: {
                _id: {
                  projectId: '$projectId',
                  projectName: '$projectName',
                },
                aiCases: {
                  $sum: {
                    $cond: [{ $eq: ['$testCases.source', 'ai'] }, 1, 0],
                  },
                },
                manualCases: {
                  $sum: {
                    $cond: [{ $eq: ['$testCases.source', 'manual'] }, 1, 0],
                  },
                },
                totalCases: { $sum: 1 },
              },
            },
            { $sort: { totalCases: -1 } },
          ],
          as: 'projects',
        },
      },

      // 🔹 Step 6: Compute total per user
      {
        $addFields: {
          aiCases: { $sum: '$projects.aiCases' },
          manualCases: { $sum: '$projects.manualCases' },
          totalCases: { $sum: '$projects.totalCases' },
          type: 'user',
        },
      },
      { $project: { password: 0 } },
      { $sort: { totalCases: -1 } },
    ]);

    const formatted = userStats.map((u) => ({
      _id: u._id,
      email: u.email,
      displayEmail: u.email,
      aiCases: u.aiCases,
      manualCases: u.manualCases,
      totalCases: u.totalCases,
      type: u.type,
      projects: u.projects.map((p) => ({
        projectId: p._id.projectId,
        projectName: p._id.projectName,
        aiCases: p.aiCases,
        manualCases: p.manualCases,
        totalCases: p.totalCases,
      })),
    }));

    return NextResponse.json({ teamStats: formatted });
  } catch (err) {
    console.error('Team API Error:', err);
    return NextResponse.json(
      { error: 'Failed to fetch team data' },
      { status: 500 }
    );
  }
}
