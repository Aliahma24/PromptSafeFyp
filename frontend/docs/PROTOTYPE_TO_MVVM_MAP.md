# Prototype to MVVM map

| Prototype function | New location |
|---|---|
| `initLeftToRightFadingCodeLens` | `src/shared/components/CodeLensCanvas.tsx` |
| `switchPage`, `pageTitles` | `src/app/AppRoutes.tsx`, `src/app/layout/AppLayout.tsx` |
| `toggleDesktopSidebar`, `toggleMobileSidebar` | `src/app/layout/AppLayout.tsx` |
| `toggleRuntimeMode` | `src/app/session/AppSessionProvider.tsx`, `src/app/layout/AppLayout.tsx` |
| `selectAgent` | `src/app/session/AppSessionProvider.tsx`, `src/features/home/view/HomePage.tsx` |
| `applyPresetPrompt` | `src/features/home/view/HomePage.tsx` and `usePromptComposerViewModel.ts` |
| `handleSendPrompt` | `src/features/home/viewmodel/usePromptComposerViewModel.ts`, `src/features/home/model/prompt.repository.ts` |
| `buildApprovalFromPrompt` | `src/mocks/mockPromptInterpreter.ts` |
| `updateCounts` | `src/app/layout/AppLayout.tsx`, shared mock database events |
| `renderApprovals`, `toggleSqlAccordion` | `src/features/approvals/view/ApprovalsPage.tsx` |
| `handleApprove`, `handleReject` | `src/features/approvals/viewmodel/useApprovalsViewModel.ts`, approval repository |
| `renderBackups`, `handleRestoreBackup` | `src/features/snapshots/view/BackupsPage.tsx`, snapshots ViewModel/repository |
| `renderActivityLog` | `src/features/audit/view/ActivityLogPage.tsx`, audit ViewModel |
| `runChainVerification` | `src/features/audit/viewmodel/useChainVerificationViewModel.ts` |
| `generateShortHash` | `src/core/utils.ts` |
| `showToast` | `src/shared/hooks/useToast.ts`, `src/shared/components/ToastStack.tsx` |
| `escapeHtml` | Removed; React escapes text nodes |
