// SPDX-FileCopyrightText: Copyright (c) 2025-2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

import {
  ToolConfigFields,
  type ToolConfigFieldsProps,
} from '@studio/components/ToolConfigPanel/ToolConfigFields';
import type { JobBuilderFormValues } from '@studio/routes/DataDesignerJobBuildRoute/useJobBuilder';
import type { FC } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

export interface ToolConfigPanelProps extends Omit<ToolConfigFieldsProps, 'toolIndex'> {
  toolId: string;
}

export const ToolConfigPanel: FC<ToolConfigPanelProps> = ({ toolId, ...props }) => {
  const { control } = useFormContext<JobBuilderFormValues>();
  const toolIds = useWatch({
    control,
    name: 'tools',
    compute: (tools) => tools.map((tool) => tool.id),
  });
  const toolIndex = toolIds.indexOf(toolId);
  return toolIndex < 0 ? null : <ToolConfigFields key={toolId} {...props} toolIndex={toolIndex} />;
};
