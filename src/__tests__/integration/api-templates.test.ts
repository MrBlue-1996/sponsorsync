import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET, POST } from "@/app/api/templates/route";
import { GET as GetById, PATCH, DELETE } from "@/app/api/templates/[id]/route";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("@/lib/auth/config", () => ({
  authOptions: {},
}));

import { getServerSession } from "next-auth";

const mockSession = { user: { id: "user-1", email: "test@test.com", name: "Test User" } };

function mockAuth(session: typeof mockSession | null) {
  (getServerSession as ReturnType<typeof vi.fn>).mockResolvedValue(session);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockAuth(mockSession);
});

describe("GET /api/templates - auth guards", () => {
  it("returns 401 when not authenticated", async () => {
    mockAuth(null);
    const response = await GET(new Request("http://localhost:3000/api/templates"));
    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error).toBe("Unauthorized");
  });

  it("returns 401 when session has no user id", async () => {
    mockAuth({ user: {} } as any);
    const response = await GET(new Request("http://localhost:3000/api/templates"));
    expect(response.status).toBe(401);
  });
});

describe("GET /api/templates", () => {
  it("returns empty templates array", async () => {
    const response = await GET(new Request("http://localhost:3000/api/templates"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ templates: [] });
  });
});

describe("POST /api/templates - auth guards", () => {
  it("returns 401 when not authenticated", async () => {
    mockAuth(null);
    const request = new Request("http://localhost:3000/api/templates", {
      method: "POST",
      body: JSON.stringify({ name: "Test" }),
      headers: { "Content-Type": "application/json" },
    });
    const response = await POST(request);
    expect(response.status).toBe(401);
  });
});

describe("POST /api/templates", () => {
  it("creates a template and returns it with status 201", async () => {
    const templateData = {
      name: "Welcome Email",
      subject: "Welcome to {{deal}}",
      body: "<p>Hello!</p>",
      category: "onboarding",
    };
    const request = new Request("http://localhost:3000/api/templates", {
      method: "POST",
      body: JSON.stringify(templateData),
      headers: { "Content-Type": "application/json" },
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.template).toEqual(templateData);
  });
});

describe("GET /api/templates/[id] - auth guards", () => {
  it("returns 401 when not authenticated", async () => {
    mockAuth(null);
    const response = await GetById(
      new Request("http://localhost:3000/api/templates/tmpl-789"),
      { params: Promise.resolve({ id: "tmpl-789" }) }
    );
    expect(response.status).toBe(401);
  });
});

describe("GET /api/templates/[id]", () => {
  it("returns template with matching id", async () => {
    const id = "550e8400-e29b-41d4-a716-446655440789";
    const response = await GetById(
      new Request(`http://localhost:3000/api/templates/${id}`),
      { params: Promise.resolve({ id }) }
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.template).toEqual({ id });
  });
});

describe("PATCH /api/templates/[id] - auth guards", () => {
  it("returns 401 when not authenticated", async () => {
    mockAuth(null);
    const request = new Request("http://localhost:3000/api/templates/tmpl-789", {
      method: "PATCH",
      body: JSON.stringify({ name: "Updated" }),
      headers: { "Content-Type": "application/json" },
    });
    const response = await PATCH(request, { params: Promise.resolve({ id: "tmpl-789" }) });
    expect(response.status).toBe(401);
  });
});

describe("PATCH /api/templates/[id]", () => {
  it("updates template and returns merged data", async () => {
    const id = "550e8400-e29b-41d4-a716-446655440789";
    const updateData = { name: "Updated Template" };
    const request = new Request(`http://localhost:3000/api/templates/${id}`, {
      method: "PATCH",
      body: JSON.stringify(updateData),
      headers: { "Content-Type": "application/json" },
    });

    const response = await PATCH(request, { params: Promise.resolve({ id }) });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.template).toEqual({ id, name: "Updated Template" });
  });
});

describe("DELETE /api/templates/[id] - auth guards", () => {
  it("returns 401 when not authenticated", async () => {
    mockAuth(null);
    const response = await DELETE(
      new Request("http://localhost:3000/api/templates/tmpl-789", { method: "DELETE" }),
      { params: Promise.resolve({ id: "tmpl-789" }) }
    );
    expect(response.status).toBe(401);
  });
});

describe("DELETE /api/templates/[id]", () => {
  it("returns deleted true with status 200", async () => {
    const id = "550e8400-e29b-41d4-a716-446655440789";
    const response = await DELETE(
      new Request(`http://localhost:3000/api/templates/${id}`, { method: "DELETE" }),
      { params: Promise.resolve({ id }) }
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.deleted).toBe(true);
  });
});

describe("POST /api/templates edge cases", () => {
  it("handles template with all fields populated", async () => {
    const templateData = {
      name: "Full Template",
      subject: "Subject with {{variable}}",
      body: "<h1>Title</h1><p>Body with {{content}}</p>",
      category: "follow_up",
    };
    const request = new Request("http://localhost:3000/api/templates", {
      method: "POST",
      body: JSON.stringify(templateData),
      headers: { "Content-Type": "application/json" },
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.template).toEqual(templateData);
  });

  it("handles template with minimal fields", async () => {
    const templateData = { name: "Minimal" };
    const request = new Request("http://localhost:3000/api/templates", {
      method: "POST",
      body: JSON.stringify(templateData),
      headers: { "Content-Type": "application/json" },
    });

    const response = await POST(request);
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.template.name).toBe("Minimal");
  });

  it("handles template with empty body", async () => {
    const templateData = { name: "Empty Body", body: "" };
    const request = new Request("http://localhost:3000/api/templates", {
      method: "POST",
      body: JSON.stringify(templateData),
      headers: { "Content-Type": "application/json" },
    });

    const response = await POST(request);
    expect(response.status).toBe(201);
  });

  it("handles template with special characters in fields", async () => {
    const templateData = {
      name: "O'Brien's Template",
      subject: "Hello <script>alert('xss')</script>",
      body: '<p>"Quoted" & escaped</p>',
    };
    const request = new Request("http://localhost:3000/api/templates", {
      method: "POST",
      body: JSON.stringify(templateData),
      headers: { "Content-Type": "application/json" },
    });

    const response = await POST(request);
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.template.name).toBe("O'Brien's Template");
  });
});

describe("PATCH /api/templates/[id] edge cases", () => {
  it("handles partial update with single field", async () => {
    const id = "660e8400-e29b-41d4-a716-446655440001";
    const request = new Request(`http://localhost:3000/api/templates/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ subject: "New Subject" }),
      headers: { "Content-Type": "application/json" },
    });

    const response = await PATCH(request, { params: Promise.resolve({ id }) });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.template).toEqual({ id, subject: "New Subject" });
  });

  it("handles update with multiple fields", async () => {
    const id = "660e8400-e29b-41d4-a716-446655440002";
    const updateData = { name: "Updated", subject: "New Sub", body: "<p>New body</p>" };
    const request = new Request(`http://localhost:3000/api/templates/${id}`, {
      method: "PATCH",
      body: JSON.stringify(updateData),
      headers: { "Content-Type": "application/json" },
    });

    const response = await PATCH(request, { params: Promise.resolve({ id }) });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.template).toEqual({ id, ...updateData });
  });

  it("preserves id through update", async () => {
    const id = "770e8400-e29b-41d4-a716-446655441234";
    const request = new Request(`http://localhost:3000/api/templates/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name: "Test" }),
      headers: { "Content-Type": "application/json" },
    });

    const response = await PATCH(request, { params: Promise.resolve({ id }) });
    const body = await response.json();

    expect(body.template.id).toBe(id);
    expect(body.template.name).toBe("Test");
  });
});

describe("GET /api/templates/[id] edge cases", () => {
  it("handles UUID format id", async () => {
    const uuid = "550e8400-e29b-41d4-a716-446655440000";
    const response = await GetById(
      new Request(`http://localhost:3000/api/templates/${uuid}`),
      { params: Promise.resolve({ id: uuid }) }
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.template.id).toBe(uuid);
  });

  it("returns 400 for non-UUID id", async () => {
    const response = await GetById(
      new Request("http://localhost:3000/api/templates/not-a-uuid"),
      { params: Promise.resolve({ id: "not-a-uuid" }) }
    );
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Invalid id parameter");
  });
});

describe("UUID validation for /api/templates/[id]", () => {
  it("PATCH returns 400 for non-UUID id", async () => {
    const request = new Request("http://localhost:3000/api/templates/invalid", {
      method: "PATCH",
      body: JSON.stringify({ name: "Test" }),
      headers: { "Content-Type": "application/json" },
    });
    const response = await PATCH(request, { params: Promise.resolve({ id: "invalid" }) });
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Invalid id parameter");
  });

  it("DELETE returns 400 for non-UUID id", async () => {
    const response = await DELETE(
      new Request("http://localhost:3000/api/templates/invalid", { method: "DELETE" }),
      { params: Promise.resolve({ id: "invalid" }) }
    );
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Invalid id parameter");
  });
});

describe("POST /api/templates - validation", () => {
  it("rejects template with invalid category", async () => {
    const templateData = {
      name: "Bad Category",
      category: "invalid_category",
    };
    const request = new Request("http://localhost:3000/api/templates", {
      method: "POST",
      body: JSON.stringify(templateData),
      headers: { "Content-Type": "application/json" },
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Validation failed");
  });

  it("rejects template with empty name", async () => {
    const templateData = { name: "" };
    const request = new Request("http://localhost:3000/api/templates", {
      method: "POST",
      body: JSON.stringify(templateData),
      headers: { "Content-Type": "application/json" },
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Validation failed");
  });

  it("rejects template with missing name", async () => {
    const templateData = { subject: "No name" };
    const request = new Request("http://localhost:3000/api/templates", {
      method: "POST",
      body: JSON.stringify(templateData),
      headers: { "Content-Type": "application/json" },
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Validation failed");
  });

  it("accepts template with valid category onboarding", async () => {
    const templateData = { name: "Onboarding", category: "onboarding" };
    const request = new Request("http://localhost:3000/api/templates", {
      method: "POST",
      body: JSON.stringify(templateData),
      headers: { "Content-Type": "application/json" },
    });

    const response = await POST(request);
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.template.category).toBe("onboarding");
  });

  it("accepts template with valid category follow_up", async () => {
    const templateData = { name: "Follow Up", category: "follow_up" };
    const request = new Request("http://localhost:3000/api/templates", {
      method: "POST",
      body: JSON.stringify(templateData),
      headers: { "Content-Type": "application/json" },
    });

    const response = await POST(request);
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.template.category).toBe("follow_up");
  });

  it("accepts template without category", async () => {
    const templateData = { name: "No Category" };
    const request = new Request("http://localhost:3000/api/templates", {
      method: "POST",
      body: JSON.stringify(templateData),
      headers: { "Content-Type": "application/json" },
    });

    const response = await POST(request);
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.template.name).toBe("No Category");
    expect(body.template).not.toHaveProperty("category");
  });
});
