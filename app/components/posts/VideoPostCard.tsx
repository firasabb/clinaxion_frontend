import { useEffect, useRef, useState } from "react";
import { Bookmark, Lightbulb, MessageCircle, Sparkle, Sparkles, Volume2, VolumeX } from "lucide-react";
import { Card } from "./../ui/card";
import type { Post } from "./../PostCard";

interface VideoPostCardProps {
  post: Post;
  onClick: (post: Post) => void;
  onInsight: (id: string) => void;
  onComment: (id: string) => void;
  onSave: (id: string) => void;
  onDelete: (id: string) => void;
  onReport: (id: string) => void;
}

export function VideoPostCard({
  post,
  onClick,
  onDelete,
  onReport,
  onInsight,
  onComment,
  onSave,
}: VideoPostCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  // Auto-play on hover, pause on leave
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isHovered) {
      video.play().catch(() => {
        video.muted = true;
        video.play().catch(() => {});
      });
    } else {
      video.pause();
      video.currentTime = 0;
    }
  }, [isHovered]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = isMuted;
  }, [isMuted]);

  const handleMuteToggle = (e: React.MouseEvent) => {
    e.stopPropagation(); // prevent opening popup
    setIsMuted((m) => !m);
  };

  const handleActionClick = (e: React.MouseEvent, fn: () => void) => {
    e.stopPropagation(); // prevent opening popup
    fn();
  };

  const preview = post.content &&
    post.content.length > 50
      ? post.content.slice(0, 50).trimEnd() + "…"
      : post.content;

  return (
    <Card
      onClick={() => onClick(post)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="
        group relative overflow-hidden rounded-2xl border-0 cursor-pointer
        bg-zinc-900 shadow-xl shadow-black/30
        hover:shadow-2xl hover:shadow-black/50
        transition-all duration-500 ease-out
        hover:-translate-y-1
      "
    >
      <div className="relative overflow-hidden" style={{ aspectRatio: "4/5" }}>
        {/* Video */}
        <video
          ref={videoRef}
          src={post.media[0]?.url}
          className="w-full h-full object-cover"
          loop
          muted
          playsInline
        />

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent pointer-events-none" />

        {/* Top row — post */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
          <span className="
            text-[10px] font-bold uppercase tracking-widest
            px-3 py-1 rounded-full
            bg-white/10 backdrop-blur-md border border-white/20 text-white/80
          ">
            {post.specialties && post.specialties.length > 0 ? post.specialties[0].name : "General"}
          </span>
        </div>

        {/* Bottom content */}
        <div className="absolute bottom-0 left-0 right-0 p-5">
          {/* Description preview */}
          <p
            className="text-white font-bold leading-tight text-lg tracking-tight mb-3"
            style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
          >
            <span className="group-hover:hidden">{preview}</span>
            <span className="hidden group-hover:block text-sm font-normal text-white/70 leading-relaxed line-clamp-3">
              {post.content}
            </span>
          </p>

          {/* Action pill */}
          <div className="flex justify-center">
            <div className="
              inline-flex items-center
              rounded-full border border-white/10 bg-white/5
              overflow-hidden
            ">
              <button
                onClick={(e) => handleActionClick(e, () => onInsight(post.id))}
                aria-label="Mark as insightful"
                className="
                  flex items-center gap-1.5 px-4 py-1.5
                  hover:bg-amber-500/20 text-white/50 hover:text-amber-400
                  transition-all duration-300 group/insight
                "
              >
                <Sparkles
                  className={`size-3.5 transition-all duration-300 ${
                    post.insights > 0
                      ? "fill-amber-400 text-amber-400"
                      : "group-hover/insight:fill-amber-400/50"
                  }`}
                />
                <span className="text-[11px] font-semibold">{post.insights}</span>
              </button>

              <button
                onClick={(e) => handleActionClick(e, () => onComment(post.id))}
                aria-label="Comment"
                className="
                  flex items-center gap-1.5 px-4 py-1.5
                  hover:bg-sky-500/20 text-white/50 hover:text-sky-400
                  transition-all duration-300 group/comment
                "
              >
                <MessageCircle className="size-3.5 transition-all duration-300 group-hover/comment:fill-sky-400/50" />
                <span className="text-[11px] font-semibold">{post.commentsCount}</span>
              </button>

              <button
                onClick={(e) => handleActionClick(e, () => onSave(post.id))}
                aria-label="Save post"
                className="
                  flex items-center justify-center px-4 py-1.5
                  hover:bg-white/10 text-white/50 hover:text-white
                  transition-all duration-300
                "
              >
                <Bookmark
                  className={`size-3.5 transition-all duration-300 ${
                    post.saved ? "fill-white text-white" : ""
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Mute button */}
          <div className="absolute bottom-0 left-0 p-5">
            <button
                onClick={handleMuteToggle}
                aria-label={isMuted ? "Unmute" : "Mute"}
                className="
                opacity-0 group-hover:opacity-100
                p-2 rounded-full
                bg-black/40 backdrop-blur-md border border-white/10
                text-white/60 hover:text-white
                transition-all duration-300
                "
            >
                {isMuted
                ? <VolumeX className="size-3.5" />
                : <Volume2 className="size-3.5" />
                }
            </button>
        </div>
      </div>
    </Card>
  );
}