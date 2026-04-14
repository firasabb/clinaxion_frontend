import { Edit } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";

interface ProfileHeaderProps {
  name: string;
  bio: string;
  title?: string;
  postCount: number;
  profilePicture?: string;
  onEdit?: () => void;
}

export function ProfileHeader({ name, bio, title, profilePicture, postCount, onEdit }: ProfileHeaderProps) {
  return (
    <Card className="border-white/10 bg-gradient-to-br from-card via-card/80 to-primary/5">
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          
          <Avatar className="size-16 border-2 border-primary/30 ring-2 ring-primary/10">
            {profilePicture ? <AvatarImage src={profilePicture} alt={name || "Profile"} /> : null}
            <AvatarFallback className="text-xl bg-gradient-to-br from-primary to-accent text-white">
              {name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">{name}</h1>
              {onEdit ? (
                <Button size="sm" variant="ghost" onClick={onEdit} className="hover:bg-primary/10 hover:text-primary">
                  <Edit className="size-4" />
                </Button>
              ) : null}
            </div>
            {title && <p className="text-muted-foreground mb-3">{title}</p>}
            <p className="text-muted-foreground text-sm mb-3">
              {bio.length > 100 ? `${bio.slice(0, 100)}...` : bio}
            </p>
            <div className="flex items-center gap-4 text-sm">
              <div className="px-3 py-1.5 rounded bg-primary/10 border border-primary/20">
                <span className="font-semibold text-primary">{postCount}</span>
                <span className="text-muted-foreground text-sm ml-1">
                  {postCount === 1 ? " Case" : " Cases"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
