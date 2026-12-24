import { useState, useEffect } from 'react';

interface MediumArticle {
  title: string;
  link: string;
  pubDate: string;
  description: string;
  thumbnail?: string;
  guid: string;
}

export const useMedium = (username: string) => {
  const [articles, setArticles] = useState<MediumArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        // Medium's feed sends no CORS headers, so read it through rss2json.
        const feed = encodeURIComponent(`https://medium.com/feed/@${username}`);
        const response = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${feed}`);
        const data = await response.json();
        if (data.status !== 'ok') throw new Error(data.message || `HTTP ${response.status}`);
        if (live) setArticles(data.items.slice(0, 10).map(toArticle));
      } catch (err) {
        if (live) setError(err instanceof Error ? err.message : 'Unable to load articles');
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [username]);

  return { articles, loading, error };
};

const toArticle = (item: { title: string; link: string; pubDate: string; description: string; guid: string }): MediumArticle => {
  const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');
  const doc = parse(item.description);
  const text = [...doc.querySelectorAll('p')].map((p) => p.textContent).join(' ').trim();
  return {
    title: parse(item.title).body.textContent || 'Untitled',
    link: item.link,
    // rss2json returns "YYYY-MM-DD hh:mm:ss" in UTC.
    pubDate: `${item.pubDate.replace(' ', 'T')}Z`,
    description: text.length > 160 ? `${text.slice(0, 160).trimEnd()}…` : text,
    thumbnail: doc.querySelector('img[src*="cdn-images"]')?.getAttribute('src') ?? undefined,
    guid: item.guid,
  };
};
