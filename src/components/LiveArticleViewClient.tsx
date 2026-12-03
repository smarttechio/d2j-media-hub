"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import type { Article, ArticleComment, Author } from "@/lib/db";
import {
  ArticleCard,
  VerificationBadge,
  formatDisplayDate,
  getEffectiveFeaturedImage,
} from "./ArticleCards";
import { ShareRow } from "./CategoryListingClient";
import { ArtIllustration } from "./SvgSprite";
import { ArticleCommentsClient } from "./ArticleCommentsClient";
import {
  ArticlePhotoCarousel,
  type SliderPhotoItem,
} from "./FeaturedSliderClient";
import { AdPlacementSlot } from "./AdPlacementSlot";

const VERIFICATION_NOTES = {
  V: "Verified: the source page was opened and read by our editorial desk.",
  S: "Source text checked through a search result. Open the original to confirm.",
  D: "Demo content written to test the layout. It is not real reporting.",
};

function renderInlineFormatting(segment: string, keyPrefix: string): React.ReactNode {
  // Support **bold**, *bold*, and _italic_ inline markers safely without raw innerHTML
  const inlineRegex = /\*\*([^*]+)\*\*|\*([^*\n]+)\*|_([^_\n]+)_/g;
  const parts: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = inlineRegex.exec(segment)) !== null) {
    if (m.index > last) {
      parts.push(segment.slice(last, m.index));
    }
    if (m[1] || m[2]) {
      parts.push(<strong key={`${keyPrefix}-b-${m.index}`}>{m[1] || m[2]}</strong>);
    } else if (m[3]) {
      parts.push(<em key={`${keyPrefix}-i-${m.index}`}>{m[3]}</em>);
    }
    last = inlineRegex.lastIndex;
  }
  if (last < segment.length) {
    parts.push(segment.slice(last));
  }
  return parts.length > 0 ? parts : segment;
}

/**
 * Renders paragraph or quote text with clickable links and inline bold/italic:
 * - Markdown links: `[Click here](https://example.com)`
 * - Bare URLs: `https://example.com` or `www.example.com`
 */
export function renderRichTextWithLinks(text: string): React.ReactNode {
  if (!text) return null;

  const tokenRegex =
    /\[([^\]]+)\]\(((?:https?:\/\/|www\.|\/)[^\s)]+)\)|((?:https?:\/\/|www\.)[^\s<]+[^<.,:;"')\]\s])/gi;

  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(
        renderInlineFormatting(text.slice(lastIdx, match.index), `seg-${lastIdx}`)
      );
    }

    const mdLabel = match[1];
    const mdUrl = match[2];
    const bareUrl = match[3];

    const rawHref = mdUrl || bareUrl || "";
    const href = /^www\./i.test(rawHref) ? `https://${rawHref}` : rawHref;
    const label = mdLabel || bareUrl || rawHref;
    const isExternal = /^https?:\/\//i.test(href);

    nodes.push(
      <a
        key={`lnk-${match.index}`}
        href={href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        style={{
          color: "var(--g)",
          textDecoration: "underline",
          fontWeight: 600,
          wordBreak: "break-word",
        }}
      >
        {label}
      </a>
    );

    lastIdx = tokenRegex.lastIndex;
  }

  if (lastIdx < text.length) {
    nodes.push(renderInlineFormatting(text.slice(lastIdx), `seg-${lastIdx}`));
  }

  return nodes.length > 0 ? nodes : text;
}

/**
 * Splits a single block containing 1 to 50+ pasted paragraphs into proper semantic
 * <p>, <h2>, <blockquote>, and <ul> elements with comfortable vertical spacing.
 */
export function renderMultiParagraphBlock(
  rawText: string,
  keyPrefix: string | number
): React.ReactNode {
  if (!rawText || !rawText.trim()) return null;

  // Split by one or more line breaks so multi-paragraph pasted articles always separate cleanly
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (idx: number) => {
    if (listItems.length === 0) return;
    elements.push(
      <ul
        key={`${keyPrefix}-ul-${idx}`}
        style={{ margin: "0 0 1.2em", paddingLeft: "1.4em", lineHeight: 1.75 }}
      >
        {listItems.map((item, liIdx) => (
          <li key={liIdx} style={{ marginBottom: "0.4em" }}>
            {renderRichTextWithLinks(item)}
          </li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((line, idx) => {
    // 1. Bullet list item (- item or • item)
    if (/^([-•])\s+(.+)$/.test(line)) {
      listItems.push(line.replace(/^[-•]\s+/, ""));
      return;
    }

    flushList(idx);

    // 2. Markdown heading (# Heading, ## Heading, ### Heading)
    if (/^#{1,3}\s+(.+)$/.test(line)) {
      const headingText = line.replace(/^#{1,3}\s+/, "");
      elements.push(
        <h2 key={`${keyPrefix}-h-${idx}`} style={{ marginTop: "1.4em", marginBottom: "0.5em" }}>
          {renderRichTextWithLinks(headingText)}
        </h2>
      );
      return;
    }

    // 3. Standalone short bold subheading (*Subheading* or **Subheading**)
    if (
      line.length <= 95 &&
      /^(?:\*\*([^*]+)\*\*|\*([^*]+)\*)$/.test(line) &&
      !/[.!?]$/.test(line.replace(/\*+/g, "").trim())
    ) {
      const headingText = line.replace(/^\*+|\*+$/g, "").trim();
      elements.push(
        <h2 key={`${keyPrefix}-bh-${idx}`} style={{ marginTop: "1.4em", marginBottom: "0.5em" }}>
          {headingText}
        </h2>
      );
      return;
    }

    // 4. Blockquote (> Quote text)
    if (/^>\s*(.+)$/.test(line)) {
      const quoteText = line.replace(/^>\s*/, "");
      elements.push(
        <blockquote key={`${keyPrefix}-q-${idx}`} style={{ margin: "1.2em 0" }}>
          {renderRichTextWithLinks(quoteText)}
        </blockquote>
      );
      return;
    }

    // 5. Standard paragraph with proper bottom spacing & readable line-height
    elements.push(
      <p
        key={`${keyPrefix}-p-${idx}`}
        style={{ margin: "0 0 1.15em", lineHeight: 1.78 }}
      >
        {renderRichTextWithLinks(line)}
      </p>
    );
  });

  flushList(lines.length);
  return elements;
}

export function LiveArticleViewClient({
  slug,
  categorySlug,
  initialArticle,
  catName,
  catUrl,
  authorObj,
  initialComments,
  initialRelated,
}: {
  slug: string;
  categorySlug: string;
  initialArticle: Article | null;
  catName: string;
  catUrl: string;
  authorObj?: Author;
  initialComments: Omit<ArticleComment, "authorEmail">[];
  initialRelated: Article[];
}) {
  const [article, setArticle] = useState<Article | null>(initialArticle);
  const [comments, setComments] = useState<Omit<ArticleComment, "authorEmail">[]>(initialComments);
  const [related, setRelated] = useState<Article[]>(initialRelated);
  const [loadingLive, setLoadingLive] = useState(!initialArticle);
  const [showPublicViews, setShowPublicViews] = useState<boolean>(true);
  const [liveViews, setLiveViews] = useState<number>(initialArticle?.views || 0);

  useEffect(() => {
    let cancelled = false;
    const normSlug = (s: string) =>
      decodeURIComponent(String(s || ""))
        .trim()
        .toLowerCase()
        .replace(/-\d{4}$/, "")
        .replace(/da-wah/g, "dawah")
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "");
    const targetNorm = normSlug(slug);
    const matchesTargetSlug = (a: Article) => {
      if (!a || !a.slug) return false;
      if (a.slug === slug || a.id === slug) return true;
      const cand = normSlug(a.slug);
      if (cand === targetNorm) return true;
      return (
        targetNorm.length >= 24 &&
        (cand.startsWith(targetNorm) || targetNorm.startsWith(cand))
      );
    };

    (async () => {
      let localFound = false;
      let snapSaved: Article[] = [];

      // 1. Check browser IndexedDB & localStorage snapshots first (instant on the editor's own device)
      if (typeof window !== "undefined") {
        try {
          if ("indexedDB" in window) {
            const snap: { savedArticles?: Article[] } | null = await new Promise((resolve) => {
              try {
                const req = window.indexedDB.open("d2j_cms_idb_v1", 1);
                req.onupgradeneeded = () => {
                  if (!req.result.objectStoreNames.contains("snapshots")) {
                    req.result.createObjectStore("snapshots");
                  }
                };
                req.onsuccess = () => {
                  try {
                    const tx = req.result.transaction("snapshots", "readonly");
                    const getReq = tx.objectStore("snapshots").get("main");
                    getReq.onsuccess = () => resolve(getReq.result || null);
                    getReq.onerror = () => resolve(null);
                  } catch {
                    resolve(null);
                  }
                };
                req.onerror = () => resolve(null);
              } catch {
                resolve(null);
              }
            });
            if (Array.isArray(snap?.savedArticles)) {
              snapSaved = snap.savedArticles;
            }
          }
        } catch {
          // ignore
        }

        if (snapSaved.length === 0) {
          try {
            const raw = window.localStorage.getItem("d2j_cms_snapshot_v1");
            if (raw) {
              const parsed = JSON.parse(raw) as { savedArticles?: Article[] };
              if (Array.isArray(parsed?.savedArticles)) {
                snapSaved = parsed.savedArticles;
              }
            }
          } catch {
            // ignore
          }
        }

        const localMatch = snapSaved.find(matchesTargetSlug);
        if (!cancelled && localMatch) {
          localFound = true;
          setArticle(localMatch);
          setLoadingLive(false);
          // Re-hydrate server in background if needed
          fetch("/api/admin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "sync_public_articles",
              payload: { savedArticles: [localMatch] },
            }),
          }).catch(() => null);
        }
      }

      // 2. Fetch live article & attached pictures from /api/admin?public=1 (retry up to 3 times if cold instance)
      try {
        for (let attempt = 0; attempt < 3; attempt++) {
          if (cancelled) break;
          const res = await fetch(
            `/api/admin?public=1&slug=${encodeURIComponent(slug)}&t=${Date.now()}-${attempt}`,
            {
              cache: "no-store",
            }
          );
          if (res.ok) {
            const data = await res.json();
            const foundArt: Article | null =
              data.article ||
              (Array.isArray(data.articles)
                ? (data.articles as Article[]).find(matchesTargetSlug) || null
                : null);

            if (!cancelled && data.settings && data.settings.showPublicArticleViews !== undefined) {
              setShowPublicViews(Boolean(data.settings.showPublicArticleViews));
            }
            if (!cancelled && Array.isArray(data.comments)) {
              setComments(data.comments);
            }
            if (!cancelled && Array.isArray(data.articles)) {
              const rel = (data.articles as Article[])
                .filter((a) => !matchesTargetSlug(a))
                .slice(0, 3);
              if (rel.length > 0) setRelated(rel);
            }

            if (foundArt) {
              if (!cancelled) {
                setArticle(foundArt);
                if (typeof foundArt.views === "number") {
                  setLiveViews(foundArt.views);
                }
                setLoadingLive(false);
              }
              break;
            }
          }
          if (localFound || initialArticle) break;
          await new Promise((r) => setTimeout(r, 350));
        }
      } catch {
        // Keep initialArticle or localMatch
      } finally {
        if (!cancelled) setLoadingLive(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, initialArticle]);

  useEffect(() => {
    if (!article?.id || article.verification === "D") return;
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "pageview",
        pathname: `/news/${categorySlug}/${article.slug}`,
        articleId: article.id,
        referrer: typeof document !== "undefined" ? document.referrer : "",
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.views === "number") {
          setLiveViews(d.views);
        }
      })
      .catch(() => null);
  }, [article?.id, article?.slug, article?.verification, categorySlug]);

  if (!article) {
    if (loadingLive) {
      return (
        <div className="wrap" style={{ padding: "64px 0", textAlign: "center" }}>
          <p className="meta">Loading article report...</p>
        </div>
      );
    }
    return (
      <div className="wrap" style={{ padding: "64px 0", textAlign: "center" }}>
        <h1 style={{ fontFamily: "var(--hf)", fontSize: 28 }}>Article Not Found</h1>
        <p style={{ margin: "12px 0 24px" }}>
          This report may have been moved or is not currently published.
        </p>
        <Link href="/news" className="btn">
          Browse Latest News
        </Link>
      </div>
    );
  }

  const sliderPhotos: SliderPhotoItem[] = [];
  if (article.featuredImage) {
    sliderPhotos.push({
      url: article.featuredImage,
      caption: article.imageCaption || article.title,
    });
  }
  if (Array.isArray(article.contentBlocks)) {
    for (const blk of article.contentBlocks) {
      if (blk.type === "image" && blk.imageUrl) {
        if (!sliderPhotos.some((p) => p.url === blk.imageUrl)) {
          sliderPhotos.push({
            url: blk.imageUrl,
            caption: blk.imageCaption || article.title,
          });
        }
      } else if (blk.type === "gallery") {
        if (blk.imageUrl && !sliderPhotos.some((p) => p.url === blk.imageUrl)) {
          sliderPhotos.push({
            url: blk.imageUrl,
            caption: blk.imageCaption || article.title,
          });
        }
        if (blk.secondImageUrl && !sliderPhotos.some((p) => p.url === blk.secondImageUrl)) {
          sliderPhotos.push({
            url: blk.secondImageUrl,
            caption: blk.secondImageCaption || article.title,
          });
        }
      }
    }
  }

  return (
    <div className="wrap">
      <nav className="bc" aria-label="Breadcrumb">
        <ol>
          <li>
            <Link href="/">Home</Link>
          </li>
          <li>
            <Link href={catUrl}>{catName || categorySlug}</Link>
          </li>
          <li aria-current="page">{article.title}</li>
        </ol>
      </nav>

      <article>
        <header className="ah">
          <span className="cat">{catName || categorySlug}</span>{" "}
          <VerificationBadge type={article.verification} />
          <h1>{article.title}</h1>
          <p className="sf">{article.summary}</p>
          <div className="by">
            <span className="av">{authorObj?.avatarInitials || "D"}</span>
            <div>
              <b>{article.authorName}</b>
              {article.verification === "D"
                ? "Demo content"
                : article.sourceName
                ? `Summary of ${article.sourceName} reporting`
                : authorObj?.role || "Editorial Desk"}
            </div>
            <div>
              {article.verification === "D"
                ? "Demo content"
                : `Published ${formatDisplayDate(article.publishedAt)} · Updated ${formatDisplayDate(article.updatedAt)}`}
              <br />
              {Math.max(2, Math.ceil((article.body || []).join(" ").split(" ").length / 180))} min read
              {showPublicViews && article.verification !== "D" && (
                <span> · {(liveViews || article.views || 1).toLocaleString()} views</span>
              )}
            </div>
            <ShareRow title={article.title} />
          </div>
        </header>

        <AdPlacementSlot placement="article_top" categorySlug={categorySlug} />

        <figure className="fi">
          <div className={`art a-${article.artTheme}`}>
            <ArtIllustration
              theme={article.artTheme}
              featuredImage={getEffectiveFeaturedImage(article)}
              featuredVideo={article.featuredVideo}
              interactiveVideo={true}
              label={`Media for: ${article.title}`}
            />
          </div>
          <figcaption>
            {article.imageCaption ||
              (article.featuredVideo
                ? "Video report — D-Path to Jannah Media Hub."
                : getEffectiveFeaturedImage(article)
                ? "Photograph — D-Path to Jannah Media Hub."
                : "Illustration, not a photograph from the source. Credit: D2J design illustration.")}
          </figcaption>
        </figure>

        <div className="bd">
          {article.correctionNote && (
            <p className="upd">
              <b>Correction / Update:</b> {article.correctionNote}{" "}
              <Link href="/corrections-policy">Corrections policy</Link>
            </p>
          )}

          <p className="upd">
            <b>
              {article.verification === "D" ? "Demo content." : "Editorial verification."}
            </b>{" "}
            {VERIFICATION_NOTES[article.verification]}{" "}
            {article.sourceUrl && (
              <>
                Original:{" "}
                <a href={article.sourceUrl} target="_blank" rel="noopener noreferrer">
                  {article.sourceName || article.sourceUrl}
                </a>
                .
              </>
            )}
          </p>

          {Array.isArray(article.contentBlocks) && article.contentBlocks.length > 0
            ? article.contentBlocks.map((block, idx) => {
                if (block.type === "heading") {
                  return <h2 key={block.id || idx}>{block.text}</h2>;
                }
                if (block.type === "quote") {
                  return (
                    <blockquote key={block.id || idx}>
                      {renderRichTextWithLinks(block.text || "")}
                      {block.quoteAttribution && <cite>— {block.quoteAttribution}</cite>}
                    </blockquote>
                  );
                }
                if (block.type === "image" && block.imageUrl) {
                  return (
                    <figure key={block.id || idx} style={{ margin: "24px 0" }}>
                      <img
                        src={block.imageUrl}
                        alt={block.imageCaption || article.title}
                        loading="lazy"
                        decoding="async"
                        style={{
                          width: "100%",
                          borderRadius: 12,
                          border: "1px solid var(--bd)",
                          display: "block",
                          maxHeight: 560,
                          objectFit: "contain",
                          background: "var(--bg-2, #f5f3ec)",
                        }}
                      />
                      {block.imageCaption && <figcaption>{block.imageCaption}</figcaption>}
                    </figure>
                  );
                }
                if (block.type === "gallery" && (block.imageUrl || block.secondImageUrl)) {
                  return (
                    <div
                      key={block.id || idx}
                      className="two"
                      style={{ margin: "24px 0", alignItems: "start" }}
                    >
                      {block.imageUrl && (
                        <figure style={{ margin: 0 }}>
                          <img
                            src={block.imageUrl}
                            alt={block.imageCaption || `${article.title} — photo 1`}
                            loading="lazy"
                            decoding="async"
                            style={{
                              width: "100%",
                              aspectRatio: "4/4.6",
                              objectFit: "cover",
                              objectPosition: "center 18%",
                              borderRadius: 10,
                              border: "1px solid var(--bd)",
                              display: "block",
                            }}
                          />
                          {block.imageCaption && <figcaption>{block.imageCaption}</figcaption>}
                        </figure>
                      )}
                      {block.secondImageUrl && (
                        <figure style={{ margin: 0 }}>
                          <img
                            src={block.secondImageUrl}
                            alt={block.secondImageCaption || `${article.title} — photo 2`}
                            loading="lazy"
                            decoding="async"
                            style={{
                              width: "100%",
                              aspectRatio: "4/4.6",
                              objectFit: "cover",
                              objectPosition: "center 18%",
                              borderRadius: 10,
                              border: "1px solid var(--bd)",
                              display: "block",
                            }}
                          />
                          {block.secondImageCaption && (
                            <figcaption>{block.secondImageCaption}</figcaption>
                          )}
                        </figure>
                      )}
                    </div>
                  );
                }
                if (block.type === "video" && block.videoUrl) {
                  return (
                    <figure key={block.id || idx} style={{ margin: "24px 0" }}>
                      <div className={`art a-${article.artTheme}`}>
                        <ArtIllustration
                          theme={article.artTheme}
                          featuredVideo={block.videoUrl}
                          interactiveVideo={true}
                          label={block.imageCaption || article.title}
                        />
                      </div>
                      {block.imageCaption && <figcaption>{block.imageCaption}</figcaption>}
                    </figure>
                  );
                }
                return block.text
                  ? renderMultiParagraphBlock(block.text, block.id || idx)
                  : null;
              })
            : (article.body || []).map((paragraph, idx) =>
                renderMultiParagraphBlock(paragraph, `body-${idx}`)
              )}

          {sliderPhotos.length > 1 && (
            <ArticlePhotoCarousel photos={sliderPhotos} title={article.title} />
          )}

          <AdPlacementSlot placement="in_article" categorySlug={categorySlug} />

          {article.sourceUrl && (
            <p>
              <a
                className="btn"
                style={{ color: "#ffffff", textDecoration: "none" }}
                href={article.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Read the original report at {article.sourceName || "the source"}
              </a>
            </p>
          )}

          <div className="tags">
            {(article.tags || []).map((t) => (
              <Link key={t} className="cat" href={`/search?q=${encodeURIComponent(t)}`}>
                {t}
              </Link>
            ))}
          </div>

          <ShareRow title={article.title} />
          <p className="meta" style={{ fontSize: 12.5, marginTop: 8 }}>
            Spotted a factual error?{" "}
            <Link
              href="/contact?enquiry=Report+a+Correction"
              style={{ textDecoration: "underline" }}
            >
              Report a correction
            </Link>{" "}
            or read our{" "}
            <Link href="/corrections-policy" style={{ textDecoration: "underline" }}>
              Corrections Policy
            </Link>
            .
          </p>

          <div className="ab">
            <span className="av">{authorObj?.avatarInitials || "D"}</span>
            <div>
              <b>{article.authorName}</b>
              <p>
                {authorObj?.bio ||
                  "D-Path to Jannah Media Hub editorial desk produces verified summaries and youth-focused reporting."}
              </p>
            </div>
          </div>

          <AdPlacementSlot placement="article_bottom" categorySlug={categorySlug} />

          <ArticleCommentsClient
            articleId={article.id}
            articleSlug={article.slug}
            initialComments={comments}
          />
        </div>
      </article>

      <section className="rel">
        <div className="sh">
          <h2>Related stories</h2>
          <Link href={catUrl}>More in {catName || categorySlug}</Link>
        </div>
        <div className="grid3">
          {related.map((relArt) => (
            <ArticleCard key={relArt.id} article={relArt} />
          ))}
        </div>
      </section>
    </div>
  );
}
