import { readFileSync } from "node:fs";
import path from "node:path";

const stackPath = path.resolve(__dirname, "../../components/ui/stack.tsx");

describe("stack layout defaults", () => {
  it("keeps horizontal stacks in a row when no explicit direction is provided", () => {
    const source = readFileSync(stackPath, "utf8");

    expect(source).toContain('flexDirection: styleProps.flexDirection ?? "row"');
    expect(source).toContain('flexDirection: styleProps.flexDirection ?? "column"');
  });
});
