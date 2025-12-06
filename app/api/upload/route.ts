import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    // Consume the body
    const reader = request.body?.getReader();
    if (reader) {
        while (true) {
            const { done } = await reader.read();
            if (done) break;
        }
    }
    return new NextResponse('received', { status: 200 });
}
