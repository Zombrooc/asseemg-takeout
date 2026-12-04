import { readFileSync } from "node:fs";
import path from "node:path";

const globalCss = readFileSync(path.resolve(__dirname, "../../global.css"), "utf8");

describe("global CSS source paths", () => {
  it("keeps HeroUI source scanning within the native project root for EAS builds", () => {
    expect(globalCss).toContain('@source "./node_modules/heroui-native/lib";');
    expect(globalCss).toContain('@source "./node_modules/heroui-native/src";');
    expect(globalCss).not.toContain("../../node_modules/heroui-native");
  });
});
