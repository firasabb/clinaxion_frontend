import { useCallback, useEffect, useState } from "react";
import { Bookmark, Calendar, Flag, Sparkles, MessageCircle, Trash2, ArrowBigRightDash, ArrowBigLeftDash } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { Card } from "./ui/card";

export interface PostMedia {
  key?: string;
  url: string;
  mimeType?: string;
}

export interface Post {
  id: string;
  title?: string;
  content?: string;
  media: PostMedia[];
  category: string;
  date: string;
  insights: number;
  hasInsighted?: boolean;
  commentsCount: number;
  saved: boolean;
  isOwner: boolean;
  specialties?: Array<{ name: string }>;
}

interface PostCardProps {
  post: Post;
  onOpen: (post: Post) => void;
  onDelete: (id: string) => void;
  onReport: (id: string) => void;
  onInsight: (id: string) => void;
  onComment: (id: string) => void;
  onSave: (id: string) => void;
}

export function PostCard({ post, onOpen, onDelete, onReport, onInsight, onComment, onSave }: PostCardProps) {
  const preview = (post.content?.length ?? 0) > 100
    ? `${post.content!.slice(0, 100).trimEnd()}...`
    : post.content ?? "";
  const primaryMedia = post.media[0];
  const isCarousel = post.media.length > 1;
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false });
  const [selectedIndex, setSelectedIndex] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) {
      return;
    }
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) {
      return;
    }
    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    setSelectedIndex(0);
    emblaApi?.scrollTo(0, true);
  }, [emblaApi, post.id]);

  const renderMedia = (media: PostMedia, mediaIndex: number) => {
    const mediaIsVideo = (media.mimeType ?? "").startsWith("video/");
    if (mediaIsVideo) {
      return (
        <video
          key={media.key ?? `${post.id}-video-${mediaIndex}`}
          src={media.url}
          className="
            w-full h-full object-cover
            transition-transform duration-700 ease-out
          "
          muted
          playsInline
          preload="metadata"
        />
      );
    }

    return (
      <ImageWithFallback
        key={media.key ?? `${post.id}-image-${mediaIndex}`}
        src={media.url}
        alt={preview}
        className="
          w-full h-full object-cover
          
          transition-transform duration-700 ease-out
        "
      />
    );
  };

  return (
    <Card
      onClick={() => onOpen(post)}
      className="
        group relative overflow-hidden rounded-2xl border-0 cursor-pointer
        bg-zinc-900 shadow-xl shadow-black/30
        hover:shadow-2xl hover:shadow-black/50
        transition-all duration-500 ease-out
        hover:-translate-y-1
      "
    >
      <div className="relative overflow-hidden" style={{ aspectRatio: "4/5" }}>
        {primaryMedia ? (
          isCarousel ? (
            <div ref={emblaRef} className="h-full overflow-hidden">
              <div className="flex h-full">
                {post.media.map((media, index) => (
                  <div key={media.key ?? `${post.id}-${index}`} className="min-w-0 flex-[0_0_100%]">
                    {renderMedia(media, index)}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            renderMedia(primaryMedia, 0)
          )
        ) : (
          <div className="w-full h-full bg-zinc-800" />
        )}

        {isCarousel ? (
          <>
            <button
              type="button"
              aria-label="Previous media"
              onClick={(e) => {
                e.stopPropagation();
                emblaApi?.scrollPrev();
              }}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-20 size-7 rounded-full bg-black/40 border border-white/20 text-white/80 hover:bg-black/60 flex items-center justify-center"
            >
              <ArrowBigLeftDash className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label="Next media"
              onClick={(e) => {
                e.stopPropagation();
                emblaApi?.scrollNext();
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-20 size-7 rounded-full bg-black/40 border border-white/20 text-white/80 hover:bg-black/60 flex items-center justify-center"
            >
              <ArrowBigRightDash className="size-3.5" />
            </button>
          </>
        ) : null}

        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

        <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
          <span
            className="
              text-[10px] font-bold uppercase tracking-widest
              px-3 py-1 rounded-full
              bg-white/10 backdrop-blur-md border border-white/20
              text-white/80
            "
          >
            {post.specialties?.[0]?.name ?? post.category}
          </span>
          {post.isOwner ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(post.id);
              }}
              aria-label="Delete post"
              className="
                opacity-0 group-hover:opacity-100
                p-2 rounded-full
                bg-black/40 backdrop-blur-md border border-white/10
                text-white/60 hover:text-red-400 hover:border-red-500/40 hover:bg-red-500/10
                transition-all duration-300
              "
            >
              <Trash2 className="size-3.5" />
            </button>
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onReport(post.id);
              }}
              aria-label="Report post"
              className="
                opacity-0 group-hover:opacity-100
                p-2 rounded-full
                bg-black/40 backdrop-blur-md border border-white/10
                text-white/60 hover:text-orange-400 hover:border-orange-500/40 hover:bg-orange-500/10
                transition-all duration-300
              "
            >
              <Flag className="size-3.5" />
            </button>
          )}
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-5">
          <div className="flex items-center gap-1.5 mb-2.5">
            <Calendar className="size-3 text-white/40" />
            <span className="text-[11px] text-white/40 tracking-wide">
              {new Date(post.date).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </div>

          <p
            className="
              text-white font-bold leading-tight
              text-lg tracking-tight mb-2
              transition-all duration-500 ease-out
            "
            style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
          >
            <span className="group-hover:hidden">{preview}</span>
            <span className="hidden group-hover:block text-sm font-normal text-white/70 leading-relaxed line-clamp-3">
              {post.content}
            </span>
          </p>

          <div className="mt-3 pt-3 border-t border-white/10 flex justify-center">
            <div
              className="
                inline-flex items-center justify-center
                rounded-full border border-white/10 bg-white/5
                overflow-hidden mx-auto
              "
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onInsight(post.id);
                }}
                aria-label="Mark as insightful"
                className="
                  flex items-center gap-1.5
                  px-4 py-1.5
                  hover:bg-purple-500/20
                  text-white/50 hover:text-purple-400
                  transition-all duration-300
                  group/insight
                "
              >
                <Sparkles 
                  className={`
                    size-3.5 transition-all duration-300
                    ${post.hasInsighted
                      ? "fill-amber-400 text-amber-400"
                      : "group-hover/insight:fill-amber-400/50"
                    }
                  `}
                />
                <span className="text-[11px] font-semibold">{post.insights}</span>
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onComment(post.id);
                }}
                aria-label="Comment"
                className="
                  flex items-center gap-1.5
                  px-4 py-1.5
                  hover:bg-sky-500/20
                  text-white/50 hover:text-sky-400
                  transition-all duration-300
                  group/comment
                "
              >
                <MessageCircle className="size-3.5 transition-all duration-300 group-hover/comment:fill-sky-400/50" />
                <span className="text-[11px] font-semibold">{post.commentsCount}</span>
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSave(post.id);
                }}
                aria-label="Save post"
                className="
                  flex items-center justify-center
                  px-4 py-1.5
                  hover:bg-white/10
                  text-white/50 hover:text-white
                  transition-all duration-300
                "
              >
                <Bookmark
                  className={`
                    size-3.5 transition-all duration-300
                    ${post.saved ? "fill-white text-white" : ""}
                  `}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
