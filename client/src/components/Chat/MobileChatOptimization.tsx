import { useEffect, useState } from 'react';
import { ChevronLeft, Menu } from 'lucide-react';

interface MobileChatOptimizationProps {
  isMobile: boolean;
  showConversationList: boolean;
  onToggleList?: (show: boolean) => void;
  onBack?: () => void;
}

export function MobileChatOptimization({
  isMobile,
  showConversationList,
  onToggleList,
  onBack,
}: MobileChatOptimizationProps) {
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  // Handle swipe gestures for mobile
  useEffect(() => {
    if (!isMobile) return;

    const handleTouchStart = (e: TouchEvent) => {
      setTouchStart(e.targetTouches[0].clientX);
    };

    const handleTouchEnd = (e: TouchEvent) => {
      setTouchEnd(e.changedTouches[0].clientX);
      handleSwipe();
    };

    window.addEventListener('touchstart', handleTouchStart);
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isMobile]);

  const handleSwipe = () => {
    if (!isMobile) return;

    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe && showConversationList) {
      // Swipe left: hide conversation list
      onToggleList?.(false);
    } else if (isRightSwipe && !showConversationList) {
      // Swipe right: show conversation list
      onToggleList?.(true);
    }
  };

  // Optimize for mobile keyboard
  useEffect(() => {
    if (!isMobile) return;

    const handleResize = () => {
      // Adjust chat height when keyboard appears
      const vh = window.innerHeight * 0.01;
      document.documentElement.style.setProperty('--vh', `${vh}px`);
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => window.removeEventListener('resize', handleResize);
  }, [isMobile]);

  if (!isMobile) return null;

  return (
    <div className="md:hidden fixed top-0 left-0 right-0 bg-card border-b border-border z-40 flex items-center justify-between p-4">
      {!showConversationList && (
        <button
          onClick={onBack}
          className="p-2 hover:bg-muted rounded-lg transition-colors"
        >
          <ChevronLeft size={24} className="text-foreground" />
        </button>
      )}

      <button
        onClick={() => onToggleList?.(!showConversationList)}
        className="p-2 hover:bg-muted rounded-lg transition-colors"
      >
        <Menu size={24} className="text-foreground" />
      </button>
    </div>
  );
}

// Accessibility improvements for chat
export function ChatAccessibility() {
  useEffect(() => {
    // Announce new messages to screen readers
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.addedNodes.length) {
          const newMessage = mutation.addedNodes[0] as HTMLElement;
          if (newMessage.getAttribute('role') === 'article') {
            const announcement = newMessage.textContent;
            announceToScreenReader(`New message: ${announcement}`);
          }
        }
      });
    });

    const chatContainer = document.querySelector('[data-chat-container]');
    if (chatContainer) {
      observer.observe(chatContainer, {
        childList: true,
        subtree: true,
      });
    }

    return () => observer.disconnect();
  }, []);

  return null;
}

function announceToScreenReader(message: string) {
  const announcement = document.createElement('div');
  announcement.setAttribute('role', 'status');
  announcement.setAttribute('aria-live', 'polite');
  announcement.setAttribute('aria-atomic', 'true');
  announcement.className = 'sr-only';
  announcement.textContent = message;

  document.body.appendChild(announcement);

  setTimeout(() => {
    document.body.removeChild(announcement);
  }, 1000);
}

// Mobile-optimized message input
export function MobileMessageInput() {
  const [isComposing, setIsComposing] = useState(false);

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4">
      <div className="flex items-end gap-2">
        <input
          type="text"
          placeholder="Type a message..."
          onCompositionStart={() => setIsComposing(true)}
          onCompositionEnd={() => setIsComposing(false)}
          className="flex-1 bg-muted text-foreground placeholder-muted-foreground rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-primary text-base"
          // Prevent zoom on iOS
          style={{ fontSize: '16px' }}
        />
        <button className="p-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
          Send
        </button>
      </div>
      <p className="text-xs text-muted-foreground mt-2">
        Shift + Enter for new line
      </p>
    </div>
  );
}
