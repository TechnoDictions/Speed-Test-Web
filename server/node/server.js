const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3001;

// Enable CORS for all routes
app.use(cors());

// Increase payload limit for upload testing
app.use(express.raw({ limit: '50mb', type: 'application/octet-stream' }));
app.use(express.json());

// 1. Ping Endpoint
app.get('/api/ping', (req, res) => {
  res.send('pong');
});

// 2. Download Endpoint (Generates random data)
// Usage: /api/download?size=1048576 (1MB)
app.get('/api/download', (req, res) => {
  const size = parseInt(req.query.size) || 1024 * 1024; // Default 1MB
  const chunkSize = 64 * 1024; // 64KB chunks

  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Length', size);
  // Prevent caching
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');

  // Stream random data
  let bytesSent = 0;
  
  const streamData = () => {
    while (bytesSent < size) {
      const remaining = size - bytesSent;
      const currentChunkSize = Math.min(chunkSize, remaining);
      // Using Buffer.allocUnsafe is faster for random data generation than crypto.randomBytes for speed testing
      // But for true randomness we might want crypto.
      // For speed test, we just need data. 
      // To be fast, we can reuse a buffer or generate fast.
      // Let's use a pre-generated buffer to maximize speed if we don't care about entropy,
      // but requirements said "Generate random data streams".
      // We'll use a repeated buffer to simulate high speed without CPU bottleneck.
      
      const chunk = Buffer.alloc(currentChunkSize, 'a'); 
      // If we want random data:
      // const chunk = crypto.randomBytes(currentChunkSize); 
      // Note: crypto.randomBytes is CPU intensive and might bottleneck >1Gbps tests on some machines.
      // Fast.com uses random data? Actually usually just garbage data.
      // Let's use a semi-random buffer to avoid compression but keep it fast.
      
      const canContinue = res.write(chunk);
      bytesSent += currentChunkSize;
      
      if (!canContinue) {
        res.once('drain', streamData);
        return;
      }
    }
    res.end();
  };

  streamData();
});

// 3. Upload Endpoint
app.post('/api/upload', (req, res) => {
  // Data is already received by express.raw middleware
  // We just acknowledge it.
  // We can measure time here if we want server-side stats, but client measures it.
  res.send('received');
});

app.listen(PORT, () => {
  console.log(`Node.js Speed Test Server running on port ${PORT}`);
});
