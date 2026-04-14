import { Calendar, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import type { Post } from "./PostCard";

interface ProgressTimelineProps {
  posts: Post[];
}

export function ProgressTimeline({ posts }: ProgressTimelineProps) {
  const sortedPosts = [...posts].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const stats = {
    total: posts.length,
    thisMonth: posts.filter((a) => {
      const date = new Date(a.date);
      const now = new Date();
      return (
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()
      );
    }).length,
    totalLikes: posts.reduce((sum, a) => sum + a.insights, 0),
  };

  return (
    <div className="space-y-4">
      <Card className="border-white/10 bg-gradient-to-br from-card to-card/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="size-5 text-primary" />
            Your Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-4 rounded-lg bg-gradient-to-br from-purple-500/10 to-purple-500/5 border border-purple-500/20">
              <div className="text-3xl font-bold bg-gradient-to-br from-purple-400 to-purple-600 bg-clip-text text-transparent">{stats.total}</div>
              <div className="text-sm text-muted-foreground mt-1">Total Works</div>
            </div>
            <div className="p-4 rounded-lg bg-gradient-to-br from-pink-500/10 to-pink-500/5 border border-pink-500/20">
              <div className="text-3xl font-bold bg-gradient-to-br from-pink-400 to-pink-600 bg-clip-text text-transparent">{stats.thisMonth}</div>
              <div className="text-sm text-muted-foreground mt-1">This Month</div>
            </div>
            <div className="p-4 rounded-lg bg-gradient-to-br from-cyan-500/10 to-cyan-500/5 border border-cyan-500/20">
              <div className="text-3xl font-bold bg-gradient-to-br from-cyan-400 to-cyan-600 bg-clip-text text-transparent">{stats.totalLikes}</div>
              <div className="text-sm text-muted-foreground mt-1">Total Likes</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-white/10 bg-gradient-to-br from-card to-card/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="size-5 text-accent" />
            Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {sortedPosts.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No posts yet. Start adding your work to track your progress!
              </p>
            ) : (
              sortedPosts.map((post, index) => (
                <div key={post.id} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="size-3 rounded-full bg-gradient-to-br from-primary to-accent shadow-lg shadow-primary/50" />
                    {index < sortedPosts.length - 1 && (
                      <div className="w-0.5 flex-1 bg-gradient-to-b from-primary/50 to-transparent my-1" />
                    )}
                  </div>
                  <div className="flex-1 pb-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-foreground">{post.title}</span>
                      <Badge variant="secondary" className="text-xs border-white/20">
                        {post.category}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-1">
                      {post.description}
                    </p>
                    <span className="text-xs text-muted-foreground/70">
                      {new Date(post.date).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}