# Session History

> Append-only log. Each completed session adds an entry below.

## [2026-06-05] Verification of Figma Access and Desktop Bridge

- **Feature**: `review_wallet`
- **Figma File**: `lZZS9ohUhjDLXECtOqK7JW` (`wallet-app-course`)
- **Key node checked**: `36:1004` (`💠 Components`)
- **Outcome**: Success. Verifications completed.
- **Lessons Learned**:
  1. **Configuration paths**: Always verify paths in global configurations (`mcp_config.json`). An incorrect path points the MCP server launcher to a completely wrong place, causing silent or loud launch crashes.
  2. **Client Lifecycle limits**: Changing MCP configuration parameters requires restarting the client (CLI) session because it is initialized on startup.
  3. **Diagnostic script technique**: When MCP tools are cached or fail to reload in a running CLI session, writing isolated test scripts (`test_bridge.js` & `test_figma_api.js`) is the fastest way to verify API credentials and port connections.
