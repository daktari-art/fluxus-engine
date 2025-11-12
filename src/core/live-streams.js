// Real-time stream processing
export class LiveStreamManager {
    constructor(engine) {
        this.engine = engine;
        this.activeStreams = new Map();
        this.subscriptions = new Map();
    }
    
    createLiveStream(sourceFn, interval = 1000) {
        const streamId = `live_${Date.now()}`;
        const stream = {
            id: streamId,
            sourceFn,
            interval,
            isRunning: false,
            intervalId: null
        };
        
        this.activeStreams.set(streamId, stream);
        return streamId;
    }
    
    startStream(streamId) {
        const stream = this.activeStreams.get(streamId);
        if (!stream || stream.isRunning) return;
        
        stream.isRunning = true;
        stream.intervalId = setInterval(() => {
            const value = stream.sourceFn();
            this.engine.emit('live:data', { streamId, value });
            // Process through connected pipelines
            this.processStreamValue(streamId, value);
        }, stream.interval);
    }
}
