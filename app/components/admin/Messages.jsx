import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { MessageSquare, Search, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { apiFetch } from "../../lib/apiFetch";
import { AdminLayout, PageHeader, Breadcrumb } from "./AdminLayout";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

/** @param {{ onLogout: () => void }} props */
export function Messages({ onLogout }) {
  const [messages, setMessages]   = useState([]);
  const [total, setTotal]         = useState(0);
  const [page, setPage]           = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading]     = useState(false);
  const [search, setSearch]       = useState("");
  const [expanded, setExpanded]   = useState(null);

  const fetchMessages = useCallback(async (opts = {}) => {
    const p = opts.page   ?? page;
    const q = opts.search ?? search;
    setLoading(true);
    const params = new URLSearchParams({ page: p, limit: 20 });
    if (q) params.set("search", q);
    try {
      const res  = await apiFetch(`${BACKEND()}/api/admin/messages?${params}`);
      const data = await res.json().catch(() => ({}));
      const list = Array.isArray(data) ? data : (data?.data ?? data?.messages ?? []);
      setMessages(list);
      setTotal(data?.total ?? list.length);
      setTotalPages(data?.totalPages ?? 1);
      setPage(data?.page ?? p);
    } catch {
      toast.error("Failed to load messages");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchMessages({ page: 1 }); }, []); // eslint-disable-line

  const applySearch = (q) => {
    setSearch(q);
    setPage(1);
    fetchMessages({ page: 1, search: q });
  };

  const goToPage = (p) => { setPage(p); fetchMessages({ page: p }); };

  const getSenderName = (msg) => {
    const u = msg.sentBy ?? msg.sender ?? msg.reviewedBy;
    if (typeof u === "object" && u) return u.name ?? u.username ?? u.email ?? "Unknown";
    return typeof u === "string" ? u : "—";
  };

  const getRecipientName = (msg) => {
    const u = msg.sentTo ?? msg.recipient ?? msg.coordinator ?? msg.userId;
    if (typeof u === "object" && u) return u.name ?? u.username ?? u.email ?? "Unknown";
    return typeof u === "string" ? u : "—";
  };

  const getAssetName = (msg) => {
    const a = msg.assetId ?? msg.asset;
    if (typeof a === "object" && a) return a.originalName ?? a.fileName ?? a._id;
    return typeof a === "string" ? a : "—";
  };

  const getAssetId = (msg) => {
    const a = msg.assetId ?? msg.asset;
    return typeof a === "object" ? (a._id ?? a.id) : a;
  };

  return (
    <AdminLayout onLogout={onLogout}>
      <Breadcrumb items={["Admin", "Messages"]} />
      <PageHeader title="Rejection Messages" description="Audit log of all rejection messages sent to coordinators." />

      {/* Search */}
      <div className="flex items-center gap-3 mb-6 max-w-3xl">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder="Search messages…"
            value={search}
            onChange={(e) => applySearch(e.target.value)}
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors"
          />
        </div>
        <p className="text-xs text-muted-foreground shrink-0">{total} message{total !== 1 ? "s" : ""}</p>
      </div>

      {/* List */}
      <div className="max-w-3xl space-y-4">
        {loading ? (
          <div className="space-y-2 animate-pulse">
            {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-20 rounded-xl bg-card border border-white/10" />)}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center rounded-xl border border-white/10 bg-card/40">
            <MessageSquare className="size-10 text-muted-foreground/30 mb-3" />
            <p className="text-sm text-muted-foreground">No messages yet.</p>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {messages.map((msg) => {
                const id         = msg._id ?? msg.id;
                const isExpanded = expanded === id;
                const assetName  = getAssetName(msg);
                const assetId    = getAssetId(msg);
                const sentAt     = msg.sentAt ?? msg.createdAt;

                return (
                  <div key={id} className="rounded-xl border border-white/10 bg-card overflow-hidden">
                    {/* Header row */}
                    <button
                      type="button"
                      onClick={() => setExpanded(isExpanded ? null : id)}
                      className="w-full flex items-start gap-4 px-5 py-4 text-left hover:bg-white/5 transition-colors"
                    >
                      <div className="size-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0 mt-0.5">
                        <MessageSquare className="size-4 text-red-400" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-0.5">
                          <p className="text-sm font-medium text-foreground truncate">{assetName}</p>
                          <span className="text-xs px-2 py-0.5 rounded-full text-red-400 bg-red-500/10">Rejected</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          <span className="text-foreground/70">{getSenderName(msg)}</span>
                          {" → "}
                          <span className="text-foreground/70">{getRecipientName(msg)}</span>
                          {sentAt && ` · ${new Date(sentAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}`}
                        </p>
                        {!isExpanded && msg.reason && (
                          <p className="text-xs text-muted-foreground mt-1 truncate">{msg.reason}</p>
                        )}
                      </div>

                      {assetId && (
                        <a
                          href={`/admin/assets/${assetId}`}
                          onClick={(e) => e.stopPropagation()}
                          className="shrink-0 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
                          title="View asset"
                        >
                          <ExternalLink className="size-4" />
                        </a>
                      )}
                    </button>

                    {/* Expanded body */}
                    {isExpanded && (
                      <div className="border-t border-white/10 px-5 py-4 bg-black/20 space-y-3">
                        {msg.reason && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Rejection Reason</p>
                            <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{msg.reason}</p>
                          </div>
                        )}
                        {msg.response && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Full Response</p>
                            <pre className="text-xs text-foreground/70 font-mono whitespace-pre-wrap break-all bg-white/[0.03] rounded-lg p-3">
                              {typeof msg.response === "object" ? JSON.stringify(msg.response, null, 2) : String(msg.response)}
                            </pre>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-4 pt-1">
                          <div>
                            <p className="text-xs text-muted-foreground">Sent by</p>
                            <p className="text-sm text-foreground">{getSenderName(msg)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Sent to</p>
                            <p className="text-sm text-foreground">{getRecipientName(msg)}</p>
                          </div>
                          {sentAt && (
                            <div>
                              <p className="text-xs text-muted-foreground">Date</p>
                              <p className="text-sm text-foreground">
                                {new Date(sentAt).toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-1">
                <p className="text-xs text-muted-foreground">Page {page} of {totalPages} · {total} total</p>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => goToPage(page - 1)} disabled={page <= 1 || loading} className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors">
                    <ChevronLeft className="size-4" />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                    .reduce((acc, p, i, arr) => { if (i > 0 && p - arr[i - 1] > 1) acc.push("…"); acc.push(p); return acc; }, [])
                    .map((item, i) =>
                      item === "…" ? (
                        <span key={`e-${i}`} className="px-1 text-xs text-muted-foreground">…</span>
                      ) : (
                        <button key={item} type="button" onClick={() => goToPage(item)} disabled={loading} className={`size-7 rounded-lg text-xs font-medium transition-colors ${item === page ? "bg-primary/20 text-primary border border-primary/30" : "text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent"}`}>{item}</button>
                      )
                    )
                  }
                  <button type="button" onClick={() => goToPage(page + 1)} disabled={page >= totalPages || loading} className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors">
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AdminLayout>
  );
}
