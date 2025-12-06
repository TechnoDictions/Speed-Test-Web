export type SpeedTestConfig = {
    endpoint: {
        download: string;
        upload: string;
        ping: string;
    };
    overheadCompensationFactor: number; // e.g. 1.06 for TCP/IP overhead
};

export type SpeedTestResult = {
    ping: number; // ms
    jitter: number; // ms
    download: number; // Mbps
    upload: number; // Mbps
};

export class SpeedTestEngine {
    private config: SpeedTestConfig;
    private abortController: AbortController;
    private isRunning: boolean = false;

    constructor(config?: Partial<SpeedTestConfig>) {
        this.config = {
            endpoint: {
                download: '/api/download',
                upload: '/api/upload',
                ping: '/api/ping',
                ...config?.endpoint,
            },
            overheadCompensationFactor: 1.06,
            ...config,
        };
        this.abortController = new AbortController();
    }

    abort() {
        this.abortController.abort();
        this.isRunning = false;
        this.abortController = new AbortController(); // Reset for next time
    }

    async measurePing(count: number = 10): Promise<{ ping: number; jitter: number }> {
        const pings: number[] = [];
        for (let i = 0; i < count; i++) {
            if (this.abortController.signal.aborted) break;
            const start = performance.now();
            try {
                await fetch(`${this.config.endpoint.ping}?t=${Date.now()}`, {
                    signal: this.abortController.signal,
                    cache: 'no-store',
                });
                const end = performance.now();
                pings.push(end - start);
            } catch (e) {
                // Ignore aborted errors
            }
        }

        if (pings.length === 0) return { ping: 0, jitter: 0 };

        const minPing = Math.min(...pings);
        // Filter out outliers (e.g. > 3x minPing) if we have enough samples
        const validPings = pings.filter(p => p <= minPing * 3);

        const avgPing = validPings.reduce((a, b) => a + b, 0) / validPings.length;

        // Calculate jitter (standard deviation of pings)
        const variance = validPings.reduce((a, b) => a + Math.pow(b - avgPing, 2), 0) / validPings.length;
        const jitter = Math.sqrt(variance);

        return { ping: avgPing, jitter };
    }

    async measureDownload(
        duration: number = 10000,
        onProgress: (speed: number) => void
    ): Promise<number> {
        const start = performance.now();
        let totalBytes = 0;
        let activeConnections = 0;
        const maxConnections = 6; // Parallel connections
        const targetDuration = duration;

        // We'll use a pool of requests
        const runWorker = async () => {
            while (performance.now() - start < targetDuration && !this.abortController.signal.aborted) {
                const size = 2 * 1024 * 1024; // 2MB chunks to start
                // Ideally we'd increase size dynamically
                try {
                    const reqStart = performance.now();
                    const response = await fetch(`${this.config.endpoint.download}?size=${size}&t=${Date.now()}`, {
                        signal: this.abortController.signal,
                    });
                    if (!response.body) break;
                    const reader = response.body.getReader();

                    while (true) {
                        const { done, value } = await reader.read();
                        if (done) break;
                        totalBytes += value.byteLength;

                        // Report progress every chunk? Too frequent.
                        // Report periodically in the main loop or via a timer.
                    }
                } catch (e) {
                    break;
                }
            }
        };

        // Start workers
        const workers = [];
        for (let i = 0; i < maxConnections; i++) {
            workers.push(runWorker());
        }

        // Monitor progress
        const interval = setInterval(() => {
            const elapsed = (performance.now() - start) / 1000;
            if (elapsed > 0) {
                const bits = totalBytes * 8 * this.config.overheadCompensationFactor;
                const mbps = bits / elapsed / 1000000;
                onProgress(mbps);
            }
        }, 200);

        await Promise.all(workers);
        clearInterval(interval);

        const elapsed = (performance.now() - start) / 1000;
        const bits = totalBytes * 8 * this.config.overheadCompensationFactor;
        return bits / elapsed / 1000000;
    }

    async measureUpload(
        duration: number = 10000,
        onProgress: (speed: number) => void
    ): Promise<number> {
        const start = performance.now();
        let totalBytes = 0;
        const maxConnections = 4;

        // Generate a chunk of random data
        const chunkSize = 256 * 1024; // 256KB
        const chunk = new Uint8Array(chunkSize);
        for (let i = 0; i < chunkSize; i++) chunk[i] = Math.random() * 255;
        const blob = new Blob([chunk]);

        const runWorker = async () => {
            while (performance.now() - start < duration && !this.abortController.signal.aborted) {
                try {
                    await fetch(this.config.endpoint.upload, {
                        method: 'POST',
                        body: blob,
                        signal: this.abortController.signal,
                        headers: { 'Content-Type': 'application/octet-stream' }
                    });
                    totalBytes += chunkSize;
                } catch (e) {
                    break;
                }
            }
        };

        const workers = [];
        for (let i = 0; i < maxConnections; i++) {
            workers.push(runWorker());
        }

        const interval = setInterval(() => {
            const elapsed = (performance.now() - start) / 1000;
            if (elapsed > 0) {
                const bits = totalBytes * 8 * this.config.overheadCompensationFactor;
                const mbps = bits / elapsed / 1000000;
                onProgress(mbps);
            }
        }, 200);

        await Promise.all(workers);
        clearInterval(interval);

        const elapsed = (performance.now() - start) / 1000;
        const bits = totalBytes * 8 * this.config.overheadCompensationFactor;
        return bits / elapsed / 1000000;
    }
}
