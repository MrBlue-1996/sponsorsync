import { describe, it, expect } from "vitest";
import { updateDeliverableSchema } from "@/domain/deliverables";

const UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("updateDeliverableSchema", () => {
  it("validates empty partial input", () => {
    const result = updateDeliverableSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("validates partial title update", () => {
    const result = updateDeliverableSchema.safeParse({ title: "Updated Title" });
    expect(result.success).toBe(true);
  });

  it("validates partial dealId update", () => {
    const result = updateDeliverableSchema.safeParse({ dealId: UUID });
    expect(result.success).toBe(true);
  });

  it("validates partial description update", () => {
    const result = updateDeliverableSchema.safeParse({ description: "New desc" });
    expect(result.success).toBe(true);
  });

  it("validates partial status update", () => {
    for (const status of ["pending", "in_progress", "submitted", "verified", "missed"]) {
      const result = updateDeliverableSchema.safeParse({ status });
      expect(result.success).toBe(true);
    }
  });

  it("validates partial dueDate update", () => {
    const result = updateDeliverableSchema.safeParse({ dueDate: "2026-12-31" });
    expect(result.success).toBe(true);
  });

  it("validates completedDate as date string", () => {
    const result = updateDeliverableSchema.safeParse({ completedDate: "2026-01-15" });
    expect(result.success).toBe(true);
  });

  it("validates completedDate as null", () => {
    const result = updateDeliverableSchema.safeParse({ completedDate: null });
    expect(result.success).toBe(true);
  });

  it("validates partial notes update", () => {
    const result = updateDeliverableSchema.safeParse({ notes: "Some notes" });
    expect(result.success).toBe(true);
  });

  it("validates all fields at once", () => {
    const result = updateDeliverableSchema.safeParse({
      dealId: UUID,
      title: "Full Update",
      description: "Updated description",
      status: "in_progress",
      dueDate: "2026-06-15",
      completedDate: null,
      notes: "Updated notes",
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty title", () => {
    const result = updateDeliverableSchema.safeParse({ title: "" });
    expect(result.success).toBe(false);
  });

  it("rejects title exceeding 255 chars", () => {
    const result = updateDeliverableSchema.safeParse({ title: "x".repeat(256) });
    expect(result.success).toBe(false);
  });

  it("accepts title at exactly 255 chars", () => {
    const result = updateDeliverableSchema.safeParse({ title: "a".repeat(255) });
    expect(result.success).toBe(true);
  });

  it("rejects invalid dealId", () => {
    const result = updateDeliverableSchema.safeParse({ dealId: "not-a-uuid" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid status enum", () => {
    const result = updateDeliverableSchema.safeParse({ status: "invalid_status" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid date format for dueDate", () => {
    const result = updateDeliverableSchema.safeParse({ dueDate: "not-a-date" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid date format for completedDate", () => {
    const result = updateDeliverableSchema.safeParse({ completedDate: "yesterday" });
    expect(result.success).toBe(false);
  });

  it("strips unknown fields", () => {
    const result = updateDeliverableSchema.safeParse({ unknownField: "value" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).not.toHaveProperty("unknownField");
    }
  });

  it("does not require any field", () => {
    const result = updateDeliverableSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(Object.keys(result.data)).toHaveLength(0);
    }
  });

  it("strips unknown fields while keeping valid ones", () => {
    const result = updateDeliverableSchema.safeParse({
      title: "Valid",
      badField: "stripped",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("Valid");
      expect(result.data).not.toHaveProperty("badField");
    }
  });

  it("accepts valid status values as individual updates", () => {
    const statuses = ["pending", "in_progress", "submitted", "verified", "missed"];
    for (const status of statuses) {
      const result = updateDeliverableSchema.safeParse({ status });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.status).toBe(status);
      }
    }
  });

  it("accepts completedDate undefined (field omitted)", () => {
    const result = updateDeliverableSchema.safeParse({ title: "Test" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.completedDate).toBeUndefined();
    }
  });

  it("can set completedDate to a date string to mark completion", () => {
    const result = updateDeliverableSchema.safeParse({
      completedDate: "2026-03-15",
      status: "verified",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.completedDate).toBe("2026-03-15");
      expect(result.data.status).toBe("verified");
    }
  });

  it("can clear completedDate by setting to null", () => {
    const result = updateDeliverableSchema.safeParse({ completedDate: null });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.completedDate).toBeNull();
    }
  });
});
