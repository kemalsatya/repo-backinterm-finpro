import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { metricsMiddleware, metricsRegistry } from "../../src/modules/metrics";
import metricsRouter from "../../src/router/metrics";

const buildTestApp = () => {
    const app = new Hono();
    app.use("*", metricsMiddleware);
    app.get("/health", (c) => c.json({ ok: true }));
    app.get("/orders/:id", (c) => c.json({ id: c.req.param("id") }));
    return app;
};

describe("metrics", () => {
    test("exposes Prometheus metrics on GET /metrics", async () => {
        const res = await metricsRouter.request("/metrics");
        const body = await res.text();

        expect(res.status).toBe(200);
        expect(res.headers.get("content-type")).toContain("text/plain");
        expect(body).toContain("http_requests_total");
        expect(body).toContain("http_request_duration_seconds");
        expect(body).toContain("orders_expired_total");
        expect(body).toContain("order_sweeper_errors_total");
    });

    test("records matched route pattern instead of raw URL", async () => {
        const app = buildTestApp();

        await app.request("/orders/12345");
        await app.request("/orders/67890");

        const body = await metricsRegistry.metrics();

        expect(body).toContain('route="/orders/:id"');
        expect(body).not.toContain("/orders/12345");
        expect(body).not.toContain("/orders/67890");
    });

    test("ignores /health and labels unmatched routes", async () => {
        const app = buildTestApp();

        await app.request("/health");
        await app.request("/does-not-exist");

        const body = await metricsRegistry.metrics();

        expect(body).not.toContain('route="/health"');
        expect(body).toContain('route="unmatched"');
    });
});
