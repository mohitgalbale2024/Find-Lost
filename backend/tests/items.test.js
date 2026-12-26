import { jest } from "@jest/globals";
import request from "supertest";
import {
  connectDatabase,
  clearDatabase,
  disconnectDatabase,
  externalServiceMocks,
} from "./helpers/db.js";

externalServiceMocks(jest);

let app;

beforeAll(async () => {
  await connectDatabase();
  const { createApp } = await import("../src/app.js");
  app = createApp();
});

afterEach(clearDatabase);
afterAll(disconnectDatabase);

const USER = { name: "Grace Hopper", email: "grace@campus.edu", password: "Password123" };
const OTHER = { name: "Alan Turing", email: "alan@campus.edu", password: "Password123" };

async function authToken(user) {
  const res = await request(app).post("/api/auth/register").send(user);
  return res.body.data.token;
}

const ITEM = {
  title: "Navy Blue Backpack",
  description: "Navy blue canvas backpack with a laptop sleeve and a small tear on the strap.",
  category: "Bags",
  location: "Central Library, 2nd floor",
  building: "Library",
  color: "Navy Blue",
  brand: "Samsonite",
  date: "2026-01-15T00:00:00.000Z",
};

describe("POST /api/items/:type", () => {
  it("creates a lost item for the authenticated user", async () => {
    const token = await authToken(USER);
    const res = await request(app)
      .post("/api/items/lost")
      .set("Authorization", `Bearer ${token}`)
      .send(ITEM);

    expect(res.status).toBe(201);
    expect(res.body.data.item.type).toBe("lost");
    expect(res.body.data.item.status).toBe("open");
    expect(res.body.data.item.title).toBe(ITEM.title);
    expect(res.body.data.item.textEmbedding).toBeUndefined();
  });

  it("requires authentication", async () => {
    const res = await request(app).post("/api/items/lost").send(ITEM);
    expect(res.status).toBe(401);
  });

  it("rejects an unknown category with 422", async () => {
    const token = await authToken(USER);
    const res = await request(app)
      .post("/api/items/found")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...ITEM, category: "Spaceships" });
    expect(res.status).toBe(422);
  });
});

describe("GET /api/items/:type", () => {
  beforeEach(async () => {
    const token = await authToken(USER);
    await request(app).post("/api/items/lost").set("Authorization", `Bearer ${token}`).send(ITEM);
    await request(app)
      .post("/api/items/found")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...ITEM, title: "Found Water Bottle", category: "Other" });
  });

  it("lists only items of the requested type with pagination metadata", async () => {
    const lost = await request(app).get("/api/items/lost");
    expect(lost.status).toBe(200);
    expect(lost.body.data.items).toHaveLength(1);
    expect(lost.body.data.items[0].type).toBe("lost");
    expect(lost.body.data.pagination.total).toBe(1);

    const found = await request(app).get("/api/items/found");
    expect(found.body.data.pagination.total).toBe(1);
  });

  it("filters by category", async () => {
    const res = await request(app).get("/api/items/lost?category=Bags");
    expect(res.body.data.pagination.total).toBe(1);

    const none = await request(app).get("/api/items/lost?category=Keys");
    expect(none.body.data.pagination.total).toBe(0);
  });

  it("filters by free-text search", async () => {
    const res = await request(app).get("/api/items/lost?q=backpack");
    expect(res.body.data.pagination.total).toBe(1);
  });
});

describe("GET /api/items/:id", () => {
  it("returns a single item and hides contact info from strangers", async () => {
    const token = await authToken(USER);
    const created = await request(app)
      .post("/api/items/found")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...ITEM, contactInfo: "call-me-1234" });
    const id = created.body.data.item._id;

    const anon = await request(app).get(`/api/items/${id}`);
    expect(anon.status).toBe(200);
    expect(anon.body.data.item.contactInfo).toBeUndefined();

    const owner = await request(app)
      .get(`/api/items/${id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(owner.body.data.item.contactInfo).toBe("call-me-1234");
  });

  it("returns 404 for an unknown id", async () => {
    const res = await request(app).get("/api/items/64b8f0c2f1a2b3c4d5e6f7a8");
    expect(res.status).toBe(404);
  });
});

describe("PATCH & DELETE /api/items/:id", () => {
  it("lets the owner update an item", async () => {
    const token = await authToken(USER);
    const created = await request(app)
      .post("/api/items/lost")
      .set("Authorization", `Bearer ${token}`)
      .send(ITEM);
    const id = created.body.data.item._id;

    const res = await request(app)
      .patch(`/api/items/${id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Updated Backpack Title" });

    expect(res.status).toBe(200);
    expect(res.body.data.item.title).toBe("Updated Backpack Title");
  });

  it("forbids a non-owner from updating", async () => {
    const ownerToken = await authToken(USER);
    const otherToken = await authToken(OTHER);
    const created = await request(app)
      .post("/api/items/lost")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send(ITEM);

    const res = await request(app)
      .patch(`/api/items/${created.body.data.item._id}`)
      .set("Authorization", `Bearer ${otherToken}`)
      .send({ title: "Hijacked Title" });

    expect(res.status).toBe(403);
  });

  it("lets the owner delete an item, after which it is gone", async () => {
    const token = await authToken(USER);
    const created = await request(app)
      .post("/api/items/lost")
      .set("Authorization", `Bearer ${token}`)
      .send(ITEM);
    const id = created.body.data.item._id;

    const del = await request(app)
      .delete(`/api/items/${id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(del.status).toBe(200);

    const after = await request(app).get(`/api/items/${id}`);
    expect(after.status).toBe(404);
  });
});

describe("GET /api/items/mine", () => {
  it("returns only the caller's reports", async () => {
    const ownerToken = await authToken(USER);
    const otherToken = await authToken(OTHER);
    await request(app).post("/api/items/lost").set("Authorization", `Bearer ${ownerToken}`).send(ITEM);

    const mine = await request(app).get("/api/items/mine").set("Authorization", `Bearer ${ownerToken}`);
    expect(mine.body.data.pagination.total).toBe(1);

    const theirs = await request(app).get("/api/items/mine").set("Authorization", `Bearer ${otherToken}`);
    expect(theirs.body.data.pagination.total).toBe(0);
  });
});

describe("GET /api/meta/categories", () => {
  it("exposes the canonical category list", async () => {
    const res = await request(app).get("/api/meta/categories");
    expect(res.status).toBe(200);
    expect(res.body.data.categories).toContain("Electronics");
    expect(res.body.data.categories).toContain("Bags");
  });
});
