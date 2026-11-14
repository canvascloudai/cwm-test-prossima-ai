import { dropForceTool } from "@app/lib/llms/stream/types/configuration";
import { FIREWORKS_GLM_5P3_FLASH_MODEL_CONFIG } from "@app/types/assistant/models/fireworks";

export function WithUdayZAiGlm53FlashConfig<
  TBase extends abstract new (
    ...args: any[]
  ) => object,
>(Base: TBase) {
  abstract class UdayZAiGlm53Flash extends Base {
    static readonly displayName = "GLM-5.3 Flash";
    static readonly description =
      "Z.ai's efficient native multimodal model for coding, long-horizon agentic work, and visual understanding (256k context, served via Fireworks).";
    // Uday caps usable context at 256k; the model itself supports 1,048,576.
    static readonly contextSize = 256_000;
    // Uday caps output at 64k; the model itself supports 131,072.
    static readonly maxOutputTokens = 64_000;
    static readonly byok = false;

    static readonly configParsers = [dropForceTool];
    static readonly modelConfig = FIREWORKS_GLM_5P3_FLASH_MODEL_CONFIG;
  }

  return UdayZAiGlm53Flash;
}
