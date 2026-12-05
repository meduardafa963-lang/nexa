import { UserCheck, UserPlus } from "lucide-react";

import { toggleFollowAction } from "@/app/actions/social";
import { Button } from "@/components/ui/button";

export function FollowButton({
  targetId,
  isFollowing,
}: {
  targetId: string;
  isFollowing: boolean;
}) {
  return (
    <form action={toggleFollowAction}>
      <input type="hidden" name="targetId" value={targetId} />
      <Button type="submit" size="sm" variant={isFollowing ? "secondary" : "primary"}>
        {isFollowing ? (
          <UserCheck className="size-4" aria-hidden />
        ) : (
          <UserPlus className="size-4" aria-hidden />
        )}
        {isFollowing ? "Seguindo" : "Seguir"}
      </Button>
    </form>
  );
}
