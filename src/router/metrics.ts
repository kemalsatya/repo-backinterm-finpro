import { Hono } from "hono";
import { metricsRegistry } from "../modules/metrics";

const metricsRouter = new Hono();

metricsRouter.get("/metrics", async (c) => {
    c.header("Content-Type", metricsRegistry.contentType);
    return c.body(await metricsRegistry.metrics());
});

export default metricsRouter;
