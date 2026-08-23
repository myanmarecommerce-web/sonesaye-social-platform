export type ShareResult = 'shared' | 'copied' | 'cancelled';

export interface PostShareInput {
  postId: string;
  title?: string;
  text?: string;
  origin?: string;
}

export function getPostShareUrl(postId: string, origin?: string): string {
  const baseOrigin = origin || (typeof window !== 'undefined' ? window.location.origin : 'https://sonesaye.com');
  const url = new URL('/', baseOrigin);
  url.hash = `post-${encodeURIComponent(postId)}`;
  return url.toString();
}

async function copyText(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  if (typeof document === 'undefined') throw new Error('Clipboard is unavailable');
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  textarea.remove();
  if (!copied) throw new Error('Unable to copy the post link');
}

export async function sharePost(input: PostShareInput): Promise<ShareResult> {
  const url = getPostShareUrl(input.postId, input.origin);
  const shareData = {
    title: input.title || 'Sonesaye post',
    text: input.text || 'Check out this post on Sonesaye',
    url,
  };

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share(shareData);
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      throw error;
    }
  }

  await copyText(url);
  return 'copied';
}
