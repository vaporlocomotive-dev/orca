import type { FolderWorkspace } from '../../folder-workspaces/folder-workspace-types'
import type { HiddenProjects } from '../../project/catalog/hidden-projects'
import type { ProjectGroup } from '../../project/groups/project-group-types'
import { foldRelayedWslDirectDuplicateRows } from '../../remote-runtime/relay/relayed-wsl-direct-copies'
import type { WorktreeLineage } from '../../worktree/lineage-types'
import type { Worktree } from '../../worktree/types'
import { getRenderableFolderWorkspaces } from '../folders/folder-workspace-lanes'
import { getSidebarFolderOccurrences } from '../folders/folder-workspace-occurrences'
import { getSidebarLineageChildren } from '../lineage/pinned-section-worktrees'
import type { SidebarLineageParentIdentities } from '../lineage/worktree-lineage-projection'

const EMPTY_LINEAGE_CHILDREN = new Map<string, Worktree[]>()

/** Count a direct twin as present only when it survives hidden-project placement (#78589). */
export function foldSidebarRelayedWslRows(args: {
  worktrees: Worktree[]
  folderWorkspaces: readonly FolderWorkspace[]
  directCopies: ReadonlyMap<string, string> | undefined
  hidden: HiddenProjects
  projectGroups: readonly ProjectGroup[]
  lineageById: Record<string, WorktreeLineage>
  worktreeMap: Map<string, Worktree>
  nestLineage: boolean
  filterRepoIds: readonly string[]
  lineageParentIdentities?: SidebarLineageParentIdentities
}): { worktrees: Worktree[]; folderWorkspaces: readonly FolderWorkspace[] } {
  const { directCopies, hidden } = args
  if (!directCopies || directCopies.size === 0) {
    return { worktrees: args.worktrees, folderWorkspaces: args.folderWorkspaces }
  }
  let candidateWorktrees = args.worktrees
  if (hidden.any) {
    const rawFolders = getSidebarFolderOccurrences(
      getRenderableFolderWorkspaces(args.folderWorkspaces, args.projectGroups),
      hidden
    )
    const rawLineage = args.nestLineage
      ? getSidebarLineageChildren(
          args.worktrees,
          args.lineageById,
          args.worktreeMap,
          args.filterRepoIds,
          args.lineageParentIdentities,
          rawFolders.rows
        )
      : EMPTY_LINEAGE_CHILDREN
    candidateWorktrees = rawFolders
      .withPlacedRows(args.worktrees, rawLineage)
      .filter((row) => !rawFolders.isFolder(row))
  }
  return foldRelayedWslDirectDuplicateRows({
    worktrees: candidateWorktrees,
    folderWorkspaces: args.folderWorkspaces,
    directCopies,
    lineageParentIdentities: args.lineageParentIdentities,
    parentIdOf: (row) => args.lineageById[row.id]?.parentWorktreeId
  })
}
