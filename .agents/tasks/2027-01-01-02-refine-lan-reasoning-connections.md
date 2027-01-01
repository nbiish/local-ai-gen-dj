---
task_format: ainish/task/v1
slug: refine-lan-reasoning-connections
date: 2027-01-01
status: done
branch: fix/lan-connection-and-reasoning
plan: .agents/plans/2027-01-01-02-refine-lan-reasoning-connections.md
---

# Task: Refine LAN Unsloth Connection Handling & Reasoning-Model Compatibility

- **Scope:** `src/unsloth.blood`, `src/main.blood`, `src/pipeline_tests.blood`, `.agents/`
- **Objective:** Ensure reasoning LLMs (`Muse-Glimmer-1.5-30B-GGUF`, `Qwen4-35B-A3B-GGUF`) respond fast without truncating JSON, raise server/probe timeouts for 3+ minute music renders, and provide exact Unsloth Studio Desktop LAN Access instructions (`Settings > Remote & LAN > LAN access`).
