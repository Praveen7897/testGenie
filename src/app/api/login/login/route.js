import dbConnect from '../../../../lib/mongoose';
import User from '../../../../models/User';

export async function POST(req) {
  try {
    await dbConnect();
    const { email, password } = await req.json();

    const user = await User.findOne({ email, password });
    if (!user) {
      return new Response(
        JSON.stringify({ success: false, message: 'Invalid credentials' }),
        { status: 401 }
      );
    }

    return new Response(JSON.stringify({ success: true, userId: user._id }), {
      status: 200,
    });
  } catch (err) {
    console.error(err);
    return new Response(
      JSON.stringify({ success: false, message: 'Login failed' }),
      { status: 500 }
    );
  }
}
