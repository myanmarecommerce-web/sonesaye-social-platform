import { useLocation } from 'wouter';
import { ArrowLeft, UserRound } from 'lucide-react';
import { trpc } from '@/lib/trpc';

type Props = {
  mode: 'followers' | 'following';
};

export default function FollowersFollowing({ mode }: Props) {
  const [location, navigate] = useLocation();

  const match = location.match(/^\/profile\/([^/]+)\/(followers|following)\/?$/);
  const userId = match?.[1] ?? '';

  const followersQuery = trpc.relationships.getFollowers.useQuery(
    { userId, limit: 20, offset: 0 },
    { enabled: !!userId && mode === 'followers' }
  );

  const followingQuery = trpc.relationships.getFollowing.useQuery(
    { userId, limit: 20, offset: 0 },
    { enabled: !!userId && mode === 'following' }
  );

  const query = mode === 'followers' ? followersQuery : followingQuery;

  const users =
    mode === 'followers'
      ? (followersQuery.data?.followers ?? [])
      : (followingQuery.data?.following ?? []);

  const title = mode === 'followers' ? 'Followers' : 'Following';

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-2xl">
        <div className="sticky top-0 z-20 flex items-center gap-3 border-b bg-background/95 px-4 py-3 backdrop-blur">
          <button
            type="button"
            onClick={() => navigate(`/profile/${userId}`)}
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-muted"
            aria-label="Back to profile"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <h1 className="text-xl font-semibold">{title}</h1>
        </div>

        {query.isLoading && (
          <div className="space-y-3 p-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="flex animate-pulse items-center gap-3 rounded-xl border bg-card p-4"
              >
                <div className="h-12 w-12 rounded-full bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-32 rounded bg-muted" />
                  <div className="h-3 w-24 rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        )}

        {query.isError && (
          <div className="p-6 text-center">
            <p className="text-destructive">
              Failed to load {title.toLowerCase()}.
            </p>
          </div>
        )}

        {!query.isLoading && !query.isError && users.length === 0 && (
          <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <UserRound className="h-8 w-8 text-muted-foreground" />
            </div>
            <h2 className="text-lg font-semibold">
              No {title.toLowerCase()} yet
            </h2>
          </div>
        )}

        {!query.isLoading && !query.isError && users.length > 0 && (
          <div className="divide-y">
            {users.map((user) => {
              const name =
                user.displayName ||
                user.username ||
                'User';

              return (
                <button
                  type="button"
                  key={user.id}
                  onClick={() => navigate(`/profile/${user.id}`)}
                  className="flex w-full items-center gap-3 bg-card px-4 py-4 text-left transition-colors hover:bg-muted/50"
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={name}
                      className="h-12 w-12 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-muted">
                      <UserRound className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-foreground">
                      {name}
                    </div>

                    {user.username && (
                      <div className="truncate text-sm text-muted-foreground">
                        @{user.username}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
