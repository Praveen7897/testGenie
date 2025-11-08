import dbConnect from '@/lib/mongoose';
import Project from '../../../../models/Project';
import User from '@/models/User';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

export async function POST(req) {
  await dbConnect();
  const { projectId, memberEmail } = await req.json();
  const token = cookies().get('token')?.value;
  const decoded = verifyToken(token);

  if (!decoded)
    return new Response(JSON.stringify({ error: 'Not authorized' }), {
      status: 401,
    });

  const project = await Project.findById(projectId);
  if (!project)
    return new Response(JSON.stringify({ error: 'Project not found' }), {
      status: 404,
    });

  if (project.ownerId !== decoded.userId) {
    return new Response(
      JSON.stringify({ error: 'Only owner can remove members' }),
      { status: 403 }
    );
  }

  const user = await User.findOne({ email: memberEmail });
  if (!user)
    return new Response(JSON.stringify({ error: 'User not found' }), {
      status: 404,
    });

  project.members = project.members.filter(
    (m) => m.toString() !== user._id.toString()
  );
  await project.save();

  return new Response(JSON.stringify({ success: true }), { status: 200 });
}
