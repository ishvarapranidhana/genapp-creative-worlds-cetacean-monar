import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const data = await request.json();
    console.log('Webhook received:', data);

    // TODO: Process the webhook data here.
    // For example, you could update a database, trigger another process, etc.

    return NextResponse.json({ status: 'success', message: 'Webhook received' });
  } catch (error: any) {
    console.error('Error processing webhook:', error);
    return NextResponse.json({ status: 'error', message: error.message }, { status: 500 });
  }
}
