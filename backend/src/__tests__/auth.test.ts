import request from "supertest";
import { createApp } from "../app";
import { pool } from "../db";

const app = createApp();

beforeAll(async () => {
  await pool.query("DELETE FROM job_applications");
  await pool.query("DELETE FROM users");
});

afterAll(async () => {
  await pool.end();
});

describe("POST /api/auth/register", () => {
  it("registers a new user and returns a token", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "alice@example.com", password: "password123" });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe("alice@example.com");
  });

  it("rejects duplicate email registration", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "alice@example.com", password: "password123" });

    expect(res.status).toBe(409);
  });

  it("rejects invalid email format", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "not-an-email", password: "password123" });

    expect(res.status).toBe(400);
  });

  it("rejects password under 8 characters", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "bob@example.com", password: "short" });

    expect(res.status).toBe(400);
  });
});

describe("POST /api/auth/login", () => {
  it("logs in with correct credentials", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "alice@example.com", password: "password123" });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it("rejects wrong password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "alice@example.com", password: "wrongpassword" });

    expect(res.status).toBe(401);
  });

  it("rejects unknown email", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "password123" });

    expect(res.status).toBe(401);
  });
});

describe("POST /api/auth/forgot-password", () => {
  it("generates a reset token for a known email", async () => {
    const res = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "alice@example.com" });

    expect(res.status).toBe(200);
    expect(res.body.devOnlyResetToken).toBeDefined();
  });

  it("returns 200 without leaking whether an unknown email exists", async () => {
    const res = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "doesnotexist@example.com" });

    expect(res.status).toBe(200);
    expect(res.body.devOnlyResetToken).toBeUndefined();
  });

  it("rejects a missing email", async () => {
    const res = await request(app).post("/api/auth/forgot-password").send({});
    expect(res.status).toBe(400);
  });
});

describe("POST /api/auth/reset-password", () => {
  it("resets the password with a valid token and allows login with the new password", async () => {
    const forgotRes = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "alice@example.com" });
    const resetToken = forgotRes.body.devOnlyResetToken;

    const resetRes = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: resetToken, newPassword: "newpassword456" });
    expect(resetRes.status).toBe(200);

    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "alice@example.com", password: "newpassword456" });
    expect(loginRes.status).toBe(200);
  });

  it("rejects an invalid token", async () => {
    const res = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: "not-a-real-token", newPassword: "newpassword456" });

    expect(res.status).toBe(400);
  });

  it("rejects a short new password", async () => {
    const forgotRes = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "alice@example.com" });

    const res = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: forgotRes.body.devOnlyResetToken, newPassword: "short" });

    expect(res.status).toBe(400);
  });
});
