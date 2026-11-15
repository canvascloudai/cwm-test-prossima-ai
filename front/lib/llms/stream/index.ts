import { createCustomStreamEndpoint } from "@app/lib/llms/stream/custom_endpoints";
import { UdayAnthropicClaudeFableFiveDotOneGlobalAnthropicStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_fable_five_dot_one_global_anthropic";
import { UdayAnthropicClaudeFableFiveGlobalAnthropicStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_fable_five_global_anthropic";
import { UdayAnthropicClaudeFableFiveGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_fable_five_global_litellm";
import { UdayAnthropicClaudeHaikuFiveDotFiveEuropeAgentPlatformStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_haiku_five_dot_five_eu_agent_platform";
import { UdayAnthropicClaudeHaikuFiveDotFiveGlobalAnthropicStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_haiku_five_dot_five_global_anthropic";
import { UdayAnthropicClaudeHaikuFourDotFiveEuropeAgentPlatformStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_haiku_four_dot_five_eu_agent_platform";
import { UdayAnthropicClaudeHaikuFourDotFiveGlobalAnthropicStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_haiku_four_dot_five_global_anthropic";
import { UdayAnthropicClaudeHaikuFourDotFiveGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_haiku_four_dot_five_global_litellm";
import { UdayAnthropicClaudeOpusFiveDotFiveEuropeAgentPlatformStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_opus_five_dot_five_eu_agent_platform";
import { UdayAnthropicClaudeOpusFiveDotFiveGlobalAnthropicStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_opus_five_dot_five_global_anthropic";
import { UdayAnthropicClaudeOpusFiveEuropeAgentPlatformStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_opus_five_eu_agent_platform";
import { UdayAnthropicClaudeOpusFiveGlobalAnthropicStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_opus_five_global_anthropic";
import { UdayAnthropicClaudeOpusFiveGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_opus_five_global_litellm";
import { UdayAnthropicClaudeOpusFourDotEightEuropeAgentPlatformStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_opus_four_dot_eight_eu_agent_platform";
import { UdayAnthropicClaudeOpusFourDotEightGlobalAnthropicStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_opus_four_dot_eight_global_anthropic";
import { UdayAnthropicClaudeOpusFourDotEightGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_opus_four_dot_eight_global_litellm";
import { UdayAnthropicClaudeOpusFourDotSevenEuropeAgentPlatformStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_opus_four_dot_seven_eu_agent_platform";
import { UdayAnthropicClaudeOpusFourDotSevenGlobalAnthropicStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_opus_four_dot_seven_global_anthropic";
import { UdayAnthropicClaudeOpusFourDotSevenGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_opus_four_dot_seven_global_litellm";
import { UdayAnthropicClaudeOpusFourDotSixEuropeAgentPlatformStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_opus_four_dot_six_eu_agent_platform";
import { UdayAnthropicClaudeOpusFourDotSixGlobalAnthropicStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_opus_four_dot_six_global_anthropic";
import { UdayAnthropicClaudeOpusFourDotSixGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_opus_four_dot_six_global_litellm";
import { UdayAnthropicClaudeSonnetFiveDotFiveEuropeAgentPlatformStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_sonnet_five_dot_five_eu_agent_platform";
import { UdayAnthropicClaudeSonnetFiveDotFiveGlobalAnthropicStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_sonnet_five_dot_five_global_anthropic";
import { UdayAnthropicClaudeSonnetFiveEuropeAgentPlatformStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_sonnet_five_eu_agent_platform";
import { UdayAnthropicClaudeSonnetFiveGlobalAnthropicStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_sonnet_five_global_anthropic";
import { UdayAnthropicClaudeSonnetFiveGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_sonnet_five_global_litellm";
import { UdayAnthropicClaudeSonnetFourDotFiveGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_sonnet_four_dot_five_global_litellm";
import { UdayAnthropicClaudeSonnetFourDotSixEuropeAgentPlatformStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_sonnet_four_dot_six_eu_agent_platform";
import { UdayAnthropicClaudeSonnetFourDotSixGlobalAnthropicStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_sonnet_four_dot_six_global_anthropic";
import { UdayAnthropicClaudeSonnetFourDotSixGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/anthropic_claude_sonnet_four_dot_six_global_litellm";
import { UdayBedrockDevstral2123bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_devstral_2_123b_global_litellm";
import { UdayBedrockGemma34bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_gemma_3_4b_global_litellm";
import { UdayBedrockGemma312bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_gemma_3_12b_global_litellm";
import { UdayBedrockGemma327bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_gemma_3_27b_global_litellm";
import { UdayBedrockGlm47FlashGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_glm_4_7_flash_global_litellm";
import { UdayBedrockGlm47GlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_glm_4_7_global_litellm";
import { UdayBedrockGlm5GlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_glm_5_global_litellm";
import { UdayBedrockGptOss20bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_gpt_oss_20b_global_litellm";
import { UdayBedrockGptOss120bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_gpt_oss_120b_global_litellm";
import { UdayBedrockKimiK2ThinkingGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_kimi_k2_thinking_global_litellm";
import { UdayBedrockKimiK2p5GlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_kimi_k2p5_global_litellm";
import { UdayBedrockMagistralSmall2509GlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_magistral_small_2509_global_litellm";
import { UdayBedrockMinimaxM2GlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_minimax_m2_global_litellm";
import { UdayBedrockMinimaxM2p1GlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_minimax_m2p1_global_litellm";
import { UdayBedrockMinimaxM2p5GlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_minimax_m2p5_global_litellm";
import { UdayBedrockMinistral33bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_ministral_3_3b_global_litellm";
import { UdayBedrockMinistral38bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_ministral_3_8b_global_litellm";
import { UdayBedrockMinistral314bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_ministral_3_14b_global_litellm";
import { UdayBedrockMistral7bInstructGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_mistral_7b_instruct_global_litellm";
import { UdayBedrockMistralLarge2402GlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_mistral_large_2402_global_litellm";
import { UdayBedrockMixtral8x7bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_mixtral_8x7b_global_litellm";
import { UdayBedrockNemotronNano330bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_nemotron_nano_3_30b_global_litellm";
import { UdayBedrockNemotronNano9bV2GlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_nemotron_nano_9b_v2_global_litellm";
import { UdayBedrockNemotronNano12bV2GlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_nemotron_nano_12b_v2_global_litellm";
import { UdayBedrockNemotronSuper3120bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_nemotron_super_3_120b_global_litellm";
import { UdayBedrockNova2LiteGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_nova_2_lite_global_litellm";
import { UdayBedrockNovaLiteGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_nova_lite_global_litellm";
import { UdayBedrockNovaMicroGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_nova_micro_global_litellm";
import { UdayBedrockNovaProGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_nova_pro_global_litellm";
import { UdayBedrockQwen332bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_qwen3_32b_global_litellm";
import { UdayBedrockQwen3235bA22bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_qwen3_235b_a22b_global_litellm";
import { UdayBedrockQwen3Coder30bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_qwen3_coder_30b_global_litellm";
import { UdayBedrockQwen3Coder480bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_qwen3_coder_480b_global_litellm";
import { UdayBedrockQwen3CoderNextGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_qwen3_coder_next_global_litellm";
import { UdayBedrockQwen3Next80bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_qwen3_next_80b_global_litellm";
import { UdayBedrockQwen3Vl235bGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/bedrock_qwen3_vl_235b_global_litellm";
import { UdayDeepSeekDeepSeekChatGlobalDeepseekStream } from "@app/lib/llms/stream/endpoints/deepseek_deepseek_chat_global_deepseek";
import { UdayDeepSeekDeepSeekChatGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/deepseek_deepseek_chat_global_litellm";
import { UdayDeepSeekDeepSeekV3P2GlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/deepseek_deepseek_v3p2_global_litellm";
import { UdayDeepSeekDeepSeekVFourDotOneFlashGlobalFireworksStream } from "@app/lib/llms/stream/endpoints/deepseek_deepseek_v_four_dot_one_flash_global_fireworks";
import { UdayDeepSeekDeepSeekV4ProGlobalFireworksStream } from "@app/lib/llms/stream/endpoints/deepseek_deepseek_v4_pro_global_fireworks";
import { UdayGoogleGeminiThreeDotOneFlashLiteGlobalAgentPlatformStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_1_flash_lite_global_agent_platform";
import { UdayGoogleGeminiThreeDotOneFlashLiteGlobalGoogleAiStudioStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_1_flash_lite_global_google_ai_studio";
import { UdayGoogleGeminiThreeDotOneProGlobalAgentPlatformStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_1_pro_global_agent_platform";
import { UdayGoogleGeminiThreeDotOneProGlobalGoogleAiStudioStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_1_pro_global_google_ai_studio";
import { UdayGoogleGeminiThreeDotFiveFlashGlobalAgentPlatformStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_5_flash_global_agent_platform";
import { UdayGoogleGeminiThreeDotFiveFlashGlobalGoogleAiStudioStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_5_flash_global_google_ai_studio";
import { UdayGoogleGeminiThreeDotFiveFlashLiteGlobalAgentPlatformStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_5_flash_lite_global_agent_platform";
import { UdayGoogleGeminiThreeDotFiveFlashLiteGlobalGoogleAiStudioStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_5_flash_lite_global_google_ai_studio";
import { UdayGoogleGeminiThreeDotSixFlashEuropeAgentPlatformStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_6_flash_eu_agent_platform";
import { UdayGoogleGeminiThreeDotSixFlashGlobalAgentPlatformStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_6_flash_global_agent_platform";
import { UdayGoogleGeminiThreeDotSixFlashGlobalGoogleAiStudioStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_6_flash_global_google_ai_studio";
import { UdayGoogleGeminiThreeDotSevenFlashEuropeAgentPlatformStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_7_flash_eu_agent_platform";
import { UdayGoogleGeminiThreeDotSevenFlashGlobalAgentPlatformStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_7_flash_global_agent_platform";
import { UdayGoogleGeminiThreeDotSevenFlashGlobalGoogleAiStudioStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_7_flash_global_google_ai_studio";
import { UdayGoogleGeminiThreeDotEightFlashEuropeAgentPlatformStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_8_flash_eu_agent_platform";
import { UdayGoogleGeminiThreeDotEightFlashGlobalAgentPlatformStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_8_flash_global_agent_platform";
import { UdayGoogleGeminiThreeDotEightFlashGlobalGoogleAiStudioStream } from "@app/lib/llms/stream/endpoints/google_gemini_3_8_flash_global_google_ai_studio";
import { UdayGoogleGeminiFourArgonEuropeAgentPlatformStream } from "@app/lib/llms/stream/endpoints/google_gemini_4_argon_eu_agent_platform";
import { UdayGoogleGeminiFourArgonGlobalAgentPlatformStream } from "@app/lib/llms/stream/endpoints/google_gemini_4_argon_global_agent_platform";
import { UdayGoogleGeminiFourArgonGlobalGoogleAiStudioStream } from "@app/lib/llms/stream/endpoints/google_gemini_4_argon_global_google_ai_studio";
import { UdayMistralCodestralEuropeMistralStream } from "@app/lib/llms/stream/endpoints/mistral_codestral_eu_mistral";
import { UdayMistralMistralLarge4EuropeMistralStream } from "@app/lib/llms/stream/endpoints/mistral_mistral_large_4_eu_mistral";
import { UdayMistralMistralLarge4GlobalMistralStream } from "@app/lib/llms/stream/endpoints/mistral_mistral_large_4_global_mistral";
import { UdayMistralMistralLargeEuropeMistralStream } from "@app/lib/llms/stream/endpoints/mistral_mistral_large_eu_mistral";
import { UdayMistralMistralLargeGlobalLiteLLMStream } from "@app/lib/llms/stream/endpoints/mistral_mistral_large_global_litellm";
import { UdayMistralMistralMedium35EuropeMistralStream } from "@app/lib/llms/stream/endpoints/mistral_mistral_medium_3_5_eu_mistral";
import { UdayMistralMistralSmallEuropeMistralStream } from "@app/lib/llms/stream/endpoints/mistral_mistral_small_eu_mistral";
import { UdayMoonshotAiKimiK3GlobalFireworksStream } from "@app/lib/llms/stream/endpoints/moonshot_ai_kimi_k3_global_fireworks";
import { UdayNoopNoopGlobalNoopStream } from "@app/lib/llms/stream/endpoints/noop_noop_global_noop";
import { UdayOpenAIGptFiveDotFiveEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_five_eu_openai_responses";
import { UdayOpenAIGptFiveDotFiveGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_five_global_openai_responses";
import { UdayOpenAIGptFiveDotFourEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_four_eu_openai_responses";
import { UdayOpenAIGptFiveDotFourGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_four_global_openai_responses";
import { UdayOpenAIGptFiveDotFourMiniEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_four_mini_eu_openai_responses";
import { UdayOpenAIGptFiveDotFourMiniGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_four_mini_global_openai_responses";
import { UdayOpenAIGptFiveDotFourNanoEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_four_nano_eu_openai_responses";
import { UdayOpenAIGptFiveDotFourNanoGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_four_nano_global_openai_responses";
import { UdayOpenAIGptFiveDotOneEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_one_eu_openai_responses";
import { UdayOpenAIGptFiveDotOneGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_one_global_openai_responses";
import { UdayOpenAIGptFiveDotSixLunaEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_six_luna_eu_openai_responses";
import { UdayOpenAIGptFiveDotSixLunaGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_six_luna_global_openai_responses";
import { UdayOpenAIGptFiveDotSixSolEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_six_sol_eu_openai_responses";
import { UdayOpenAIGptFiveDotSixSolGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_six_sol_global_openai_responses";
import { UdayOpenAIGptFiveDotSixTerraEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_six_terra_eu_openai_responses";
import { UdayOpenAIGptFiveDotSixTerraGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_six_terra_global_openai_responses";
import { UdayOpenAIGptFiveDotSixTerraLongContextEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_six_terra_long_context_eu_openai_responses";
import { UdayOpenAIGptFiveDotSixTerraLongContextGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_six_terra_long_context_global_openai_responses";
import { UdayOpenAIGptFiveDotTwoEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_two_eu_openai_responses";
import { UdayOpenAIGptFiveDotTwoGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_dot_two_global_openai_responses";
import { UdayOpenAIGptFiveEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_eu_openai_responses";
import { UdayOpenAIGptFiveGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_global_openai_responses";
import { UdayOpenAIGptFiveMiniEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_mini_eu_openai_responses";
import { UdayOpenAIGptFiveMiniGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_mini_global_openai_responses";
import { UdayOpenAIGptFiveNanoEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_nano_eu_openai_responses";
import { UdayOpenAIGptFiveNanoGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_five_nano_global_openai_responses";
import { UdayOpenAIGptSixAstraEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_six_astra_eu_openai_responses";
import { UdayOpenAIGptSixAstraGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_six_astra_global_openai_responses";
import { UdayOpenAIGptSixDotOneSolEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_six_dot_one_sol_eu_openai_responses";
import { UdayOpenAIGptSixDotOneSolGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_six_dot_one_sol_global_openai_responses";
import { UdayOpenAIGptSixLunaEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_six_luna_eu_openai_responses";
import { UdayOpenAIGptSixLunaGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_six_luna_global_openai_responses";
import { UdayOpenAIGptSixSolEuropeOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_six_sol_eu_openai_responses";
import { UdayOpenAIGptSixSolGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_gpt_six_sol_global_openai_responses";
import { UdayOpenAISimulatedFailureModelGlobalOpenAIResponsesStream } from "@app/lib/llms/stream/endpoints/openai_simulated_failure_model_global_openai_responses";
import { UdayThinkingMachinesInklingGlobalFireworksStream } from "@app/lib/llms/stream/endpoints/thinking_machines_inkling_global_fireworks";
import { UdayXaiGrokFourDotFiveGlobalXaiStream } from "@app/lib/llms/stream/endpoints/xai_grok_four_dot_five_global_xai";
import { UdayXaiGrokFourDotSevenGlobalXaiStream } from "@app/lib/llms/stream/endpoints/xai_grok_four_dot_seven_global_xai";
import { UdayXaiGrokFourDotSixGlobalXaiStream } from "@app/lib/llms/stream/endpoints/xai_grok_four_dot_six_global_xai";
import { UdayZAiGlmFiveDotThreeGlobalZaiStream } from "@app/lib/llms/stream/endpoints/z_ai_glm_5p3_global_z_ai";
import { UdayZAiGlmFiveDotThreeEuropeMistralStream } from "@app/lib/llms/stream/endpoints/z_ai_glm_five_dot_three_eu_mistral";
import { UdayZAiGlmFiveDotThreeFlashGlobalFireworksStream } from "@app/lib/llms/stream/endpoints/z_ai_glm_five_dot_three_flash_global_fireworks";
import { UdayZAiGlmFiveDotThreeGlobalFireworksStream } from "@app/lib/llms/stream/endpoints/z_ai_glm_five_dot_three_global_fireworks";
import { UdayZAiGlmFiveDotTwoGlobalFireworksStream } from "@app/lib/llms/stream/endpoints/z_ai_glm_five_dot_two_global_fireworks";
import type { UdayStreamEndpointConstructor } from "@app/lib/llms/stream/uday_stream_endpoint";
import { isEndpointAvailable } from "@app/lib/llms/stream/utils/is_endpoint_available";
import type {
  EndpointConfig,
  Where,
  WorkspaceConfig,
} from "@app/lib/llms/types/filter";
import type { StreamEndpointId } from "@app/lib/model_constructors/stream";
import { CUSTOM_MODELS } from "@app/types/assistant/models/custom_models.generated";

export const UDAY_STREAM_ENDPOINTS = {
  [UdayAnthropicClaudeHaikuFiveDotFiveEuropeAgentPlatformStream.id]:
    UdayAnthropicClaudeHaikuFiveDotFiveEuropeAgentPlatformStream,
  [UdayAnthropicClaudeHaikuFourDotFiveEuropeAgentPlatformStream.id]:
    UdayAnthropicClaudeHaikuFourDotFiveEuropeAgentPlatformStream,
  [UdayAnthropicClaudeOpusFiveEuropeAgentPlatformStream.id]:
    UdayAnthropicClaudeOpusFiveEuropeAgentPlatformStream,
  [UdayAnthropicClaudeOpusFiveDotFiveEuropeAgentPlatformStream.id]:
    UdayAnthropicClaudeOpusFiveDotFiveEuropeAgentPlatformStream,
  [UdayAnthropicClaudeOpusFourDotEightEuropeAgentPlatformStream.id]:
    UdayAnthropicClaudeOpusFourDotEightEuropeAgentPlatformStream,
  [UdayAnthropicClaudeOpusFourDotSevenEuropeAgentPlatformStream.id]:
    UdayAnthropicClaudeOpusFourDotSevenEuropeAgentPlatformStream,
  [UdayAnthropicClaudeOpusFourDotSixEuropeAgentPlatformStream.id]:
    UdayAnthropicClaudeOpusFourDotSixEuropeAgentPlatformStream,
  [UdayAnthropicClaudeSonnetFiveEuropeAgentPlatformStream.id]:
    UdayAnthropicClaudeSonnetFiveEuropeAgentPlatformStream,
  [UdayAnthropicClaudeSonnetFiveDotFiveEuropeAgentPlatformStream.id]:
    UdayAnthropicClaudeSonnetFiveDotFiveEuropeAgentPlatformStream,
  [UdayAnthropicClaudeSonnetFourDotSixEuropeAgentPlatformStream.id]:
    UdayAnthropicClaudeSonnetFourDotSixEuropeAgentPlatformStream,
  [UdayGoogleGeminiThreeDotFiveFlashGlobalAgentPlatformStream.id]:
    UdayGoogleGeminiThreeDotFiveFlashGlobalAgentPlatformStream,
  [UdayGoogleGeminiThreeDotSixFlashEuropeAgentPlatformStream.id]:
    UdayGoogleGeminiThreeDotSixFlashEuropeAgentPlatformStream,
  [UdayGoogleGeminiThreeDotSixFlashGlobalAgentPlatformStream.id]:
    UdayGoogleGeminiThreeDotSixFlashGlobalAgentPlatformStream,
  [UdayGoogleGeminiThreeDotSevenFlashEuropeAgentPlatformStream.id]:
    UdayGoogleGeminiThreeDotSevenFlashEuropeAgentPlatformStream,
  [UdayGoogleGeminiThreeDotSevenFlashGlobalAgentPlatformStream.id]:
    UdayGoogleGeminiThreeDotSevenFlashGlobalAgentPlatformStream,
  [UdayGoogleGeminiThreeDotEightFlashEuropeAgentPlatformStream.id]:
    UdayGoogleGeminiThreeDotEightFlashEuropeAgentPlatformStream,
  [UdayGoogleGeminiThreeDotEightFlashGlobalAgentPlatformStream.id]:
    UdayGoogleGeminiThreeDotEightFlashGlobalAgentPlatformStream,
  [UdayGoogleGeminiFourArgonEuropeAgentPlatformStream.id]:
    UdayGoogleGeminiFourArgonEuropeAgentPlatformStream,
  [UdayGoogleGeminiFourArgonGlobalAgentPlatformStream.id]:
    UdayGoogleGeminiFourArgonGlobalAgentPlatformStream,
  [UdayGoogleGeminiThreeDotOneFlashLiteGlobalAgentPlatformStream.id]:
    UdayGoogleGeminiThreeDotOneFlashLiteGlobalAgentPlatformStream,
  [UdayGoogleGeminiThreeDotFiveFlashLiteGlobalAgentPlatformStream.id]:
    UdayGoogleGeminiThreeDotFiveFlashLiteGlobalAgentPlatformStream,
  [UdayGoogleGeminiThreeDotOneProGlobalAgentPlatformStream.id]:
    UdayGoogleGeminiThreeDotOneProGlobalAgentPlatformStream,
  [UdayAnthropicClaudeFableFiveGlobalAnthropicStream.id]:
    UdayAnthropicClaudeFableFiveGlobalAnthropicStream,
  [UdayAnthropicClaudeFableFiveDotOneGlobalAnthropicStream.id]:
    UdayAnthropicClaudeFableFiveDotOneGlobalAnthropicStream,
  [UdayAnthropicClaudeHaikuFiveDotFiveGlobalAnthropicStream.id]:
    UdayAnthropicClaudeHaikuFiveDotFiveGlobalAnthropicStream,
  [UdayAnthropicClaudeHaikuFourDotFiveGlobalAnthropicStream.id]:
    UdayAnthropicClaudeHaikuFourDotFiveGlobalAnthropicStream,
  [UdayAnthropicClaudeOpusFiveGlobalAnthropicStream.id]:
    UdayAnthropicClaudeOpusFiveGlobalAnthropicStream,
  [UdayAnthropicClaudeOpusFiveDotFiveGlobalAnthropicStream.id]:
    UdayAnthropicClaudeOpusFiveDotFiveGlobalAnthropicStream,
  [UdayAnthropicClaudeOpusFourDotEightGlobalAnthropicStream.id]:
    UdayAnthropicClaudeOpusFourDotEightGlobalAnthropicStream,
  [UdayAnthropicClaudeOpusFourDotSevenGlobalAnthropicStream.id]:
    UdayAnthropicClaudeOpusFourDotSevenGlobalAnthropicStream,
  [UdayAnthropicClaudeOpusFourDotSixGlobalAnthropicStream.id]:
    UdayAnthropicClaudeOpusFourDotSixGlobalAnthropicStream,
  [UdayAnthropicClaudeSonnetFiveGlobalAnthropicStream.id]:
    UdayAnthropicClaudeSonnetFiveGlobalAnthropicStream,
  [UdayAnthropicClaudeSonnetFiveDotFiveGlobalAnthropicStream.id]:
    UdayAnthropicClaudeSonnetFiveDotFiveGlobalAnthropicStream,
  [UdayAnthropicClaudeSonnetFourDotSixGlobalAnthropicStream.id]:
    UdayAnthropicClaudeSonnetFourDotSixGlobalAnthropicStream,

  [UdayDeepSeekDeepSeekV4ProGlobalFireworksStream.id]:
    UdayDeepSeekDeepSeekV4ProGlobalFireworksStream,

  [UdayDeepSeekDeepSeekVFourDotOneFlashGlobalFireworksStream.id]:
    UdayDeepSeekDeepSeekVFourDotOneFlashGlobalFireworksStream,

  [UdayZAiGlmFiveDotThreeEuropeMistralStream.id]:
    UdayZAiGlmFiveDotThreeEuropeMistralStream,
  [UdayZAiGlmFiveDotThreeGlobalFireworksStream.id]:
    UdayZAiGlmFiveDotThreeGlobalFireworksStream,
  [UdayZAiGlmFiveDotThreeFlashGlobalFireworksStream.id]:
    UdayZAiGlmFiveDotThreeFlashGlobalFireworksStream,

  [UdayMoonshotAiKimiK3GlobalFireworksStream.id]:
    UdayMoonshotAiKimiK3GlobalFireworksStream,

  [UdayThinkingMachinesInklingGlobalFireworksStream.id]:
    UdayThinkingMachinesInklingGlobalFireworksStream,

  [UdayGoogleGeminiThreeDotOneFlashLiteGlobalGoogleAiStudioStream.id]:
    UdayGoogleGeminiThreeDotOneFlashLiteGlobalGoogleAiStudioStream,
  [UdayGoogleGeminiThreeDotFiveFlashLiteGlobalGoogleAiStudioStream.id]:
    UdayGoogleGeminiThreeDotFiveFlashLiteGlobalGoogleAiStudioStream,
  [UdayGoogleGeminiThreeDotOneProGlobalGoogleAiStudioStream.id]:
    UdayGoogleGeminiThreeDotOneProGlobalGoogleAiStudioStream,
  [UdayGoogleGeminiThreeDotFiveFlashGlobalGoogleAiStudioStream.id]:
    UdayGoogleGeminiThreeDotFiveFlashGlobalGoogleAiStudioStream,
  [UdayGoogleGeminiThreeDotSixFlashGlobalGoogleAiStudioStream.id]:
    UdayGoogleGeminiThreeDotSixFlashGlobalGoogleAiStudioStream,
  [UdayGoogleGeminiThreeDotSevenFlashGlobalGoogleAiStudioStream.id]:
    UdayGoogleGeminiThreeDotSevenFlashGlobalGoogleAiStudioStream,
  [UdayGoogleGeminiThreeDotEightFlashGlobalGoogleAiStudioStream.id]:
    UdayGoogleGeminiThreeDotEightFlashGlobalGoogleAiStudioStream,
  [UdayGoogleGeminiFourArgonGlobalGoogleAiStudioStream.id]:
    UdayGoogleGeminiFourArgonGlobalGoogleAiStudioStream,

  [UdayMistralCodestralEuropeMistralStream.id]:
    UdayMistralCodestralEuropeMistralStream,
  [UdayMistralMistralLargeEuropeMistralStream.id]:
    UdayMistralMistralLargeEuropeMistralStream,
  [UdayMistralMistralLarge4EuropeMistralStream.id]:
    UdayMistralMistralLarge4EuropeMistralStream,
  [UdayMistralMistralLarge4GlobalMistralStream.id]:
    UdayMistralMistralLarge4GlobalMistralStream,
  [UdayMistralMistralMedium35EuropeMistralStream.id]:
    UdayMistralMistralMedium35EuropeMistralStream,
  [UdayMistralMistralSmallEuropeMistralStream.id]:
    UdayMistralMistralSmallEuropeMistralStream,

  [UdayNoopNoopGlobalNoopStream.id]: UdayNoopNoopGlobalNoopStream,
  [UdayOpenAISimulatedFailureModelGlobalOpenAIResponsesStream.id]:
    UdayOpenAISimulatedFailureModelGlobalOpenAIResponsesStream,

  [UdayOpenAIGptFiveDotFiveEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotFiveEuropeOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotFourMiniEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotFourMiniEuropeOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotFourNanoEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotFourNanoEuropeOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotFourEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotFourEuropeOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotOneEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotOneEuropeOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotSixLunaEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotSixLunaEuropeOpenAIResponsesStream,
  [UdayOpenAIGptSixAstraEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptSixAstraEuropeOpenAIResponsesStream,
  [UdayOpenAIGptSixLunaEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptSixLunaEuropeOpenAIResponsesStream,
  [UdayOpenAIGptSixDotOneSolEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptSixDotOneSolEuropeOpenAIResponsesStream,
  [UdayOpenAIGptSixSolEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptSixSolEuropeOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotSixSolEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotSixSolEuropeOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotSixTerraEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotSixTerraEuropeOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotSixTerraLongContextEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotSixTerraLongContextEuropeOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotTwoEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotTwoEuropeOpenAIResponsesStream,
  [UdayOpenAIGptFiveMiniEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveMiniEuropeOpenAIResponsesStream,
  [UdayOpenAIGptFiveNanoEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveNanoEuropeOpenAIResponsesStream,
  [UdayOpenAIGptFiveEuropeOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveEuropeOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotFiveGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotFiveGlobalOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotFourMiniGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotFourMiniGlobalOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotFourNanoGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotFourNanoGlobalOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotFourGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotFourGlobalOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotOneGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotOneGlobalOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotSixLunaGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotSixLunaGlobalOpenAIResponsesStream,
  [UdayOpenAIGptSixAstraGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptSixAstraGlobalOpenAIResponsesStream,
  [UdayOpenAIGptSixLunaGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptSixLunaGlobalOpenAIResponsesStream,
  [UdayOpenAIGptSixDotOneSolGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptSixDotOneSolGlobalOpenAIResponsesStream,
  [UdayOpenAIGptSixSolGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptSixSolGlobalOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotSixSolGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotSixSolGlobalOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotSixTerraGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotSixTerraGlobalOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotSixTerraLongContextGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotSixTerraLongContextGlobalOpenAIResponsesStream,
  [UdayOpenAIGptFiveDotTwoGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveDotTwoGlobalOpenAIResponsesStream,
  [UdayOpenAIGptFiveMiniGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveMiniGlobalOpenAIResponsesStream,
  [UdayOpenAIGptFiveNanoGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveNanoGlobalOpenAIResponsesStream,
  [UdayOpenAIGptFiveGlobalOpenAIResponsesStream.id]:
    UdayOpenAIGptFiveGlobalOpenAIResponsesStream,
  [UdayXaiGrokFourDotFiveGlobalXaiStream.id]:
    UdayXaiGrokFourDotFiveGlobalXaiStream,
  [UdayXaiGrokFourDotSixGlobalXaiStream.id]:
    UdayXaiGrokFourDotSixGlobalXaiStream,
  [UdayXaiGrokFourDotSevenGlobalXaiStream.id]:
    UdayXaiGrokFourDotSevenGlobalXaiStream,
  [UdayAnthropicClaudeFableFiveGlobalLiteLLMStream.id]:
    UdayAnthropicClaudeFableFiveGlobalLiteLLMStream,
  [UdayAnthropicClaudeHaikuFourDotFiveGlobalLiteLLMStream.id]:
    UdayAnthropicClaudeHaikuFourDotFiveGlobalLiteLLMStream,
  [UdayAnthropicClaudeOpusFiveGlobalLiteLLMStream.id]:
    UdayAnthropicClaudeOpusFiveGlobalLiteLLMStream,
  [UdayAnthropicClaudeOpusFourDotEightGlobalLiteLLMStream.id]:
    UdayAnthropicClaudeOpusFourDotEightGlobalLiteLLMStream,
  [UdayAnthropicClaudeOpusFourDotSevenGlobalLiteLLMStream.id]:
    UdayAnthropicClaudeOpusFourDotSevenGlobalLiteLLMStream,
  [UdayAnthropicClaudeOpusFourDotSixGlobalLiteLLMStream.id]:
    UdayAnthropicClaudeOpusFourDotSixGlobalLiteLLMStream,
  [UdayAnthropicClaudeSonnetFiveGlobalLiteLLMStream.id]:
    UdayAnthropicClaudeSonnetFiveGlobalLiteLLMStream,
  [UdayAnthropicClaudeSonnetFourDotFiveGlobalLiteLLMStream.id]:
    UdayAnthropicClaudeSonnetFourDotFiveGlobalLiteLLMStream,
  [UdayAnthropicClaudeSonnetFourDotSixGlobalLiteLLMStream.id]:
    UdayAnthropicClaudeSonnetFourDotSixGlobalLiteLLMStream,
  [UdayBedrockDevstral2123bGlobalLiteLLMStream.id]:
    UdayBedrockDevstral2123bGlobalLiteLLMStream,
  [UdayBedrockGemma34bGlobalLiteLLMStream.id]:
    UdayBedrockGemma34bGlobalLiteLLMStream,
  [UdayBedrockGemma312bGlobalLiteLLMStream.id]:
    UdayBedrockGemma312bGlobalLiteLLMStream,
  [UdayBedrockGemma327bGlobalLiteLLMStream.id]:
    UdayBedrockGemma327bGlobalLiteLLMStream,
  [UdayBedrockGlm47FlashGlobalLiteLLMStream.id]:
    UdayBedrockGlm47FlashGlobalLiteLLMStream,
  [UdayBedrockGlm47GlobalLiteLLMStream.id]:
    UdayBedrockGlm47GlobalLiteLLMStream,
  [UdayBedrockGlm5GlobalLiteLLMStream.id]:
    UdayBedrockGlm5GlobalLiteLLMStream,
  [UdayBedrockGptOss20bGlobalLiteLLMStream.id]:
    UdayBedrockGptOss20bGlobalLiteLLMStream,
  [UdayBedrockGptOss120bGlobalLiteLLMStream.id]:
    UdayBedrockGptOss120bGlobalLiteLLMStream,
  [UdayBedrockKimiK2ThinkingGlobalLiteLLMStream.id]:
    UdayBedrockKimiK2ThinkingGlobalLiteLLMStream,
  [UdayBedrockKimiK2p5GlobalLiteLLMStream.id]:
    UdayBedrockKimiK2p5GlobalLiteLLMStream,
  [UdayBedrockMagistralSmall2509GlobalLiteLLMStream.id]:
    UdayBedrockMagistralSmall2509GlobalLiteLLMStream,
  [UdayBedrockMinimaxM2GlobalLiteLLMStream.id]:
    UdayBedrockMinimaxM2GlobalLiteLLMStream,
  [UdayBedrockMinimaxM2p1GlobalLiteLLMStream.id]:
    UdayBedrockMinimaxM2p1GlobalLiteLLMStream,
  [UdayBedrockMinimaxM2p5GlobalLiteLLMStream.id]:
    UdayBedrockMinimaxM2p5GlobalLiteLLMStream,
  [UdayBedrockMinistral33bGlobalLiteLLMStream.id]:
    UdayBedrockMinistral33bGlobalLiteLLMStream,
  [UdayBedrockMinistral38bGlobalLiteLLMStream.id]:
    UdayBedrockMinistral38bGlobalLiteLLMStream,
  [UdayBedrockMinistral314bGlobalLiteLLMStream.id]:
    UdayBedrockMinistral314bGlobalLiteLLMStream,
  [UdayBedrockMistral7bInstructGlobalLiteLLMStream.id]:
    UdayBedrockMistral7bInstructGlobalLiteLLMStream,
  [UdayBedrockMistralLarge2402GlobalLiteLLMStream.id]:
    UdayBedrockMistralLarge2402GlobalLiteLLMStream,
  [UdayBedrockMixtral8x7bGlobalLiteLLMStream.id]:
    UdayBedrockMixtral8x7bGlobalLiteLLMStream,
  [UdayBedrockNemotronNano330bGlobalLiteLLMStream.id]:
    UdayBedrockNemotronNano330bGlobalLiteLLMStream,
  [UdayBedrockNemotronNano9bV2GlobalLiteLLMStream.id]:
    UdayBedrockNemotronNano9bV2GlobalLiteLLMStream,
  [UdayBedrockNemotronNano12bV2GlobalLiteLLMStream.id]:
    UdayBedrockNemotronNano12bV2GlobalLiteLLMStream,
  [UdayBedrockNemotronSuper3120bGlobalLiteLLMStream.id]:
    UdayBedrockNemotronSuper3120bGlobalLiteLLMStream,
  [UdayBedrockNova2LiteGlobalLiteLLMStream.id]:
    UdayBedrockNova2LiteGlobalLiteLLMStream,
  [UdayBedrockNovaLiteGlobalLiteLLMStream.id]:
    UdayBedrockNovaLiteGlobalLiteLLMStream,
  [UdayBedrockNovaMicroGlobalLiteLLMStream.id]:
    UdayBedrockNovaMicroGlobalLiteLLMStream,
  [UdayBedrockNovaProGlobalLiteLLMStream.id]:
    UdayBedrockNovaProGlobalLiteLLMStream,
  [UdayBedrockQwen332bGlobalLiteLLMStream.id]:
    UdayBedrockQwen332bGlobalLiteLLMStream,
  [UdayBedrockQwen3235bA22bGlobalLiteLLMStream.id]:
    UdayBedrockQwen3235bA22bGlobalLiteLLMStream,
  [UdayBedrockQwen3Coder30bGlobalLiteLLMStream.id]:
    UdayBedrockQwen3Coder30bGlobalLiteLLMStream,
  [UdayBedrockQwen3Coder480bGlobalLiteLLMStream.id]:
    UdayBedrockQwen3Coder480bGlobalLiteLLMStream,
  [UdayBedrockQwen3CoderNextGlobalLiteLLMStream.id]:
    UdayBedrockQwen3CoderNextGlobalLiteLLMStream,
  [UdayBedrockQwen3Next80bGlobalLiteLLMStream.id]:
    UdayBedrockQwen3Next80bGlobalLiteLLMStream,
  [UdayBedrockQwen3Vl235bGlobalLiteLLMStream.id]:
    UdayBedrockQwen3Vl235bGlobalLiteLLMStream,
  [UdayDeepSeekDeepSeekChatGlobalDeepseekStream.id]:
    UdayDeepSeekDeepSeekChatGlobalDeepseekStream,
  [UdayDeepSeekDeepSeekChatGlobalLiteLLMStream.id]:
    UdayDeepSeekDeepSeekChatGlobalLiteLLMStream,
  [UdayDeepSeekDeepSeekV3P2GlobalLiteLLMStream.id]:
    UdayDeepSeekDeepSeekV3P2GlobalLiteLLMStream,
  [UdayMistralMistralLargeGlobalLiteLLMStream.id]:
    UdayMistralMistralLargeGlobalLiteLLMStream,
  [UdayZAiGlmFiveDotThreeGlobalZaiStream.id]:
    UdayZAiGlmFiveDotThreeGlobalZaiStream,
  [UdayZAiGlmFiveDotTwoGlobalFireworksStream.id]:
    UdayZAiGlmFiveDotTwoGlobalFireworksStream,
} as const satisfies Record<StreamEndpointId, UdayStreamEndpointConstructor>;

const CUSTOM_UDAY_STREAM_ENDPOINTS = CUSTOM_MODELS.map(
  createCustomStreamEndpoint
);

export function getStreamEndpoints(
  workspaceConfiguration: WorkspaceConfig,
  inputCondition: Where<EndpointConfig>
) {
  const endpoints: UdayStreamEndpointConstructor[] = [
    ...Object.values(UDAY_STREAM_ENDPOINTS),
    ...CUSTOM_UDAY_STREAM_ENDPOINTS,
  ];

  return endpoints.filter((constructor) =>
    isEndpointAvailable(constructor, workspaceConfiguration, inputCondition)
  );
}
