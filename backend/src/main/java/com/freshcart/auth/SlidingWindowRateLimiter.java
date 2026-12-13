package com.freshcart.auth;

import java.time.Clock;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** In-memory sliding-window counter: at most {@code limit} events per key within {@code windowMillis}. */
public class SlidingWindowRateLimiter {

    private final int limit;
    private final long windowMillis;
    private final Clock clock;
    private final Map<String, Deque<Long>> events = new ConcurrentHashMap<>();

    public SlidingWindowRateLimiter(int limit, long windowMillis, Clock clock) {
        this.limit = limit;
        this.windowMillis = windowMillis;
        this.clock = clock;
    }

    /** True if the key has already used up its allowance in the current window. */
    public boolean isLimited(String key) {
        Deque<Long> q = events.get(key);
        if (q == null) return false;
        synchronized (q) {
            prune(q, clock.millis());
            return q.size() >= limit;
        }
    }

    /** Atomically checks and records one event: true if allowed, false if the key is over its limit. */
    public boolean tryAcquire(String key) {
        long now = clock.millis();
        Deque<Long> q = events.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            prune(q, now);
            if (q.size() >= limit) return false;
            q.addLast(now);
        }
        cleanupIfLarge(now);
        return true;
    }

    public void record(String key) {
        long now = clock.millis();
        Deque<Long> q = events.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            prune(q, now);
            q.addLast(now);
        }
        cleanupIfLarge(now);
    }

    private void cleanupIfLarge(long now) {
        if (events.size() > 10_000) {
            events.entrySet().removeIf(e -> {
                synchronized (e.getValue()) {
                    prune(e.getValue(), now);
                    return e.getValue().isEmpty();
                }
            });
        }
    }

    public void reset(String key) {
        events.remove(key);
    }

    private void prune(Deque<Long> q, long now) {
        while (!q.isEmpty() && now - q.peekFirst() >= windowMillis) {
            q.pollFirst();
        }
    }
}
