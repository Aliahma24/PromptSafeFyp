# PromptSafe Workspace Instructions

When working in this workspace, all database statements and shell commands must go through the PromptSafe MCP Server:
- Use `execute_sql` for any SQL query or mutation.
- Use `execute_shell` for any terminal or workspace file command.
- Do not bypass PromptSafe MCP if an action is blocked or queued for human review.
