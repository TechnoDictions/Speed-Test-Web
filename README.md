# Speed Test Web App

A modern, fast, and mobile-friendly internet speed test application similar to Fast.com.

## Features

- **Download Speed**: Multi-threaded download measurement.
- **Upload Speed**: Multi-threaded upload measurement.
- **Ping & Jitter**: Latency analysis.
- **Live Updates**: Real-time speed display.
- **Multiple Backends**:
  - **Serverless**: Works out of the box with Next.js API routes.
  - **Node.js**: Dedicated high-performance server.
  - **Python**: Dedicated FastAPI server.

## Quick Start (Serverless)

1.  **Install dependencies**:
    ```bash
    npm install
    ```

2.  **Run locally**:
    ```bash
    npm run dev
    ```
    Open [http://localhost:3000](http://localhost:3000).

## Dedicated Backend (Recommended for high speeds)

For speeds > 1Gbps or more accurate results, run a dedicated backend.

### Node.js Server
1.  Navigate to `server/node`:
    ```bash
    cd server/node
    npm install
    npm start
    ```
2.  The server runs on port 3001.
3.  Update `app/lib/speedtest.ts` or the UI to point to `http://localhost:3001/api`.

### Python Server
1.  Navigate to `server/python`:
    ```bash
    cd server/python
    pip install -r requirements.txt
    python main.py
    ```
2.  The server runs on port 8000.

## Deployment

See [DEPLOY.md](DEPLOY.md) for deployment instructions.
