import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongoose';
import Project from '../../../../models/Project';
import jwt from 'jsonwebtoken';

export async function GET(req) {
  try {
    await dbConnect();
    const token = req.cookies.get('token')?.value;
    if (!token)
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const projects = await Project.find({
      $or: [{ ownerId: decoded.userId }, { members: decoded.userId }],
    }); // ← returns name + description + members

    return NextResponse.json({ success: true, projects });
  } catch (err) {
    console.error('Projects API Error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch projects' },
      { status: 500 }
    );
  }
}
