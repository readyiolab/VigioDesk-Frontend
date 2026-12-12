import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FolderPlus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/features/auth/useAuth";
import {
  useCreateDiagram,
  useCreateFolder,
  useDeleteDiagram,
  useDiagramList,
} from "@/features/diagrams";
import { cn } from "@/lib/utils";
import { DIAGRAM_TEMPLATES } from "@/lib/diagram/templates";
import { diagramsApi } from "@/services/diagramsApi";
import { withOrgRetry } from "@/features/diagrams";
import { toast } from "sonner";

function DiagramThumb({
  diagramId,
  hasKey,
  userId,
}: {
  diagramId: string;
  hasKey?: string | null;
  userId?: string | null;
}) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!hasKey) return;
    let cancelled = false;
    void withOrgRetry(userId, (orgId) => diagramsApi.getThumbnail(orgId, diagramId))
      .then(({ result }) => {
        if (!cancelled) setUrl(result.url);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [diagramId, hasKey, userId]);

  if (url) {
    return (
      <img src={url} alt="" className="h-full w-full rounded-lg object-cover object-top" />
    );
  }
  // Empty-page mock when no thumbnail yet
  return (
    <div className="flex h-full w-full items-center justify-center rounded-lg bg-[#e5e7eb] p-3">
      <div className="relative h-[72%] w-[78%] rounded-sm border border-[#cbd5e1] bg-white shadow-sm">
        <div className="absolute left-[12%] top-[22%] h-3 w-[38%] rounded-sm bg-[#bfdbfe]" />
        <div className="absolute right-[14%] top-[38%] h-3 w-[34%] rounded-sm bg-[#bbf7d0]" />
        <div className="absolute left-[28%] top-[30%] h-px w-[36%] rotate-12 bg-[#94a3b8]" />
        <div className="absolute bottom-[18%] left-[18%] h-2.5 w-[28%] rounded-sm bg-[#e2e8f0]" />
      </div>
    </div>
  );
}

export default function DiagramsListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [folderId, setFolderId] = useState<string | null>(null);
  const [newFolder, setNewFolder] = useState("");
  const [creatingTemplate, setCreatingTemplate] = useState<string | null>(null);

  const listQuery = useDiagramList(folderId, user?.id);
  const createMutation = useCreateDiagram(user?.id);
  const deleteMutation = useDeleteDiagram(user?.id);
  const folderMutation = useCreateFolder(user?.id);
  const orgId = listQuery.data?.pages?.[0]?.orgId ?? null;
  const diagrams = listQuery.data?.pages.flatMap((p) => p.diagrams) ?? [];
  const folders = listQuery.data?.pages[0]?.folders ?? [];
  const loading = listQuery.isLoading;
  const error = listQuery.error instanceof Error ? listQuery.error.message : null;
  const hasMore = listQuery.hasNextPage;

  const createDiagram = async () => {
    try {
      const { diagram } = await createMutation.mutateAsync({
        title: "Untitled Diagram",
        folderId,
      });
      navigate(`/diagrams/${diagram.id}`);
    } catch (e: unknown) {
      /* error surfaced via mutation; list query stays */
      void e;
    }
  };

  const createFromTemplate = async (templateId: string) => {
    const template = DIAGRAM_TEMPLATES.find((t) => t.id === templateId);
    if (!template) return;
    setCreatingTemplate(templateId);
    try {
      const content = template.build();
      const { result } = await withOrgRetry(user?.id, (orgId) =>
        diagramsApi.create(orgId, {
          title: template.name,
          folderId,
          content,
        })
      );
      navigate(`/diagrams/${result.diagram.id}`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Could not create from template");
    } finally {
      setCreatingTemplate(null);
    }
  };

  const createFolder = async () => {
    if (!newFolder.trim()) return;
    try {
      await folderMutation.mutateAsync(newFolder.trim());
      setNewFolder("");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Could not create folder");
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this diagram?")) return;
    try {
      await deleteMutation.mutateAsync(id);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Could not delete diagram";
      toast.error(msg);
      if (/not found/i.test(msg)) {
        void listQuery.refetch();
      }
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#f7f9fc]">
      <header className="flex items-center justify-between border-b border-[#e2e8f0] bg-white px-6 py-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0f172a]">Diagrams</h1>
          <p className="text-sm text-[#64748b]">Create flowcharts, UML, and architecture maps.</p>
        </div>
        <Button
          onClick={() => void createDiagram()}
          disabled={createMutation.isPending || !orgId && listQuery.isFetching}
          className="rounded-xl"
        >
          {createMutation.isPending ? <Spinner className="size-4" /> : <Plus className="size-4" />}
          New diagram
        </Button>
      </header>

      <div className="border-b border-[#e2e8f0] bg-white px-6 py-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#64748b]">
          Start from template
        </p>
        <div className="flex flex-wrap gap-2">
          {DIAGRAM_TEMPLATES.map((t) => (
            <Button
              key={t.id}
              type="button"
              variant="outline"
              size="sm"
              disabled={Boolean(creatingTemplate)}
              onClick={() => void createFromTemplate(t.id)}
              className="rounded-lg"
              title={t.description}
            >
              {creatingTemplate === t.id ? <Spinner className="size-3" /> : null}
              {t.name}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <aside className="w-56 shrink-0 border-r border-[#e2e8f0] bg-white p-3">
          <button
            type="button"
            onClick={() => setFolderId(null)}
            className={cn(
              "mb-1 w-full rounded-md px-2 py-1.5 text-left text-sm",
              folderId === null ? "bg-[#eff6ff] font-medium text-[#1d4ed8]" : "hover:bg-[#f1f5f9]"
            )}
          >
            All diagrams
          </button>
          {folders.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFolderId(f.id)}
              className={cn(
                "mb-1 w-full rounded-md px-2 py-1.5 text-left text-sm",
                folderId === f.id ? "bg-[#eff6ff] font-medium text-[#1d4ed8]" : "hover:bg-[#f1f5f9]"
              )}
            >
              {f.name}
            </button>
          ))}
          <div className="mt-3 flex gap-1">
            <Input
              value={newFolder}
              onChange={(e) => setNewFolder(e.target.value)}
              placeholder="New folder"
              className="h-8 rounded-md text-xs"
            />
            <Button type="button" size="icon-sm" variant="outline" onClick={() => void createFolder()}>
              <FolderPlus className="size-3.5" />
            </Button>
          </div>
        </aside>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {loading && (
            <div className="flex justify-center py-20">
              <Spinner className="size-6" />
            </div>
          )}
          {(error || createMutation.error) && (
            <p className="mb-4 text-sm text-destructive">
              {error ||
                (createMutation.error instanceof Error
                  ? createMutation.error.message
                  : "Could not create diagram")}
            </p>
          )}
          {!loading && diagrams.length === 0 && (
            <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-white px-6 py-16 text-center">
              <p className="text-sm text-[#64748b]">No diagrams yet.</p>
              <Button className="mt-4 rounded-xl" onClick={() => void createDiagram()}>
                Create your first diagram
              </Button>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {diagrams.map((d) => (
              <div
                key={d.id}
                className="group relative rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-sm transition hover:border-[#93c5fd] hover:shadow-md"
              >
                <Link to={`/diagrams/${d.id}`} className="block">
                  <div className="relative mb-3 flex h-28 items-center justify-center overflow-hidden rounded-lg bg-[linear-gradient(135deg,#eef2ff,#f8fafc)] text-[#94a3b8]">
                    <DiagramThumb
                      diagramId={d.id}
                      hasKey={d.thumbnailPngKey}
                      userId={user?.id}
                    />
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/35 to-transparent px-2 py-1.5 text-center text-[11px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                      Open
                    </span>
                  </div>
                  <h2 className="truncate text-sm font-medium text-[#0f172a]">{d.title}</h2>
                  <p className="mt-1 text-[11px] text-[#94a3b8]">
                    Updated {new Date(d.updatedAt).toLocaleString()} · v{d.currentVersion}
                  </p>
                </Link>
                <button
                  type="button"
                  className="absolute right-2 top-2 rounded p-1 text-[#94a3b8] opacity-0 hover:bg-[#fee2e2] hover:text-[#b91c1c] group-hover:opacity-100"
                  onClick={() => void remove(d.id)}
                  title="Delete"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
          {hasMore ? (
            <div className="mt-6 flex justify-center">
              <Button
                variant="outline"
                className="rounded-xl"
                disabled={listQuery.isFetchingNextPage}
                onClick={() => void listQuery.fetchNextPage()}
              >
                {listQuery.isFetchingNextPage ? <Spinner className="size-4" /> : "Load more"}
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
