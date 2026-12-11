"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import type { Article, Opportunity } from "@/lib/db";
import {
  ArticleCard,
  SmallArticleCard,
  OpportunityCard,
  getArticleUrl,
} from "./ArticleCards";
import { FeaturedStoriesCarousel } from "./FeaturedSliderClient";
import { ArtIllustration } from "./SvgSprite";
import { AdPlacementSlot } from "./AdPlacementSlot";

interface LocalSnap {
  savedArticles?: Article[];
  deletedArticleIds?: string[];
}

async function readBrowserCmsSnap(): Promise<LocalSnap> {
  if (typeof window === "undefined") return {};
  try {
    if ("indexedDB" in window) {
      const fromIdb = await new Promise<LocalSnap | null>((resolve) => {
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
              getReq.onsuccess = () => resolve((getReq.result as LocalSnap) || null);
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
      if (fromIdb && (fromIdb.savedArticles?.length || fromIdb.deletedArticleIds?.length)) {
        return fromIdb;
      }
    }
  } catch {
    // fallback
  }
  try {
    const raw = window.localStorage.getItem("d2j_cms_snapshot_v1");
    if (raw) return JSON.parse(raw) as LocalSnap;
  } catch {
    // ignore
  }
  return {};
}

function mergePublicArticlesWithSnap(serverArticles: Article[], snap: LocalSnap): Article[] {
  const delSet = new Set(snap.deletedArticleIds || []);
  const list = serverArticles.filter(
    (a) => a.status === "Published" && a.verification !== "D" && !delSet.has(a.id)
  );
  for (const saved of snap.savedArticles || []) {
    if (!saved || !saved.id || delSet.has(saved.id)) continue;
    const idx = list.findIndex((a) => a.id === saved.id);
    if (saved.status === "Published" && saved.verification !== "D") {
      if (idx >= 0) {
        list[idx] = { ...list[idx], ...saved };
      } else {
        list.unshift(saved);
      }
    } else if (idx >= 0) {
      list.splice(idx, 1);
    }
  }
  return list.sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));
}

export function LiveHomeViewClient({
  initialArticles,
  initialOpportunities,
}: {
  initialArticles: Article[];
  initialOpportunities: Opportunity[];
}) {
  const [allArticles, setAllArticles] = useState<Article[]>(initialArticles);
  const [opportunities, setOpportunities] = useState<Opportunity[]>(initialOpportunities);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const snap = await readBrowserCmsSnap();
      if (!cancelled && (snap.savedArticles?.length || snap.deletedArticleIds?.length)) {
        setAllArticles((prev) => mergePublicArticlesWithSnap(prev, snap));
        try {
          await fetch("/api/admin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "sync_public_articles",
              payload: {
                savedArticles: snap.savedArticles || [],
              },
            }),
          });
        } catch {
          // ignore
        }
      }

      try {
        const res = await fetch(`/api/admin?public=1&t=${Date.now()}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && Array.isArray(data.articles)) {
            if (data.cloudConfigured) {
              if (data.articles.length > 0) setAllArticles(data.articles);
            } else {
              const latestSnap = await readBrowserCmsSnap();
              const merged = mergePublicArticlesWithSnap(data.articles, latestSnap);
              if (merged.length > 0) setAllArticles(merged);
            }
          }
          if (!cancelled && Array.isArray(data.opportunities) && data.opportunities.length > 0) {
            setOpportunities(data.opportunities);
          }
        }
      } catch {
        // Keep initialArticles
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const carouselArticles =
    allArticles.filter((a) => a.featured).length >= 2
      ? allArticles.filter((a) => a.featured).slice(0, 4)
      : allArticles.slice(0, 4);
  const heroSideArticles = allArticles.slice(1, 5);
  const campusArticles = allArticles.filter((a) => a.category === "campus").slice(0, 5);
  const islamArticles = allArticles.filter((a) => a.category === "islam").slice(0, 3);
  const eduArticles = allArticles.filter((a) => a.category === "education").slice(0, 4);
  const latestArticles = allArticles.slice(0, 6);
  const mostReadArticles = [...allArticles].sort((a, b) => b.views - a.views).slice(0, 5);

  const islamTopics = [
    ["Qur’an and Tafsir", "Study guides and reflections", "/islam?topic=Qur’an+and+Tafsir"],
    ["Hadith and Sunnah", "Lessons for everyday life", "/islam?topic=Hadith+and+Sunnah"],
    ["Islamic History", "People, places and periods", "/islam?topic=Islamic+History"],
    ["Faith and Spirituality", "Character, habits and growth", "/islam?topic=Faith+and+Spirituality"],
    ["Worship and Daily Practice", "Planning ahead as a student", "/islam?topic=Worship+and+Daily+Practice"],
    ["Character and Ethics", "Ethics at work and on campus", "/islam?topic=Character+and+Ethics"],
  ];

  const miniColumns = [
    {
      title: "Business and Economy",
      slug: "business",
      articles: allArticles.filter((a) => a.category === "business").slice(0, 2),
    },
    {
      title: "Health and Well-being",
      slug: "health",
      articles: allArticles.filter((a) => a.category === "health").slice(0, 2),
    },
    {
      title: "Lifestyle",
      slug: "lifestyle",
      articles: allArticles.filter((a) => a.category === "lifestyle").slice(0, 2),
    },
    {
      title: "Opinion and Features",
      slug: "opinion",
      articles: allArticles.filter((a) => a.category === "opinion").slice(0, 2),
    },
  ];

  return (
    <>
      <div className="wrap">
        <AdPlacementSlot placement="homepage_header" />
        <div className="stat" style={{ marginTop: 18 }}>
          <b>Editorial Verification</b> Reports marked{" "}
          <span className="tg A">Verified source</span> or{" "}
          <span className="tg C">Source checked</span> summarise verified reporting and link to the
          primary source.
        </div>

        {/* Top Stories */}
        <section aria-labelledby="h-top" style={{ paddingTop: 12 }}>
          <div className="sh">
            <h2 id="h-top">Top stories</h2>
            <Link href="/news">All news</Link>
          </div>
          <div className="chh">
            {carouselArticles.length > 0 && (
              <FeaturedStoriesCarousel articles={carouselArticles} />
            )}
            <div>
              {heroSideArticles.map((art) => (
                <SmallArticleCard key={art.id} article={art} />
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Verified Opportunities Band */}
      <div className="band" style={{ margin: "10px 0" }}>
        <div className="wrap">
          <div className="sh">
            <h2>Opportunities</h2>
            <Link href="/opportunities">All opportunities</Link>
          </div>
          <div
            className="og2"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))" }}
          >
            {opportunities.slice(0, 3).map((opp) => (
              <OpportunityCard key={opp.id} opportunity={opp} />
            ))}
          </div>
          <p className="meta" style={{ marginTop: 12 }}>
            Every listing shows its status and when we last checked it. Always confirm on the
            official page.
          </p>
        </div>
      </div>

      {/* Campus and Student Life — Signature Full-Width Band */}
      <section id="campus" aria-labelledby="h-camp" style={{ padding: 0 }}>
        <div className="camp">
          <div className="wrap">
            <div className="sh">
              <h2 id="h-camp" style={{ color: "#fff" }}>
                Campus and Student Life
              </h2>
              <Link href="/campus">View all campus news</Link>
            </div>
            <div className="grid">
              {campusArticles[0] && (
                <div className="big">
                  <ArticleCard article={campusArticles[0]} showSummary />
                </div>
              )}
              {campusArticles.slice(1, 5).map((art) => (
                <ArticleCard key={art.id} article={art} />
              ))}
            </div>
            <div className="strip">
              <Link href="/campus?topic=Student+Achievements">Student achievements</Link>
              <Link href="/opportunities">Scholarships and opportunities</Link>
              <Link href="/campus?topic=Campus+Organisations">Society activities</Link>
              <Link href="/news/business">Student entrepreneurship</Link>
              <Link href="/campus?topic=Study+tips">Admissions and study tips</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Latest News + Most Read Sidebar */}
      <div className="wrap">
        <section id="latest" aria-labelledby="h-lat">
          <div className="sh">
            <h2 id="h-lat">Latest news</h2>
            <Link href="/news">More news</Link>
          </div>
          <div className="lm">
            <div className="grid3">
              {latestArticles.map((art) => (
                <ArticleCard key={art.id} article={art} />
              ))}
            </div>
            <aside className="mr" aria-label="Most read">
              <h3>Most read</h3>
              <p className="meta">Ranked by article views in the database.</p>
              {mostReadArticles.map((art, idx) => (
                <Link key={art.id} href={getArticleUrl(art)}>
                  <span className="n">{idx + 1}</span>
                  <span>{art.title}</span>
                </Link>
              ))}
              <AdPlacementSlot placement="desktop_sidebar" style={{ marginTop: 18 }} />
            </aside>
          </div>
          <AdPlacementSlot placement="homepage_between_sections" />
          <AdPlacementSlot placement="mobile_responsive" />
        </section>
      </div>

      {/* Islamic Knowledge + Ask a Scholar */}
      <div className="wrap">
        <section id="islam" aria-labelledby="h-isl">
          <div className="sh">
            <h2 id="h-isl">Islamic Knowledge</h2>
            <Link href="/islam">Explore Islam</Link>
          </div>
          <div className="cols2">
            <div>
              <div className="topics">
                {islamTopics.map(([title, desc, href]) => (
                  <Link key={title} className="topic" href={href}>
                    <b>{title}</b>
                    <span>{desc}</span>
                  </Link>
                ))}
              </div>
              <div className="ask">
                <h3>Ask a Scholar</h3>
                <p>
                  Send your question and choose whether it may be published anonymously. Every
                  question is reviewed by editors and a qualified scholar before anything is
                  published. Nothing is answered automatically.
                </p>
                <Link className="btn gold" href="/ask-a-scholar">
                  Ask a question
                </Link>{" "}
                <Link className="btn line" href="/ask-a-scholar/answers">
                  Published answers
                </Link>
              </div>
            </div>
            <div>
              {islamArticles[0] && (
                <ArticleCard article={islamArticles[0]} showSummary />
              )}
            </div>
          </div>
          <div className="grid3" style={{ marginTop: 22 }}>
            {islamArticles.map((art) => (
              <ArticleCard key={art.id} article={art} />
            ))}
          </div>
        </section>
      </div>

      {/* Education and Careers */}
      <div className="wrap">
        <section id="edu" aria-labelledby="h-edu">
          <div className="sh">
            <h2 id="h-edu">Education and Careers</h2>
            <Link href="/education">Explore Education &amp; Careers</Link>
          </div>
          <div className="cols2">
            <ul className="list">
              {opportunities.map((opp) => (
                <li key={opp.id}>
                  <span className="cat" style={{ margin: 0 }}>
                    {opp.type}
                  </span>
                  <Link href={`/opportunities/${opp.slug}`}>
                    <b>{opp.title}</b>
                  </Link>
                  <span className="tagd">
                    {opp.openClosedStatus} · Verified {opp.lastVerified}
                  </span>
                </li>
              ))}
              {eduArticles.map((art) => (
                <li key={art.id}>
                  <span className="cat" style={{ margin: 0 }}>
                    Career &amp; Study Guide
                  </span>
                  <Link href={getArticleUrl(art)}>
                    <b>{art.title}</b>
                  </Link>
                  <span className="tagd">
                    {art.verification === "D" ? "Demo guide" : "Verified"}
                  </span>
                </li>
              ))}
            </ul>
            <div className="card">
              <Link href="/opportunities" className="art a-campus" aria-label="Opportunities">
                <ArtIllustration theme="campus" label="Opportunities illustration" />
              </Link>
              <span className="cat">Opportunities · Verified</span>
              <Link href="/opportunities">
                <h3>Every opportunity card shows eligibility, deadline and an official link</h3>
              </Link>
              <p>
                Every real listing is checked against an official provider page before publishing.
                Expired or closed opportunities are clearly marked.
              </p>
              <Link className="btn line" href="/opportunities" style={{ marginTop: 8 }}>
                Browse all opportunities
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* More from D-Path */}
      <div className="wrap">
        <section aria-labelledby="h-more">
          <div className="sh">
            <h2 id="h-more">More from D-Path</h2>
          </div>
          <div className="mini">
            {miniColumns.map((col) => (
              <div key={col.slug}>
                <h3>
                  <Link href={`/news/${col.slug}`}>{col.title}</Link>
                </h3>
                {col.articles.map((a) => (
                  <Link key={a.id} href={getArticleUrl(a)}>
                    {a.title}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
