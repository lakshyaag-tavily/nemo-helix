// SPDX-FileCopyrightText: Copyright (c) 2025-2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

import { Add, Wrench } from '@nemo/icons/icons';
import { Button, Stack, Text } from '@nvidia/foundations-react-core';
import { CardIconBadge, SelectableCard } from '@studio/components/common/SelectableCard';
import {
  type BuilderTool,
  findPlatformMcpProvider,
  PLATFORM_MCP_PROVIDERS,
  type PlatformMcpProvider,
} from '@studio/routes/DataDesignerJobBuildRoute/tools';
import type { FC } from 'react';

export interface AddToolPaletteProps {
  tools: BuilderTool[];
  selectedId?: string | null;
  onAddTool: (provider: PlatformMcpProvider) => void;
  onSelectTool: (id: string) => void;
  className?: string;
}

const toolSubtitle = (tool: BuilderTool): string => {
  const provider = findPlatformMcpProvider(tool.provider)?.label ?? tool.provider;
  return tool.allowTools.length > 0 ? `${provider} · ${tool.allowTools.join(', ')}` : provider;
};

export const AddToolPalette: FC<AddToolPaletteProps> = ({
  tools,
  selectedId,
  onAddTool,
  onSelectTool,
  className,
}) => (
  <Stack gap="density-lg" className={`flex h-full min-h-0 flex-col ${className ?? ''}`}>
    <Stack gap="density-xxs" className="shrink-0">
      <Text kind="body/bold/md">Tools</Text>
      <Text kind="body/regular/xs" className="text-secondary">
        MCP tools that LLM columns can call while generating
      </Text>
    </Stack>

    <Stack gap="density-xs" className="shrink-0">
      {PLATFORM_MCP_PROVIDERS.map((provider) => (
        <Button
          key={provider.name}
          kind="secondary"
          size="small"
          className="w-full"
          onClick={() => onAddTool(provider)}
        >
          <Add size="16" aria-hidden />
          Add {provider.label}
        </Button>
      ))}
    </Stack>

    <Stack gap="1.5" className="min-h-0 flex-1 overflow-y-auto">
      {tools.length === 0 ? (
        <Text kind="body/regular/sm" className="text-secondary">
          No tools yet. Add one, then pick it in an LLM column's Tool field.
        </Text>
      ) : (
        tools.map((tool) => (
          <SelectableCard
            key={tool.id}
            title={tool.alias || 'Untitled tool'}
            subtitle={toolSubtitle(tool)}
            selected={tool.id === selectedId}
            onActivate={() => onSelectTool(tool.id)}
            className="w-full"
            leading={
              <CardIconBadge>
                <Wrench size="15" className="text-accent-purple" aria-hidden />
              </CardIconBadge>
            }
          />
        ))
      )}
    </Stack>
  </Stack>
);
