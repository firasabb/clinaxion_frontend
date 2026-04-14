import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Toaster, toast } from "sonner";
import { DashboardHeader } from "./DashboardHeader";
import type { DashboardPage } from "./DashboardSidebar";
import type { Post } from "./PostCard";
import { PostCard } from "./PostCard";
import { VideoPostCard } from "./posts/VideoPostCard";
import { PostPopup } from "./PostPopup";
import { ProfileHeader } from "./ProfileHeader";
import { Button } from "./ui/button";
import {
  handleCommentPost,
  handleInsightPost,
  handleReportPost,
  handleSavePost,
} from "./postEventHandlers";

type PublicUser = {
  name: string;
  bio: string;
  slogan?: string;
  profilePicture?: string;
  username?: string;
};

const parsePosts = (payload: unknown): unknown[] => {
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
  if (Array.isArray(p.posts)) return p.posts;
  if (Array.isArray(p.items)) return p.items;
  if (Array.isArray(p.data)) return p.data;
  if (p.data && typeof p.data === "object") {
    const nested = p.data as { posts?: unknown[]; items?: unknown[] };
    if (Array.isArray(nested.posts)) return nested.posts;
    if (Array.isArray(nested.items)) return nested.items;
  }
  return [];
};

const mapPost = (post: unknown, index: number): Post | null => {
  const p = post as {
    _id?: string;
    id?: string;
    title?: string;
    description?: string;
    caption?: string;
    content?: string;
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
    specialties?: Array<{ name: string }>;
  };

  const media = Array.isArray(p.media)
    ? p.media
        .filter((item): item is { key?: string; url: string; mimeType?: string } =>
          Boolean(item && typeof item.url === "string" && item.url),
        )
        .map((item) => ({ key: item.key, url: item.url, mimeType: item.mimeType }))
    : [];

  if (media.length === 0) {
    return null;
  }

  return {
    id: p._id ?? p.id ?? `public-post-${Date.now()}-${index}`,
    title: p.title ?? "Case",
    content: p.description ?? p.caption ?? p.content ?? "",
    category: p.category ?? "Other",
    media,
    date: p.createdAt ?? p.date ?? new Date().toISOString(),
    insights: Number(p.insightsCount ?? p.insights ?? 0),
    commentsCount: Number(p.commentsCount ?? 0),
    saved: Boolean(p.isSaved ?? p.saved ?? false),
    hasInsighted: Boolean(p.hasInsighted ?? false),
    isOwner: false,
    specialties: p.specialties ?? [],
  };
};

export function PublicProfileView() {
  const navigate = useNavigate();
  const { username = "" } = useParams();
  const authKey = import.meta.env.AUTH_KEY || "ClinAxion-auth";
  const [user, setUser] = useState<PublicUser | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [postPopupOpen, setPostPopupOpen] = useState(false);
  const [openPopupComposer, setOpenPopupComposer] = useState(false);

  const activePost = useMemo(
    () => (selectedPost ? posts.find((post) => post.id === selectedPost.id) ?? selectedPost : null),
    [posts, selectedPost],
  );
  const isSignedIn = useMemo(() => {
    const rawAuth = localStorage.getItem(authKey);
    if (!rawAuth) {
      return false;
    }
    try {
      const parsed = JSON.parse(rawAuth) as { isAuthenticated?: boolean; userId?: string | null };
      return Boolean(parsed.isAuthenticated && parsed.userId);
    } catch {
      return false;
    }
  }, [authKey]);

  const handleDashboardNavigate = (page: DashboardPage) => {
    if (page === "feed") {
      navigate("/feed");
      return;
    }
    if (page === "saved") {
      navigate("/saved");
      return;
    }
    navigate("/dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem(authKey);
    toast.success("Logged out successfully");
    navigate("/");
  };

  useEffect(() => {
    const fetchProfile = async () => {
      if (!username) {
        setIsLoading(false);
        return;
      }

      const backend = import.meta.env.VITE_BACKEND as string | undefined;
      if (!backend) {
        toast.error("Missing backend URL. Set VITE_BACKEND in your .env file.");
        setIsLoading(false);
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

      setIsLoading(true);
      try {
        const response = await fetch(
          `${backend.replace(/\/$/, "")}/api/users/u/${encodeURIComponent(username)}`,
          {
            method: "GET",
            headers,
            credentials: "include",
          },
        );

        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          const err = payload as { message?: string; error?: string };
          throw new Error(err.message || err.error || "Failed to fetch profile");
        }

        const source = payload as
          | {
              name?: string;
              bio?: string;
              slogan?: string;
              profilePicture?: string;
              username?: string;
              posts?: unknown[];
              user?: {
                name?: string;
                bio?: string;
                slogan?: string;
                profilePicture?: string;
                username?: string;
              };
              data?: unknown[] | {
                user?: {
                  name?: string;
                  bio?: string;
                  slogan?: string;
                  profilePicture?: string;
                  username?: string;
                };
                posts?: unknown[];
                items?: unknown[];
              };
            }
          | undefined;

        const profileUser = source?.user ?? (source?.data && typeof source.data === "object"
          ? (source.data as { user?: PublicUser }).user
          : undefined);

        setUser({
          name: profileUser?.name ?? source?.name ?? username,
          bio: profileUser?.bio ?? source?.bio ?? "",
          slogan: profileUser?.slogan ?? source?.slogan ?? "",
          profilePicture: profileUser?.profilePicture ?? source?.profilePicture ?? "",
          username: profileUser?.username ?? source?.username ?? username,
        });

        const topLevelPosts = parsePosts(payload);
        const nestedPosts = parsePosts(
          source?.data && typeof source.data === "object" ? source.data : undefined,
        );
        const rawPosts = topLevelPosts.length > 0 ? topLevelPosts : nestedPosts;
        const mappedPosts = rawPosts
          .map((item, index) => mapPost(item, index))
          .filter((item): item is Post => item !== null);
        setPosts(mappedPosts);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch profile";
        toast.error(message);
        setUser(null);
        setPosts([]);
      } finally {
        setIsLoading(false);
      }
    };

    void fetchProfile();
  }, [username]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading profile...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Profile not found.</p>
          <Button type="button" variant="outline" onClick={() => navigate("/")}>
            Back
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Toaster position="top-center" />
      {isSignedIn ? (
        <DashboardHeader onLogout={handleLogout} activePage="home" onNavigate={handleDashboardNavigate} />
      ) : (
        <header className="bg-card/50 backdrop-blur-xl border-b border-white/10 sticky top-0 z-40">
          <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
            <h1 className="text-xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              Clinaxion
            </h1>
            <Button type="button" className="text-white bg-gradient-to-r from-purple-500 via-purple-600 to-purple-700 hover:bg-gradient-to-br focus:ring-4 focus:outline-none focus:ring-purple-300 dark:focus:ring-purple-800 font-medium rounded-base text-sm px-4 py-2.5 text-center leading-5"
              onClick={() => navigate("/")}>
              Login
            </Button>
          </div>
        </header>
      )}
      <main className="max-w-4xl mx-auto px-4 py-6 pb-24 space-y-6">
        <Button type="button" variant="ghost" onClick={() => navigate(-1)} className="hover:bg-white/5">
          <ArrowLeft className="size-4 mr-2" />
          Back
        </Button>

        <ProfileHeader
          name={user.name}
          title={user.slogan}
          bio={user.bio}
          profilePicture={user.profilePicture}
          postCount={posts.length}
        />

        {posts.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">No public posts yet.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {posts.map((post) => (
              ((post.media.length === 1 && (post.media[0]?.mimeType ?? "").startsWith("video/")) ? (
                <VideoPostCard
                  key={post.id}
                  post={post}
                  onOpen={(clickedPost) => {
                    setSelectedPost(clickedPost);
                    setOpenPopupComposer(false);
                    setPostPopupOpen(true);
                  }}
                  onDelete={() => {}}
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
                  onDelete={() => {}}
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
        )}
      </main>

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
    </div>
  );
}
