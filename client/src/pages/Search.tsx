import { useState, useCallback, useEffect } from 'react';
import { SonesayeLayout } from '@/components/SonesayeLayout';
import { Avatar } from '@/components/Avatar';
import { PostCard } from '@/components/Feed/PostCard';
import { useAuth } from '@/contexts/AuthContext';
import { trpc } from '@/lib/trpc';
import { Skeleton } from '@/components/ui/skeleton';
import { Search as SearchIcon, TrendingUp, Clock, X } from 'lucide-react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';

export default function Search() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState<'all' | 'users' | 'posts'>('all');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
  }, []);

  // Search query
  const { data: searchResults, isLoading: searchLoading } = trpc.search.search.useQuery(
    { query, type: searchType, limit: 20 },
    { enabled: query.length > 0 }
  );

  // Trending searches
  const { data: trending, isLoading: trendingLoading } = trpc.search.getTrendingSearches.useQuery(
    { limit: 5 },
    { enabled: query.length === 0 }
  );

  const handleSearch = useCallback((searchQuery: string) => {
    setQuery(searchQuery);
    if (searchQuery.length > 0) {
      // Save to recent searches
      const updated = [searchQuery, ...recentSearches.filter(s => s !== searchQuery)].slice(0, 5);
      setRecentSearches(updated);
      localStorage.setItem('recentSearches', JSON.stringify(updated));
    }
  }, [recentSearches]);

  const handleClearRecent = useCallback(() => {
    setRecentSearches([]);
    localStorage.removeItem('recentSearches');
  }, []);

  const handleRemoveRecent = useCallback((search: string) => {
    const updated = recentSearches.filter(s => s !== search);
    setRecentSearches(updated);
    localStorage.setItem('recentSearches', JSON.stringify(updated));
  }, [recentSearches]);

  return (
    <SonesayeLayout>
      <div className="container mx-auto max-w-2xl px-4 py-4">
        {/* Search Bar */}
        <div className="mb-6 sticky top-0 z-10 bg-background pt-4 pb-2">
          <div className="relative">
            <SearchIcon className="absolute left-3 top-3 text-muted-foreground" size={20} />
            <input
              type="text"
              placeholder="Search users, posts, hashtags..."
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full bg-muted text-foreground placeholder-muted-foreground rounded-full pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
              autoFocus
            />
          </div>

          {/* Search Type Tabs */}
          {query.length > 0 && (
            <div className="flex gap-4 mt-4 border-b border-border">
              <button
                onClick={() => setSearchType('all')}
                className={`pb-2 font-medium transition-colors ${
                  searchType === 'all'
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setSearchType('users')}
                className={`pb-2 font-medium transition-colors ${
                  searchType === 'users'
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Users
              </button>
              <button
                onClick={() => setSearchType('posts')}
                className={`pb-2 font-medium transition-colors ${
                  searchType === 'posts'
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Posts
              </button>
            </div>
          )}
        </div>

        {/* Search Results */}
        {query.length > 0 ? (
          searchLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="w-full h-20 rounded-lg" />
              ))}
            </div>
          ) : searchResults && searchResults.length > 0 ? (
            <div className="space-y-4">
              {searchResults.map((result: any) => {
                if (result.type === 'user') {
                  return (
                    <div
                      key={result.id}
                      onClick={() => navigate(`/profile/${result.id}`)}
                      className="bg-card rounded-lg border border-border p-4 cursor-pointer hover:bg-muted transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar name={result.name} src={result.avatar} size="md" />
                        <div className="flex-1">
                          <p className="font-semibold text-foreground">{result.name}</p>
                          <p className="text-sm text-muted-foreground">@{result.username}</p>
                          {result.bio && <p className="text-sm text-muted-foreground mt-1">{result.bio}</p>}
                        </div>
                        {result.isFollowing ? (
                          <span className="text-xs font-medium text-muted-foreground">Following</span>
                        ) : (
                          <button className="px-3 py-1 bg-primary text-primary-foreground rounded-full text-xs font-medium hover:bg-primary/90 transition-colors">
                            Follow
                          </button>
                        )}
                      </div>
                    </div>
                  );
                } else if (result.type === 'post') {
                  return (
                    <PostCard
                      key={result.id}
                      id={result.id}
                      author={{
                        id: result.authorId,
                        name: result.authorName,
                        avatar: result.authorAvatar,
                      }}
                      content={result.content}
                      image={result.image}
                      createdAt={new Date(result.createdAt)}
                      likes={result.likes}
                      comments={result.comments}
                      shares={result.shares}
                      isLiked={result.isLiked}
                    />
                  );
                }
                return null;
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="text-4xl mb-3">🔍</div>
              <p className="text-muted-foreground">No results found for "{query}"</p>
            </div>
          )
        ) : (
          // Empty State - Show Recent & Trending
          <div className="space-y-6">
            {/* Recent Searches */}
            {recentSearches.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Clock size={18} className="text-muted-foreground" />
                    <h3 className="font-semibold text-foreground">Recent</h3>
                  </div>
                  <button
                    onClick={handleClearRecent}
                    className="text-xs text-primary hover:underline"
                  >
                    Clear all
                  </button>
                </div>
                <div className="space-y-2">
                  {recentSearches.map((search) => (
                    <div
                      key={search}
                      className="flex items-center justify-between p-3 bg-card rounded-lg border border-border hover:bg-muted transition-colors group"
                    >
                      <button
                        onClick={() => handleSearch(search)}
                        className="flex-1 text-left text-foreground hover:text-primary transition-colors"
                      >
                        {search}
                      </button>
                      <button
                        onClick={() => handleRemoveRecent(search)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={16} className="text-muted-foreground hover:text-foreground" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Trending Searches */}
            {trendingLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="w-full h-12 rounded-lg" />
                ))}
              </div>
            ) : trending && trending.length > 0 ? (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp size={18} className="text-accent" />
                  <h3 className="font-semibold text-foreground">Trending</h3>
                </div>
                <div className="space-y-2">
                  {trending.map((item: any) => (
                    <button
                      key={item.id}
                      onClick={() => handleSearch(item.query)}
                      className="w-full text-left p-3 bg-card rounded-lg border border-border hover:bg-muted transition-colors"
                    >
                      <p className="font-semibold text-foreground">{item.query}</p>
                      <p className="text-xs text-muted-foreground">{item.count} searches</p>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </SonesayeLayout>
  );
}
