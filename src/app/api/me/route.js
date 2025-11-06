import { cookies } from 'next/headers';
import { verifyToken } from '../../../lib/auth';

export async function GET() {
  const token = cookies().get('token')?.value;
  if (!token) {
    return new Response(JSON.stringify({ authenticated: false }), {
      status: 401,
    });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return new Response(JSON.stringify({ authenticated: false }), {
      status: 401,
    });
  }

  return new Response(JSON.stringify({ authenticated: true, user: decoded }), {
    status: 200,
  });
}
