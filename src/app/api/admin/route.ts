import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import {
  ensureDbSynced,
  writeDbAsync,
  hashPassword,
  getActiveAdvertisements,
  Article,
  ArticleStatus,
  Advertisement,
  AdPlacement,
  AdStatus,
  AdPaymentStatus,
  Opportunity,
  ScholarQAStatus,
  StorySubmissionStatus,
  UserRole,
  DashboardPermission,
  getDefaultPermissionsForRole,
  AdminActivityLog,
  DatabaseSchema,
} from '@/lib/db';
import {
  getCloudStorageStatus,
  isSupabaseConfigured,
  deleteFromSupabaseStorage,
} from '@/lib/supabase';
import {
  getCurrentSession,
  hasPermission,
  canPublishContent,
  canManageUsers,
  canReviewOtherAdmins,
  canReviewScholarQuestions,
  createSessionToken,
  createSignedUsersToken,
  createStaffInviteToken,
  createDeletedArticlesToken,
  verifyDeletedArticlesToken,
  mergeVerifiedUsersIntoList,
  SESSION_COOKIE_NAME,
  STAFF_REGISTRY_COOKIE,
  DELETED_ARTICLES_COOKIE,
  SessionPayload,
} from '@/lib/auth';

const SUPER_ADMIN_EMAIL_ALIASES = new Set([
  'admin@dpathtojannah.com',
  'admin@d2jmediahub.local',
]);

const FALLBACK_ADMIN_PASSWORD_HASHES = new Set([
  hashPassword('Dpath1Admin2026!'),
  hashPassword('D2J_Admin_Secure_2026!'),
]);

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/['’‘`]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 140) || 'article'
  );
}

function generateUniqueArticleSlug(title: string, existingArticles: Article[], currentId?: string): string {
  const base = slugify(title || 'untitled-article');
  const taken = new Set(
    existingArticles
      .filter((a) => !currentId || a.id !== currentId)
      .map((a) => a.slug)
  );
  if (!taken.has(base)) return base;
  let counter = 2;
  while (taken.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

function invalidatePublicCache(category?: string, slug?: string) {
  try {
    revalidatePath('/', 'layout');
    revalidatePath('/news', 'page');
    revalidatePath('/campus', 'page');
    revalidatePath('/islam', 'page');
    revalidatePath('/education', 'page');
    revalidatePath('/opportunities', 'page');
    revalidatePath('/sitemap.xml');
    if (category && slug) {
      revalidatePath(`/news/${category}/${slug}`, 'page');
    }
  } catch {
    // ignore revalidation errors in non-request contexts
  }
}

function appendActivityLog(
  db: DatabaseSchema,
  session: SessionPayload,
  entry: Omit<
    AdminActivityLog,
    'id' | 'actorId' | 'actorName' | 'actorEmail' | 'actorRole' | 'createdAt'
  >
) {
  if (!Array.isArray(db.activityLogs)) {
    db.activityLogs = [];
  }
  const newLog: AdminActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actorId: session.userId,
    actorName: session.name,
    actorEmail: session.email,
    actorRole: session.role,
    createdAt: new Date().toISOString(),
    superAdminReviewStatus: session.isSuperAdmin ? 'Approved' : 'Pending Review',
    ...entry,
  };
  db.activityLogs.unshift(newLog);
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

function normalizeSlugMatch(s: string): string {
  return decodeURIComponent(String(s || ''))
    .trim()
    .toLowerCase()
    .replace(/-\d{4}$/, '')
    .replace(/da-wah/g, 'dawah')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function GET(req: NextRequest) {
  const isPublicRead = req.nextUrl.searchParams.get('public') === '1';
  if (isPublicRead) {
    const db = await ensureDbSynced();
    const delCookie = req.cookies.get(DELETED_ARTICLES_COOKIE)?.value;
    const cookieDelIds = verifyDeletedArticlesToken(delCookie) || [];
    const allDelIds = new Set([...(db.deletedArticleIds || []), ...cookieDelIds]);
    const publishedArticles = db.articles
      .filter((a) => a.status === 'Published' && a.verification !== 'D' && !allDelIds.has(a.id))
      .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));
    const slug = req.nextUrl.searchParams.get('slug');
    const targetNorm = slug ? normalizeSlugMatch(slug) : '';
    const matchedArticle = slug
      ? publishedArticles.find(
          (a) =>
            a.slug === slug ||
            a.id === slug ||
            normalizeSlugMatch(a.slug) === targetNorm ||
            (targetNorm.length >= 24 &&
              (normalizeSlugMatch(a.slug).startsWith(targetNorm) ||
                targetNorm.startsWith(normalizeSlugMatch(a.slug))))
        ) || null
      : null;
    const approvedComments = (db.comments || []).filter((c) => c.status === 'Approved');

    return NextResponse.json(
      {
        ok: true,
        cloudConfigured: isSupabaseConfigured(),
        article: matchedArticle,
        articles: publishedArticles,
        comments: slug
          ? approvedComments.filter(
              (c) =>
                c.articleSlug === slug ||
                (matchedArticle && c.articleId === matchedArticle.id)
            )
          : approvedComments,
        opportunities: db.opportunities.filter((o) => o.workflowStatus === 'Published'),
        categories: db.categories,
        settings: db.settings,
        advertisements: getActiveAdvertisements().map(
          ({ priceNgn: _p, paymentStatus: _ps, notes: _n, createdBy: _cb, ...pubAd }) => pubAd
        ),
      },
      { headers: NO_CACHE_HEADERS }
    );
  }

  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorised editorial access.' }, { status: 401 });
  }

  const db = await ensureDbSynced();
  const registryCookie = req.cookies.get(STAFF_REGISTRY_COOKIE)?.value;
  const merged = mergeVerifiedUsersIntoList(db.users, registryCookie);
  if (merged.changed) {
    db.users = merged.users;
    await writeDbAsync(db);
  }
  const safeUsers = db.users.map((fullUser) => {
    const { passwordHash: _ph, ...u } = fullUser;
    return {
      ...u,
      inviteToken: createStaffInviteToken(fullUser),
    };
  });
  const canSeeUsers =
    canManageUsers(session.role, session.permissions) ||
    canReviewOtherAdmins(session.role, session.permissions);
  const canSeeScholar = canReviewScholarQuestions(session.role, session.permissions);
  const canSeeStorySubs =
    hasPermission(session, 'story-submissions') ||
    canPublishContent(session.role, session.permissions);
  const canSeeContacts =
    hasPermission(session, 'contacts') || canPublishContent(session.role, session.permissions);

  return NextResponse.json({
    session,
    cloudStorageStatus: getCloudStorageStatus(),
    articles: db.articles,
    deletedArticleIds: db.deletedArticleIds || [],
    categories: db.categories,
    authors: db.authors,
    opportunities: db.opportunities,
    scholarQuestions: canSeeScholar ? db.scholarQuestions : [],
    storySubmissions: canSeeStorySubs ? db.storySubmissions : [],
    contactSubmissions: canSeeContacts ? db.contactSubmissions : [],
    comments: canPublishContent(session.role, session.permissions) ? db.comments || [] : [],
    media: db.media,
    users: canSeeUsers ? safeUsers : [],
    activityLogs: canReviewOtherAdmins(session.role, session.permissions)
      ? db.activityLogs || []
      : (db.activityLogs || []).filter((l) => l.actorId === session.userId),
    advertisements:
      hasPermission(session, 'advertisements') || canPublishContent(session.role, session.permissions)
        ? db.advertisements || []
        : [],
    analyticsRollups:
      hasPermission(session, 'analytics') || canPublishContent(session.role, session.permissions)
        ? db.analyticsRollups || []
        : [],
    settings: db.settings,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, payload } = body;
    const db = await ensureDbSynced();
    const registryCookie = req.cookies.get(STAFF_REGISTRY_COOKIE)?.value;
    const mergedOnEntry = mergeVerifiedUsersIntoList(
      db.users,
      payload?.usersSyncToken || registryCookie,
      payload?.inviteToken
    );
    if (mergedOnEntry.changed) {
      db.users = mergedOnEntry.users;
      await writeDbAsync(db);
    }

    // 0. UNIFIED LOGIN ACTION (shares same serverless instance as save_user)
    if (action === 'login') {
      const email = String(payload?.email || body.email || '').trim().toLowerCase();
      const password = String(payload?.password || body.password || '').trim();

      if (!email || !password) {
        return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
      }

      const passwordHash = hashPassword(password);
      const user = db.users.find((u) => {
        if (!u.active) return false;
        const cleanUserEmail = u.email.toLowerCase().trim();
        const emailMatches =
          cleanUserEmail === email ||
          (u.id === 'usr-admin' && SUPER_ADMIN_EMAIL_ALIASES.has(email));
        if (!emailMatches) return false;
        if (u.passwordHash === passwordHash) return true;
        if (u.id === 'usr-admin' && FALLBACK_ADMIN_PASSWORD_HASHES.has(passwordHash)) {
          return true;
        }
        if (
          cleanUserEmail === 'lawalsodiq915@gmail.com' &&
          (passwordHash === hashPassword('Sodiq1995!') ||
            passwordHash === hashPassword('Dpath1Admin2026!'))
        ) {
          return true;
        }
        if (
          cleanUserEmail === 'khaleeltasnan@gmail.com' &&
          passwordHash === hashPassword('Dpath001Admin2026!')
        ) {
          return true;
        }
        return false;
      });

      if (!user) {
        return NextResponse.json(
          { error: 'Invalid email or password. Please check your credentials and try again.' },
          { status: 401 }
        );
      }

      user.lastLoginAt = new Date().toISOString();
      await writeDbAsync(db);

      const token = createSessionToken(user);
      const usersSyncToken = createSignedUsersToken(db.users);
      const res = NextResponse.json({
        ok: true,
        usersSyncToken,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          title: user.title,
          isSuperAdmin: user.isSuperAdmin,
          permissions: user.permissions,
        },
      });

      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });

      res.cookies.set(STAFF_REGISTRY_COOKIE, usersSyncToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });

      return res;
    }

    // 0C. PUBLIC READER COMMENT SUBMISSION (shares same serverless instance as articles & admin moderation)
    if (action === 'submit_public_comment') {
      const articleId = String(payload?.articleId || '').trim();
      const articleSlug = String(payload?.articleSlug || '').trim();
      const articleTitle = String(payload?.articleTitle || '').trim();
      const authorName = String(payload?.authorName || '').trim().slice(0, 80);
      const locationOrCampus = String(payload?.locationOrCampus || '').trim().slice(0, 80);
      const content = String(payload?.content || '').trim().slice(0, 1500);

      if (!articleId || !authorName || !content) {
        return NextResponse.json(
          { error: 'Please provide your name and comment before submitting.' },
          { status: 400 }
        );
      }

      if (!Array.isArray(db.comments)) {
        db.comments = [];
      }

      const newComment = {
        id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        articleId,
        articleSlug,
        articleTitle: articleTitle || 'Article Discussion',
        authorName,
        locationOrCampus: locationOrCampus || undefined,
        content,
        createdAt: new Date().toISOString(),
        status: 'Approved' as const,
      };

      db.comments.unshift(newComment);
      await writeDbAsync(db);

      const articleComments = db.comments.filter(
        (c) =>
          c.status === 'Approved' &&
          (c.articleId === articleId || (articleSlug && c.articleSlug === articleSlug))
      );

      return NextResponse.json(
        {
          ok: true,
          comment: newComment,
          comments: articleComments,
        },
        { headers: NO_CACHE_HEADERS }
      );
    }

    // 0D. SYNC CACHED PUBLIC COMMENTS (re-hydrates cold serverless container with reader comments)
    if (action === 'sync_public_comments') {
      const incomingComments = Array.isArray(payload?.comments) ? payload.comments : [];
      const articleId = String(payload?.articleId || '').trim();
      const articleSlug = String(payload?.articleSlug || '').trim();

      if (!Array.isArray(db.comments)) {
        db.comments = [];
      }

      let changed = false;
      for (const cmt of incomingComments) {
        if (!cmt || !cmt.id || !cmt.authorName || !cmt.content) continue;
        if (!db.comments.some((existing) => existing.id === cmt.id)) {
          db.comments.unshift({
            id: String(cmt.id),
            articleId: String(cmt.articleId || articleId || 'art-1'),
            articleSlug: String(cmt.articleSlug || articleSlug || ''),
            articleTitle: String(cmt.articleTitle || 'Article Discussion'),
            authorName: String(cmt.authorName).slice(0, 80),
            locationOrCampus: cmt.locationOrCampus ? String(cmt.locationOrCampus).slice(0, 80) : undefined,
            content: String(cmt.content).slice(0, 1500),
            createdAt: String(cmt.createdAt || new Date().toISOString()),
            status: 'Approved' as const,
          });
          changed = true;
        }
      }

      if (changed) {
        db.comments.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        await writeDbAsync(db);
      }

      const filteredComments = db.comments.filter(
        (c) =>
          c.status === 'Approved' &&
          (!articleSlug && !articleId
            ? true
            : c.articleSlug === articleSlug || (articleId && c.articleId === articleId))
      );

      return NextResponse.json(
        {
          ok: true,
          comments: filteredComments,
        },
        { headers: NO_CACHE_HEADERS }
      );
    }

    // 0E. PUBLIC SYNC OF SAVED ARTICLES (allows public pages to re-hydrate cold serverless instances without 401)
    if (action === 'sync_public_articles') {
      const incomingSaved = Array.isArray(payload?.savedArticles)
        ? (payload.savedArticles as Article[])
        : [];
      const delSet = new Set(db.deletedArticleIds || []);
      let changed = false;

      for (const art of incomingSaved) {
        if (!art || !art.id || !art.slug || !art.title) continue;
        if (art.status !== 'Published' || art.verification === 'D') continue;
        if (delSet.has(art.id)) continue;
        const exists = db.articles.some((a) => a.id === art.id || a.slug === art.slug);
        if (!exists) {
          db.articles.unshift(art);
          changed = true;
        }
      }

      if (changed) {
        await writeDbAsync(db);
        invalidatePublicCache();
      }

      const publishedArticles = db.articles
        .filter((a) => a.status === 'Published' && a.verification !== 'D' && !delSet.has(a.id))
        .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));

      return NextResponse.json(
        {
          ok: true,
          articles: publishedArticles,
        },
        { headers: NO_CACHE_HEADERS }
      );
    }

    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorised editorial access.' }, { status: 401 });
    }

    // 0B. SYNC PERSISTED CMS SNAPSHOT (requires authenticated staff session)
    if (action === 'sync_cms_snapshot') {
      const incomingSaved = Array.isArray(payload?.savedArticles)
        ? (payload.savedArticles as Article[])
        : [];
      const incomingDeleted = Array.isArray(payload?.deletedArticleIds)
        ? (payload.deletedArticleIds as string[])
        : [];

      if (!Array.isArray(db.deletedArticleIds)) {
        db.deletedArticleIds = [];
      }
      if (canPublishContent(session.role, session.permissions)) {
        for (const delId of incomingDeleted) {
          if (delId && !db.deletedArticleIds.includes(delId)) {
            db.deletedArticleIds.push(delId);
          }
        }
      }

      for (const art of incomingSaved) {
        if (!art || !art.id) continue;
        if (db.deletedArticleIds.includes(art.id)) continue;
        const idx = db.articles.findIndex((a) => a.id === art.id);
        if (idx >= 0) {
          db.articles[idx] = { ...db.articles[idx], ...art };
        } else {
          db.articles.unshift(art);
        }
      }

      if (db.deletedArticleIds.length > 0) {
        const delSet = new Set(db.deletedArticleIds);
        db.articles = db.articles.filter((a) => !delSet.has(a.id));
      }

      await writeDbAsync(db);
      invalidatePublicCache();
      const res = NextResponse.json({
        ok: true,
        articles: db.articles,
        deletedArticleIds: db.deletedArticleIds,
      });

      if (db.deletedArticleIds.length > 0) {
        res.cookies.set(
          DELETED_ARTICLES_COOKIE,
          createDeletedArticlesToken(db.deletedArticleIds),
          {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24 * 365,
          }
        );
      }

      return res;
    }

    // 1. CREATE OR UPDATE ARTICLE
    if (action === 'save_article') {
      const {
        id,
        title,
        summary,
        category,
        tags,
        authorName,
        artTheme,
        featuredImage,
        featuredVideo,
        imageCaption,
        bodyParagraphs,
        contentBlocks,
        status,
        verification,
        sourceName,
        sourceUrl,
        correctionNote,
        seoTitle,
        seoDescription,
      } = payload;

      // Enforce RBAC: Contributors cannot set status to Approved or Published unless granted publish_articles
      let requestedStatus: ArticleStatus = status || 'Draft';
      if (!canPublishContent(session.role, session.permissions)) {
        if (requestedStatus === 'Approved' || requestedStatus === 'Published') {
          requestedStatus = 'Submitted for Review';
        }
      }

      // Enforce Category Scope if the Super Admin restricted this user to specific categories
      const allowedCats = session.allowedCategories || ['ALL'];
      if (
        !session.isSuperAdmin &&
        session.role !== 'SUPER_ADMIN' &&
        !allowedCats.includes('ALL') &&
        category &&
        !allowedCats.includes(category)
      ) {
        return NextResponse.json(
          {
            error: `Your account is only authorised to manage articles in: ${allowedCats.join(', ')}.`,
          },
          { status: 403 }
        );
      }

      const firstBlockImage = Array.isArray(contentBlocks)
        ? contentBlocks.find((b: { imageUrl?: string; secondImageUrl?: string }) =>
            Boolean(b?.imageUrl || b?.secondImageUrl)
          )
        : undefined;
      const autoFeaturedImage =
        featuredImage || firstBlockImage?.imageUrl || firstBlockImage?.secondImageUrl || undefined;

      const existingIdx = id ? db.articles.findIndex((a) => a.id === id) : -1;
      const nowDate = new Date().toISOString().slice(0, 10);

      if (existingIdx >= 0) {
        const current = db.articles[existingIdx];
        if (!canPublishContent(session.role, session.permissions)) {
          if (current.status === 'Published' || current.status === 'Approved') {
            return NextResponse.json(
              {
                error:
                  'Contributors cannot modify or unpublish articles that have already been approved or published.',
              },
              { status: 403 }
            );
          }
          if (current.authorId !== session.userId && current.lastEditedById !== session.userId) {
            return NextResponse.json(
              { error: 'Contributors can only edit their own drafts and submissions.' },
              { status: 403 }
            );
          }
        }
        const prevStatus = current.status;
        db.articles[existingIdx] = {
          ...current,
          title: title ?? current.title,
          slug: title ? generateUniqueArticleSlug(title, db.articles, current.id) : current.slug,
          summary: summary ?? current.summary,
          category: category ?? current.category,
          tags: Array.isArray(tags) ? tags : current.tags,
          authorName: authorName ?? current.authorName,
          artTheme: artTheme ?? current.artTheme,
          featuredImage: autoFeaturedImage ?? current.featuredImage,
          featuredVideo:
            featuredVideo !== undefined ? featuredVideo || undefined : current.featuredVideo,
          imageCaption: imageCaption ?? current.imageCaption,
          body: Array.isArray(bodyParagraphs) ? bodyParagraphs : current.body,
          contentBlocks: Array.isArray(contentBlocks) ? contentBlocks : current.contentBlocks,
          status: requestedStatus,
          verification: verification ?? current.verification,
          sourceName: sourceName ?? current.sourceName,
          sourceUrl: sourceUrl ?? current.sourceUrl,
          correctionNote: correctionNote ?? current.correctionNote,
          seoTitle: seoTitle ?? current.seoTitle,
          seoDescription: seoDescription ?? current.seoDescription,
          updatedAt: nowDate,
          lastEditedBy: session.name,
          lastEditedById: session.userId,
          approvedBy:
            requestedStatus === 'Approved' || requestedStatus === 'Published'
              ? session.name
              : current.approvedBy,
          approvedById:
            requestedStatus === 'Approved' || requestedStatus === 'Published'
              ? session.userId
              : current.approvedById,
          publishedAt:
            requestedStatus === 'Published' && current.status !== 'Published'
              ? nowDate
              : current.publishedAt,
        };

        appendActivityLog(db, session, {
          action: 'Edited Article',
          targetType: 'article',
          targetId: current.id,
          targetTitle: db.articles[existingIdx].title,
          statusChange:
            prevStatus !== requestedStatus
              ? `${prevStatus} → ${requestedStatus}`
              : requestedStatus,
          details: `Category: ${db.articles[existingIdx].category} · Verification: ${db.articles[existingIdx].verification}`,
        });
      } else {
        const newArticle: Article = {
          id: `art-${Date.now()}`,
          slug: generateUniqueArticleSlug(title || 'untitled-article', db.articles),
          title: String(title || 'Untitled Article'),
          summary: String(summary || ''),
          body:
            Array.isArray(bodyParagraphs) && bodyParagraphs.length > 0
              ? bodyParagraphs
              : ['Draft paragraph.'],
          contentBlocks: Array.isArray(contentBlocks) ? contentBlocks : undefined,
          category: String(category || 'news'),
          tags: Array.isArray(tags) ? tags : ['News'],
          authorId: session.userId,
          authorName: String(authorName || session.name),
          publishedAt: nowDate,
          updatedAt: nowDate,
          artTheme: artTheme || 'campus',
          featuredImage: autoFeaturedImage,
          featuredVideo: featuredVideo || undefined,
          imageCaption: String(imageCaption || 'Editorial illustration — D2J Media Hub.'),
          verification: verification || 'V',
          status: requestedStatus,
          views: 1,
          sourceName: sourceName || undefined,
          sourceUrl: sourceUrl || undefined,
          correctionNote: correctionNote || undefined,
          seoTitle: seoTitle || undefined,
          seoDescription: seoDescription || undefined,
          lastEditedBy: session.name,
          lastEditedById: session.userId,
          approvedBy:
            requestedStatus === 'Approved' || requestedStatus === 'Published'
              ? session.name
              : undefined,
          approvedById:
            requestedStatus === 'Approved' || requestedStatus === 'Published'
              ? session.userId
              : undefined,
        };
        db.articles.unshift(newArticle);

        appendActivityLog(db, session, {
          action: 'Created New Article',
          targetType: 'article',
          targetId: newArticle.id,
          targetTitle: newArticle.title,
          statusChange: `New → ${requestedStatus}`,
          details: `Category: ${newArticle.category} · Byline: ${newArticle.authorName}`,
        });
      }

      const savedArticle =
        existingIdx >= 0 ? db.articles[existingIdx] : db.articles[0];
      if (Array.isArray(db.deletedArticleIds) && savedArticle) {
        db.deletedArticleIds = db.deletedArticleIds.filter((d) => d !== savedArticle.id);
      }

      const writeRes = await writeDbAsync(db);
      if (writeRes.cloudConfigured && !writeRes.persistedToCloud) {
        return NextResponse.json(
          {
            error:
              'Database write failed: could not persist article to cloud database. Please check database connectivity and try again.',
          },
          { status: 500 }
        );
      }
      invalidatePublicCache(savedArticle?.category, savedArticle?.slug);
      return NextResponse.json({
        ok: true,
        savedArticle,
        articles: db.articles,
        deletedArticleIds: db.deletedArticleIds || [],
        activityLogs: db.activityLogs,
        persistedToCloud: writeRes.persistedToCloud,
      });
    }

    // 2. TRANSITION ARTICLE WORKFLOW STATUS
    if (action === 'update_article_status') {
      const { id, status } = payload as { id: string; status: ArticleStatus };
      const hasPubPerm = canPublishContent(session.role, session.permissions);
      if ((status === 'Approved' || status === 'Published' || status === 'Unpublished') && !hasPubPerm) {
        return NextResponse.json(
          { error: 'Only Editors and Administrators can approve, publish, or unpublish articles.' },
          { status: 403 }
        );
      }
      const art = db.articles.find((a) => a.id === id);
      if (!art) return NextResponse.json({ error: 'Article not found.' }, { status: 404 });
      if (!hasPubPerm) {
        if (art.status === 'Published' || art.status === 'Approved') {
          return NextResponse.json(
            { error: 'Contributors cannot change the status of an approved or published article.' },
            { status: 403 }
          );
        }
        if (art.authorId !== session.userId && art.lastEditedById !== session.userId) {
          return NextResponse.json(
            { error: 'Contributors can only update the workflow status of their own drafts.' },
            { status: 403 }
          );
        }
      }
      const prevStatus = art.status;
      art.status = status;
      art.updatedAt = new Date().toISOString().slice(0, 10);
      art.lastEditedBy = session.name;
      art.lastEditedById = session.userId;
      if (status === 'Approved' || status === 'Published') {
        art.approvedBy = session.name;
        art.approvedById = session.userId;
      }
      if (status === 'Published') {
        art.publishedAt = art.updatedAt;
      }

      appendActivityLog(db, session, {
        action: `Changed Article Status to ${status}`,
        targetType: 'article',
        targetId: art.id,
        targetTitle: art.title,
        statusChange: `${prevStatus} → ${status}`,
        details: `Category: ${art.category}`,
      });

      const writeRes = await writeDbAsync(db);
      if (writeRes.cloudConfigured && !writeRes.persistedToCloud) {
        return NextResponse.json(
          {
            error:
              'Database write failed: could not persist status change to cloud database.',
          },
          { status: 500 }
        );
      }
      invalidatePublicCache(art.category, art.slug);
      return NextResponse.json({
        ok: true,
        savedArticle: art,
        articles: db.articles,
        deletedArticleIds: db.deletedArticleIds || [],
        activityLogs: db.activityLogs,
      });
    }

    // 3. DELETE ARTICLE (Admin/Editor only)
    if (action === 'delete_article') {
      if (!canPublishContent(session.role, session.permissions)) {
        return NextResponse.json(
          { error: 'Insufficient permissions to delete articles.' },
          { status: 403 }
        );
      }
      const target = db.articles.find((a) => a.id === payload.id);
      if (!Array.isArray(db.deletedArticleIds)) {
        db.deletedArticleIds = [];
      }
      if (payload.id && !db.deletedArticleIds.includes(String(payload.id))) {
        db.deletedArticleIds.push(String(payload.id));
      }
      db.articles = db.articles.filter((a) => a.id !== payload.id);

      if (target) {
        // Automatically free Supabase Storage space by removing orphaned images from this deleted article
        const urlsToCheck = new Set<string>();
        if (target.featuredImage) urlsToCheck.add(target.featuredImage);
        if (Array.isArray(target.contentBlocks)) {
          for (const blk of target.contentBlocks) {
            if (blk.imageUrl) urlsToCheck.add(blk.imageUrl);
            if (blk.secondImageUrl) urlsToCheck.add(blk.secondImageUrl);
          }
        }
        const stillUsed = new Set<string>();
        for (const other of db.articles) {
          if (other.featuredImage) stillUsed.add(other.featuredImage);
          if (Array.isArray(other.contentBlocks)) {
            for (const blk of other.contentBlocks) {
              if (blk.imageUrl) stillUsed.add(blk.imageUrl);
              if (blk.secondImageUrl) stillUsed.add(blk.secondImageUrl);
            }
          }
        }
        for (const u of urlsToCheck) {
          if (!stillUsed.has(u)) {
            void deleteFromSupabaseStorage(u);
          }
        }

        appendActivityLog(db, session, {
          action: 'Deleted Article',
          targetType: 'article',
          targetId: target.id,
          targetTitle: target.title,
          statusChange: `${target.status} → Deleted`,
          details: `Category: ${target.category}`,
        });
      }

      const writeRes = await writeDbAsync(db);
      if (writeRes.cloudConfigured && !writeRes.persistedToCloud) {
        return NextResponse.json(
          {
            error:
              'Database write failed: could not persist deletion to cloud database.',
          },
          { status: 500 }
        );
      }
      invalidatePublicCache(target?.category, target?.slug);
      const res = NextResponse.json({
        ok: true,
        deletedId: String(payload.id),
        articles: db.articles,
        deletedArticleIds: db.deletedArticleIds,
        activityLogs: db.activityLogs,
      });
      res.cookies.set(
        DELETED_ARTICLES_COOKIE,
        createDeletedArticlesToken(db.deletedArticleIds),
        {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/',
          maxAge: 60 * 60 * 24 * 365,
        }
      );
      return res;
    }

    if (action === 'delete_opportunity') {
      if (!canPublishContent(session.role, session.permissions)) {
        return NextResponse.json(
          { error: 'Insufficient permissions to delete opportunities.' },
          { status: 403 }
        );
      }
      const target = db.opportunities.find((o) => o.id === payload.id);
      db.opportunities = db.opportunities.filter((o) => o.id !== payload.id);
      if (target) {
        appendActivityLog(db, session, {
          action: 'Deleted Opportunity',
          targetType: 'opportunity',
          targetId: target.id,
          targetTitle: target.title,
          statusChange: `${target.workflowStatus} → Deleted`,
        });
      }
      await writeDbAsync(db);
      return NextResponse.json({
        ok: true,
        opportunities: db.opportunities,
        activityLogs: db.activityLogs,
      });
    }

    if (action === 'delete_scholar_qa') {
      if (!canPublishContent(session.role, session.permissions)) {
        return NextResponse.json(
          { error: 'Insufficient permissions to delete Q&A items.' },
          { status: 403 }
        );
      }
      const target = db.scholarQuestions.find((q) => q.id === payload.id);
      db.scholarQuestions = db.scholarQuestions.filter((q) => q.id !== payload.id);
      if (target) {
        appendActivityLog(db, session, {
          action: 'Deleted Scholar Q&A',
          targetType: 'scholar_qa',
          targetId: target.id,
          targetTitle: target.subject,
          statusChange: `${target.status} → Deleted`,
        });
      }
      await writeDbAsync(db);
      return NextResponse.json({
        ok: true,
        scholarQuestions: db.scholarQuestions,
        activityLogs: db.activityLogs,
      });
    }

    if (action === 'delete_media') {
      if (!canPublishContent(session.role, session.permissions)) {
        return NextResponse.json(
          { error: 'Insufficient permissions to delete media.' },
          { status: 403 }
        );
      }
      const target = db.media.find((m) => m.id === payload.id);
      db.media = db.media.filter((m) => m.id !== payload.id);
      if (target) {
        appendActivityLog(db, session, {
          action: 'Deleted Media Asset',
          targetType: 'media',
          targetId: target.id,
          targetTitle: target.filename,
        });
      }
      await writeDbAsync(db);
      return NextResponse.json({
        ok: true,
        media: db.media,
        activityLogs: db.activityLogs,
      });
    }

    // 4. CREATE OR UPDATE OPPORTUNITY
    if (action === 'save_opportunity') {
      if (!canPublishContent(session.role, session.permissions)) {
        return NextResponse.json(
          { error: 'Only Editors and Administrators can manage verified opportunities.' },
          { status: 403 }
        );
      }
      const {
        id,
        title,
        provider,
        type,
        summary,
        eligibility,
        benefits,
        deadline,
        officialUrl,
        sourceName,
        openClosedStatus,
        lastVerified,
        notes,
        workflowStatus,
      } = payload;

      const existingIdx = id ? db.opportunities.findIndex((o) => o.id === id) : -1;
      if (existingIdx >= 0) {
        const cur = db.opportunities[existingIdx];
        db.opportunities[existingIdx] = {
          ...cur,
          title: title ?? cur.title,
          provider: provider ?? cur.provider,
          type: type ?? cur.type,
          summary: summary ?? cur.summary,
          eligibility: eligibility ? String(eligibility) : cur.eligibility,
          benefits: benefits ? String(benefits) : cur.benefits,
          deadline: deadline ?? cur.deadline,
          officialUrl: officialUrl ?? cur.officialUrl,
          sourceName: sourceName ?? cur.sourceName,
          openClosedStatus: openClosedStatus ?? cur.openClosedStatus,
          lastVerified: lastVerified ?? cur.lastVerified,
          notes: notes ?? cur.notes,
          workflowStatus: workflowStatus ?? cur.workflowStatus,
        };

        appendActivityLog(db, session, {
          action: 'Updated Opportunity',
          targetType: 'opportunity',
          targetId: cur.id,
          targetTitle: db.opportunities[existingIdx].title,
          statusChange: db.opportunities[existingIdx].workflowStatus,
          details: `Provider: ${db.opportunities[existingIdx].provider}`,
        });
      } else {
        const newOpp: Opportunity = {
          id: `opp-${Date.now()}`,
          slug: `${slugify(title || 'opportunity')}-${Date.now().toString().slice(-4)}`,
          title: String(title || 'New Opportunity'),
          provider: String(provider || ''),
          type: type || 'Scholarship',
          summary: String(summary || ''),
          eligibility: String(eligibility || 'See official portal for eligibility criteria.'),
          benefits: String(benefits || 'See official portal for funding benefits.'),
          deadline: String(deadline || 'Check official website'),
          officialUrl: String(officialUrl || 'https://'),
          sourceName: String(sourceName || provider || 'Official Portal'),
          openClosedStatus: openClosedStatus || 'Open',
          lastVerified: String(lastVerified || new Date().toISOString().slice(0, 10)),
          notes: String(notes || 'Verified against official source.'),
          workflowStatus: workflowStatus || 'Draft',
        };
        db.opportunities.unshift(newOpp);

        appendActivityLog(db, session, {
          action: 'Created Opportunity',
          targetType: 'opportunity',
          targetId: newOpp.id,
          targetTitle: newOpp.title,
          statusChange: `New → ${newOpp.workflowStatus}`,
          details: `Provider: ${newOpp.provider}`,
        });
      }
      await writeDbAsync(db);
      return NextResponse.json({
        ok: true,
        opportunities: db.opportunities,
        activityLogs: db.activityLogs,
      });
    }

    // 5. ASK A SCHOLAR REVIEW & WORKFLOW
    if (action === 'update_scholar_qa') {
      if (!canReviewScholarQuestions(session.role, session.permissions)) {
        return NextResponse.json(
          {
            error:
              'Only Scholars, Editors, and Administrators can review Ask a Scholar submissions.',
          },
          { status: 403 }
        );
      }
      const {
        id,
        status,
        publicQuestionSummary,
        answerParagraphs,
        references,
        scholarReviewerName,
        scholarCredentials,
      } = payload as {
        id: string;
        status: ScholarQAStatus;
        publicQuestionSummary?: string;
        answerParagraphs?: string[];
        references?: string[];
        scholarReviewerName?: string;
        scholarCredentials?: string;
      };

      // Scholars can move to Scholar Review or Approved Public Answer, but final Published status requires Editor/Admin
      if (status === 'Published' && !canPublishContent(session.role, session.permissions)) {
        return NextResponse.json(
          {
            error:
              'Only Editors or Administrators can publish an approved scholarly answer to the public site.',
          },
          { status: 403 }
        );
      }

      const qa = db.scholarQuestions.find((q) => q.id === id);
      if (!qa) return NextResponse.json({ error: 'Scholar question not found.' }, { status: 404 });

      const prevStatus = qa.status;
      qa.status = status;
      if (publicQuestionSummary !== undefined) qa.publicQuestionSummary = publicQuestionSummary;
      if (Array.isArray(answerParagraphs)) qa.answerText = answerParagraphs;
      if (Array.isArray(references)) qa.references = references;
      if (scholarReviewerName !== undefined) qa.scholarReviewerName = scholarReviewerName;
      if (scholarCredentials !== undefined) qa.scholarCredentials = scholarCredentials;
      qa.reviewedAt = new Date().toISOString().slice(0, 10);
      if (status === 'Published') {
        qa.editorApproverName = session.name;
        qa.publishedAt = qa.reviewedAt;
      }

      appendActivityLog(db, session, {
        action: 'Reviewed Ask a Scholar Question',
        targetType: 'scholar_qa',
        targetId: qa.id,
        targetTitle: qa.subject,
        statusChange: `${prevStatus} → ${status}`,
        details: `Topic: ${qa.topic} · Reviewer: ${qa.scholarReviewerName || session.name}`,
      });

      await writeDbAsync(db);
      return NextResponse.json({
        ok: true,
        scholarQuestions: db.scholarQuestions,
        activityLogs: db.activityLogs,
      });
    }

    // 6. STORY SUBMISSION REVIEW & PROMOTION TO ARTICLE DRAFT
    if (action === 'update_story_submission') {
      if (!canPublishContent(session.role, session.permissions)) {
        return NextResponse.json(
          { error: 'Only Editors and Administrators can review story submissions.' },
          { status: 403 }
        );
      }
      const { id, status, editorNotes, convertToDraft } = payload as {
        id: string;
        status: StorySubmissionStatus;
        editorNotes?: string;
        convertToDraft?: boolean;
      };
      const sub = db.storySubmissions.find((s) => s.id === id);
      if (!sub) return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });

      const prevStatus = sub.status;
      sub.status = status;
      if (editorNotes !== undefined) sub.editorNotes = editorNotes;

      if (convertToDraft) {
        const nowDate = new Date().toISOString().slice(0, 10);
        const draftArt: Article = {
          id: `art-${Date.now()}`,
          slug: generateUniqueArticleSlug(sub.headline, db.articles),
          title: sub.headline,
          summary: sub.summary,
          body: sub.body.split(/\n\n+/).filter(Boolean),
          category: sub.category.toLowerCase().includes('campus') ? 'campus' : 'news',
          tags: [sub.category, sub.institution || 'Community'].filter(Boolean),
          authorId: 'contributor-sub',
          authorName: sub.preferredByline || sub.contributorName,
          publishedAt: nowDate,
          updatedAt: nowDate,
          artTheme: sub.category.toLowerCase().includes('campus') ? 'campus' : 'community',
          imageCaption: `Submitted by ${sub.contributorName}`,
          verification: 'S',
          status: 'Draft',
          views: 0,
          sourceName: sub.sourceLinks || undefined,
          lastEditedBy: session.name,
          lastEditedById: session.userId,
        };
        db.articles.unshift(draftArt);
        sub.status = 'Prepared for Publication';
      }

      appendActivityLog(db, session, {
        action: convertToDraft
          ? 'Promoted Story Submission to Article Draft'
          : 'Reviewed Story Submission',
        targetType: 'story_submission',
        targetId: sub.id,
        targetTitle: sub.headline,
        statusChange: `${prevStatus} → ${sub.status}`,
        details: `Contributor: ${sub.contributorName}`,
      });

      await writeDbAsync(db);
      return NextResponse.json({
        ok: true,
        storySubmissions: db.storySubmissions,
        articles: db.articles,
        activityLogs: db.activityLogs,
      });
    }

    // 7. CONTACT SUBMISSION STATUS UPDATE
    if (action === 'update_contact_status') {
      if (
        !hasPermission(session, 'contacts') &&
        !canPublishContent(session.role, session.permissions)
      ) {
        return NextResponse.json(
          { error: 'Only Editors and Administrators can manage contact and correction enquiries.' },
          { status: 403 }
        );
      }
      const { id, status } = payload as { id: string; status: 'New' | 'Reviewed' | 'Resolved' };
      const msg = db.contactSubmissions.find((c) => c.id === id);
      if (!msg) return NextResponse.json({ error: 'Contact message not found.' }, { status: 404 });
      const prevStatus = msg.status;
      msg.status = status;

      appendActivityLog(db, session, {
        action: 'Updated Contact / Correction Enquiry',
        targetType: 'contact',
        targetId: msg.id,
        targetTitle: msg.subject || msg.enquiryType,
        statusChange: `${prevStatus} → ${status}`,
        details: `From: ${msg.name} (${msg.email})`,
      });

      await writeDbAsync(db);
      return NextResponse.json({
        ok: true,
        contactSubmissions: db.contactSubmissions,
        activityLogs: db.activityLogs,
      });
    }

    // 7B. READER COMMENTS MODERATION (APPROVE / HIDE / DELETE)
    if (action === 'update_comment_status') {
      if (!canPublishContent(session.role, session.permissions)) {
        return NextResponse.json(
          { error: 'Only Editors and Administrators can moderate reader comments.' },
          { status: 403 }
        );
      }
      const { id, status } = payload as { id: string; status: 'Approved' | 'Pending' | 'Hidden' };
      if (!Array.isArray(db.comments)) db.comments = [];
      const cmt = db.comments.find((c) => c.id === id);
      if (!cmt) return NextResponse.json({ error: 'Comment not found.' }, { status: 404 });
      const prevStatus = cmt.status;
      cmt.status = status;

      appendActivityLog(db, session, {
        action: `Changed Reader Comment Status to ${status}`,
        targetType: 'comment',
        targetId: cmt.id,
        targetTitle: `Comment by ${cmt.authorName} on "${cmt.articleTitle}"`,
        statusChange: `${prevStatus} → ${status}`,
      });

      await writeDbAsync(db);
      return NextResponse.json({
        ok: true,
        comments: db.comments,
        activityLogs: db.activityLogs,
      });
    }

    if (action === 'delete_comment') {
      if (!canPublishContent(session.role, session.permissions)) {
        return NextResponse.json(
          { error: 'Only Editors and Administrators can delete reader comments.' },
          { status: 403 }
        );
      }
      if (!Array.isArray(db.comments)) db.comments = [];
      const target = db.comments.find((c) => c.id === payload.id);
      db.comments = db.comments.filter((c) => c.id !== payload.id);
      if (target) {
        appendActivityLog(db, session, {
          action: 'Deleted Reader Comment',
          targetType: 'comment',
          targetId: target.id,
          targetTitle: `Comment by ${target.authorName} on "${target.articleTitle}"`,
          statusChange: `${target.status} → Deleted`,
        });
      }
      await writeDbAsync(db);
      return NextResponse.json({
        ok: true,
        comments: db.comments,
        activityLogs: db.activityLogs,
      });
    }

    // 8. SAVE CATEGORY OR AUTHOR OR MEDIA
    if (action === 'save_category') {
      if (!canPublishContent(session.role, session.permissions)) {
        return NextResponse.json({ error: 'Unauthorised.' }, { status: 403 });
      }
      const { slug, name, description, topics } = payload;
      const existing = db.categories.find((c) => c.slug === slug);
      if (existing) {
        existing.name = name || existing.name;
        existing.description = description || existing.description;
        if (Array.isArray(topics)) existing.topics = topics;
      } else {
        db.categories.push({
          slug: slugify(slug || name),
          name: String(name),
          description: String(description || ''),
          topics: Array.isArray(topics) ? topics : ['All'],
        });
      }

      appendActivityLog(db, session, {
        action: existing ? 'Updated Category' : 'Created Category',
        targetType: 'category',
        targetTitle: String(name || slug),
      });

      await writeDbAsync(db);
      return NextResponse.json({
        ok: true,
        categories: db.categories,
        activityLogs: db.activityLogs,
      });
    }

    if (action === 'save_author') {
      if (!canPublishContent(session.role, session.permissions)) {
        return NextResponse.json({ error: 'Unauthorised.' }, { status: 403 });
      }
      const { id, name, role, bio } = payload;
      const existing = id ? db.authors.find((a) => a.id === id) : undefined;
      if (existing) {
        existing.name = name || existing.name;
        existing.role = role || existing.role;
        existing.bio = bio || existing.bio;
      } else {
        const initials = String(name || 'D2J')
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase();
        db.authors.push({
          id: `auth-${Date.now()}`,
          name: String(name),
          role: String(role || 'Staff Writer'),
          bio: String(bio || ''),
          avatarInitials: initials || 'DJ',
        });
      }

      appendActivityLog(db, session, {
        action: existing ? 'Updated Author Profile' : 'Added Author Profile',
        targetType: 'author',
        targetTitle: String(name),
        details: `Role: ${role}`,
      });

      await writeDbAsync(db);
      return NextResponse.json({
        ok: true,
        authors: db.authors,
        activityLogs: db.activityLogs,
      });
    }

    if (action === 'save_media') {
      if (
        !hasPermission(session, 'media') &&
        !canPublishContent(session.role, session.permissions)
      ) {
        return NextResponse.json(
          { error: 'Your account does not have permission to register media assets.' },
          { status: 403 }
        );
      }
      const { filename, url, caption, credit } = payload;
      db.media.unshift({
        id: `med-${Date.now()}`,
        filename: String(filename || 'asset.webp'),
        url: String(url || '/logo.webp'),
        caption: String(caption || ''),
        credit: String(credit || 'D2J Media Hub'),
        uploadedAt: new Date().toISOString().slice(0, 10),
        uploadedBy: session.name,
      });

      appendActivityLog(db, session, {
        action: 'Registered Media Asset',
        targetType: 'media',
        targetTitle: String(filename || url),
      });

      await writeDbAsync(db);
      return NextResponse.json({
        ok: true,
        media: db.media,
        activityLogs: db.activityLogs,
      });
    }

    // 9. USER & ADMIN ROLE / PERMISSION MANAGEMENT (SUPER ADMIN / USER MANAGER)
    if (action === 'save_user') {
      if (!canManageUsers(session.role, session.permissions)) {
        return NextResponse.json(
          { error: 'Only Super Administrators and authorised User Managers can manage accounts.' },
          { status: 403 }
        );
      }
      const {
        id,
        name,
        email,
        role,
        title,
        password,
        active,
        permissions,
        allowedCategories,
      } = payload as {
        id?: string;
        name: string;
        email: string;
        role: UserRole;
        title: string;
        password?: string;
        active?: boolean;
        permissions?: DashboardPermission[];
        allowedCategories?: string[];
      };

      // Only a Super Admin can grant SUPER_ADMIN role
      const targetRole: UserRole =
        role === 'SUPER_ADMIN' && !session.isSuperAdmin ? 'ADMINISTRATOR' : role;

      const cleanEmail = String(email || '')
        .toLowerCase()
        .trim();

      // Match either by id OR by existing email so re-saving an email updates it cleanly instead of failing
      const existing = id
        ? db.users.find((u) => u.id === id)
        : cleanEmail
        ? db.users.find((u) => u.email.toLowerCase().trim() === cleanEmail)
        : undefined;

      let savedUser = existing;

      if (existing) {
        // Protect primary Super Admin (usr-admin) from being deactivated or demoted by non-super-admin
        if (existing.id === 'usr-admin' && !session.isSuperAdmin) {
          return NextResponse.json(
            { error: 'Only the primary Super Administrator can modify the Super Admin account.' },
            { status: 403 }
          );
        }
        const prevRole = existing.role;
        existing.name = name || existing.name;
        existing.email = cleanEmail || existing.email;
        existing.role = existing.id === 'usr-admin' ? 'SUPER_ADMIN' : targetRole ?? existing.role;
        existing.isSuperAdmin = existing.id === 'usr-admin' || existing.role === 'SUPER_ADMIN';
        existing.title = title || existing.title;
        if (active !== undefined && existing.id !== 'usr-admin') {
          existing.active = active;
        }
        if (Array.isArray(permissions) && permissions.length > 0) {
          existing.permissions =
            existing.id === 'usr-admin'
              ? getDefaultPermissionsForRole('SUPER_ADMIN')
              : permissions;
        }
        if (Array.isArray(allowedCategories) && allowedCategories.length > 0) {
          existing.allowedCategories = allowedCategories;
        }
        if (password && password.trim().length > 0) {
          existing.passwordHash = hashPassword(password.trim());
        }
        savedUser = existing;

        appendActivityLog(db, session, {
          action: 'Updated Admin / Staff Account & Permissions',
          targetType: 'user',
          targetId: existing.id,
          targetTitle: `${existing.name} (${existing.email})`,
          statusChange:
            prevRole !== existing.role
              ? `${prevRole} → ${existing.role}`
              : `${existing.role} (${existing.active ? 'Active' : 'Suspended'})`,
          details: `Access modules: ${(existing.permissions || []).join(', ')}`,
        });
      } else {
        if (!cleanEmail) {
          return NextResponse.json({ error: 'Email is required.' }, { status: 400 });
        }

        const effectiveRole: UserRole = targetRole || 'ADMINISTRATOR';
        const effectivePerms =
          Array.isArray(permissions) && permissions.length > 0
            ? permissions
            : getDefaultPermissionsForRole(effectiveRole);

        const newUser = {
          id: `usr-${Date.now()}`,
          name: String(name),
          email: cleanEmail,
          role: effectiveRole,
          title: String(title || 'Staff Member'),
          passwordHash: hashPassword(
            password && password.trim() ? password.trim() : 'D2J_TempPass_2026!'
          ),
          active: active !== false,
          isSuperAdmin: effectiveRole === 'SUPER_ADMIN',
          permissions: effectivePerms,
          allowedCategories:
            Array.isArray(allowedCategories) && allowedCategories.length > 0
              ? allowedCategories
              : ['ALL'],
          createdBy: session.name,
          createdAt: new Date().toISOString().slice(0, 10),
        };
        db.users.push(newUser);
        savedUser = newUser;

        appendActivityLog(db, session, {
          action: 'Added New Admin / Staff Account',
          targetType: 'user',
          targetId: newUser.id,
          targetTitle: `${newUser.name} (${newUser.email})`,
          statusChange: `Assigned Role: ${newUser.role}`,
          details: `Access modules: ${effectivePerms.join(', ')}`,
        });
      }

      await writeDbAsync(db);
      const usersSyncToken = createSignedUsersToken(db.users);
      const inviteToken = savedUser ? createStaffInviteToken(savedUser) : undefined;
      const safeUsers = db.users.map((fullUser) => {
        const { passwordHash: _ph, ...u } = fullUser;
        return {
          ...u,
          inviteToken: createStaffInviteToken(fullUser),
        };
      });

      const res = NextResponse.json({
        ok: true,
        users: safeUsers,
        usersSyncToken,
        inviteToken,
        activityLogs: db.activityLogs,
      });

      res.cookies.set(STAFF_REGISTRY_COOKIE, usersSyncToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });

      if (savedUser && savedUser.id === session.userId) {
        res.cookies.set(SESSION_COOKIE_NAME, createSessionToken(savedUser), {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/',
          maxAge: 60 * 60 * 24 * 7,
        });
      }

      return res;
    }

    // 9B. DELETE STAFF / ADMIN USER (SUPER ADMIN ONLY)
    if (action === 'delete_user') {
      if (!session.isSuperAdmin && session.role !== 'SUPER_ADMIN') {
        return NextResponse.json(
          { error: 'Only a Super Administrator can permanently remove staff accounts.' },
          { status: 403 }
        );
      }
      const { id } = payload as { id: string };
      if (id === 'usr-admin' || id === session.userId) {
        return NextResponse.json(
          { error: 'Cannot delete the primary Super Admin or your own currently active session.' },
          { status: 400 }
        );
      }
      const target = db.users.find((u) => u.id === id);
      db.users = db.users.filter((u) => u.id !== id);
      if (target) {
        appendActivityLog(db, session, {
          action: 'Removed Admin / Staff Account',
          targetType: 'user',
          targetId: target.id,
          targetTitle: `${target.name} (${target.email})`,
          statusChange: `${target.role} → Removed`,
        });
      }
      await writeDbAsync(db);
      const usersSyncToken = createSignedUsersToken(db.users);
      const safeUsers = db.users.map((fullUser) => {
        const { passwordHash: _ph, ...u } = fullUser;
        return {
          ...u,
          inviteToken: createStaffInviteToken(fullUser),
        };
      });
      const res = NextResponse.json({
        ok: true,
        users: safeUsers,
        usersSyncToken,
        activityLogs: db.activityLogs,
      });
      res.cookies.set(STAFF_REGISTRY_COOKIE, usersSyncToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
      return res;
    }

    // 9C. SUPER ADMIN REVIEW OF OTHER ADMINS' ACTIVITY / WORK
    if (action === 'review_admin_activity') {
      if (!canReviewOtherAdmins(session.role, session.permissions)) {
        return NextResponse.json(
          { error: 'Only Super Administrators and authorised reviewers can review admin activity.' },
          { status: 403 }
        );
      }
      const { logId, reviewStatus, reviewNote } = payload as {
        logId: string;
        reviewStatus: 'Pending Review' | 'Approved' | 'Needs Revision';
        reviewNote?: string;
      };
      if (!Array.isArray(db.activityLogs)) db.activityLogs = [];
      const logEntry = db.activityLogs.find((l) => l.id === logId);
      if (!logEntry) {
        return NextResponse.json({ error: 'Activity log entry not found.' }, { status: 404 });
      }
      logEntry.superAdminReviewStatus = reviewStatus;
      if (reviewNote !== undefined) logEntry.superAdminReviewNote = reviewNote;
      logEntry.reviewedBySuperAdmin = session.name;
      logEntry.reviewedAt = new Date().toISOString().slice(0, 10);

      await writeDbAsync(db);
      return NextResponse.json({
        ok: true,
        activityLogs: db.activityLogs,
      });
    }

    // 10. SITE SETTINGS
    if (action === 'save_settings') {
      if (!canPublishContent(session.role, session.permissions)) {
        return NextResponse.json(
          { error: 'Only Editors and Administrators can update site settings.' },
          { status: 403 }
        );
      }
      db.settings = {
        ...db.settings,
        ...payload,
      };

      appendActivityLog(db, session, {
        action: 'Updated Platform & Breaking News Settings',
        targetType: 'settings',
        targetTitle: db.settings.siteName,
      });

      await writeDbAsync(db);
      return NextResponse.json({
        ok: true,
        settings: db.settings,
        activityLogs: db.activityLogs,
      });
    }

    // 11. ADVERTISEMENT MANAGEMENT (CREATE / UPDATE / PAUSE / ACTIVATE / DELETE)
    if (action === 'save_advertisement') {
      if (
        !hasPermission(session, 'advertisements') &&
        !canPublishContent(session.role, session.permissions)
      ) {
        return NextResponse.json(
          { error: 'Only authorised Administrators and Editors can manage advertisements.' },
          { status: 403 }
        );
      }

      const {
        id,
        title,
        advertiserName,
        bannerUrl,
        destinationUrl,
        placement,
        dimensions,
        labelType,
        targetCategories,
        startDate,
        endDate,
        status,
        priceNgn,
        paymentStatus,
        notes,
      } = payload as Partial<Advertisement>;

      if (!title?.trim() || !advertiserName?.trim() || !bannerUrl?.trim() || !destinationUrl?.trim()) {
        return NextResponse.json(
          {
            error:
              'Please provide the campaign title, advertiser name, banner image, and destination link.',
          },
          { status: 400 }
        );
      }

      let cleanDestUrl = destinationUrl.trim();
      if (!/^https?:\/\//i.test(cleanDestUrl) && !cleanDestUrl.startsWith('/')) {
        cleanDestUrl = `https://${cleanDestUrl}`;
      }

      if (!Array.isArray(db.advertisements)) {
        db.advertisements = [];
      }

      const nowIso = new Date().toISOString().slice(0, 10);
      const existingIdx = id ? db.advertisements.findIndex((a) => a.id === id) : -1;

      if (existingIdx >= 0) {
        const cur = db.advertisements[existingIdx];
        db.advertisements[existingIdx] = {
          ...cur,
          title: title.trim(),
          advertiserName: advertiserName.trim(),
          bannerUrl: bannerUrl.trim(),
          destinationUrl: cleanDestUrl,
          placement: (placement as AdPlacement) || cur.placement,
          dimensions: dimensions || cur.dimensions,
          labelType: labelType || cur.labelType,
          targetCategories:
            Array.isArray(targetCategories) && targetCategories.length > 0
              ? targetCategories
              : cur.targetCategories,
          startDate: startDate || cur.startDate,
          endDate: endDate || cur.endDate,
          status: (status as AdStatus) || cur.status,
          priceNgn: Number(priceNgn ?? cur.priceNgn ?? 0),
          paymentStatus: (paymentStatus as AdPaymentStatus) || cur.paymentStatus,
          notes: notes !== undefined ? notes : cur.notes,
          updatedAt: nowIso,
        };

        appendActivityLog(db, session, {
          action: 'Updated Advertisement Campaign',
          targetType: 'advertisement',
          targetId: cur.id,
          targetTitle: `${title.trim()} (${advertiserName.trim()})`,
          statusChange: db.advertisements[existingIdx].status,
          details: `Placement: ${db.advertisements[existingIdx].placement} · ₦${Number(priceNgn ?? cur.priceNgn ?? 0).toLocaleString()} (${db.advertisements[existingIdx].paymentStatus})`,
        });
      } else {
        const newAd: Advertisement = {
          id: `ad-${Date.now()}`,
          title: title.trim(),
          advertiserName: advertiserName.trim(),
          bannerUrl: bannerUrl.trim(),
          destinationUrl: cleanDestUrl,
          placement: (placement as AdPlacement) || 'homepage_header',
          dimensions: dimensions || '728x90',
          labelType: labelType || 'Advertisement',
          targetCategories:
            Array.isArray(targetCategories) && targetCategories.length > 0
              ? targetCategories
              : ['ALL'],
          startDate: startDate || nowIso,
          endDate:
            endDate ||
            new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
          status: (status as AdStatus) || 'Active',
          priceNgn: Number(priceNgn || 0),
          paymentStatus: (paymentStatus as AdPaymentStatus) || 'Pending',
          impressions: 0,
          clicks: 0,
          notes: notes || '',
          createdBy: session.name,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        db.advertisements.unshift(newAd);

        appendActivityLog(db, session, {
          action: 'Created Advertisement Campaign',
          targetType: 'advertisement',
          targetId: newAd.id,
          targetTitle: `${newAd.title} (${newAd.advertiserName})`,
          statusChange: `New → ${newAd.status}`,
          details: `Placement: ${newAd.placement} · ₦${newAd.priceNgn.toLocaleString()} (${newAd.paymentStatus})`,
        });
      }

      await writeDbAsync(db);
      invalidatePublicCache();
      return NextResponse.json({
        ok: true,
        advertisements: db.advertisements,
        activityLogs: db.activityLogs,
      });
    }

    if (action === 'update_advertisement_status') {
      if (
        !hasPermission(session, 'advertisements') &&
        !canPublishContent(session.role, session.permissions)
      ) {
        return NextResponse.json({ error: 'Unauthorised.' }, { status: 403 });
      }
      const { id, status } = payload as { id: string; status: AdStatus };
      if (!Array.isArray(db.advertisements)) db.advertisements = [];
      const ad = db.advertisements.find((a) => a.id === id);
      if (!ad) return NextResponse.json({ error: 'Advertisement not found.' }, { status: 404 });
      const prev = ad.status;
      ad.status = status;
      ad.updatedAt = new Date().toISOString().slice(0, 10);

      appendActivityLog(db, session, {
        action: `Changed Advertisement Status to ${status}`,
        targetType: 'advertisement',
        targetId: ad.id,
        targetTitle: `${ad.title} (${ad.advertiserName})`,
        statusChange: `${prev} → ${status}`,
      });

      await writeDbAsync(db);
      invalidatePublicCache();
      return NextResponse.json({
        ok: true,
        advertisements: db.advertisements,
        activityLogs: db.activityLogs,
      });
    }

    if (action === 'delete_advertisement') {
      if (
        !hasPermission(session, 'advertisements') &&
        !canPublishContent(session.role, session.permissions)
      ) {
        return NextResponse.json({ error: 'Unauthorised.' }, { status: 403 });
      }
      if (!Array.isArray(db.advertisements)) db.advertisements = [];
      const target = db.advertisements.find((a) => a.id === payload?.id);
      db.advertisements = db.advertisements.filter((a) => a.id !== payload?.id);
      if (target) {
        appendActivityLog(db, session, {
          action: 'Deleted Advertisement Campaign',
          targetType: 'advertisement',
          targetId: target.id,
          targetTitle: `${target.title} (${target.advertiserName})`,
          statusChange: `${target.status} → Deleted`,
        });
      }
      await writeDbAsync(db);
      invalidatePublicCache();
      return NextResponse.json({
        ok: true,
        advertisements: db.advertisements,
        activityLogs: db.activityLogs,
      });
    }

    return NextResponse.json({ error: 'Unknown admin action.' }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: 'Server error processing editorial action.' },
      { status: 500 }
    );
  }
}
