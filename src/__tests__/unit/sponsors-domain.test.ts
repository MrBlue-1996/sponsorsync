import { describe, it, expect } from "vitest";
import {
  createSponsorSchema,
  updateSponsorSchema,
} from "@/domain/sponsors";

const UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("createSponsorSchema", () => {
  it("validates input with only required name field", () => {
    const result = createSponsorSchema.safeParse({ name: "Acme Corp" });
    expect(result.success).toBe(true);
  });

  it("validates input with all fields", () => {
    const result = createSponsorSchema.safeParse({
      name: "Acme Corp",
      company: "Acme Inc",
      email: "contact@acme.com",
      phone: "+1-555-0100",
      notes: "Premium tier sponsor",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing name", () => {
    const result = createSponsorSchema.safeParse({ company: "No Name" });
    expect(result.success).toBe(false);
  });

  it("rejects empty name", () => {
    const result = createSponsorSchema.safeParse({ name: "" });
    expect(result.success).toBe(false);
  });

  it("rejects name exceeding 255 characters", () => {
    const result = createSponsorSchema.safeParse({ name: "x".repeat(256) });
    expect(result.success).toBe(false);
  });

  it("accepts name at exactly 255 characters", () => {
    const result = createSponsorSchema.safeParse({ name: "a".repeat(255) });
    expect(result.success).toBe(true);
  });

  it("rejects invalid email format", () => {
    const result = createSponsorSchema.safeParse({
      name: "Acme",
      email: "not-an-email",
    });
    expect(result.success).toBe(false);
  });

  it("accepts valid email", () => {
    const result = createSponsorSchema.safeParse({
      name: "Acme",
      email: "valid@example.com",
    });
    expect(result.success).toBe(true);
  });

  it("allows optional fields to be omitted", () => {
    const result = createSponsorSchema.safeParse({ name: "Just Name" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ name: "Just Name" });
    }
  });

  it("rejects non-string name", () => {
    const result = createSponsorSchema.safeParse({ name: 123 });
    expect(result.success).toBe(false);
  });

  it("strips unknown fields from output", () => {
    const result = createSponsorSchema.safeParse({
      name: "Test",
      unknownField: "value",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).not.toHaveProperty("unknownField");
    }
  });

  it("accepts company with special characters", () => {
    const result = createSponsorSchema.safeParse({
      name: "Test",
      company: "O'Brien & Associates <LLC>",
    });
    expect(result.success).toBe(true);
  });

  it("accepts phone with various formats", () => {
    const phones = [
      "+1-555-0100",
      "(555) 555-0100",
      "555.555.0100",
      "+44 20 7946 0958",
    ];
    for (const phone of phones) {
      const result = createSponsorSchema.safeParse({
        name: "Test",
        phone,
      });
      expect(result.success).toBe(true);
    }
  });

  it("accepts notes with long text", () => {
    const result = createSponsorSchema.safeParse({
      name: "Test",
      notes: "A".repeat(1000),
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty object", () => {
    const result = createSponsorSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it("rejects null name", () => {
    const result = createSponsorSchema.safeParse({ name: null });
    expect(result.success).toBe(false);
  });

  it("strips undefined optional fields from output", () => {
    const result = createSponsorSchema.safeParse({ name: "Acme" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).not.toHaveProperty("email");
      expect(result.data).not.toHaveProperty("company");
      expect(result.data).not.toHaveProperty("phone");
      expect(result.data).not.toHaveProperty("notes");
    }
  });
});

describe("updateSponsorSchema", () => {
  it("validates empty partial input", () => {
    const result = updateSponsorSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("validates partial name update only", () => {
    const result = updateSponsorSchema.safeParse({ name: "Updated Corp" });
    expect(result.success).toBe(true);
  });

  it("validates partial email update only", () => {
    const result = updateSponsorSchema.safeParse({ email: "new@example.com" });
    expect(result.success).toBe(true);
  });

  it("validates partial company update only", () => {
    const result = updateSponsorSchema.safeParse({ company: "New Co" });
    expect(result.success).toBe(true);
  });

  it("validates partial phone update only", () => {
    const result = updateSponsorSchema.safeParse({ phone: "+1-555-0200" });
    expect(result.success).toBe(true);
  });

  it("validates partial notes update only", () => {
    const result = updateSponsorSchema.safeParse({ notes: "Updated notes" });
    expect(result.success).toBe(true);
  });

  it("validates all fields at once", () => {
    const result = updateSponsorSchema.safeParse({
      name: "Full Update",
      company: "New Corp",
      email: "full@example.com",
      phone: "+1-555-0300",
      notes: "Updated everything",
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty name in partial update", () => {
    const result = updateSponsorSchema.safeParse({ name: "" });
    expect(result.success).toBe(false);
  });

  it("rejects name exceeding 255 chars in partial update", () => {
    const result = updateSponsorSchema.safeParse({ name: "y".repeat(256) });
    expect(result.success).toBe(false);
  });

  it("rejects invalid email in partial update", () => {
    const result = updateSponsorSchema.safeParse({ email: "bad-email" });
    expect(result.success).toBe(false);
  });

  it("accepts name at boundary 255 chars in partial update", () => {
    const result = updateSponsorSchema.safeParse({ name: "z".repeat(255) });
    expect(result.success).toBe(true);
  });

  it("strips unknown fields in partial update", () => {
    const result = updateSponsorSchema.safeParse({
      name: "Test",
      extraField: "not kept",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Test");
      expect(result.data).not.toHaveProperty("extraField");
    }
  });

  it("does not require any field to be present", () => {
    const result = updateSponsorSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(Object.keys(result.data)).toHaveLength(0);
    }
  });
});
