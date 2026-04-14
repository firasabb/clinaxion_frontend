import { useEffect, useRef, useState } from "react";
import { Bookmark, Calendar, Sparkles, MessageCircle, ArrowBigRightDash, ArrowBigLeftDash } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import type { Post } from "./PostCard";
import { Dialog, DialogContent } from "./ui/dialog";
import { ImageWithFallback } from "./figma/ImageWithFallback";

interface PostPopupProps {
  open: boolean;
  post: Post | null;
  onOpenChange: (open: boolean) => void;
  onInsight: (id: string) => void;
  onComment: (id: string) => void;
  onSave: (id: string) => void;
  openComposer?: boolean;
  onComposerOpened?: () => void;
}

type PostComment = {
  id: string;
  user?: { username?: string; profilePictureUrl?: string; name?: string };
  content: string;
  date: string;
};

const COMMENTS_LIMIT = 12;

const parseComments = (payload: unknown): PostComment[] => {
  const source = payload as
    | {
        data?: unknown[] | { comments?: unknown[]; items?: unknown[] };
      };

  let list: unknown[] = [];
  if (Array.isArray(source?.data)) {
    list = source.data;
  } else if (source?.data && typeof source.data === "object") {
    const nested = source.data as { comments?: unknown[]; items?: unknown[] };
    if (Array.isArray(nested.comments)) {
      list = nested.comments;
    } else if (Array.isArray(nested.items)) {
      list = nested.items;
    }
  }

  return list
    .map((item, index) => {
      const c = item as {
        _id?: string;
        id?: string;
        comment?: string;
        content?: string;
        createdAt?: string;
        date?: string;
        userId?: { username?: string; profilePictureUrl?: string; name?: string };
        user?: { username?: string; profilePictureUrl?: string; name?: string };
        username?: string;
      };

      const content = c.content ?? c.comment ?? "";
      if (!content.trim()) {
        return null;
      }

      return {
        id: c._id ?? c.id ?? `comment-${index}`,
        user: {
          username: c.userId?.username ?? c.user?.username ?? c.username ?? "Unknown",
          profilePictureUrl: c.userId?.profilePictureUrl ?? c.user?.profilePictureUrl ?? "",
          name: c.userId?.name ?? c.user?.name ?? c.username ?? "Unknown",
        },
        content,
        date: c.createdAt ?? c.date ?? new Date().toISOString(),
      };
    })
    .filter((item): item is PostComment => item !== null);
};

const parseHasMoreComments = (payload: unknown, fetchedCount: number): boolean => {
  const p = payload as
    | {
        hasMore?: boolean;
        hasNextPage?: boolean;
        pagination?: { hasMore?: boolean; hasNextPage?: boolean };
        data?: {
          hasMore?: boolean;
          hasNextPage?: boolean;
          pagination?: { hasMore?: boolean; hasNextPage?: boolean };
        };
      }
    | undefined;

  const explicit =
    p?.hasMore ??
    p?.hasNextPage ??
    p?.pagination?.hasMore ??
    p?.pagination?.hasNextPage ??
    p?.data?.hasMore ??
    p?.data?.hasNextPage ??
    p?.data?.pagination?.hasMore ??
    p?.data?.pagination?.hasNextPage;

  if (typeof explicit === "boolean") {
    return explicit;
  }

  return fetchedCount >= COMMENTS_LIMIT;
};

export function PostPopup({
  open,
  post,
  onOpenChange,
  onInsight,
  onComment,
  onSave,
  openComposer = false,
  onComposerOpened,
}: PostPopupProps) {
  const [comments, setComments] = useState<PostComment[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [isLoadingMoreComments, setIsLoadingMoreComments] = useState(false);
  const [commentsPage, setCommentsPage] = useState(1);
  const [hasMoreComments, setHasMoreComments] = useState(true);
  const [commentText, setCommentText] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const commentTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false });
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(0);

  const fetchCommentsPage = async (page: number) => {
    if (!post) {
      return;
    }

    const backend = import.meta.env.VITE_BACKEND as string | undefined;
    if (!backend) {
      if (page === 1) {
        setComments([]);
      }
      setHasMoreComments(false);
      return;
    }

    const authKey = import.meta.env.AUTH_KEY || "ClinAxion-auth";
    const rawAuth = localStorage.getItem(authKey);
    const headers: Record<string, string> = {};
    if (rawAuth) {
      try {
        const parsed = JSON.parse(rawAuth) as { token?: string; accessToken?: string };
        const token = parsed.token ?? parsed.accessToken ?? null;
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
      } catch {
        // Ignore malformed local auth.
      }
    }

    if (page === 1) {
      setIsLoadingComments(true);
    } else {
      setIsLoadingMoreComments(true);
    }

    try {
      const base = backend.replace(/\/$/, "");
      const url = `${base}/api/comments/post/${post.id}?page=${page}&limit=${COMMENTS_LIMIT}`;

      let payload: unknown = null;
      const response = await fetch(url, {
        method: "GET",
          headers,
          credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to fetch comments");
      }
      payload = await response.json().catch(() => null);
      
      const nextComments = parseComments(payload);
      setComments((prev) => {
        if (page === 1) {
          return nextComments;
        }
        const existingIds = new Set(prev.map((c) => c.id));
        return [...prev, ...nextComments.filter((c) => !existingIds.has(c.id))];
      });
      setCommentsPage(page);
      setHasMoreComments(parseHasMoreComments(payload, nextComments.length));
    } catch {
      if (page === 1) {
        setComments([]);
      }
      setHasMoreComments(false);
    } finally {
      setIsLoadingComments(false);
      setIsLoadingMoreComments(false);
    }
  };

  useEffect(() => {
    const fetchInitial = async () => {
      if (!open || !post) {
        setComments([]);
        setCommentsPage(1);
        setHasMoreComments(true);
        setIsLoadingComments(false);
        setIsLoadingMoreComments(false);
        setCommentText("");
        setIsSubmittingComment(false);
        return;
      }
      await fetchCommentsPage(1);
    };

    void fetchInitial();
  }, [open, post]);

  useEffect(() => {
    if (!emblaApi) {
      return;
    }

    const onSelect = () => {
      setSelectedMediaIndex(emblaApi.selectedScrollSnap());
    };

    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi]);

  useEffect(() => {
    setSelectedMediaIndex(0);
    emblaApi?.scrollTo(0, true);
  }, [emblaApi, post?.id, open]);

  useEffect(() => {
    if (open && post && openComposer) {
      commentTextareaRef.current?.focus();
      onComposerOpened?.();
    }
  }, [open, post, openComposer, onComposerOpened]);

  useEffect(() => {
    const markPostOpened = async () => {
      if (!open || !post) {
        return;
      }

      const backend = import.meta.env.VITE_BACKEND as string | undefined;
      if (!backend) {
        return;
      }

      const authKey = import.meta.env.AUTH_KEY || "ClinAxion-auth";
      const rawAuth = localStorage.getItem(authKey);
      const headers: Record<string, string> = {};
      if (rawAuth) {
        try {
          const parsed = JSON.parse(rawAuth) as { token?: string; accessToken?: string };
          const token = parsed.token ?? parsed.accessToken ?? null;
          if (token) {
            headers.Authorization = `Bearer ${token}`;
          }
        } catch {
          // Ignore malformed local auth.
        }
      }

      try {
        await fetch(`${backend.replace(/\/$/, "")}/api/posts/u/${encodeURIComponent(post.id)}`, {
          method: "GET",
          headers,
          credentials: "include",
        });
      } catch {
        // Non-blocking: opening the popup should still work if tracking fails.
      }
    };

    void markPostOpened();
  }, [open, post]);

  const submitComment = async () => {
    if (!post || !commentText.trim() || isSubmittingComment) {
      return;
    }

    const backend = import.meta.env.VITE_BACKEND as string | undefined;
    if (!backend) {
      return;
    }

    const authKey = import.meta.env.AUTH_KEY || "ClinAxion-auth";
    const rawAuth = localStorage.getItem(authKey);
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (rawAuth) {
      try {
        const parsed = JSON.parse(rawAuth) as { token?: string; accessToken?: string };
        const token = parsed.token ?? parsed.accessToken ?? null;
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
      } catch {
        // Ignore malformed local auth.
      }
    }

    setIsSubmittingComment(true);
    try {
      const response = await fetch(
        `${backend.replace(/\/$/, "")}/api/comments/post/${encodeURIComponent(post.id)}`,
        {
          method: "POST",
          headers,
          credentials: "include",
          body: JSON.stringify({ content: commentText.trim() }),
        },
      );

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error("Failed to submit comment");
      }

      const submitted = payload as {
        _id?: string;
        id?: string;
        comment?: string;
        content?: string;
        message?: string;
        createdAt?: string;
        date?: string;
        userId?: { username?: string; profilePictureUrl?: string; name?: string };
      };

      const nextComment: PostComment = {
        id: submitted._id ?? submitted.id ?? `local-${Date.now()}`,
        user:{
          username: submitted.userId?.username ?? "You",
          profilePictureUrl: submitted.userId?.profilePictureUrl ?? "",
          name: submitted.userId?.name ?? 'You',
        },
        content: submitted.content ?? commentText.trim(),
        date: submitted.createdAt ?? submitted.date ?? new Date().toISOString(),
      };

      setComments((prev) => [nextComment, ...prev]);
      setCommentText("");
      onComment(post.id);
    } catch {
      // Keep textarea open so user can retry.
    } finally {
      setIsSubmittingComment(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[98vw] sm:max-w-none h-[92vh] max-w-none border-white/10 bg-zinc-900 p-0 overflow-hidden rounded-2xl">
        {!post ? null : (
          <div className="grid grid-cols-1 md:grid-cols-[1fr_1.1fr] h-full min-h-0">
            <div className="relative bg-black overflow-hidden">
              {post.media.length > 1 ? (
                <div ref={emblaRef} className="h-full overflow-hidden">
                  <div className="flex h-full">
                    {post.media.map((media, index) => (
                      <div key={media.key ?? `${post.id}-${index}`} className="min-w-0 flex-[0_0_100%]">
                        {(media.mimeType ?? "").startsWith("video/") ? (
                          <video
                            src={media.url}
                            className="w-full h-full object-contain bg-black"
                            controls
                            playsInline
                            preload="metadata"
                          />
                        ) : (
                          <ImageWithFallback
                            src={media.url}
                            alt="Post media"
                            className="w-full h-full object-contain bg-black"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (post.media[0]?.mimeType ?? "").startsWith("video/") ? (
                <video
                  src={post.media[0]?.url}
                  className="w-full h-full object-contain bg-black"
                  controls
                  playsInline
                  preload="metadata"
                />
              ) : (
                <ImageWithFallback
                  src={post.media[0]?.url ?? ""}
                  alt="Post media"
                  className="w-full h-full object-contain bg-black"
                />
              )}
              {post.media.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="Previous media"
                    onClick={() => emblaApi?.scrollPrev()}
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-20 size-8 rounded-full bg-black/40 border border-white/20 text-white/80 hover:bg-black/60 flex items-center justify-center"
                  >
                    <ArrowBigLeftDash className="size-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next media"
                    onClick={() => emblaApi?.scrollNext()}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-20 size-8 rounded-full bg-black/40 border border-white/20 text-white/80 hover:bg-black/60 flex items-center justify-center"
                  >
                    <ArrowBigRightDash className="size-4" />
                  </button>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
                    {post.media.map((media, index) => (
                      <button
                        key={media.key ?? `${post.id}-dot-${index}`}
                        type="button"
                        onClick={() => emblaApi?.scrollTo(index)}
                        className={`size-2 rounded-full transition-colors ${
                          selectedMediaIndex === index ? "bg-white" : "bg-white/40"
                        }`}
                        aria-label={`Go to media ${index + 1}`}
                      />
                    ))}
                  </div>
                </>
              ) : null}
              <span className="absolute top-4 left-4 text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white/80">
                {post.specialties?.[0]?.name ?? post.category}
              </span>
            </div>

            <div className="flex flex-col h-full min-h-0 bg-zinc-900">
              <div className="px-7 pt-7 pb-4 border-b border-white/10">
                <div className="flex items-center gap-2 text-white/40">
                  <Calendar className="size-3.5" />
                  <span className="text-xs tracking-wide">
                    {new Date(post.date).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>

              <div className="px-7 py-5 border-b border-white/10">
                <p
                  className="text-white/90 leading-relaxed text-sm"
                  style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
                >
                  {post.content}
                </p>
              </div>

              <div className="px-7 py-4 border-b border-white/10 flex justify-center">
                <div className="inline-flex items-center rounded-full border border-white/10 bg-white/5 overflow-hidden">
                  <button
                    onClick={() => onInsight(post.id)}
                    aria-label="Mark as insightful"
                    className="flex items-center gap-2 px-5 py-2 hover:bg-amber-500/20 text-white/50 hover:text-amber-400 transition-all duration-300 group/insight"
                  >
                    <Sparkles 
                      className={`size-4 transition-all duration-300 ${
                        post.hasInsighted
                          ? "fill-amber-400 text-amber-400"
                          : "group-hover/insight:fill-amber-400/50"
                      }`}
                    />
                    <span className="text-xs font-semibold">{post.insights}</span>
                  </button>

                  <button
                    onClick={() => commentTextareaRef.current?.focus()}
                    aria-label="Comment"
                    className="flex items-center gap-2 px-5 py-2 hover:bg-sky-500/20 text-white/50 hover:text-sky-400 transition-all duration-300 group/comment"
                  >
                    <MessageCircle className="size-4 transition-all duration-300 group-hover/comment:fill-sky-400/50" />
                    <span className="text-xs font-semibold">{post.commentsCount}</span>
                  </button>

                  <button
                    onClick={() => onSave(post.id)}
                    aria-label="Save post"
                    className="flex items-center justify-center px-5 py-2 hover:bg-white/10 text-white/50 hover:text-white transition-all duration-300"
                  >
                    <Bookmark
                      className={`size-4 transition-all duration-300 ${
                        post.saved ? "fill-white text-white" : ""
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 px-7 py-3 border-b border-white/10">
                <MessageCircle className="size-3.5 text-white/30" />
                <p className="text-xs font-semibold uppercase tracking-widest text-white/30">
                  Comments
                </p>
              </div>

              <div
                className="flex-1 overflow-y-auto px-7 py-4 space-y-3"
                onScroll={(e) => {
                  const el = e.currentTarget;
                  const nearBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 80;
                  if (
                    nearBottom &&
                    hasMoreComments &&
                    !isLoadingComments &&
                    !isLoadingMoreComments
                  ) {
                    void fetchCommentsPage(commentsPage + 1);
                  }
                }}
              >
                {isLoadingComments ? (
                  <p className="text-xs text-white/30">Loading comments...</p>
                ) : comments.length === 0 ? (
                  <p className="text-xs text-white/30">No comments yet.</p>
                ) : (
                  comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                    >
                      <div className="flex items-center gap-2">
                        {comment.user?.profilePictureUrl ? (
                          <img
                            src={comment.user.profilePictureUrl}
                            alt={comment.user?.name ?? "User"}
                            className="size-7 rounded-full border border-white/15 object-cover"
                          />
                        ) : (
                          <div className="size-7 rounded-full border border-white/15 bg-white/10 flex items-center justify-center text-[10px] font-semibold text-white/80">
                            {(comment.user?.name ?? "U").slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <p className="text-xs font-semibold text-white/80">
                          {comment.user?.name ?? "Unknown"}
                        </p>
                      </div>
                      <p className="mt-1 text-sm text-white/50 leading-relaxed">{comment.content}</p>
                    </div>
                  ))
                )}

                {isLoadingMoreComments ? (
                  <p className="text-xs text-white/30 pt-2">Loading more comments...</p>
                ) : null}
              </div>

              <div className="px-7 py-4 border-t border-white/10 bg-white/[0.02]">
                <textarea
                  ref={commentTextareaRef}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  rows={3}
                  className="w-full resize-none rounded-xl border border-white/15 bg-black/20 px-3 py-2 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      void submitComment();
                    }}
                    disabled={!commentText.trim() || isSubmittingComment}
                    className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmittingComment ? "Submitting..." : "Submit"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
