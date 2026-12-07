// SPDX-FileCopyrightText: Copyright (c) 2025-2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

import {
  type BuilderTool,
  builderToolForProvider,
  buildToolConfigs,
  buildToolsFromConfig,
  defaultToolAlias,
  PLATFORM_MCP_PROVIDERS,
  validateToolReferences,
  validateTools,
} from '@studio/routes/DataDesignerJobBuildRoute/tools';

const tavily = PLATFORM_MCP_PROVIDERS[0];

const tool = (overrides: Partial<BuilderTool> = {}): BuilderTool => ({
  id: 'tool-0',
  alias: 'web',
  provider: 'tavily',
  allowTools: ['tavily_search', 'tavily_extract'],
  maxToolCallTurns: '10',
  timeoutSec: '120',
  ...overrides,
});

describe('defaultToolAlias', () => {
  it('starts at "web" and numbers later tools', () => {
    expect(defaultToolAlias(new Set())).toBe('web');
    expect(defaultToolAlias(new Set(['web']))).toBe('web_2');
    expect(defaultToolAlias(new Set(['web', 'web_2']))).toBe('web_3');
  });
});

describe('builderToolForProvider', () => {
  it('allows every tool the provider offers by default', () => {
    expect(builderToolForProvider('tool-1', tavily, new Set(['web']))).toEqual({
      id: 'tool-1',
      alias: 'web_2',
      provider: 'tavily',
      allowTools: ['tavily_search', 'tavily_extract'],
      maxToolCallTurns: '5',
      timeoutSec: '60',
    });
  });
});

describe('validateTools', () => {
  it('accepts a complete tool', () => {
    expect(validateTools([tool()])).toEqual([]);
  });

  it('accepts blank turns and timeout, which fall back to the service defaults', () => {
    expect(validateTools([tool({ maxToolCallTurns: '', timeoutSec: '' })])).toEqual([]);
  });

  it('reports a missing alias, a duplicate alias, an unknown provider and bad numbers', () => {
    expect(validateTools([tool({ alias: ' ' })])).toEqual(['Tool: Alias is required.']);
    expect(validateTools([tool(), tool({ id: 'tool-1' })])).toEqual([
      'web: A tool with this alias already exists.',
      'web: A tool with this alias already exists.',
    ]);
    expect(validateTools([tool({ provider: 'exa' })])).toEqual([
      'web: "exa" isn\'t a tool provider this platform hosts.',
    ]);
    expect(validateTools([tool({ maxToolCallTurns: '1.5', timeoutSec: '0' })])).toEqual([
      'web: Max tool-call turns must be a whole number of at least 1.',
      'web: Timeout must be a number of seconds greater than 0.',
    ]);
  });
});

describe('validateToolReferences', () => {
  it('reports columns that name a tool the recipe does not define', () => {
    expect(
      validateToolReferences(
        [
          { column: 'research', toolAlias: 'web' },
          { column: 'summary', toolAlias: 'docs' },
        ],
        [tool()]
      )
    ).toEqual(['summary: Tool "docs" isn\'t configured. Add it on the Tools tab or pick another.']);
  });
});

describe('buildToolConfigs / buildToolsFromConfig', () => {
  it('omits tool_configs when there are no tools', () => {
    expect(buildToolConfigs([])).toBeUndefined();
  });

  it('serializes numbers and drops blank optional fields', () => {
    expect(
      buildToolConfigs([
        tool(),
        tool({ id: 'tool-1', alias: 'all', allowTools: [], maxToolCallTurns: '', timeoutSec: '' }),
      ])
    ).toEqual([
      {
        tool_alias: 'web',
        providers: ['tavily'],
        allow_tools: ['tavily_search', 'tavily_extract'],
        max_tool_call_turns: 10,
        timeout_sec: 120,
      },
      { tool_alias: 'all', providers: ['tavily'] },
    ]);
  });

  it('round-trips through the SDK config', () => {
    const tools = [tool(), tool({ id: 'tool-1', alias: 'all', allowTools: [], timeoutSec: '' })];
    expect(buildToolsFromConfig(buildToolConfigs(tools))).toEqual(tools);
  });
});
