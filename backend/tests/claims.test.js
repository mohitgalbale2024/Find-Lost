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

const FINDER = { name: "Finder Person", email: "finder@campus.edu", password: "Password123" };
const CLAIMANT = { name: "Claimant Person", email: "claimant@campus.edu", password: "Password123" };

async function authToken(user) {
  const res = await request(app).post("/api/auth/register").send(user);
  return res.body.data.token;
}

const FOUND_ITEM = {
  title: "Black Leather Wallet",
  description: "Black leather wallet found near the cafeteria with a student ID inside.",
  category: "Accessories",
  location: "Main Cafeteria",
  date: "2026-02-01T00:00:00.000Z",
};

async function createItem(token, type, body = FOUND_ITEM) {
  const res = await request(app)
    .post(`/api/items/${type}`)
    .set("Authorization", `Bearer ${token}`)
    .send(body);
  return res.body.data.item._id;
}

const VALID_CLAIM = {
  message: "This is my wallet — it has a red sticker inside the card slot.",
  proofDetails: "I can describe the ID card number.",
};

describe("POST /api/claims", () => {
  it("lets a user claim a found item", async () => {
    const finderToken = await authToken(FINDER);
    const claimantToken = await authToken(CLAIMANT);
    const itemId = await createItem(finderToken, "found");

    const res = await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${claimantToken}`)
      .send({ itemId, ...VALID_CLAIM });

    expect(res.status).toBe(201);
    expect(res.body.data.claim.status).toBe("pending");
    expect(String(res.body.data.claim.item)).toBe(String(itemId));
  });

  it("requires authentication", async () => {
    const finderToken = await authToken(FINDER);
    const itemId = await createItem(finderToken, "found");
    const res = await request(app).post("/api/claims").send({ itemId, ...VALID_CLAIM });
    expect(res.status).toBe(401);
  });

  it("rejects a claim on your own item with 400", async () => {
    const finderToken = await authToken(FINDER);
    const itemId = await createItem(finderToken, "found");
    const res = await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${finderToken}`)
      .send({ itemId, ...VALID_CLAIM });
    expect(res.status).toBe(400);
  });

  it("rejects a claim on a lost item with 400", async () => {
    const finderToken = await authToken(FINDER);
    const claimantToken = await authToken(CLAIMANT);
    const itemId = await createItem(finderToken, "lost");
    const res = await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${claimantToken}`)
      .send({ itemId, ...VALID_CLAIM });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/found items/i);
  });

  it("rejects a duplicate claim with 409", async () => {
    const finderToken = await authToken(FINDER);
    const claimantToken = await authToken(CLAIMANT);
    const itemId = await createItem(finderToken, "found");

    await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${claimantToken}`)
      .send({ itemId, ...VALID_CLAIM });

    const res = await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${claimantToken}`)
      .send({ itemId, ...VALID_CLAIM });
    expect(res.status).toBe(409);
  });

  it("rejects a too-short message with 422", async () => {
    const finderToken = await authToken(FINDER);
    const claimantToken = await authToken(CLAIMANT);
    const itemId = await createItem(finderToken, "found");
    const res = await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${claimantToken}`)
      .send({ itemId, message: "mine" });
    expect(res.status).toBe(422);
  });
});

describe("claim listings", () => {
  it("shows the claim to its author and to the item owner", async () => {
    const finderToken = await authToken(FINDER);
    const claimantToken = await authToken(CLAIMANT);
    const itemId = await createItem(finderToken, "found");

    await request(app)
      .post("/api/claims")
      .set("Authorization", `Bearer ${claimantToken}`)
      .send({ itemId, ...VALID_CLAIM });

    const mine = await request(app)
      .get("/api/claims/mine")
      .set("Authorization", `Bearer ${claimantToken}`);
    expect(mine.status).toBe(200);
    expect(mine.body.data.pagination.total).toBe(1);
    expect(mine.body.data.items[0].item.title).toBe(FOUND_ITEM.title);

    const onMyItems = await request(app)
      .get("/api/claims/on-my-items")
      .set("Authorization", `Bearer ${finderToken}`);
    expect(onMyItems.status).toBe(200);
    expect(onMyItems.body.data.pagination.total).toBe(1);
    expect(onMyItems.body.data.items[0].claimant.email).toBe(CLAIMANT.email);
  });
});
