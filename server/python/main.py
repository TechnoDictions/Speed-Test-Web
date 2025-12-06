from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
import os
import random

app = FastAPI()

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/ping")
async def ping():
    return "pong"

@app.get("/api/download")
async def download(size: int = 1048576):
    # Generator for streaming response
    async def iterfile():
        bytes_sent = 0
        chunk_size = 64 * 1024
        # Pre-generate a chunk to avoid CPU bottleneck
        chunk = os.urandom(chunk_size)
        
        while bytes_sent < size:
            remaining = size - bytes_sent
            if remaining < chunk_size:
                yield chunk[:remaining]
                bytes_sent += remaining
            else:
                yield chunk
                bytes_sent += chunk_size
                
    return Response(content=iterfile(), media_type="application/octet-stream", headers={
        "Content-Length": str(size),
        "Cache-Control": "no-store, no-cache, must-revalidate, private"
    })

@app.post("/api/upload")
async def upload(request: Request):
    # Read the body to consume it
    async for _ in request.stream():
        pass
    return "received"

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
