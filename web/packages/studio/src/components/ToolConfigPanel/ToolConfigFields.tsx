// SPDX-FileCopyrightText: Copyright (c) 2025-2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

import { ControlledSelect } from '@nemo/common/src/components/form/ControlledSelect';
import { ControlledTextInput } from '@nemo/common/src/components/form/ControlledTextInput';
import { Close, Trash, Wrench } from '@nemo/icons/icons';
import { Button, Flex, Stack, Text } from '@nvidia/foundations-react-core';
import { CardIconBadge } from '@studio/components/common/SelectableCard';
import { TOOL_ALIAS_KEY } from '@studio/routes/DataDesignerJobBuildRoute/columns';
import {
  findPlatformMcpProvider,
  PLATFORM_MCP_PROVIDERS,
  validateToolAlias,
} from '@studio/routes/DataDesignerJobBuildRoute/tools';
import type { JobBuilderFormValues } from '@studio/routes/DataDesignerJobBuildRoute/useJobBuilder';
import { type FC, useRef } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

const PROVIDER_ITEMS = PLATFORM_MCP_PROVIDERS.map((provider) => ({
  children: `${provider.label} — ${provider.description}`,
  value: provider.name,
}));

export interface ToolConfigFieldsProps {
  toolIndex: number;
  onRemove: () => void;
  onClose: () => void;
}

export const ToolConfigFields: FC<ToolConfigFieldsProps> = ({ toolIndex, onRemove, onClose }) => {
  const { control, getValues, setValue } = useFormContext<JobBuilderFormValues>();
  const aliasPath = `tools.${toolIndex}.alias` as const;
  const toolCount = getValues('tools').length;
  const aliases = useWatch({
    control,
    name: Array.from({ length: toolCount }, (_, index) => `tools.${index}.alias` as const),
  });
  const alias = useWatch({ control, name: aliasPath }) ?? '';
  const aliasError = validateToolAlias(
    alias,
    new Set(aliases.filter((value, index) => index !== toolIndex && Boolean(value)))
  );
  const providerName = useWatch({ control, name: `tools.${toolIndex}.provider` }) ?? '';
  const providerTools = findPlatformMcpProvider(providerName)?.tools ?? [];

  // Columns that named the alias before an edit keep pointing at this tool after it.
  const aliasBeforeEdit = useRef(alias);
  const followAliasRename = () => {
    const previous = aliasBeforeEdit.current.trim();
    const next = getValues(aliasPath).trim();
    aliasBeforeEdit.current = next;
    if (!previous || !next || previous === next) return;
    getValues('columns').forEach((column, index) => {
      if (column.values[TOOL_ALIAS_KEY]?.trim() === previous) {
        setValue(`columns.${index}.values.${TOOL_ALIAS_KEY}`, next, { shouldDirty: true });
      }
    });
  };

  return (
    <aside
      aria-label={`Configure ${alias || 'tool'}`}
      className="flex h-full w-full flex-col bg-surface-base"
    >
      <Flex
        align="start"
        justify="between"
        gap="density-md"
        className="shrink-0 border-b border-base p-density-lg"
      >
        <Flex align="center" gap="density-sm" className="min-w-0">
          <CardIconBadge>
            <Wrench size="16" className="text-accent-purple" aria-hidden />
          </CardIconBadge>
          <Stack gap="density-xxs" className="min-w-0">
            <Text kind="body/bold/md" className="truncate">
              Tool
            </Text>
            <Text kind="body/regular/xs" className="text-secondary truncate">
              Referenced by LLM columns via its alias
            </Text>
          </Stack>
        </Flex>
        <Button
          kind="tertiary"
          color="neutral"
          size="small"
          aria-label="Close tool config"
          onClick={onClose}
        >
          <Close size="16" aria-hidden />
        </Button>
      </Flex>

      <Stack gap="density-lg" padding="density-lg" className="min-h-0 flex-1 overflow-y-auto">
        <ControlledTextInput
          label="Alias"
          required
          useControllerProps={{ name: aliasPath }}
          formFieldProps={{
            slotInfo: 'LLM columns pick this tool by its alias in their Tool field.',
            status: alias && aliasError ? 'error' : undefined,
            slotError: alias ? (aliasError ?? undefined) : undefined,
          }}
          onBlur={followAliasRename}
          placeholder="e.g. web"
          aria-label="Tool alias"
        />

        <ControlledSelect
          items={PROVIDER_ITEMS}
          useControllerProps={{ name: `tools.${toolIndex}.provider` }}
          formFieldProps={{
            slotLabel: 'Provider',
            required: true,
            slotInfo: 'An MCP server this platform hosts for the workspace.',
          }}
          onChange={(name) =>
            setValue(`tools.${toolIndex}.allowTools`, [
              ...(findPlatformMcpProvider(name)?.tools ?? []),
            ])
          }
          placeholder="Select a provider"
        />

        <ControlledSelect
          kind="multiple"
          items={providerTools.map((tool) => ({ children: tool, value: tool }))}
          useControllerProps={{ name: `tools.${toolIndex}.allowTools` }}
          formFieldProps={{
            slotLabel: 'Allowed tools',
            slotInfo: 'Leave empty to allow every tool the provider offers.',
          }}
          placeholder="All tools"
        />

        <ControlledTextInput
          label="Max tool-call turns"
          useControllerProps={{ name: `tools.${toolIndex}.maxToolCallTurns` }}
          formFieldProps={{
            slotInfo:
              'How many rounds of tool calls the model may make for one value before it must answer.',
          }}
          placeholder="5"
          attributes={{ Input: { inputMode: 'numeric' } }}
        />

        <ControlledTextInput
          label="Timeout (seconds)"
          useControllerProps={{ name: `tools.${toolIndex}.timeoutSec` }}
          formFieldProps={{ slotInfo: 'How long a single tool call may take.' }}
          placeholder="No timeout"
          attributes={{ Input: { inputMode: 'decimal' } }}
        />
      </Stack>

      <Flex align="center" justify="start" className="shrink-0 border-t border-base p-density-lg">
        <Button kind="tertiary" color="danger" size="small" onClick={onRemove}>
          <Trash size="16" aria-hidden />
          Remove tool
        </Button>
      </Flex>
    </aside>
  );
};
