import { Counter, collectDefaultMetrics, Histogram, Registry } from "@prometheus-io/client";
import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { routePath } from "hono/route";

export const metricsRegistry = new Registry();

collectDefaultMetrics({ register: metricsRegistry });

export const httpRequestsTotal = new Counter({
    name: "http_requests_total",
    help: "Total number of HTTP requests",
    labelNames: ["method", "route", "status"],
    registers: [metricsRegistry],
});

export const httpRequestDurationSeconds = new Histogram({
    name: "http_request_duration_seconds",
    help: "Duration of HTTP requests in seconds",
    labelNames: ["method", "route", "status"],
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
    registers: [metricsRegistry],
});

export const ordersExpiredTotal = new Counter({
    name: "orders_expired_total",
    help: "Total number of pending orders expired by the sweeper",
    registers: [metricsRegistry],
});

export const orderSweeperErrorsTotal = new Counter({
    name: "order_sweeper_errors_total",
    help: "Total number of failed order expiry sweeper runs",
    registers: [metricsRegistry],
});

const IGNORED_PATHS = new Set(["/health", "/metrics"]);

export const metricsMiddleware = createMiddleware(async (c, next) => {
    if (IGNORED_PATHS.has(c.req.path)) {
        return next();
    }

    const start = performance.now();
    await next();
    const durationSeconds = (performance.now() - start) / 1000;

    // Use index -1 so Hono returns the matched route pattern (e.g. "/api/orders/:id")
    // instead of "/*" when called from a top-level app.use("*") middleware.
    const matched = routePath(c, -1);
    const route = matched && matched !== "*" && matched !== "/*" ? matched : "unmatched";
    const labels = {
        method: c.req.method,
        route,
        status: String(c.res.status),
    };

    httpRequestsTotal.inc(labels);
    httpRequestDurationSeconds.observe(labels, durationSeconds);
});


