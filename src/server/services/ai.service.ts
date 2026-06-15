import OpenAI from "openai";
import { SettingsService } from "@/server/services/settings.service";
import { AuditService } from "@/server/services/audit.service";
import { ValidationError } from "@/lib/errors";

export class AiService {
  private settings = new SettingsService();
  private audit = new AuditService();

  async analyzeBudget(params: {
    requestId: string;
    title: string;
    description: string;
    budgetTotal: number;
    budgetCurrency: string;
    items: { name: string; quantity: number; unit: string }[];
  }) {
    if (!process.env.OPENAI_API_KEY) {
      throw new ValidationError("OpenAI API key is not configured");
    }

    const [model, promptTemplate, maxTokensStr, confidenceThreshold] = await Promise.all([
      this.settings.get<string>("ai.model"),
      this.settings.get<string>("ai.budget_prompt_template"),
      this.settings.get<number>("ai.max_tokens"),
      this.settings.get<number>("ai.confidence_threshold"),
    ]);

    const maxTokens = maxTokensStr;

    const itemsText = params.items
      .map((i) => `- ${i.name}: ${i.quantity} ${i.unit}`)
      .join("\n");

    const prompt = `${promptTemplate}

Request Title: ${params.title}
Description: ${params.description}
Budget: ${params.budgetTotal} ${params.budgetCurrency}
Items:
${itemsText}

Respond in JSON format with:
- feasibility: "FEASIBLE" | "MARGINAL" | "INFEASIBLE"
- confidence: number (0 to 1)
- riskFlags: string[]
- recommendedBudget: number | null
- rationale: string`;

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const startTime = Date.now();
    const response = await openai.chat.completions.create({
      model,
      messages: [{ role: "system", content: prompt }],
      response_format: { type: "json_object" },
      max_tokens: maxTokens,
      temperature: 0.2,
    });
    const latencyMs = Date.now() - startTime;

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new ValidationError("AI returned empty response");
    }

    const parsed = JSON.parse(content);

    const result = {
      feasibility: parsed.feasibility as "FEASIBLE" | "MARGINAL" | "INFEASIBLE",
      confidence: Number(parsed.confidence) || 0,
      riskFlags: Array.isArray(parsed.riskFlags) ? parsed.riskFlags : [],
      recommendedBudget: parsed.recommendedBudget ? Number(parsed.recommendedBudget) : null,
      rationale: String(parsed.rationale || ""),
    };

    await this.audit.logAction({
      actorType: "AI",
      action: "BUDGET_ANALYZED",
      entityType: "ProcurementRequest",
      entityId: params.requestId,
      afterState: {
        feasibility: result.feasibility,
        confidence: result.confidence,
        model,
        latencyMs,
      },
    });

    return result;
  }
}
