import request from "supertest";
import { createApp } from "../app";
import { pool } from "../db";

const app = createApp();
let token: string;

beforeAll(async () => {
  await pool.query("DELETE FROM job_applications");
  await pool.query("DELETE FROM users");

  const res = await request(app)
    .post("/api/auth/register")
    .send({ email: "carol@example.com", password: "password123" });
  token = res.body.token;
});

afterAll(async () => {
  await pool.end();
});

describe("Protected routes without a token", () => {
  it("rejects GET /api/applications with 401", async () => {
    const res = await request(app).get("/api/applications");
    expect(res.status).toBe(401);
  });

  it("rejects POST /api/applications with 401", async () => {
    const res = await request(app)
      .post("/api/applications")
      .send({ company: "X", role: "Y", appliedDate: "2026-01-01" });
    expect(res.status).toBe(401);
  });
});

describe("POST /api/applications", () => {
  it("creates an application", async () => {
    const res = await request(app)
      .post("/api/applications")
      .set("Authorization", `Bearer ${token}`)
      .send({ company: "Outbox", role: "SDE Intern", appliedDate: "2026-08-14", notes: "via referral" });

    expect(res.status).toBe(201);
    expect(res.body.company).toBe("Outbox");
    expect(res.body.status).toBe("APPLIED");
  });

  it("rejects missing required fields", async () => {
    const res = await request(app)
      .post("/api/applications")
      .set("Authorization", `Bearer ${token}`)
      .send({ company: "Outbox" });

    expect(res.status).toBe(400);
  });

  it("rejects invalid status value", async () => {
    const res = await request(app)
      .post("/api/applications")
      .set("Authorization", `Bearer ${token}`)
      .send({ company: "X", role: "Y", appliedDate: "2026-01-01", status: "NOT_A_STATUS" });

    expect(res.status).toBe(400);
  });
});

describe("GET /api/applications", () => {
  it("lists applications for the logged-in user", async () => {
    const res = await request(app)
      .get("/api/applications")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it("filters by status", async () => {
    const res = await request(app)
      .get("/api/applications?status=APPLIED")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.every((a: any) => a.status === "APPLIED")).toBe(true);
  });

  it("rejects an invalid status filter", async () => {
    const res = await request(app)
      .get("/api/applications?status=NOT_REAL")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(400);
  });
});

describe("GET/PUT/DELETE /api/applications/:id", () => {
  let appId: number;

  beforeAll(async () => {
    const res = await request(app)
      .post("/api/applications")
      .set("Authorization", `Bearer ${token}`)
      .send({ company: "TestCo", role: "Backend Intern", appliedDate: "2026-08-10" });
    appId = res.body.id;
  });

  it("gets a single application by id", async () => {
    const res = await request(app)
      .get(`/api/applications/${appId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(appId);
  });

  it("returns 404 for a non-existent id", async () => {
    const res = await request(app)
      .get("/api/applications/999999")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it("updates an application's status", async () => {
    const res = await request(app)
      .put(`/api/applications/${appId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "INTERVIEW" });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("INTERVIEW");
  });

  it("deletes an application", async () => {
    const res = await request(app)
      .delete(`/api/applications/${appId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(204);

    const getRes = await request(app)
      .get(`/api/applications/${appId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(getRes.status).toBe(404);
  });
});

describe("GET /api/applications/stats", () => {
  it("returns counts grouped by status", async () => {
    const res = await request(app)
      .get("/api/applications/stats")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("total");
    expect(res.body).toHaveProperty("byStatus");
    expect(res.body.byStatus).toHaveProperty("APPLIED");
  });
});
