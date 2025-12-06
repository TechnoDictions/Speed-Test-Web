'use client';

import { useState, useEffect, useRef } from 'react';
import { SpeedTestEngine, SpeedTestResult } from './lib/speedtest';

type TestState = 'IDLE' | 'PING' | 'DOWNLOAD' | 'UPLOAD' | 'DONE';

export default function Home() {
  const [state, setState] = useState<TestState>('IDLE');
  const [speed, setSpeed] = useState<number>(0);
  const [results, setResults] = useState<Partial<SpeedTestResult>>({});
  const engineRef = useRef<SpeedTestEngine | null>(null);

  useEffect(() => {
    engineRef.current = new SpeedTestEngine();
    return () => {
      engineRef.current?.abort();
    };
  }, []);

  const startTest = async () => {
    if (!engineRef.current) return;
    setState('PING');
    setResults({});
    setSpeed(0);

    try {
      // 1. Ping
      const { ping, jitter } = await engineRef.current.measurePing();
      setResults(prev => ({ ...prev, ping, jitter }));

      // 2. Download
      setState('DOWNLOAD');
      const downloadSpeed = await engineRef.current.measureDownload(10000, (s) => {
        setSpeed(s);
      });
      setResults(prev => ({ ...prev, download: downloadSpeed }));
      setSpeed(0); // Reset for upload

      // 3. Upload
      setState('UPLOAD');
      const uploadSpeed = await engineRef.current.measureUpload(10000, (s) => {
        setSpeed(s);
      });
      setResults(prev => ({ ...prev, upload: uploadSpeed }));

      setState('DONE');
    } catch (e) {
      console.error(e);
      setState('IDLE');
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-white text-black p-4 font-sans">
      <div className="w-full max-w-3xl text-center">

        {/* Logo / Header */}
        <div className="absolute top-4 left-4 text-sm font-bold text-gray-400">
          SPEEDTEST
        </div>

        {/* Main Display */}
        <div className="mb-12">
          {state === 'IDLE' && (
            <button
              onClick={startTest}
              className="w-48 h-48 rounded-full border-4 border-black flex items-center justify-center text-2xl font-bold hover:bg-black hover:text-white transition-all"
            >
              START
            </button>
          )}

          {(state === 'DOWNLOAD' || state === 'UPLOAD') && (
            <div className="flex flex-col items-center">
              <div className="text-9xl font-bold tracking-tighter">
                {speed.toFixed(0)}
              </div>
              <div className="text-xl text-gray-500 mt-2">
                Mbps <span className="text-sm font-normal">({state})</span>
              </div>
            </div>
          )}

          {state === 'DONE' && (
            <div className="flex flex-col items-center">
              <div className="text-9xl font-bold tracking-tighter">
                {results.download?.toFixed(0)}
              </div>
              <div className="text-xl text-gray-500 mt-2">
                Mbps (Download)
              </div>
              <button
                onClick={startTest}
                className="mt-8 px-6 py-2 border border-black rounded-full hover:bg-black hover:text-white transition-colors"
              >
                Test Again
              </button>
            </div>
          )}

          {state === 'PING' && (
            <div className="text-4xl animate-pulse">
              Testing Latency...
            </div>
          )}
        </div>

        {/* Detailed Results */}
        {(state !== 'IDLE' && state !== 'PING') && (
          <div className="grid grid-cols-3 gap-8 mt-12 border-t pt-8">
            <div className="text-center">
              <div className="text-sm text-gray-400 mb-1">Ping</div>
              <div className="text-2xl font-bold">
                {results.ping ? results.ping.toFixed(0) : '-'} <span className="text-sm font-normal text-gray-400">ms</span>
              </div>
            </div>
            <div className="text-center">
              <div className="text-sm text-gray-400 mb-1">Download</div>
              <div className="text-2xl font-bold">
                {results.download ? results.download.toFixed(1) : (state === 'DOWNLOAD' ? speed.toFixed(1) : '-')} <span className="text-sm font-normal text-gray-400">Mbps</span>
              </div>
            </div>
            <div className="text-center">
              <div className="text-sm text-gray-400 mb-1">Upload</div>
              <div className="text-2xl font-bold">
                {results.upload ? results.upload.toFixed(1) : (state === 'UPLOAD' ? speed.toFixed(1) : '-')} <span className="text-sm font-normal text-gray-400">Mbps</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
