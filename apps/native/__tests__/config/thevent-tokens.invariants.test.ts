import { semanticLightTokens, theventTokens } from "@/theme/tokens";

describe("Thevent light tokens", () => {
  it("exposes the official light brand and feedback colors", () => {
    expect(theventTokens.color.brandPrimary).toBe("#c02232");
    expect(theventTokens.color.brandAccent).toBe("#c87800");
    expect(theventTokens.color.feedbackSuccess).toBe("#3a8c5c");
    expect(theventTokens.color.feedbackInfo).toBe("#2d72b8");
  });

  it("maps the semantic UI palette to the light direction", () => {
    expect(semanticLightTokens.background).toBe("#f7f4ef");
    expect(semanticLightTokens.foreground).toBe("#13131a");
    expect(semanticLightTokens.accent).toBe(theventTokens.color.brandPrimary);
    expect(semanticLightTokens.success).toBe(theventTokens.color.feedbackSuccess);
    expect(semanticLightTokens.danger).toBe(theventTokens.color.brandPrimary);
  });
});
