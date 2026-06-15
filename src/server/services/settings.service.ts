import { SettingRepository } from "@/server/repositories/setting.repository";
import { SETTINGS_DEFAULTS } from "@/config/settings.defaults";
import { ValidationError, NotFoundError } from "@/lib/errors";
import { ALL_SETTINGS_SCHEMAS } from "@/types/settings";
import type { Scope } from "@/types/settings";

export class SettingsService {
  private repository = new SettingRepository();
  private cache = new Map<string, { value: string; expiresAt: number }>();
  private readonly TTL_MS = 300_000; // 5 minutes

  private cacheKey(key: string, scope?: Scope): string {
    return scope ? `${key}:${scope.type}:${scope.id ?? "null"}` : `${key}:GLOBAL:null`;
  }

  private getFromCache(key: string, scope?: Scope): string | undefined {
    const ck = this.cacheKey(key, scope);
    const entry = this.cache.get(ck);
    if (entry && entry.expiresAt > Date.now()) {
      return entry.value;
    }
    if (entry) this.cache.delete(ck);
    return undefined;
  }

  private setInCache(key: string, value: string, scope?: Scope): void {
    const ck = this.cacheKey(key, scope);
    this.cache.set(ck, { value, expiresAt: Date.now() + this.TTL_MS });
  }

  private invalidateCache(key: string, scope?: Scope): void {
    const ck = this.cacheKey(key, scope);
    this.cache.delete(ck);
  }

  private getDefault(key: string): string | undefined {
    const def = SETTINGS_DEFAULTS.find((d) => d.key === key);
    return def?.value;
  }

  async get<T>(key: string, scope?: Scope): Promise<T> {
    const cached = this.getFromCache(key, scope);
    if (cached !== undefined) {
      return this.parseValue(cached, key) as T;
    }

    // Try scoped first
    const scoped = scope
      ? await this.repository.findByKeyAndScope(key, scope.type, scope.id)
      : null;

    if (scoped) {
      this.setInCache(key, scoped.value, scope);
      return this.parseValue(scoped.value, key) as T;
    }

    // Fallback to GLOBAL
    const global = await this.repository.findByKeyAndScope(key, "GLOBAL", null);
    if (global) {
      this.setInCache(key, global.value, scope);
      return this.parseValue(global.value, key) as T;
    }

    // Fallback to defaults
    const defaultValue = this.getDefault(key);
    if (defaultValue !== undefined) {
      this.setInCache(key, defaultValue, scope);
      return this.parseValue(defaultValue, key) as T;
    }

    throw new NotFoundError(`Setting ${key}`);
  }

  async set<T>(
    key: string,
    value: T,
    scope: Scope = { type: "GLOBAL" },
    updatedBy: string
  ): Promise<void> {
    const schema = ALL_SETTINGS_SCHEMAS[key as keyof typeof ALL_SETTINGS_SCHEMAS];
    if (!schema) {
      throw new ValidationError(`Unknown setting key: ${key}`);
    }

    const stringValue = this.serializeValue(value);
    const parsed = schema.safeParse(value);
    if (!parsed.success) {
      throw new ValidationError(`Invalid value for setting ${key}`, { issues: parsed.error.issues });
    }

    const type = this.inferType(value);

    await this.repository.upsert({
      key,
      value: stringValue,
      type,
      scope: scope.type,
      scopeId: scope.id ?? null,
      description: SETTINGS_DEFAULTS.find((d) => d.key === key)?.description,
      updatedBy,
    });

    this.invalidateCache(key, scope);
  }

  async getAllForScope(scope: Scope): Promise<Record<string, unknown>> {
    const settings = await this.repository.findAllByScope(scope.type, scope.id);
    const result: Record<string, unknown> = {};

    for (const s of settings) {
      result[s.key] = this.parseValue(s.value, s.key);
    }

    // Fill in missing defaults
    for (const def of SETTINGS_DEFAULTS) {
      if (result[def.key] === undefined) {
        result[def.key] = this.parseValue(def.value, def.key);
      }
    }

    return result;
  }

  private inferType(value: unknown): "STRING" | "NUMBER" | "BOOLEAN" | "JSON" {
    if (typeof value === "boolean") return "BOOLEAN";
    if (typeof value === "number") return "NUMBER";
    if (typeof value === "string") return "STRING";
    return "JSON";
  }

  private serializeValue(value: unknown): string {
    if (typeof value === "boolean" || typeof value === "number" || typeof value === "string") {
      return String(value);
    }
    return JSON.stringify(value);
  }

  private parseValue(value: string, key: string): unknown {
    const def = SETTINGS_DEFAULTS.find((d) => d.key === key);
    const type = def?.type ?? "STRING";

    switch (type) {
      case "BOOLEAN":
        return value === "true";
      case "NUMBER":
        return parseFloat(value);
      case "JSON":
        try {
          return JSON.parse(value);
        } catch {
          return value;
        }
      default:
        return value;
    }
  }
}
