import { readFileSync } from "node:fs";
import path from "node:path";

const nativeRoot = path.resolve(__dirname, "../..");
const auditScreen = readFileSync(path.join(nativeRoot, "app/(drawer)/audit.tsx"), "utf8");

describe("audit screen data contract", () => {
  it("renders records returned by the audit endpoint rather than the participant snapshot", () => {
    expect(auditScreen).toContain("api.getAudit({ eventId");
    expect(auditScreen).toContain("<AuditListItem item={item} />");
    expect(auditScreen).not.toContain("HistoryParticipantItem");
    expect(auditScreen).not.toContain('"takeout-event-participants"');
    expect(auditScreen).not.toContain("loadParticipantSnapshot");
  });

  it("sends the selected audit status filter to the desktop", () => {
    expect(auditScreen).toContain('statusFilter === "ALL" ? {} : { status: statusFilter }');
    expect(auditScreen).toContain("<AuditFilters value={statusFilter} onChange={setStatusFilter} />");
  });
});
