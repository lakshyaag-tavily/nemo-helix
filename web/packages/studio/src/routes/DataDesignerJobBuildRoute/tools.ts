// SPDX-FileCopyrightText: Copyright (c) 2025-2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

import type { ToolConfig } from '@nemo/sdk/generated/data-designer/schema';

/**
 * An MCP server the platform hosts for the workspace. A tool config names providers; the
 * service supplies their endpoints, so a recipe can only reach servers listed here.
 */
export interface PlatformMcpProvider {
  /** Provider name, as written into `ToolConfig.providers`. */
  readonly name: string;
  readonly label: string;
  readonly description: string;
  /** Tools the provider exposes, offered as the allowlist. */
  readonly tools: readonly string[];
}

/** Must match the Data Designer service's platform provider list. */
export const PLATFORM_MCP_PROVIDERS: readonly PlatformMcpProvider[] = [
  {
    name: 'tavily',
    label: 'Tavily',
    description: 'Web search and page extraction',
    tools: ['tavily_search', 'tavily_extract'],
  },
];

export const findPlatformMcpProvider = (name: string): PlatformMcpProvider | undefined =>
  PLATFORM_MCP_PROVIDERS.find((provider) => provider.name === name);

/** Data Designer's default, used when a config leaves `max_tool_call_turns` unset. */
export const DEFAULT_MAX_TOOL_CALL_TURNS = '5';
export const DEFAULT_TOOL_TIMEOUT_SEC = '60';

/** Not yet the SDK tool config — that's produced by {@link buildToolConfigs}. */
export interface BuilderTool {
  /** Builder-unique id, stable across alias edits. */
  id: string;
  alias: string;
  provider: string;
  /** Empty means every tool the provider exposes. */
  allowTools: string[];
  maxToolCallTurns: string;
  timeoutSec: string;
}

/** A default, unique tool alias (`web`, then `web_2`, …). */
export const defaultToolAlias = (takenAliases: Set<string>): string => {
  if (!takenAliases.has('web')) return 'web';
  for (let n = 2; ; n++) {
    const candidate = `web_${n}`;
    if (!takenAliases.has(candidate)) return candidate;
  }
};

export const builderToolForProvider = (
  id: string,
  provider: PlatformMcpProvider,
  takenAliases: Set<string>
): BuilderTool => ({
  id,
  alias: defaultToolAlias(takenAliases),
  provider: provider.name,
  allowTools: [...provider.tools],
  maxToolCallTurns: DEFAULT_MAX_TOOL_CALL_TURNS,
  timeoutSec: DEFAULT_TOOL_TIMEOUT_SEC,
});

export const validateToolAlias = (alias: string, takenAliases: Set<string>): string | null => {
  const trimmed = alias.trim();
  if (!trimmed) return 'Alias is required.';
  if (takenAliases.has(trimmed)) return 'A tool with this alias already exists.';
  return null;
};

/** Every problem that would stop the tools from submitting, one message each. */
export const validateTools = (tools: BuilderTool[]): string[] => {
  const errors: string[] = [];
  for (const tool of tools) {
    const label = tool.alias.trim() || 'Tool';
    const takenAliases = new Set(
      tools.filter((other) => other.id !== tool.id).map((other) => other.alias.trim())
    );
    const aliasError = validateToolAlias(tool.alias, takenAliases);
    if (aliasError) errors.push(`${label}: ${aliasError}`);
    if (!findPlatformMcpProvider(tool.provider)) {
      errors.push(`${label}: "${tool.provider}" isn't a tool provider this platform hosts.`);
    }
    const turns = Number(tool.maxToolCallTurns.trim());
    if (tool.maxToolCallTurns.trim() && (!Number.isInteger(turns) || turns < 1)) {
      errors.push(`${label}: Max tool-call turns must be a whole number of at least 1.`);
    }
    const timeout = Number(tool.timeoutSec.trim());
    if (tool.timeoutSec.trim() && (!Number.isFinite(timeout) || timeout <= 0)) {
      errors.push(`${label}: Timeout must be a number of seconds greater than 0.`);
    }
  }
  return errors;
};

/**
 * Columns whose tool alias names no configured tool. The service would reject these, so the
 * route reports them up front.
 */
export const validateToolReferences = (
  references: readonly { column: string; toolAlias: string }[],
  tools: BuilderTool[]
): string[] => {
  const aliases = new Set(tools.map((tool) => tool.alias.trim()));
  return references
    .filter(({ toolAlias }) => !aliases.has(toolAlias))
    .map(
      ({ column, toolAlias }) =>
        `${column}: Tool "${toolAlias}" isn't configured. Add it on the Tools tab or pick another.`
    );
};

export const buildToolConfigs = (tools: BuilderTool[]): ToolConfig[] | undefined => {
  if (tools.length === 0) return undefined;
  return tools.map((tool) => {
    const config: ToolConfig = { tool_alias: tool.alias.trim(), providers: [tool.provider] };
    if (tool.allowTools.length > 0) config.allow_tools = [...tool.allowTools];
    if (tool.maxToolCallTurns.trim()) config.max_tool_call_turns = Number(tool.maxToolCallTurns);
    if (tool.timeoutSec.trim()) config.timeout_sec = Number(tool.timeoutSec);
    return config;
  });
};

/**
 * Inverse of {@link buildToolConfigs}, so a cloned job opens with its tools. A config naming
 * several providers keeps only the first; the builder edits one provider per tool.
 */
export const buildToolsFromConfig = (configs: ToolConfig[] = [], startId = 0): BuilderTool[] =>
  configs.map((config, index) => ({
    id: `tool-${startId + index}`,
    alias: config.tool_alias,
    provider: config.providers[0] ?? '',
    allowTools: config.allow_tools ? [...config.allow_tools] : [],
    maxToolCallTurns: config.max_tool_call_turns == null ? '' : String(config.max_tool_call_turns),
    timeoutSec: config.timeout_sec == null ? '' : String(config.timeout_sec),
  }));
