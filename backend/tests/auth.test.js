import { jest } from "@jest/globals";
import request from "supertest";
import {
  connectDatabase,
  clearDatabase,
  disconnectDatabase,
  externalServiceMocks,
} from "./helpers/db.js";

// Register integration mocks before the app is imported.
externalServiceMocks(jest);

let app;

beforeAll(async () => {
  await connectDatabase();
  const { createApp } = await import("../src/app.js");
  app = createApp();
});

afterEach(clearDatabase);
afterAll(disconnectDatabase);

const VALID = { name: "Ada Lovelace", email: "ada@campus.edu", password: "Password123" };

const register = (body) => request(app).post("/api/auth/register").send(body);
const login = (body) => request(app).post("/api/auth/login").send(body);

describe("POST /api/auth/register", () => {
  it("creates a user and returns a JWT", async () => {
    const res = await register(VALID);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.data.token).toBe("string");
    expect(res.body.data.user.email).toBe("ada@campus.edu");
    expect(res.body.data.user.role).toBe("user");
    // The password hash must never be serialised.
    expect(res.body.data.user.password).toBeUndefined();
  });

  it("rejects a duplicate email with 409", async () => {
    await register(VALID);
    const res = await register(VALID);
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it("rejects a weak password with 422 and field details", async () => {
    const res = await register({ ...VALID, password: "short" });
    expect(res.status).toBe(422);
    expect(res.body.error.message).toBe("Validation failed");
    expect(Array.isArray(res.body.error.details)).toBe(true);
  });
});

describe("POST /api/auth/login", () => {
  beforeEach(() => register(VALID));

  it("returns a token for valid credentials", async () => {
    const res = await login({ email: VALID.email, password: VALID.password });
    expect(res.status).toBe(200);
    expect(typeof res.body.data.token).toBe("string");
    expect(res.body.data.user.lastLoginAt).toBeTruthy();
  });

  it("rejects a wrong password with 401", async () => {
    const res = await login({ email: VALID.email, password: "WrongPassword1" });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toMatch(/invalid email or password/i);
  });
});

describe("GET /api/auth/me", () => {
  it("returns the current user when authenticated", async () => {
    const { body } = await register(VALID);
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${body.data.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(VALID.email);
  });

  it("rejects a missing token with 401", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("rejects a malformed token with 401", async () => {
    const res = await request(app).get("/api/auth/me").set("Authorization", "Bearer not-a-jwt");
    expect(res.status).toBe(401);
  });
});

describe("PATCH /api/auth/password", () => {
  it("changes the password and allows login with the new one", async () => {
    const { body } = await register(VALID);
    const token = body.data.token;

    const res = await request(app)
      .patch("/api/auth/password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: VALID.password, newPassword: "BrandNew123" });
    expect(res.status).toBe(200);

    const oldLogin = await login({ email: VALID.email, password: VALID.password });
    expect(oldLogin.status).toBe(401);

    const newLogin = await login({ email: VALID.email, password: "BrandNew123" });
    expect(newLogin.status).toBe(200);
  });

  it("rejects an incorrect current password with 401", async () => {
    const { body } = await register(VALID);
    const res = await request(app)
      .patch("/api/auth/password")
      .set("Authorization", `Bearer ${body.data.token}`)
      .send({ currentPassword: "Nope12345", newPassword: "BrandNew123" });
    expect(res.status).toBe(401);
  });
});
