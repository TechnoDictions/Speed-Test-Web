import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const size = parseInt(searchParams.get('size') || '1048576'); // Default 1MB

    // Create a readable stream that generates random data
    const stream = new ReadableStream({
        start(controller) {
            const chunkSize = 64 * 1024; // 64KB
            let bytesSent = 0;
            // Pre-allocate chunk
            const chunk = new Uint8Array(chunkSize);
            // Fill with some data (doesn't need to be crypto random for speed test)
            for (let i = 0; i < chunkSize; i++) {
                chunk[i] = i % 255;
            }

            function push() {
                if (bytesSent >= size) {
                    controller.close();
                    return;
                }
                const remaining = size - bytesSent;
                const currentChunkSize = Math.min(chunkSize, remaining);

                if (currentChunkSize < chunkSize) {
                    controller.enqueue(chunk.slice(0, currentChunkSize));
                } else {
                    controller.enqueue(chunk);
                }

                bytesSent += currentChunkSize;
                // Continue pushing
                push();
            }

            push();
        },
    });

    return new NextResponse(stream, {
        headers: {
            'Content-Type': 'application/octet-stream',
            'Content-Length': size.toString(),
            'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        },
    });
}
