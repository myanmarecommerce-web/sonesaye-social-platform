import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useIntersectionObserver } from '../../hooks/useIntersectionObserver';
import { trpc } from '../../lib/trpc';
import ReelCard from './ReelCard';
import { Spinner } from '../ui/spinner';
import { toast } from 'sonner';

interface VerticalReelScrollProps {
  feedType?: 'trending' | 'following' | 'discover';
  pageSize?: number;
}

export const VerticalReelScroll: React.FC<VerticalReelScrollProps> = ({
  feedType = 'trending',
  pageSize = 5,
}) => {
  const [reels, setReels] = useState<any[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [currentReelIndex, setCurrentReelIndex] = useState(0);
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const reelRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Fetch reels
  const reelsQuery = trpc.reels.listReels.useQuery(
    {
      limit: pageSize,
      offset,
    },
    {
      enabled: !isLoading,
    },
  );

  // Load more when reaching near bottom
  const { isVisible: shouldLoadMore } = useIntersectionObserver(
    scrollContainerRef as React.RefObject<HTMLElement>,
    { threshold: 0.8 },
  );

  // Auto-load more reels
  useEffect(() => {
    if (shouldLoadMore && hasMore && !isLoading && reels.length > 0) {
      setIsLoading(true);
      setOffset((prev) => prev + pageSize);
    }
  }, [shouldLoadMore, hasMore, isLoading, pageSize, reels.length]);

  // Update reels when query data changes
  useEffect(() => {
    if (reelsQuery.data?.items) {
      if (offset === 0) {
        setReels(reelsQuery.data.items);
      } else {
        setReels((prev) => [...prev, ...reelsQuery.data.items]);
      }
      setHasMore(reelsQuery.data.hasMore || false);
      setIsLoading(false);
    }
  }, [reelsQuery.data, offset]);

  // Handle errors
  useEffect(() => {
    if (reelsQuery.error) {
      toast.error('Failed to load reels');
      setIsLoading(false);
    }
  }, [reelsQuery.error]);

  // Scroll to reel
  const scrollToReel = useCallback((index: number) => {
    if (reelRefs.current[index]) {
      reelRefs.current[index]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
      setCurrentReelIndex(index);
    }
  }, []);

  // Handle swipe
  const handleSwipe = useCallback(() => {
    const swipeDistance = touchStart - touchEnd;
    const isSwipeUp = swipeDistance > 50;
    const isSwipeDown = swipeDistance < -50;

    if (isSwipeUp && currentReelIndex < reels.length - 1) {
      scrollToReel(currentReelIndex + 1);
    } else if (isSwipeDown && currentReelIndex > 0) {
      scrollToReel(currentReelIndex - 1);
    }
  }, [touchStart, touchEnd, currentReelIndex, reels.length, scrollToReel]);

  // Handle touch events
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientY);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    setTouchEnd(e.changedTouches[0].clientY);
    handleSwipe();
  };

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' && currentReelIndex > 0) {
        scrollToReel(currentReelIndex - 1);
      } else if (e.key === 'ArrowDown' && currentReelIndex < reels.length - 1) {
        scrollToReel(currentReelIndex + 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentReelIndex, reels.length, scrollToReel]);

  return (
    <div
      className="relative w-full h-screen bg-black overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Vertical scroll container */}
      <div
        ref={scrollContainerRef}
        className="w-full h-full overflow-y-scroll snap-y snap-mandatory scroll-smooth scrollbar-hide"
        style={{
          scrollBehavior: 'smooth',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {reels.length === 0 && !reelsQuery.isLoading ? (
          <div className="w-full h-screen flex items-center justify-center">
            <div className="text-center">
              <p className="text-white text-lg">No reels available</p>
            </div>
          </div>
        ) : (
          reels.map((reel, index) => (
            <div
              key={reel.id}
              ref={(el) => {
                reelRefs.current[index] = el;
              }}
              className="w-full h-screen snap-start flex-shrink-0"
            >
              <ReelCard reel={reel} isActive={index === currentReelIndex} />
            </div>
          ))
        )}

        {reelsQuery.isLoading && (
          <div className="w-full h-screen flex items-center justify-center">
            <Spinner className="w-12 h-12 text-white" />
          </div>
        )}
      </div>

      {/* Navigation indicators */}
      <div className="absolute right-4 top-1/2 transform -translate-y-1/2 z-10 space-y-3">
        {reels.map((_, index) => (
          <button
            key={index}
            onClick={() => scrollToReel(index)}
            className={`w-2 h-2 rounded-full transition-all ${
              index === currentReelIndex ? 'bg-white w-8' : 'bg-white/50'
            }`}
            aria-label={`Go to reel ${index + 1}`}
          />
        ))}
      </div>

      {/* Loading indicator */}
      {isLoading && (
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-10">
          <Spinner className="w-6 h-6 text-white" />
        </div>
      )}

      {/* Keyboard hint */}
      <div className="absolute bottom-4 left-4 text-white/50 text-xs hidden md:block">
        <p>↑ ↓ to navigate • Swipe to scroll</p>
      </div>
    </div>
  );
};

export default VerticalReelScroll;
