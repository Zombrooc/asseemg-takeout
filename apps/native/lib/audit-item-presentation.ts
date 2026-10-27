import type { AuditEvent } from "@/lib/takeout-api-types";

export function getAuditOperatorName(item: AuditEvent): string {
  return item.operator_alias?.trim() || "Operador não informado";
}

export function getAuditActionTimestamp(item: AuditEvent): string {
  return item.checked_in_at || item.created_at;
}

export function getAuditTicketLabel(item: AuditEvent): string {
  return item.ticket_name?.trim() || item.ticket_code?.trim() || item.ticket_id;
}
