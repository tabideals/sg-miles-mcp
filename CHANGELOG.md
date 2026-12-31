# Changelog

All notable changes to this project will be documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- server.json for the official MCP Registry (io.github.tabideals/sg-miles-mcp) and mcpName in package.json.

### Changed
- singapore-miles Skill rewritten to full agent standard: triggers, tool quick reference, data boundaries, failure handling, worked example.
- Tool descriptions state the concrete facts each tool returns; README opens with plain what/who/region.
- MCP server (official SDK, zod-validated) with mcc_lookup, card_changes, cards, spontaneous_escapes tools reading Tabi Deals public JSON.
- Agent Plugins 1.1.0 layout and singapore-miles Agent Skill.
- Tests, CI, SECURITY.md.
