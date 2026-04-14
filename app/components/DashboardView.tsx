import { useEffect, useRef, useState } from "react";
import { Clock, Grid3x3, AlertOctagon } from "lucide-react";
import { Toaster, toast } from "sonner";
import type { Post } from "./PostCard";
import type { UserData } from "../types/app";
import { AddPostDialog } from "./AddPostDialog";
import { DashboardHeader } from "./DashboardHeader";
import { DashboardSidebar, type DashboardPage } from "./DashboardSidebar";
import { PostCard } from "./PostCard";
import { VideoPostCard } from "./posts/VideoPostCard";
import { PostPopup } from "./PostPopup";
import {
  handleCommentPost,
  handleDeletePost,
  handleInsightPost,
  handleReportPost,
  handleSavePost,
} from "./postEventHandlers";
import { EditProfileDialog } from "./EditProfileDialog";
import { ProfileHeader } from "./ProfileHeader";
import { ProgressTimeline } from "./ProgressTimeline";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

interface DashboardViewProps {
  data: UserData;
  editProfileOpen: boolean;
  isOnboardingCompleted: boolean;
  activePage?: DashboardPage;
  onNavigate?: (page: DashboardPage) => void;
  onLogout: () => void;
  onCompleteProfile: () => void;
  onEditProfileOpenChange: (open: boolean) => void;
}

const POSTS_LIMIT = 12;

const parsePostsFromPayload = (payload: unknown): unknown[] => {
  const p = payload as
    | {
        posts?: unknown[];
        items?: unknown[];
        data?: unknown[] | { posts?: unknown[]; items?: unknown[] };
      }
    | undefined;

  if (!p) {
    return [];
  }
  if (Array.isArray(p.posts)) {
    return p.posts;
  }
  if (Array.isArray(p.items)) {
    return p.items;
  }
  if (Array.isArray(p.data)) {
    return p.data;
  }
  if (p.data && typeof p.data === "object") {
    const nested = p.data as { posts?: unknown[]; items?: unknown[] };
    if (Array.isArray(nested.posts)) {
      return nested.posts;
    }
    if (Array.isArray(nested.items)) {
      return nested.items;
    }
  }
  return [];
};

const parseHasMoreFromPayload = (payload: unknown, page: number, itemCount: number): boolean => {
  const p = payload as
    | {
        hasMore?: boolean;
        hasNextPage?: boolean;
        totalPages?: number;
        page?: number;
        pagination?: {
          hasMore?: boolean;
          hasNextPage?: boolean;
          totalPages?: number;
          page?: number;
        };
        data?: {
          hasMore?: boolean;
          hasNextPage?: boolean;
          totalPages?: number;
          page?: number;
          pagination?: {
            hasMore?: boolean;
            hasNextPage?: boolean;
            totalPages?: number;
            page?: number;
          };
        };
      }
    | undefined;

  if (!p) {
    return itemCount >= POSTS_LIMIT;
  }

  const explicitHasMore =
    p.hasMore ??
    p.hasNextPage ??
    p.pagination?.hasMore ??
    p.pagination?.hasNextPage ??
    p.data?.hasMore ??
    p.data?.hasNextPage ??
    p.data?.pagination?.hasMore ??
    p.data?.pagination?.hasNextPage;

  if (typeof explicitHasMore === "boolean") {
    return explicitHasMore;
  }

  const totalPages =
    p.totalPages ??
    p.pagination?.totalPages ??
    p.data?.totalPages ??
    p.data?.pagination?.totalPages;
  const currentPage =
    p.page ??
    p.pagination?.page ??
    p.data?.page ??
    p.data?.pagination?.page ??
    page;

  if (typeof totalPages === "number") {
    return currentPage < totalPages;
  }

  return itemCount >= POSTS_LIMIT;
};

const mapPost = (post: unknown, index: number): Post | null => {
  const p = post as {
    _id?: string;
    id?: string;
    title?: string;
    description?: string;
    caption?: string;
    category?: string;
    media?: Array<{ key?: string; url?: string; mimeType?: string }> | null;
    createdAt?: string;
    date?: string;
    insights?: number;
    insightsCount?: number;
    comments?: number;
    commentsCount?: number;
    saved?: boolean;
    isSaved?: boolean;
    hasInsighted?: boolean;
    userId?: string;
    ownerId?: string;
    specialties?: Array<{ name: string }>;
  };

  const media = Array.isArray(p.media)
    ? p.media
        .filter((item): item is { key?: string; url: string; mimeType?: string } =>
          Boolean(item && typeof item.url === "string" && item.url),
        )
        .map((item) => ({
          key: item.key,
          url: item.url,
          mimeType: item.mimeType,
        }))
    : [];

  if (media.length === 0) {
    return null;
  }

  const content = p.description ?? p.caption ?? "";
  return {
    id: p._id ?? p.id ?? `post-${Date.now()}-${index}`,
    title: p.title ?? "Case",
    content,
    category: p.category ?? "Other",
    media,
    date: p.createdAt ?? p.date ?? new Date().toISOString(),
    insights: Number(p.insightsCount ?? p.insights ?? 0),
    hasInsighted: Boolean(p.hasInsighted ?? false),
    commentsCount: Number(p.commentsCount ?? p.comments ?? 0),
    saved: Boolean(p.isSaved ?? p.saved ?? false),
    isOwner: true,
    specialties: p.specialties ?? [],
  };
};

export function DashboardView({
  data,
  editProfileOpen,
  isOnboardingCompleted,
  activePage = "home",
  onNavigate,
  onLogout,
  onCompleteProfile,
  onEditProfileOpenChange,
}: DashboardViewProps) {
  const [addPostOpen, setAddPostOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [postPopupOpen, setPostPopupOpen] = useState(false);
  const [openPopupComposer, setOpenPopupComposer] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isInitialLoadingPosts, setIsInitialLoadingPosts] = useState(true);
  const [isLoadingMorePosts, setIsLoadingMorePosts] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [hasMorePosts, setHasMorePosts] = useState(true);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const activePost = selectedPost
    ? posts.find((post) => post.id === selectedPost.id) ?? selectedPost
    : null;

  const backend = import.meta.env.VITE_BACKEND as string | undefined;
  const authKey = import.meta.env.AUTH_KEY || "ClinAxion-auth";

  const getAccessToken = () => {
    const rawAuth = localStorage.getItem(authKey);
    if (!rawAuth) {
      return null;
    }
    try {
      const parsed = JSON.parse(rawAuth) as { token?: string; accessToken?: string };
      return parsed.token ?? parsed.accessToken ?? null;
    } catch {
      return null;
    }
  };

  const fetchPostsPage = async (page: number) => {
    if (!backend) {
      setIsInitialLoadingPosts(false);
      return;
    }

    if (page === 1) {
      setIsInitialLoadingPosts(true);
    } else {
      setIsLoadingMorePosts(true);
    }

    try {
      const token = getAccessToken();
      const headers: Record<string, string> = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const url = new URL(`${backend.replace(/\/$/, "")}/api/posts/me`);
      url.searchParams.set("page", String(page));
      url.searchParams.set("limit", String(POSTS_LIMIT));

      const response = await fetch(url.toString(), {
        method: "GET",
        headers,
        credentials: "include",
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const errorPayload = payload as { message?: string; error?: string };
        throw new Error(errorPayload.message || errorPayload.error || "Failed to fetch posts");
      }

      const rawPosts = parsePostsFromPayload(payload);
      const nextPosts = rawPosts
        .map((post, index) => mapPost(post, index))
        .filter((item): item is Post => item !== null);

      setPosts((prev) => {
        if (page === 1) {
          return nextPosts;
        }
        const existingIds = new Set(prev.map((item) => item.id));
        const merged = [...prev];
        for (const item of nextPosts) {
          if (!existingIds.has(item.id)) {
            merged.push(item);
          }
        }
        return merged;
      });

      setCurrentPage(page);
      setHasMorePosts(parseHasMoreFromPayload(payload, page, rawPosts.length));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to fetch posts";
      toast.error(message);
    } finally {
      setIsInitialLoadingPosts(false);
      setIsLoadingMorePosts(false);
    }
  };

  useEffect(() => {
    void fetchPostsPage(1);
  }, []);

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !hasMorePosts || isLoadingMorePosts || isInitialLoadingPosts) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (!entry?.isIntersecting) {
          return;
        }
        void fetchPostsPage(currentPage + 1);
      },
      { rootMargin: "300px 0px" },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [currentPage, hasMorePosts, isLoadingMorePosts, isInitialLoadingPosts]);

  return (
    <div className="min-h-screen bg-background lg:flex">
      <Toaster position="top-center" />

      <DashboardSidebar activePage={activePage} onNavigate={onNavigate} />

      <div className="flex-1 min-w-0">
        <DashboardHeader onLogout={onLogout} activePage={activePage} onNavigate={onNavigate} />

        <main className="max-w-4xl mx-auto px-4 py-6 pb-24">
          <div className="space-y-6">
          <ProfileHeader
            name={data.user.name}
            title={data.user.slogan}
            bio={data.user.bio}
            profilePicture={data.user.profilePicture}
            postCount={posts.length}
            onEdit={() => onEditProfileOpenChange(true)}
          />

          {!isOnboardingCompleted && (
            <Button
              type="button"
              onClick={onCompleteProfile}
              className="w-full h-12 bg-gray-700 hover:opacity-90"
            >
              <AlertOctagon className="size-4 mr-1" />
              Complete your profile
            </Button>
          )}

          <Tabs defaultValue="gallery" className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-card/50 border border-white/10">
              <TabsTrigger value="gallery" className="flex items-center gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent">
                <Grid3x3 className="size-4" />
                Gallery
              </TabsTrigger>
              <TabsTrigger value="progress" className="flex items-center gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent">
                <Clock className="size-4" />
                Progress
              </TabsTrigger>
            </TabsList>

            <button
              type="button"
              onClick={() => setAddPostOpen(true)}
              className="mt-4 w-full rounded-xl border border-dashed border-primary/40 bg-gradient-to-br from-primary/10 to-accent/10 px-4 py-4 text-left transition-all hover:border-primary/70 hover:from-primary/20 hover:to-accent/20"
            >
              <div className="flex items-center gap-3">
                <Avatar className="size-10 border border-white/10">
                  {data.user.profilePicture ? (
                    <AvatarImage src={data.user.profilePicture} alt={data.user.name || "Profile"} />
                  ) : null}
                  <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-white text-xs">
                    {(data.user.name || "U")
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .toUpperCase()
                      .slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <p className="text-md font-regular text-foreground">Start a new case</p>
              </div>
            </button>

            <TabsContent value="gallery" className="mt-6">
              {isInitialLoadingPosts ? (
                <div className="text-center py-10 text-muted-foreground">Loading your cases...</div>
              ) : posts.length === 0 ? (
                <div className="text-center py-12">
                  <div className="size-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center border border-primary/20">
                    <Grid3x3 className="size-10 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No cases yet</h3>
                  <p className="text-muted-foreground mb-6">
                    Start publishing your clinical cases to build your portfolio.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {posts.map((post) => (
                      ((post.media.length === 1 && (post.media[0]?.mimeType ?? "").startsWith("video/")) ? (
                        <VideoPostCard
                          key={post.id}
                          post={post}
                          onClick={(clickedPost) => {
                            setSelectedPost(clickedPost);
                            setOpenPopupComposer(false);
                            setPostPopupOpen(true);
                          }}
                          onDelete={(id) => handleDeletePost(id, setPosts)}
                          onInsight={(id) => handleInsightPost(id, setPosts)}
                          onComment={(id) => {
                            const targetPost = posts.find((item) => item.id === id);
                            if (!targetPost) {
                              return;
                            }
                            setSelectedPost(targetPost);
                            setOpenPopupComposer(true);
                            setPostPopupOpen(true);
                          }}
                          onSave={(id) => handleSavePost(id, setPosts)}
                          onReport={handleReportPost}
                        />
                      ) : (
                        <PostCard
                          key={post.id}
                          post={post}
                          onOpen={(clickedPost) => {
                            setSelectedPost(clickedPost);
                            setOpenPopupComposer(false);
                            setPostPopupOpen(true);
                          }}
                          onDelete={(id) => handleDeletePost(id, setPosts)}
                          onInsight={(id) => handleInsightPost(id, setPosts)}
                          onComment={(id) => {
                            const targetPost = posts.find((item) => item.id === id);
                            if (!targetPost) {
                              return;
                            }
                            setSelectedPost(targetPost);
                            setOpenPopupComposer(true);
                            setPostPopupOpen(true);
                          }}
                          onSave={(id) => handleSavePost(id, setPosts)}
                          onReport={handleReportPost}
                        />
                      ))
                    ))}
                  </div>

                  {hasMorePosts ? <div ref={loadMoreRef} className="h-8" /> : null}
                  {isLoadingMorePosts ? (
                    <div className="text-center py-4 text-sm text-muted-foreground">Loading more...</div>
                  ) : null}
                </>
              )}
            </TabsContent>

            <TabsContent value="progress" className="mt-6">
              <ProgressTimeline posts={posts} />
            </TabsContent>
          </Tabs>
          </div>
        </main>
      </div>

      <AddPostDialog
        open={addPostOpen}
        onOpenChange={setAddPostOpen}
        onAddPost={() => {
          window.location.reload();
        }}
      />

      <PostPopup
        open={postPopupOpen}
        post={activePost}
        onInsight={(id) => handleInsightPost(id, setPosts)}
        onComment={(id) => handleCommentPost(id, setPosts)}
        onSave={(id) => handleSavePost(id, setPosts)}
        openComposer={openPopupComposer}
        onComposerOpened={() => setOpenPopupComposer(false)}
        onOpenChange={(open) => {
          setPostPopupOpen(open);
          if (!open) {
            setSelectedPost(null);
            setOpenPopupComposer(false);
          }
        }}
      />

      <EditProfileDialog
        open={editProfileOpen}
        onOpenChange={onEditProfileOpenChange}
        profilePicture={data.user.profilePicture}
        name={data.user.name}
        slogan={data.user.slogan}
        bio={data.user.bio}
        onSave={() => {}}
      />
    </div>
  );
}
