import { clearSessionCookie } from '../../../lib/auth';

export async function POST() {
  clearSessionCookie();
  return new Response(
    JSON.stringify({ success: true, message: 'Logged out' }),
    {
      status: 200,
    }
  );
}
