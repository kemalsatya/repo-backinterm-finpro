import type { Context } from "hono";
import { Hono } from "hono";
import { checkConnectionDB } from "../db";

const route = new Hono();

route.get("/", async (c: Context) => {
    try {
        const dbCheck = await checkConnectionDB();
        if (dbCheck) {
            return c.json(
                {
                    ok: true,
                },
                200,
            );
        }
    } catch (error: unknown) {
        console.error("Health check failed: ", error);
    }
    return c.json(
        {
            ok: false,
            check: {
                database: false,
            },
        },
        503,
    );
});

export default route;
