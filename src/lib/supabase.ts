import type { DatabaseSchema } from "./db";

function findEnvBySuffix(exactNames: string[], suffixes: string[]): string {
  for (const name of exactNames) {
    const val = (process.env[name] || "").trim();
    if (val) return val;
  }
  for (const suffix of suffixes) {
    for (const [k, v] of Object.entries(process.env)) {
      if (k.endsWith(suffix) && v && v.trim()) {
        return v.trim();
      }
    }
  }
  return "";
}

export function getKvRestConfig(): { url: string; token: string } | null {
  const url = findEnvBySuffix(
    [
      "KV_REST_API_URL",
      "UPSTASH_REDIS_REST_URL",
      "VERCEL_KV_REST_API_URL",
      "STORAGE_REST_API_URL",
      "REDIS_REST_API_URL",
    ],
    ["_KV_REST_API_URL", "_REDIS_REST_API_URL", "KV_REST_API_URL", "UPSTASH_REDIS_REST_URL"]
  ).replace(/\/+$/, "");
  const token = findEnvBySuffix(
    [
      "KV_REST_API_TOKEN",
      "UPSTASH_REDIS_REST_TOKEN",
      "VERCEL_KV_REST_API_TOKEN",
      "STORAGE_REST_API_TOKEN",
      "REDIS_REST_API_TOKEN",
    ],
    ["_KV_REST_API_TOKEN", "_REDIS_REST_API_TOKEN", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_TOKEN"]
  );
  if (!url || !token) return null;
  return { url, token };
}

export function getSupabaseConfig(): { url: string; serviceRoleKey: string } | null {
  const url = findEnvBySuffix(
    ["SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"],
    ["SUPABASE_URL"]
  ).replace(/\/+$/, "");
  const serviceRoleKey = findEnvBySuffix(
    [
      "SUPABASE_SERVICE_ROLE_KEY",
      "SUPABASE_SECRET_KEY",
      "SUPABASE_ANON_KEY",
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY",
    ],
    [
      "SUPABASE_SERVICE_ROLE_KEY",
      "SUPABASE_SECRET_KEY",
      "SUPABASE_ANON_KEY",
      "SUPABASE_PUBLISHABLE_KEY",
    ]
  );

  if (!url || !serviceRoleKey) {
    return null;
  }
  return { url, serviceRoleKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null || getKvRestConfig() !== null;
}

export function getCloudStorageStatus(): { configured: boolean; provider: string } {
  const hasKv = getKvRestConfig() !== null;
  const hasSupa = getSupabaseConfig() !== null;
  if (hasKv && hasSupa) return { configured: true, provider: "Upstash Redis KV + Supabase" };
  if (hasKv) return { configured: true, provider: "Upstash Redis KV" };
  if (hasSupa) return { configured: true, provider: "Supabase" };
  return { configured: false, provider: "None (Temporary Serverless Memory)" };
}

function getHeaders(serviceRoleKey: string, extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

/**
 * Fetch the persisted DatabaseSchema from Supabase PostgreSQL (`public.d2j_app_state`).
 * If the table exists but has no row yet, seeds `singleton` non-destructively from `fallbackInitial`.
 */
export async function loadStateFromSupabase(
  fallbackInitial?: DatabaseSchema
): Promise<DatabaseSchema | null> {
  // 0. Check Vercel KV / Upstash Redis REST API first if connected via Vercel Storage tab
  const kvCfg = getKvRestConfig();
  if (kvCfg) {
    try {
      const kvRes = await fetch(`${kvCfg.url}/get/d2j_cms_state_v1`, {
        method: "GET",
        headers: { Authorization: `Bearer ${kvCfg.token}` },
        cache: "no-store",
      });
      if (kvRes.ok) {
        const kvJson = (await kvRes.json()) as { result?: string | DatabaseSchema | null };
        if (kvJson && kvJson.result) {
          const parsed =
            typeof kvJson.result === "string"
              ? (JSON.parse(kvJson.result) as DatabaseSchema)
              : (kvJson.result as DatabaseSchema);
          if (parsed && Array.isArray(parsed.articles)) {
            return parsed;
          }
        } else if (fallbackInitial) {
          await saveStateToSupabase(fallbackInitial, true);
          return fallbackInitial;
        }
      }
    } catch {
      // Fall through to Supabase if KV fails
    }
  }

  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "d2j-media";

  try {
    // 1. Try reading from auto-created Supabase Storage bucket (requires zero SQL setup)
    const storageRes = await fetch(
      `${cfg.url}/storage/v1/object/${bucket}/cms-state-v1.json?t=${Date.now()}`,
      {
        method: "GET",
        headers: {
          apikey: cfg.serviceRoleKey,
          Authorization: `Bearer ${cfg.serviceRoleKey}`,
        },
        cache: "no-store",
      }
    ).catch(() => null);

    if (storageRes && storageRes.ok) {
      const stateJson = (await storageRes.json()) as DatabaseSchema;
      if (stateJson && Array.isArray(stateJson.articles)) {
        return stateJson;
      }
    }

    // 2. Fallback to PostgreSQL d2j_app_state table
    const res = await fetch(
      `${cfg.url}/rest/v1/d2j_app_state?id=eq.singleton&select=state`,
      {
        method: "GET",
        headers: getHeaders(cfg.serviceRoleKey),
        cache: "no-store",
      }
    );

    if (res.ok) {
      const rows = (await res.json()) as { state: DatabaseSchema }[];
      if (Array.isArray(rows) && rows.length > 0 && rows[0]?.state) {
        return rows[0].state;
      }
    }

    // If empty on first connection and we have initial seed data, seed safely
    if (fallbackInitial) {
      await saveStateToSupabase(fallbackInitial, true);
      return fallbackInitial;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Persist DatabaseSchema to Supabase Storage (`d2j-media/cms-state-v1.json`) + PostgreSQL (`public.d2j_app_state` + relational tables).
 */
export async function saveStateToSupabase(
  data: DatabaseSchema,
  onlyIfEmpty = false
): Promise<boolean> {
  let savedToKv = false;
  const kvCfg = getKvRestConfig();
  if (kvCfg) {
    try {
      const kvCmd = onlyIfEmpty
        ? ["SET", "d2j_cms_state_v1", JSON.stringify(data), "NX"]
        : ["SET", "d2j_cms_state_v1", JSON.stringify(data)];
      const kvRes = await fetch(kvCfg.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${kvCfg.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(kvCmd),
      });
      savedToKv = kvRes.ok;
    } catch {
      // ignore
    }
  }

  const cfg = getSupabaseConfig();
  if (!cfg) return savedToKv;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "d2j-media";

  try {
    // 1. Auto-create d2j-media bucket (idempotent, requires zero SQL setup) & upload cms-state-v1.json
    await fetch(`${cfg.url}/storage/v1/bucket`, {
      method: "POST",
      headers: getHeaders(cfg.serviceRoleKey),
      body: JSON.stringify({ id: bucket, name: bucket, public: true }),
    }).catch(() => null);

    const storageUploadRes = await fetch(
      `${cfg.url}/storage/v1/object/${bucket}/cms-state-v1.json`,
      {
        method: "POST",
        headers: {
          apikey: cfg.serviceRoleKey,
          Authorization: `Bearer ${cfg.serviceRoleKey}`,
          "Content-Type": "application/json",
          "cache-control": "0",
          "x-upsert": onlyIfEmpty ? "false" : "true",
        },
        body: JSON.stringify(data),
      }
    ).catch(() => null);

    const prefer = onlyIfEmpty
      ? "resolution=ignore-duplicates,return=minimal"
      : "resolution=merge-duplicates,return=minimal";

    // 2. Upsert atomic full state into d2j_app_state (if SQL table exists)
    const stateRes = await fetch(`${cfg.url}/rest/v1/d2j_app_state`, {
      method: "POST",
      headers: getHeaders(cfg.serviceRoleKey, { Prefer: prefer }),
      body: JSON.stringify({
        id: "singleton",
        state: data,
        updated_at: new Date().toISOString(),
      }),
    }).catch(() => null);

    // 3. Mirror relational tables in background
    void syncRelationalTables(cfg.url, cfg.serviceRoleKey, data, prefer);

    return Boolean(savedToKv || (storageUploadRes && storageUploadRes.ok) || (stateRes && stateRes.ok));
  } catch {
    return savedToKv;
  }
}

async function syncRelationalTables(
  url: string,
  key: string,
  data: DatabaseSchema,
  prefer: string
): Promise<void> {
  const headers = getHeaders(key, { Prefer: prefer });

  const tasks: Promise<unknown>[] = [];

  if (Array.isArray(data.categories) && data.categories.length > 0) {
    tasks.push(
      fetch(`${url}/rest/v1/categories`, {
        method: "POST",
        headers,
        body: JSON.stringify(
          data.categories.map((c) => ({
            slug: c.slug,
            name: c.name,
            description: c.description,
            topics: c.topics,
          }))
        ),
      }).catch(() => null)
    );
  }

  if (Array.isArray(data.users) && data.users.length > 0) {
    tasks.push(
      fetch(`${url}/rest/v1/users`, {
        method: "POST",
        headers,
        body: JSON.stringify(
          data.users.map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role,
            title: u.title,
            password_hash: u.passwordHash,
            active: u.active,
            is_super_admin: Boolean(u.isSuperAdmin),
            permissions: u.permissions || [],
            allowed_categories: u.allowedCategories || ["ALL"],
            created_by: u.createdBy || null,
            last_login_at: u.lastLoginAt || null,
          }))
        ),
      }).catch(() => null)
    );
  }

  if (Array.isArray(data.articles) && data.articles.length > 0) {
    tasks.push(
      fetch(`${url}/rest/v1/articles`, {
        method: "POST",
        headers,
        body: JSON.stringify(
          data.articles.map((a) => ({
            id: a.id,
            slug: a.slug,
            title: a.title,
            summary: a.summary,
            body: a.body,
            category: a.category,
            tags: a.tags,
            author_id: a.authorId,
            author_name: a.authorName,
            published_at: a.publishedAt,
            updated_at: a.updatedAt,
            art_theme: a.artTheme,
            featured_image: a.featuredImage || null,
            featured_video: a.featuredVideo || null,
            image_caption: a.imageCaption || null,
            verification: a.verification,
            status: a.status,
            featured: Boolean(a.featured),
            breaking: Boolean(a.breaking),
            views: a.views || 1,
            source_name: a.sourceName || null,
            source_url: a.sourceUrl || null,
            correction_note: a.correctionNote || null,
            seo_title: a.seoTitle || null,
            seo_description: a.seoDescription || null,
            last_edited_by: a.lastEditedBy || null,
            last_edited_by_id: a.lastEditedById || null,
            approved_by: a.approvedBy || null,
            approved_by_id: a.approvedById || null,
          }))
        ),
      }).catch(() => null)
    );
  }

  if (Array.isArray(data.opportunities) && data.opportunities.length > 0) {
    tasks.push(
      fetch(`${url}/rest/v1/opportunities`, {
        method: "POST",
        headers,
        body: JSON.stringify(
          data.opportunities.map((o) => ({
            id: o.id,
            slug: o.slug,
            title: o.title,
            provider: o.provider,
            type: o.type,
            summary: o.summary,
            eligibility: o.eligibility,
            benefits: o.benefits,
            deadline: o.deadline,
            official_url: o.officialUrl,
            source_name: o.sourceName,
            open_closed_status: o.openClosedStatus,
            last_verified: o.lastVerified,
            notes: o.notes,
            workflow_status: o.workflowStatus,
          }))
        ),
      }).catch(() => null)
    );
  }

  if (Array.isArray(data.scholarQuestions) && data.scholarQuestions.length > 0) {
    tasks.push(
      fetch(`${url}/rest/v1/scholar_questions`, {
        method: "POST",
        headers,
        body: JSON.stringify(
          data.scholarQuestions.map((q) => ({
            id: q.id,
            slug: q.slug,
            topic: q.topic,
            subject: q.subject,
            question_text: q.questionText,
            public_question_summary: q.publicQuestionSummary || null,
            display_name: q.displayName || null,
            email: q.email || null,
            anonymous_preference: q.anonymousPreference,
            consent_given: q.consentGiven,
            submitted_at: q.submittedAt,
            status: q.status,
            answer_text: q.answerText || [],
            references_list: q.references || [],
            scholar_reviewer_name: q.scholarReviewerName || null,
            scholar_credentials: q.scholarCredentials || null,
            editor_approver_name: q.editorApproverName || null,
            reviewed_at: q.reviewedAt || null,
            published_at: q.publishedAt || null,
            is_demo: Boolean(q.isDemo),
          }))
        ),
      }).catch(() => null)
    );
  }

  if (Array.isArray(data.storySubmissions) && data.storySubmissions.length > 0) {
    tasks.push(
      fetch(`${url}/rest/v1/story_submissions`, {
        method: "POST",
        headers,
        body: JSON.stringify(
          data.storySubmissions.map((s) => ({
            id: s.id,
            contributor_name: s.contributorName,
            email: s.email,
            institution: s.institution || null,
            location: s.location || null,
            phone: s.phone || null,
            category: s.category,
            headline: s.headline,
            summary: s.summary,
            body: s.body,
            preferred_byline: s.preferredByline || null,
            source_links: s.sourceLinks || null,
            attachments: s.attachments || [],
            consent_given: s.consentGiven,
            submitted_at: s.submittedAt,
            status: s.status,
            editor_notes: s.editorNotes || null,
          }))
        ),
      }).catch(() => null)
    );
  }

  if (Array.isArray(data.contactSubmissions) && data.contactSubmissions.length > 0) {
    tasks.push(
      fetch(`${url}/rest/v1/contact_submissions`, {
        method: "POST",
        headers,
        body: JSON.stringify(
          data.contactSubmissions.map((c) => ({
            id: c.id,
            name: c.name,
            email: c.email,
            enquiry_type: c.enquiryType,
            organisation: c.organisation || null,
            subject: c.subject || null,
            article_url: c.articleUrl || null,
            message: c.message,
            submitted_at: c.submittedAt,
            status: c.status,
          }))
        ),
      }).catch(() => null)
    );
  }

  if (Array.isArray(data.media) && data.media.length > 0) {
    tasks.push(
      fetch(`${url}/rest/v1/media`, {
        method: "POST",
        headers,
        body: JSON.stringify(
          data.media.map((m) => ({
            id: m.id,
            filename: m.filename,
            url: m.url,
            caption: m.caption,
            credit: m.credit,
            uploaded_at: m.uploadedAt,
            uploaded_by: m.uploadedBy,
          }))
        ),
      }).catch(() => null)
    );
  }

  if (Array.isArray(data.activityLogs) && data.activityLogs.length > 0) {
    tasks.push(
      fetch(`${url}/rest/v1/admin_activity_logs`, {
        method: "POST",
        headers,
        body: JSON.stringify(
          data.activityLogs.map((l) => ({
            id: l.id,
            actor_id: l.actorId,
            actor_name: l.actorName,
            actor_email: l.actorEmail,
            actor_role: l.actorRole,
            action: l.action,
            target_type: l.targetType,
            target_id: l.targetId || null,
            target_title: l.targetTitle,
            status_change: l.statusChange || null,
            details: l.details || null,
            super_admin_review_status: l.superAdminReviewStatus || "Pending Review",
            super_admin_review_note: l.superAdminReviewNote || null,
            reviewed_by_super_admin: l.reviewedBySuperAdmin || null,
            reviewed_at: l.reviewedAt || null,
            created_at: l.createdAt,
          }))
        ),
      }).catch(() => null)
    );
  }

  await Promise.allSettled(tasks);
}

/**
 * Upload a media file to durable Supabase Storage (`d2j-media` bucket) when configured.
 * Returns the permanent public URL, or null if Supabase Storage is not configured.
 */
export async function uploadToSupabaseStorage(
  filename: string,
  buffer: Buffer,
  contentType: string
): Promise<string | null> {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "d2j-media";
  try {
    // Ensure bucket exists (idempotent)
    await fetch(`${cfg.url}/storage/v1/bucket`, {
      method: "POST",
      headers: getHeaders(cfg.serviceRoleKey),
      body: JSON.stringify({ id: bucket, name: bucket, public: true }),
    }).catch(() => null);

    const uploadRes = await fetch(
      `${cfg.url}/storage/v1/object/${bucket}/${encodeURIComponent(filename)}`,
      {
        method: "POST",
        headers: {
          apikey: cfg.serviceRoleKey,
          Authorization: `Bearer ${cfg.serviceRoleKey}`,
          "Content-Type": contentType,
          "x-upsert": "true",
        },
        body: new Uint8Array(buffer),
      }
    );

    if (!uploadRes.ok) {
      return null;
    }

    return `${cfg.url}/storage/v1/object/public/${bucket}/${encodeURIComponent(filename)}`;
  } catch {
    return null;
  }
}

/**
 * Deletes a previously uploaded file from Supabase Storage (`d2j-media`) when an article or ad is deleted
 * so unused media files never fill up the bucket.
 */
export async function deleteFromSupabaseStorage(publicUrl?: string): Promise<boolean> {
  if (!publicUrl) return false;
  const cfg = getSupabaseConfig();
  if (!cfg) return false;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "d2j-media";
  const prefix = `${cfg.url}/storage/v1/object/public/${bucket}/`;
  if (!publicUrl.startsWith(prefix)) return false;

  const objectName = decodeURIComponent(publicUrl.slice(prefix.length).split("?")[0]);
  if (!objectName || objectName === "cms-state-v1.json") return false;

  try {
    const res = await fetch(
      `${cfg.url}/storage/v1/object/${bucket}/${encodeURIComponent(objectName)}`,
      {
        method: "DELETE",
        headers: {
          apikey: cfg.serviceRoleKey,
          Authorization: `Bearer ${cfg.serviceRoleKey}`,
        },
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}
