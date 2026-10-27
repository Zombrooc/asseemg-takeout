import type { AuditEvent } from "@/lib/takeout-api-types";
import {
  getAuditActionTimestamp,
  getAuditOperatorName,
  getAuditTicketLabel,
} from "@/lib/audit-item-presentation";

function auditEvent(overrides: Partial<AuditEvent> = {}): AuditEvent {
  return {
    request_id: "request-1",
    ticket_id: "ticket-1",
    device_id: "device-1",
    status: "CONFIRMED",
    payload_json: null,
    created_at: "2026-10-27T10:00:00.000Z",
    source_type: "json_sync",
    event_id: "event-1",
    participant_id: "participant-1",
    participant_name: "Ana",
    birth_date: null,
    age_at_checkin: null,
    ticket_source_id: null,
    ticket_name: null,
    ticket_code: null,
    operator_alias: "Marina",
    operator_device_id: "device-1",
    checked_in_at: "2026-10-27T10:05:00.000Z",
    ...overrides,
  };
}

describe("audit item presentation", () => {
  it("shows the paired operator alias and a safe fallback for older records", () => {
    expect(getAuditOperatorName(auditEvent())).toBe("Marina");
    expect(getAuditOperatorName(auditEvent({ operator_alias: "  " }))).toBe("Operador não informado");
  });

  it("uses the action timestamp and falls back to the audit creation time", () => {
    expect(getAuditActionTimestamp(auditEvent())).toBe("2026-10-27T10:05:00.000Z");
    expect(getAuditActionTimestamp(auditEvent({ checked_in_at: "" }))).toBe("2026-10-27T10:00:00.000Z");
  });

  it("uses the descriptive ticket label before the technical identifier", () => {
    expect(getAuditTicketLabel(auditEvent({ ticket_name: "Corrida 10K" }))).toBe("Corrida 10K");
    expect(getAuditTicketLabel(auditEvent({ ticket_code: "BIB-18" }))).toBe("BIB-18");
    expect(getAuditTicketLabel(auditEvent())).toBe("ticket-1");
  });
});
