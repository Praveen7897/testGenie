import dbConnect from '@/lib/mongoose';
import Project from '../../../models/Project';
import User from '@/models/User';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

export async function GET() {
  await dbConnect();
  const token = cookies().get('token')?.value;
  const decoded = verifyToken(token);

  if (!decoded)
    return new Response(JSON.stringify({ error: 'Not authorized' }), {
      status: 401,
    });

  const projects = await Project.find({
    $or: [{ ownerId: decoded.userId }, { members: decoded.userId }],
  }).populate('members', 'email');

  return new Response(JSON.stringify(projects), { status: 200 });
}

export async function POST(req) {
  await dbConnect();
  const token = cookies().get('token')?.value;
  const decoded = verifyToken(token);

  if (!decoded)
    return new Response(JSON.stringify({ error: 'Not authorized' }), {
      status: 401,
    });

  const { name, description } = await req.json();
  if (!name)
    return new Response(JSON.stringify({ error: 'Project name required' }), {
      status: 400,
    });

  const project = await Project.create({
    name,
    description,
    ownerId: decoded.userId,
    members: [decoded.userId],
  });

  return new Response(JSON.stringify(project), { status: 201 });
}
