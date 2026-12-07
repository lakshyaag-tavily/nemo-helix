# SPDX-FileCopyrightText: Copyright (c) 2025-2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
# SPDX-License-Identifier: Apache-2.0

"""MCP tool support for Data Designer on NeMo Helix.

A config's tool configs name MCP providers; the providers themselves are never
part of the config. The platform supplies them, so a config can only reach MCP
servers the platform already hosts for the workspace.
"""

import data_designer.config as dd
from data_designer_nemo.errors import NDDInvalidConfigError

TAVILY_MCP_PROVIDER_NAME = "tavily"

# Provider names a tool config may reference. Each maps to a workspace-scoped MCP
# endpoint served by the platform.
PLATFORM_MCP_PROVIDER_NAMES = frozenset({TAVILY_MCP_PROVIDER_NAME})


def validate_tool_configs(config: dd.DataDesignerConfig) -> None:
    """Reject tool configs that reference an MCP provider the platform does not host."""
    unknown = sorted(
        {
            provider
            for tool_config in config.tool_configs or []
            for provider in tool_config.providers
            if provider not in PLATFORM_MCP_PROVIDER_NAMES
        }
    )
    if unknown:
        raise NDDInvalidConfigError(
            f"Tool configs reference MCP providers that are not available in the NeMo Helix Data Designer "
            f"service: {', '.join(unknown)}. Available providers: {', '.join(sorted(PLATFORM_MCP_PROVIDER_NAMES))}."
        )


def platform_mcp_providers(base_url: str, workspace: str) -> list[dd.MCPProvider]:
    """MCP providers the platform hosts for ``workspace``.

    The Tavily endpoint is the Tavily plugin's workspace proxy. It holds the
    workspace's Tavily key, so no credential is passed here.
    """
    return [
        dd.MCPProvider(
            name=TAVILY_MCP_PROVIDER_NAME,
            endpoint=f"{base_url.rstrip('/')}/apis/tavily/v2/workspaces/{workspace}/mcp",
            provider_type="streamable_http",
        )
    ]
