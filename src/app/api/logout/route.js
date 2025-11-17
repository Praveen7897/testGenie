import { cookies } from 'next/headers';

export async function POST() {
  const cookieStore = cookies();

  cookieStore.set({
    name: 'token',
    value: '',
    httpOnly: true,
    path: '/',
    maxAge: 0,
  });

  return Response.json(
    { success: true, message: 'Logged out' },
    { status: 200 }
  );
}
