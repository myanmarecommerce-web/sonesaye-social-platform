import { useEffect, useState, RefObject } from 'react';

interface UseIntersectionObserverOptions extends IntersectionObserverInit {
  freezeOnceVisible?: boolean;
}

export function useIntersectionObserver(
  ref: RefObject<HTMLElement>,
  options: UseIntersectionObserverOptions = {},
): { isVisible: boolean } {
  const [isVisible, setIsVisible] = useState(false);
  const { freezeOnceVisible = false, ...observerOptions } = options;

  useEffect(() => {
    if (!ref.current) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        if (freezeOnceVisible) {
          observer.unobserve(entry.target);
        }
      } else if (!freezeOnceVisible) {
        setIsVisible(false);
      }
    }, observerOptions);

    observer.observe(ref.current);

    return () => {
      observer.disconnect();
    };
  }, [ref, freezeOnceVisible, observerOptions]);

  return { isVisible };
}
