import { toast } from "sonner";
import type { Dispatch, SetStateAction } from "react";
import type { Post } from "./PostCard";

type SetPosts = Dispatch<SetStateAction<Post[]>>;

const getAuthHeaders = () => {
  const authKey = import.meta.env.AUTH_KEY || "ClinAxion-auth";
  const rawAuth = localStorage.getItem(authKey);
  const headers: Record<string, string> = {};

  if (!rawAuth) {
    return headers;
  }

  try {
    const parsed = JSON.parse(rawAuth) as { token?: string; accessToken?: string };
    const token = parsed.token ?? parsed.accessToken ?? null;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Ignore parse errors and continue without auth header.
  }

  return headers;
};

export const handleDeletePost = (id: string, setPosts: SetPosts) => {
  setPosts((prev) => prev.filter((post) => post.id !== id));
};

export const handleInsightPost = async (id: string, setPosts: SetPosts) => {
  let previousInsights = 0;
  let previousHasInsighted = false;

  setPosts((prev) =>
    prev.map((post) => {
      if (post.id !== id) {
        return post;
      }

      previousInsights = post.insights;
      previousHasInsighted = Boolean(post.hasInsighted);
      const nextHasInsighted = !previousHasInsighted;

      return {
        ...post,
        hasInsighted: nextHasInsighted,
        insights: Math.max(0, post.insights + (nextHasInsighted ? 1 : -1)),
      };
    }),
  );

  const backend = import.meta.env.VITE_BACKEND as string | undefined;
  if (!backend) {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === id
          ? { ...post, insights: previousInsights, hasInsighted: previousHasInsighted }
          : post,
      ),
    );
    toast.error("Missing backend URL. Set VITE_BACKEND in your .env file.");
    return;
  }

  try {
    const response = await fetch(`${backend.replace(/\/$/, "")}/api/posts/${id}/insight`, {
      method: "POST",
      headers: getAuthHeaders(),
      credentials: "include",
    });

    const payload = (await response.json().catch(() => ({}))) as {
      message?: string;
      error?: string;
      insightsCount?: number;
      hasInsighted?: boolean;
    };

    if (!response.ok) {
      throw new Error(payload.message || payload.error || "Failed to send insight");
    }

    if (typeof payload.insightsCount === "number" || typeof payload.hasInsighted === "boolean") {
      setPosts((prev) =>
        prev.map((post) =>
          post.id === id
            ? {
                ...post,
                insights:
                  typeof payload.insightsCount === "number"
                    ? payload.insightsCount
                    : post.insights,
                hasInsighted:
                  typeof payload.hasInsighted === "boolean"
                    ? payload.hasInsighted
                    : post.hasInsighted,
              }
            : post,
        ),
      );
    }
  } catch (error) {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === id
          ? { ...post, insights: previousInsights, hasInsighted: previousHasInsighted }
          : post,
      ),
    );
    const message = error instanceof Error ? error.message : "Failed to send insight";
    toast.error(message);
  }
};

export const handleCommentPost = (id: string, setPosts: SetPosts) => {
  setPosts((prev) =>
    prev.map((post) =>
      post.id === id ? { ...post, comments: post.comments + 1 } : post,
    ),
  );
};

export const handleSavePost = async (id: string, setPosts: SetPosts) => {
  let previousSaved = false;

  setPosts((prev) =>
    prev.map((post) => {
      if (post.id !== id) {
        return post;
      }
      previousSaved = post.saved;
      return { ...post, saved: !post.saved };
    }),
  );

  const backend = import.meta.env.VITE_BACKEND as string | undefined;
  if (!backend) {
    setPosts((prev) =>
      prev.map((post) => (post.id === id ? { ...post, saved: previousSaved } : post)),
    );
    toast.error("Missing backend URL. Set VITE_BACKEND in your .env file.");
    return;
  }

  try {
    const response = await fetch(`${backend.replace(/\/$/, "")}/api/saved/${id}`, {
      method: "POST",
      headers: getAuthHeaders(),
      credentials: "include",
    });

    const payload = (await response.json().catch(() => ({}))) as {
      message?: string;
      error?: string;
      saved?: boolean;
      isSaved?: boolean;
    };

    if (!response.ok) {
      throw new Error(payload.message || payload.error || "Failed to toggle save");
    }

    if (typeof payload.saved === "boolean" || typeof payload.isSaved === "boolean") {
      setPosts((prev) =>
        prev.map((post) =>
          post.id === id
            ? { ...post, saved: payload.isSaved ?? payload.saved ?? post.saved }
            : post,
        ),
      );
    }
  } catch (error) {
    setPosts((prev) =>
      prev.map((post) => (post.id === id ? { ...post, saved: previousSaved } : post)),
    );
    const message = error instanceof Error ? error.message : "Failed to toggle save";
    toast.error(message);
  }
};

export const handleReportPost = (_id: string) => {
  toast.success("Post reported");
};
