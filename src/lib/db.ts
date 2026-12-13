import fs from "fs";
import path from "path";
import os from "os";
import crypto from "crypto";
import {
  isSupabaseConfigured,
  loadStateFromSupabase,
  saveStateToSupabase,
} from "./supabase";

export type ArticleStatus = "Draft" | "Submitted for Review" | "Approved" | "Published" | "Unpublished";
export type VerificationType = "V" | "S" | "D"; // Verified source, Source checked, Demo content
export type ArtTheme = "campus" | "library" | "quran" | "community" | "biz" | "well";

export type ArticleBlockType =
  | "paragraph"
  | "heading"
  | "image"
  | "gallery"
  | "quote"
  | "video";

export interface ArticleContentBlock {
  id: string;
  type: ArticleBlockType;
  text?: string;
  imageUrl?: string;
  imageCaption?: string;
  secondImageUrl?: string;
  secondImageCaption?: string;
  videoUrl?: string;
  quoteAttribution?: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  category: string; // e.g., 'news', 'campus', 'islam', 'education', 'business', 'health', 'lifestyle', 'opinion', 'multimedia', 'events'
  tags: string[];
  summary: string;
  body: string[];
  contentBlocks?: ArticleContentBlock[];
  authorId: string;
  authorName: string;
  publishedAt: string;
  updatedAt: string;
  artTheme: ArtTheme;
  featuredImage?: string;
  featuredVideo?: string;
  imageCaption?: string;
  verification: VerificationType;
  sourceName?: string;
  sourceUrl?: string;
  status: ArticleStatus;
  featured?: boolean;
  breaking?: boolean;
  views: number;
  seoTitle?: string;
  seoDescription?: string;
  correctionNote?: string;
  lastEditedBy?: string;
  lastEditedById?: string;
  approvedBy?: string;
  approvedById?: string;
}

export interface ArticleComment {
  id: string;
  articleId: string;
  articleSlug: string;
  articleTitle: string;
  authorName: string;
  authorEmail?: string;
  locationOrCampus?: string;
  content: string;
  createdAt: string;
  status: "Approved" | "Pending" | "Hidden";
}

export interface Category {
  slug: string;
  name: string;
  description: string;
  topics: string[];
}

export interface Author {
  id: string;
  name: string;
  role: string;
  bio: string;
  avatarInitials: string;
  verifiedCredentials?: string;
}

export type OpportunityStatus = "Draft" | "Source Verification" | "Published" | "Expired/Archived";

export interface Opportunity {
  id: string;
  slug: string;
  title: string;
  provider: string;
  type: "Scholarship" | "Internship" | "Fellowship" | "Graduate Opportunity" | "Career Guide" | "Programme";
  summary: string;
  eligibility: string;
  benefits: string;
  deadline: string;
  officialUrl: string;
  sourceName: string;
  openClosedStatus: "Upcoming" | "Open" | "Closed" | "Closed (deadline unconfirmed)";
  lastVerified: string;
  notes: string;
  workflowStatus: OpportunityStatus;
}

export type ScholarQAStatus =
  | "Private Submission"
  | "Editorial Screening"
  | "Scholar Review"
  | "Approved Public Answer"
  | "Published"
  | "Declined";

export interface ScholarQuestion {
  id: string;
  slug: string;
  topic: string;
  subject: string;
  questionText: string;
  publicQuestionSummary?: string;
  displayName?: string;
  email?: string;
  anonymousPreference: boolean;
  consentGiven: boolean;
  submittedAt: string;
  status: ScholarQAStatus;
  answerText?: string[];
  references?: string[];
  scholarReviewerName?: string;
  scholarCredentials?: string;
  editorApproverName?: string;
  reviewedAt?: string;
  publishedAt?: string;
  isDemo?: boolean;
}

export type StorySubmissionStatus =
  | "Submitted"
  | "Editorial Review"
  | "Accepted"
  | "Rejected"
  | "Prepared for Publication";

export interface StorySubmission {
  id: string;
  contributorName: string;
  email: string;
  institution?: string;
  location?: string;
  phone?: string;
  category: string;
  headline: string;
  summary: string;
  body: string;
  preferredByline?: string;
  sourceLinks?: string;
  attachments: { name: string; size: number; url?: string }[];
  consentGiven: boolean;
  submittedAt: string;
  status: StorySubmissionStatus;
  editorNotes?: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  enquiryType: string;
  organisation?: string;
  subject?: string;
  articleUrl?: string;
  message: string;
  submittedAt: string;
  status: "New" | "Reviewed" | "Resolved";
}

export interface MediaItem {
  id: string;
  filename: string;
  url: string;
  caption: string;
  credit: string;
  uploadedAt: string;
  uploadedBy: string;
}

export type UserRole = "SUPER_ADMIN" | "ADMINISTRATOR" | "EDITOR" | "CONTRIBUTOR" | "SCHOLAR";

export type DashboardPermission =
  | "overview"
  | "articles"
  | "publish_articles"
  | "categories"
  | "authors"
  | "opportunities"
  | "ask-scholar"
  | "approved-answers"
  | "story-submissions"
  | "contacts"
  | "media"
  | "users"
  | "admin-reviews"
  | "analytics"
  | "advertisements"
  | "seo-performance"
  | "settings";

export const ALL_DASHBOARD_PERMISSIONS: DashboardPermission[] = [
  "overview",
  "articles",
  "publish_articles",
  "categories",
  "authors",
  "opportunities",
  "ask-scholar",
  "approved-answers",
  "story-submissions",
  "contacts",
  "media",
  "users",
  "admin-reviews",
  "analytics",
  "advertisements",
  "seo-performance",
  "settings",
];

export function getDefaultPermissionsForRole(role: UserRole): DashboardPermission[] {
  switch (role) {
    case "SUPER_ADMIN":
      return [...ALL_DASHBOARD_PERMISSIONS];
    case "ADMINISTRATOR":
      return [
        "overview",
        "articles",
        "publish_articles",
        "categories",
        "authors",
        "opportunities",
        "ask-scholar",
        "approved-answers",
        "story-submissions",
        "contacts",
        "media",
        "admin-reviews",
        "analytics",
        "advertisements",
        "seo-performance",
        "settings",
      ];
    case "EDITOR":
      return [
        "overview",
        "articles",
        "publish_articles",
        "categories",
        "authors",
        "opportunities",
        "ask-scholar",
        "approved-answers",
        "story-submissions",
        "contacts",
        "media",
        "analytics",
        "seo-performance",
      ];
    case "SCHOLAR":
      return ["overview", "ask-scholar", "approved-answers"];
    case "CONTRIBUTOR":
    default:
      return ["overview", "articles", "media"];
  }
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  passwordHash: string;
  active: boolean;
  isSuperAdmin?: boolean;
  permissions?: DashboardPermission[];
  allowedCategories?: string[];
  createdBy?: string;
  createdAt?: string;
  lastLoginAt?: string;
}

export interface AdminActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  targetType:
    | "article"
    | "opportunity"
    | "scholar_qa"
    | "story_submission"
    | "contact"
    | "comment"
    | "user"
    | "category"
    | "author"
    | "media"
    | "advertisement"
    | "settings";
  targetId?: string;
  targetTitle: string;
  statusChange?: string;
  details?: string;
  superAdminReviewStatus?: "Pending Review" | "Approved" | "Needs Revision";
  superAdminReviewNote?: string;
  reviewedBySuperAdmin?: string;
  reviewedAt?: string;
  createdAt: string;
}

export type AdPlacement =
  | "homepage_header"
  | "homepage_between_sections"
  | "article_top"
  | "in_article"
  | "article_bottom"
  | "desktop_sidebar"
  | "category_page"
  | "mobile_responsive";

export type AdStatus = "Active" | "Paused" | "Expired" | "Rejected";
export type AdPaymentStatus = "Paid" | "Pending" | "Part-Paid" | "Complimentary";

export interface Advertisement {
  id: string;
  title: string;
  advertiserName: string;
  bannerUrl: string;
  destinationUrl: string;
  placement: AdPlacement;
  dimensions: "728x90" | "970x90" | "300x250" | "300x600" | "320x100";
  labelType: "Advertisement" | "Sponsored";
  targetCategories: string[]; // ['ALL'] or specific category slugs
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status: AdStatus;
  priceNgn: number;
  paymentStatus: AdPaymentStatus;
  impressions: number;
  clicks: number;
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyAnalyticsRollup {
  date: string; // YYYY-MM-DD
  pageViews: number;
  uniqueVisitors: number;
  articleViews: Record<string, number>;
  sources: {
    direct: number;
    search: number;
    social: number;
    referral: number;
  };
  devices: {
    mobile: number;
    desktop: number;
    tablet: number;
  };
  countries: Record<string, number>;
  totalEngagementSeconds: number;
  engagedSessions: number;
}

export interface SiteSettings {
  siteName: string;
  shortName: string;
  tagline: string;
  breakingNewsEnabled: boolean;
  breakingNewsText: string;
  breakingNewsUrl: string;
  newsletterProviderConfigured: boolean;
  newsletterProviderName: string;
  officialEmail: string;
  businessEmail: string;
  officeLocation: string;
  socialLinks: {
    facebook: string;
    x: string;
    whatsapp: string;
  };
  showPublicArticleViews?: boolean;
  ga4MeasurementId?: string;
  adsenseEnabled?: boolean;
  adsenseClientId?: string;
}

export interface DatabaseSchema {
  articles: Article[];
  deletedArticleIds?: string[];
  categories: Category[];
  authors: Author[];
  opportunities: Opportunity[];
  scholarQuestions: ScholarQuestion[];
  storySubmissions: StorySubmission[];
  contactSubmissions: ContactSubmission[];
  comments?: ArticleComment[];
  media: MediaItem[];
  users: User[];
  activityLogs?: AdminActivityLog[];
  advertisements?: Advertisement[];
  analyticsRollups?: DailyAnalyticsRollup[];
  settings: SiteSettings;
}

export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "_d2j_salt_2026").digest("hex");
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "db.json");

const DEFAULT_CATEGORIES: Category[] = [
  {
    slug: "news",
    name: "News",
    description: "Reporting on Nigerian Muslim communities, education, youth and international Muslim affairs.",
    topics: ["All", "Nigeria", "Education policy", "Youth and community", "International", "JAMB", "MSSN"],
  },
  {
    slug: "campus",
    name: "Campus and Student Life",
    description: "The voice of Muslim students in Nigerian universities, polytechnics and colleges: campus news, achievements, opportunities and student voices.",
    topics: ["All", "Campus News", "Student Achievements", "Scholarships", "Internships", "Campus Organisations", "Student Voices", "Events", "MSSN", "Study tips"],
  },
  {
    slug: "islam",
    name: "Islamic Knowledge",
    description: "Educational articles, study guides and reflections for Muslim students and young people. Religious guidance appears only after scholarly review.",
    topics: ["All", "Qur’an and Tafsir", "Hadith and Sunnah", "Islamic History", "Faith and Spirituality", "Worship and Daily Practice", "Character and Ethics", "Family and Society"],
  },
  {
    slug: "education",
    name: "Education and Careers",
    description: "Study, skills, scholarship guidance and career development for students and graduates.",
    topics: ["All", "Careers", "Skills", "Scholarship guidance", "Internship opportunities", "Academic development"],
  },
  {
    slug: "business",
    name: "Business and Economy",
    description: "Economic developments, Muslim-owned businesses, entrepreneurship, halal finance and budgeting.",
    topics: ["All", "Money", "Entrepreneurship", "Islamic Finance", "Halal Business"],
  },
  {
    slug: "health",
    name: "Health and Well-being",
    description: "Physical and mental health, student stress management, nutrition and evidence-based well-being.",
    topics: ["All", "Well-being", "Student Health", "Nutrition", "Mental Health"],
  },
  {
    slug: "politics",
    name: "Politics and Society",
    description: "Nigerian politics, public policy, civic education, youth participation and governance.",
    topics: ["All", "Governance", "Civic Education", "Public Policy", "Student Union"],
  },
  {
    slug: "lifestyle",
    name: "Fashion, Food and Lifestyle",
    description: "Modest fashion, halal food, affordable student meals, culture and positive youth lifestyle.",
    topics: ["All", "Fashion", "Food", "Culture", "Student Living"],
  },
  {
    slug: "opinion",
    name: "Opinion and Features",
    description: "Signed commentary, student experiences, long-form features and human-interest reporting. Clearly labelled as opinion.",
    topics: ["All", "Opinion", "Features", "Student Perspectives"],
  },
  {
    slug: "multimedia",
    name: "Multimedia",
    description: "Short reminders, recorded lectures, scholar interviews, podcasts and campus video reports.",
    topics: ["All", "Videos", "Podcasts", "Lectures"],
  },
  {
    slug: "events",
    name: "Community Events",
    description: "Lectures, conferences, campus programmes, youth camps and Muslim organisation announcements.",
    topics: ["All", "Conferences", "Youth Camps", "Seminars"],
  },
];

const DEFAULT_AUTHORS: Author[] = [
  {
    id: "auth-1",
    name: "D2J Editorial Desk",
    role: "Editorial Summary Team",
    bio: "The D-Path to Jannah Media Hub editorial desk produces verified source summaries and original reporting focused on Nigerian Muslim communities and students.",
    avatarInitials: "D",
    verifiedCredentials: "Official D2J Editorial Team",
  },
  {
    id: "auth-lukman-raimi",
    name: "Lukman Raimi, PhD, LL.M, MNIM",
    role: "Educational Administrator, Public Speaker & Lecturer",
    bio: "Dr. Lukman Raimi is an educational administrator, public speaker, former deputy Imam at two higher education institutions, and lecturer with over 30 years of cumulative academic and leadership experience.",
    avatarInitials: "L",
    verifiedCredentials: "PhD, LL.M, MNIM — Educational Administrator & Lecturer",
  },
  {
    id: "auth-abdulghanyy-animashaun",
    name: "AbdulGhanyy Adeola Animashaun",
    role: "Contributing Columnist & Public Affairs Analyst",
    bio: "AbdulGhanyy Adeola Animashaun writes analytical opinion pieces and commentary on international affairs, governance, and Muslim community perspectives for D-Path to Jannah Media Hub.",
    avatarInitials: "A",
  },
  {
    id: "auth-2",
    name: "Demo Author",
    role: "Staff Writer (Demo)",
    bio: "Sample author profile used on demonstration layout articles until live editorial bylines are assigned.",
    avatarInitials: "S",
  },
];

const DEMO_BODY = [
  "This is demo content written to test layout and reading comfort. It describes no real event, person or organisation.",
  "Students often balance study, work and community commitments. A well-planned programme can bring study skills, digital skills and mentoring together in one place, and give younger students a clear picture of what to expect on campus.",
  "On the live site, every story carries a named source, a publication date, a verification badge and clear editorial attribution.",
];

const DEFAULT_ARTICLES: Article[] = [
  {
    id: "art-such-is-life-truth-has-prevailed-animashaun-2026",
    slug: "such-is-life-truth-has-prevailed",
    title: "Such Is Life: Truth Has Prevailed",
    summary:
      "From prominence to political oblivion, Palestine has emerged as a defining issue in Benjamin Netanyahu’s political downfall — yet a change of faces in Tel Aviv means little without justice, self-determination, and an end to occupation.",
    body: [
      "From prominence to political oblivion, Palestine has emerged as a defining issue in Netanyahu’s political downfall. The once formidable and vociferous Prime Minister, alongside his political lieutenants, has been shown the exit door after losing the confidence of his people. For a leader who polarised his nation and presided over the devastation of an already volatile region, his departure may well be a case of good riddance to bad rubbish.",
      "This development marks an inflection point in the future of the two-state solution, whereas a reduction in the intensity of violence is far from guaranteed.",
      "Indeed, Netanyahu arguably represents a broader position within Israeli Zionist society. Whether under Netanyahu or Eisenkot, the fundamental question remains whether the Israeli political establishment is genuinely prepared to accept the existence of a sovereign Palestinian state. The prevailing political posture suggests otherwise. This means that it is not yet Uhuru for Palestinians or the wider Middle East. The rhetoric surrounding the purported Gaza Peace Plan, alongside persistent and unchecked settler violence, offers little assurance of a genuine commitment to peace.",
      "The incoming government, built on a delicate coalition arrangement, has an opportunity to learn from Netanyahu’s disastrous political and diplomatic choices, which have increasingly isolated Israel from much of the international community. Whether the coalition agreement can withstand internal contradictions, sustain the government and restore public confidence remains to be seen. This herculean task requires a sober recognition of Israel’s international obligations and limitations, rather than the assumption that it can operate above international law and the legitimate concerns of other nations.",
      "The significance of Netanyahu’s political downfall extends beyond the fortunes of an individual politician. It reinforces the enduring reality that power is never permanent, that sustained violence ultimately breeds resentment and political unpopularity, and that peace is a symbiotic undertaking. No nation can indefinitely obstruct the aspirations and development of its neighbours while expecting to enjoy lasting security and prosperity itself. Netanyahu’s reluctance to relinquish power, even in the face of growing rejection, reflects the bitterness of a political leader whose authority was increasingly challenged by the very people he claimed to protect. After boasting about redrawing the regional map, he ultimately found himself pushed out of the political picture.",
      "Gadi Eisenkot, as the new Prime Minister, must therefore demonstrate a genuine commitment to peaceful coexistence if his administration is to leave a meaningful legacy. He faces the difficult task of distancing the country from Netanyahu’s political excesses, maintaining the fragile coalition arrangement and rebuilding public trust, both at home and abroad. However, serious questions remain about the extent to which his personal experiences and political convictions will shape his approach to Gaza and the West Bank. Having lost his son in the Gaza offensive, can he rise above the emotional and ideological burden of that tragedy to embrace a political settlement that allows Palestinians to live with dignity, freedom and security? That remains one of the defining tests of his leadership.",
      "Undoubtedly, one of the fundamental obstacles to lasting peace in the Middle East is the Zionist supremacy ideology and mindset: a worldview rooted in domination, territorial control, exclusion and the politics of divide, rule and conquer. Such a mindset is inherently incompatible with sustainable coexistence. The international community has increasingly become more conscious of the consequences of this ideology, and Israel must now confront a difficult choice: comply or contend. To comply with and embrace the principles of equality, accountability and peaceful coexistence, or continue to contend with mounting diplomatic, political and moral resistance.",
      "With the departure of the far-right political establishment, the critical question is: what comes next for the occupying power and the occupied territories? It is important to recognise that the wider regional question extends beyond Gaza and the West Bank. It encompasses the unresolved territorial and political disputes involving Lebanon and Syria, as well as the questionable positions of some regional governments whose political dependence on foreign powers often comes at the expense of their own people and regional solidarity.",
      "Ultimately, a change in political leadership will mean little if it does not produce a fundamental change in political direction. Palestine does not merely need a change of faces in Tel Aviv; they need freedom, justice, self-determination and the right to exist in a sovereign state. The wider Middle East equally deserves an end to occupation, external domination and perpetual conflict.",
      "History has repeatedly demonstrated that military superiority cannot guarantee political legitimacy, occupation cannot produce enduring peace, and no nation can secure its future by permanently denying another people the right to theirs.",
    ],
    contentBlocks: [
      {
        id: "blk-animashaun-truth-1",
        type: "paragraph",
        text: "From prominence to political oblivion, Palestine has emerged as a defining issue in Netanyahu’s political downfall. The once formidable and vociferous Prime Minister, alongside his political lieutenants, has been shown the exit door after losing the confidence of his people. For a leader who polarised his nation and presided over the devastation of an already volatile region, his departure may well be a case of good riddance to bad rubbish.\n\nThis development marks an inflection point in the future of the two-state solution, whereas a reduction in the intensity of violence is far from guaranteed.\n\nIndeed, Netanyahu arguably represents a broader position within Israeli Zionist society. Whether under Netanyahu or Eisenkot, the fundamental question remains whether the Israeli political establishment is genuinely prepared to accept the existence of a sovereign Palestinian state. The prevailing political posture suggests otherwise. This means that it is not yet Uhuru for Palestinians or the wider Middle East. The rhetoric surrounding the purported Gaza Peace Plan, alongside persistent and unchecked settler violence, offers little assurance of a genuine commitment to peace.\n\nThe incoming government, built on a delicate coalition arrangement, has an opportunity to learn from Netanyahu’s disastrous political and diplomatic choices, which have increasingly isolated Israel from much of the international community. Whether the coalition agreement can withstand internal contradictions, sustain the government and restore public confidence remains to be seen. This herculean task requires a sober recognition of Israel’s international obligations and limitations, rather than the assumption that it can operate above international law and the legitimate concerns of other nations.\n\nThe significance of Netanyahu’s political downfall extends beyond the fortunes of an individual politician. It reinforces the enduring reality that power is never permanent, that sustained violence ultimately breeds resentment and political unpopularity, and that peace is a symbiotic undertaking. No nation can indefinitely obstruct the aspirations and development of its neighbours while expecting to enjoy lasting security and prosperity itself. Netanyahu’s reluctance to relinquish power, even in the face of growing rejection, reflects the bitterness of a political leader whose authority was increasingly challenged by the very people he claimed to protect. After boasting about redrawing the regional map, he ultimately found himself pushed out of the political picture.\n\nGadi Eisenkot, as the new Prime Minister, must therefore demonstrate a genuine commitment to peaceful coexistence if his administration is to leave a meaningful legacy. He faces the difficult task of distancing the country from Netanyahu’s political excesses, maintaining the fragile coalition arrangement and rebuilding public trust, both at home and abroad. However, serious questions remain about the extent to which his personal experiences and political convictions will shape his approach to Gaza and the West Bank. Having lost his son in the Gaza offensive, can he rise above the emotional and ideological burden of that tragedy to embrace a political settlement that allows Palestinians to live with dignity, freedom and security? That remains one of the defining tests of his leadership.\n\nUndoubtedly, one of the fundamental obstacles to lasting peace in the Middle East is the Zionist supremacy ideology and mindset: a worldview rooted in domination, territorial control, exclusion and the politics of divide, rule and conquer. Such a mindset is inherently incompatible with sustainable coexistence. The international community has increasingly become more conscious of the consequences of this ideology, and Israel must now confront a difficult choice: comply or contend. To comply with and embrace the principles of equality, accountability and peaceful coexistence, or continue to contend with mounting diplomatic, political and moral resistance.\n\nWith the departure of the far-right political establishment, the critical question is: what comes next for the occupying power and the occupied territories? It is important to recognise that the wider regional question extends beyond Gaza and the West Bank. It encompasses the unresolved territorial and political disputes involving Lebanon and Syria, as well as the questionable positions of some regional governments whose political dependence on foreign powers often comes at the expense of their own people and regional solidarity.\n\nUltimately, a change in political leadership will mean little if it does not produce a fundamental change in political direction. Palestine does not merely need a change of faces in Tel Aviv; they need freedom, justice, self-determination and the right to exist in a sovereign state. The wider Middle East equally deserves an end to occupation, external domination and perpetual conflict.\n\nHistory has repeatedly demonstrated that military superiority cannot guarantee political legitimacy, occupation cannot produce enduring peace, and no nation can secure its future by permanently denying another people the right to theirs.\n\n*Written by AbdulGhanyy Adeola Animashaun for publication on D-Path to Jannah Media Hub.*",
      },
    ],
    category: "opinion",
    tags: [
      "Opinion",
      "International",
      "Palestine",
      "Gaza",
      "Middle East",
      "Netanyahu",
      "Gadi Eisenkot",
    ],
    authorId: "auth-abdulghanyy-animashaun",
    authorName: "AbdulGhanyy Adeola Animashaun",
    publishedAt: "2026-12-13",
    updatedAt: "2026-12-13",
    artTheme: "community",
    featuredImage: "/uploads/palestine-flag-truth-has-prevailed.jpg",
    imageCaption:
      "Palestinian youths raise the Palestinian flag over rubble — a symbol of resilience and the enduring call for justice and self-determination.",
    verification: "V",
    sourceName: "D-Path to Jannah Media Hub Opinion Desk",
    status: "Published",
    featured: true,
    views: 14,
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-great-ife-anthem-oau-50th-convocation-olasupo-ojo-2026",
    slug: "there-is-only-one-great-ife-in-the-universe-the-story-of-the-iconic-anthem-that-has-become-the-soul-of-oau",
    title: "THERE IS ONLY ONE GREAT IFE IN THE UNIVERSE: THE STORY OF THE ICONIC ANTHEM THAT HAS BECOME THE SOUL OF OAU",
    summary:
      "From a Law student's expression of gratitude in 1992 to a cherished university tradition, the Great Ife Anthem composed by Barrister Olasupo Ojo continues to unite generations as Obafemi Awolowo University marks its 50th Convocation.",
    body: [
      "From a Law student's expression of gratitude in 1992 to a cherished university tradition, the Great Ife Anthem continues to unite generations and celebrate the distinctive spirit of Obafemi Awolowo University.",
      "\"There is only one Great Ife in the universe; another Great Ife is a counterfeit!\"",
      "Few university declarations command the enthusiasm, pride and collective energy that accompany these words whenever the Great Ife Anthem is rendered.",
      "At Obafemi Awolowo University (OAU), Ile-Ife, the declaration is more than a memorable line in a university song. It is an expression of identity, belonging, shared history and an enduring affection for an institution that has shaped generations of students.",
      "During the recently concluded 50th Convocation of Obafemi Awolowo University, the familiar anthem was rendered at different moments of the celebrations, once again bringing to life the unmistakable spirit of Great Ife.",
      "As graduating students, alumni, lecturers and other members of the university community joined in the celebrations, the anthem provided a familiar connection between generations. Its powerful words and characteristic delivery reminded everyone that being a Great Ife is an identity many continue to carry with pride long after leaving the university.",
      "But behind this remarkable tradition is the story of an alumnus whose affection for his university inspired him to create something he hoped would outlive him.",
      "A lasting gift from a Great Ife: The story of Barrister Olasupo Ojo",
      "The Great Ife Anthem is attributed to Barrister Olasupo Ojo, an alumnus of Obafemi Awolowo University who studied Law.",
      "Accounts of the anthem's origin place its composition in June 1992, during Ojo's final year at the university. The date and location commonly associated with the composition are Friday, 19 June 1992, at the Hezekiah Oluwasanmi Library.",
      "It is a particularly fitting setting for the creation of a composition that would eventually become one of the most recognisable expressions of the university's identity.",
      "Reflecting on his relationship with Great Ife and the inspiration behind the anthem, Ojo explained that his university experience had left an indelible impression on him. He described Great Ife as an institution that breeds greatness in those who pass through it.",
      "In a statement attributed to him, he said: \"This is a beautiful piece that only a Great Ife like you can author. Great Ife breeds greatness in all that passes through it. I passed through Great Ife, and I love every second I spent there as a law student. In appreciation, I decided to leave something that will outlive me. Hence, I, OLASUPO OJO, composed the GREAT IFE ANTHEM in 1992, my final year in the University.\"",
      "He further expressed his delight at seeing the anthem rendered passionately at different occasions, including conferences, meetings, matriculations, convocations, congresses and wedding receptions of former Great Ife students.",
      "His statement concluded with a declaration that captures the depth of his attachment to the institution: \"Greatness has no other symbol than GREAT IFE!\"",
      "What began as an alumnus's expression of gratitude has become a cherished tradition that continues to resonate across generations of the university community.",
      "More than a song: The energy, the passion and the Great Ife spirit",
      "One of the most remarkable things about the Great Ife Anthem is not merely its lyrics, but the passion with which it is rendered.",
      "Whenever the opportunity arises, students and alumni often rise to their feet, with clenched right fists raised in solidarity, as they sing. The atmosphere becomes electric, with enthusiasm that is difficult to explain to anyone who has not experienced it.",
      "The anthem is not usually approached as an ordinary ceremonial performance. It is an occasion for collective expression, with participants singing with conviction, energy and unmistakable pride.",
      "For many, the experience brings back memories of undergraduate days, friendships, campus activities, intellectual encounters, student gatherings and the unique atmosphere of life at Great Ife.",
      "Its appeal cuts across graduating sets and generations. Whether one graduated decades ago or is only just completing a degree, the familiar words provide an immediate connection to a shared identity.",
      "The message behind the words",
      "Beyond its energetic delivery, the Great Ife Anthem carries themes that reflect the university's intellectual, cultural and activist traditions.",
      "It opens with a celebration of the university's campus: Great Ife, Great Ife / Africa's most beautiful campus. It then calls for consciousness, vigilance and progress: Conscious, Vigilant, Progressive.",
      "One of its most striking lines is: Aluta against all oppression. The reference to Aluta evokes the tradition of struggle, solidarity and collective action associated with student activism. It expresses the determination to stand against oppression and work towards the common good.",
      "The anthem also celebrates the broader university experience through its reference to learning, culture, sports and struggle: Forward ever, backward never / For learning and culture / Sports and struggle.",
      "It concludes with an expression of affection and the unforgettable declaration: Great Ife, GREAT! / I love you / There is only one Great Ife in the universe / Another Great Ife is a counterfeit.",
      "These words have become part of the shared vocabulary of the Great Ife community, carrying a message of pride, solidarity and institutional belonging.",
      "Fifty convocations, one enduring tradition",
      "The 50th Convocation provided another memorable opportunity to witness the enduring place of the anthem in OAU's institutional culture.",
      "A university's history is not defined only by its buildings, academic programmes, research achievements and graduating classes. Its traditions, shared experiences and cultural expressions also contribute to the identity it passes from one generation to another.",
      "The Great Ife Anthem is one such tradition. For the thousands who have passed through the university, it represents more than the years spent pursuing academic qualifications. It recalls an experience, a community and an identity that remain meaningful long after graduation.",
      "The fact that the anthem continues to be rendered passionately at university ceremonies and alumni gatherings is a testament to the enduring connection many people maintain with their alma mater.",
      "A legacy that continues to speak",
      "The story of Barrister Olasupo Ojo is a reminder that lasting contributions to an institution can take many forms.",
      "Some leave behind buildings, others establish scholarships, create opportunities or make contributions through professional service. Ojo's contribution, as the anthem's attributed composer, took the form of a song inspired by gratitude and affection for his university.",
      "He reportedly wanted to leave something that would outlive him. More than three decades later, the composition continues to be sung, celebrated and passed on to new generations of Great Ifes.",
      "Perhaps this is the most remarkable aspect of the story: a student's expression of appreciation has grown into a tradition that connects thousands of people through a shared declaration of identity.",
      "As Obafemi Awolowo University celebrates its 50th Convocation and looks towards the future, the anthem remains a familiar reminder of its distinctive heritage.",
      "And whenever the occasion calls for it, generations of Great Ifes will continue to rise, raise their fists and declare with unmistakable enthusiasm: THERE IS ONLY ONE GREAT IFE IN THE UNIVERSE; ANOTHER GREAT IFE IS A COUNTERFEIT! GREAT IFE! GREAT!! GREAT!!! GREAT!!!! GRRRREEEEAAAAATTTTT!!!",
      "Congratulations to Obafemi Awolowo University on its 50th Convocation. And to Barrister Olasupo Ojo, whose composition has become an enduring part of the Great Ife story, your gift continues to live on.",
    ],
    contentBlocks: [
      {
        id: "blk-great-ife-1",
        type: "paragraph",
        text: "*From a Law student's expression of gratitude in 1992 to a cherished university tradition, the Great Ife Anthem continues to unite generations and celebrate the distinctive spirit of Obafemi Awolowo University.*\n\n> “There is only one Great Ife in the universe; another Great Ife is a counterfeit!”\n\nFew university declarations command the enthusiasm, pride and collective energy that accompany these words whenever the Great Ife Anthem is rendered.\n\nAt Obafemi Awolowo University (OAU), Ile-Ife, the declaration is more than a memorable line in a university song. It is an expression of identity, belonging, shared history and an enduring affection for an institution that has shaped generations of students.\n\nDuring the recently concluded **50th Convocation** of Obafemi Awolowo University, the familiar anthem was rendered at different moments of the celebrations, once again bringing to life the unmistakable spirit of Great Ife.\n\nAs graduating students, alumni, lecturers and other members of the university community joined in the celebrations, the anthem provided a familiar connection between generations. Its powerful words and characteristic delivery reminded everyone that being a Great Ife is an identity many continue to carry with pride long after leaving the university.\n\nBut behind this remarkable tradition is the story of an alumnus whose affection for his university inspired him to create something he hoped would outlive him.",
      },
      {
        id: "blk-great-ife-video",
        type: "video",
        videoUrl: "https://www.facebook.com/share/r/1A54j4ybRR/",
        imageCaption:
          "Watch: Great Ife Anthem rendered with signature energy and pride at Obafemi Awolowo University.",
      },
      {
        id: "blk-great-ife-2",
        type: "paragraph",
        text: "## A lasting gift from a Great Ife: The story of Barrister Olasupo Ojo\n\nThe Great Ife Anthem is attributed to **Barrister Olasupo Ojo**, an alumnus of Obafemi Awolowo University who studied Law.\n\nAccounts of the anthem's origin place its composition in June 1992, during Ojo's final year at the university. The date and location commonly associated with the composition are Friday, 19 June 1992, at the Hezekiah Oluwasanmi Library.\n\nIt is a particularly fitting setting for the creation of a composition that would eventually become one of the most recognisable expressions of the university's identity.\n\nReflecting on his relationship with Great Ife and the inspiration behind the anthem, Ojo explained that his university experience had left an indelible impression on him. He described Great Ife as an institution that breeds greatness in those who pass through it.\n\nIn a statement attributed to him, he said:\n\n> “This is a beautiful piece that only a Great Ife like you can author. Great Ife breeds greatness in all that passes through it. I passed through Great Ife, and I love every second I spent there as a law student. In appreciation, I decided to leave something that will outlive me. Hence, I, OLASUPO OJO, composed the GREAT IFE ANTHEM in 1992, my final year in the University.”\n\nHe further expressed his delight at seeing the anthem rendered passionately at different occasions, including conferences, meetings, matriculations, convocations, congresses and wedding receptions of former Great Ife students.\n\nHis statement concluded with a declaration that captures the depth of his attachment to the institution:\n\n> “Greatness has no other symbol than GREAT IFE!”\n\nWhat began as an alumnus's expression of gratitude has become a cherished tradition that continues to resonate across generations of the university community.\n\n## More than a song: The energy, the passion and the Great Ife spirit\n\nOne of the most remarkable things about the Great Ife Anthem is not merely its lyrics, but the passion with which it is rendered.\n\nWhenever the opportunity arises, students and alumni often rise to their feet, with clenched right fists raised in solidarity, as they sing. The atmosphere becomes electric, with enthusiasm that is difficult to explain to anyone who has not experienced it.\n\nThe anthem is not usually approached as an ordinary ceremonial performance. It is an occasion for collective expression, with participants singing with conviction, energy and unmistakable pride.\n\nFor many, the experience brings back memories of undergraduate days, friendships, campus activities, intellectual encounters, student gatherings and the unique atmosphere of life at Great Ife.\n\nIts appeal cuts across graduating sets and generations. Whether one graduated decades ago or is only just completing a degree, the familiar words provide an immediate connection to a shared identity.\n\n## The message behind the words\n\nBeyond its energetic delivery, the Great Ife Anthem carries themes that reflect the university's intellectual, cultural and activist traditions.\n\nIt opens with a celebration of the university's campus:\n\n> *Great Ife, Great Ife*\n> *Africa's most beautiful campus*\n\nIt then calls for consciousness, vigilance and progress:\n\n> *Conscious, Vigilant, Progressive*\n\nOne of its most striking lines is:\n\n> *Aluta against all oppression*\n\nThe reference to *Aluta* evokes the tradition of struggle, solidarity and collective action associated with student activism. It expresses the determination to stand against oppression and work towards the common good.\n\nThe anthem also celebrates the broader university experience through its reference to learning, culture, sports and struggle:\n\n> *Forward ever, backward never*\n> *For learning and culture*\n> *Sports and struggle*\n\nIt concludes with an expression of affection and the unforgettable declaration:\n\n> *Great Ife, GREAT!*\n> *I love you*\n> *There is only one Great Ife in the universe*\n> *Another Great Ife is a counterfeit.*\n\nThese words have become part of the shared vocabulary of the Great Ife community, carrying a message of pride, solidarity and institutional belonging.\n\n## Fifty convocations, one enduring tradition\n\nThe 50th Convocation provided another memorable opportunity to witness the enduring place of the anthem in OAU's institutional culture.\n\nA university's history is not defined only by its buildings, academic programmes, research achievements and graduating classes. Its traditions, shared experiences and cultural expressions also contribute to the identity it passes from one generation to another.\n\nThe Great Ife Anthem is one such tradition.\n\nFor the thousands who have passed through the university, it represents more than the years spent pursuing academic qualifications. It recalls an experience, a community and an identity that remain meaningful long after graduation.\n\nThe fact that the anthem continues to be rendered passionately at university ceremonies and alumni gatherings is a testament to the enduring connection many people maintain with their alma mater.\n\n## A legacy that continues to speak\n\nThe story of Barrister Olasupo Ojo is a reminder that lasting contributions to an institution can take many forms.\n\nSome leave behind buildings, others establish scholarships, create opportunities or make contributions through professional service. Ojo's contribution, as the anthem's attributed composer, took the form of a song inspired by gratitude and affection for his university.\n\nHe reportedly wanted to leave something that would outlive him. More than three decades later, the composition continues to be sung, celebrated and passed on to new generations of Great Ifes.\n\nPerhaps this is the most remarkable aspect of the story: a student's expression of appreciation has grown into a tradition that connects thousands of people through a shared declaration of identity.\n\nAs Obafemi Awolowo University celebrates its 50th Convocation and looks towards the future, the anthem remains a familiar reminder of its distinctive heritage.\n\nAnd whenever the occasion calls for it, generations of Great Ifes will continue to rise, raise their fists and declare with unmistakable enthusiasm:\n\n**THERE IS ONLY ONE GREAT IFE IN THE UNIVERSE; ANOTHER GREAT IFE IS A COUNTERFEIT!**\n\n**GREAT IFE! GREAT!! GREAT!!! GREAT!!!! GRRRREEEEAAAAATTTTT!!!**\n\nCongratulations to Obafemi Awolowo University on its 50th Convocation. And to Barrister Olasupo Ojo, whose composition has become an enduring part of the Great Ife story, your gift continues to live on.\n\n[Watch the Great Ife Anthem Reel on Facebook](https://www.facebook.com/share/r/1A54j4ybRR/)",
      },
    ],
    category: "campus",
    tags: [
      "Campus News",
      "OAU Ile-Ife",
      "Great Ife",
      "50th Convocation",
      "Student Voices",
      "Nigeria",
    ],
    authorId: "auth-1",
    authorName: "D-Path to Jannah News",
    publishedAt: "2026-12-13",
    updatedAt: "2026-12-13",
    artTheme: "campus",
    featuredImage: "/uploads/oau-great-ife-main-gate.jpg",
    imageCaption:
      "The iconic Main Gate of Obafemi Awolowo University (OAU), Ile-Ife — home of Great Ife, Africa's most beautiful campus.",
    verification: "V",
    sourceName: "D-Path to Jannah News / Facebook Reel",
    sourceUrl: "https://www.facebook.com/share/r/1A54j4ybRR/",
    status: "Published",
    featured: true,
    views: 21,
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-israel-attacks-gaza-west-bank-eisenkot-government-2026",
    slug: "israel-launches-deadly-attacks-in-gaza-west-bank-hours-after-eisenkot-takes-over-government",
    title: "Israel Launches Deadly Attacks In Gaza, West Bank Hours After Eisenkot Takes Over Government",
    summary:
      "Israeli forces have killed at least three Palestinians and wounded several others in attacks across Gaza and the occupied West Bank, just hours after Gadi Eisenkot took over as Israel’s Prime Minister.",
    body: [
      "Israeli forces have killed at least three Palestinians and wounded several others in attacks across Gaza and the occupied West Bank, just hours after Gadi Eisenkot took over as Israel’s Prime Minister.",
      "The renewed violence on Friday has raised concerns that the change in Israel’s political leadership may not bring an immediate improvement to the situation on the ground, as Palestinians continue to face deadly military attacks in both territories.",
      "In the occupied West Bank, 22-year-old Munir Rami Qadah was shot dead near Ramallah, according to the Palestinian Ministry of Health.",
      "Qadah was reportedly killed just hours after signing his marriage contract. The Palestinian news agency, Wafa, reported that Israeli troops had stormed the home of his in-laws.",
      "Israeli forces also demolished the home of a Palestinian man who carried out a car-ramming attack in Bethlehem, while armed settlers from a newly established outpost reportedly attacked Palestinian civilians in two areas south and east of Hebron.",
      "In Gaza, an air raid targeting a tent southeast of Gaza City killed two people, while a drone attack in the Old City seriously wounded at least one person.",
      "Further attacks in Khan Younis reportedly wounded five people in a tent sheltering displaced Palestinians, while another drone strike caused additional casualties, according to an emergency services source cited by Al Jazeera.",
      "Reporting from Gaza City, Al Jazeera correspondent Nour Khaled said artillery shelling, demolitions and gunfire were continuing in areas under Israeli control, indicating that the situation remained largely unchanged despite the change in government.",
      "Meanwhile, Al Jazeera correspondent Ashraf Abu Amra, reporting from Deir el-Balah, said aid deliveries into Gaza had not noticeably improved.",
      "Palestinian National Initiative Secretary-General Mustafa Barghouti expressed scepticism about the new Israeli administration, arguing that its programme was focused on managing the occupation rather than ending it.",
      "Barghouti questioned Eisenkot over the reported settler attacks and the killing of Qadah, while insisting that any proposed peace initiative for Gaza would be meaningless without an immediate halt to Israeli bombardment.",
      "The latest killings came a day after Israel’s parliament, the Knesset, voted 58 to 50 to approve the government led by Eisenkot, a former military chief who succeeded Benjamin Netanyahu.",
      "The continued violence has intensified concerns among Palestinians over whether the change in Israel’s leadership would bring any meaningful improvement to the security and humanitarian situation in Gaza and the occupied West Bank.",
    ],
    contentBlocks: [
      {
        id: "blk-gaza-wb-eisenkot-1",
        type: "paragraph",
        text: "Israeli forces have killed at least three Palestinians and wounded several others in attacks across Gaza and the occupied West Bank, just hours after **Gadi Eisenkot** took over as Israel’s Prime Minister.\n\nThe renewed violence on Friday has raised concerns that the change in Israel’s political leadership may not bring an immediate improvement to the situation on the ground, as Palestinians continue to face deadly military attacks in both territories.\n\nIn the occupied West Bank, 22-year-old Munir Rami Qadah was shot dead near Ramallah, according to the Palestinian Ministry of Health.\n\nQadah was reportedly killed just hours after signing his marriage contract. The Palestinian news agency, *Wafa*, reported that Israeli troops had stormed the home of his in-laws.\n\nIsraeli forces also demolished the home of a Palestinian man who carried out a car-ramming attack in Bethlehem, while armed settlers from a newly established outpost reportedly attacked Palestinian civilians in two areas south and east of Hebron.\n\nIn Gaza, an air raid targeting a tent southeast of Gaza City killed two people, while a drone attack in the Old City seriously wounded at least one person.\n\nFurther attacks in Khan Younis reportedly wounded five people in a tent sheltering displaced Palestinians, while another drone strike caused additional casualties, according to an emergency services source cited by *Al Jazeera*.\n\nReporting from Gaza City, *Al Jazeera* correspondent Nour Khaled said artillery shelling, demolitions and gunfire were continuing in areas under Israeli control, indicating that the situation remained largely unchanged despite the change in government.\n\nMeanwhile, *Al Jazeera* correspondent Ashraf Abu Amra, reporting from Deir el-Balah, said aid deliveries into Gaza had not noticeably improved.\n\nPalestinian National Initiative Secretary-General Mustafa Barghouti expressed scepticism about the new Israeli administration, arguing that its programme was focused on managing the occupation rather than ending it.\n\nBarghouti questioned Eisenkot over the reported settler attacks and the killing of Qadah, while insisting that any proposed peace initiative for Gaza would be meaningless without an immediate halt to Israeli bombardment.\n\nThe latest killings came a day after Israel’s parliament, the Knesset, voted 58 to 50 to approve the government led by Eisenkot, a former military chief who succeeded Benjamin Netanyahu.\n\nThe continued violence has intensified concerns among Palestinians over whether the change in Israel’s leadership would bring any meaningful improvement to the security and humanitarian situation in Gaza and the occupied West Bank.",
      },
    ],
    category: "news",
    tags: ["International", "Gaza", "West Bank", "Palestine", "Middle East"],
    authorId: "auth-1",
    authorName: "D-Path to Jannah Media Hub (DPTJ)",
    publishedAt: "2026-12-12",
    updatedAt: "2026-12-12",
    artTheme: "community",
    featuredImage: "/uploads/gaza-west-bank-attacks-eisenkot-2026.jpg",
    imageCaption:
      "Palestinians and children survey destruction amid ongoing devastation and Israeli attacks in Gaza.",
    verification: "V",
    sourceName: "Al Jazeera / Wafa",
    status: "Published",
    featured: true,
    breaking: true,
    views: 12,
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-netanyahu-era-ends-gadi-eisenkot-israel-pm-2026",
    slug: "breaking-benjamin-netanyahus-era-ends-as-gadi-eisenkot-elected-as-israel-prime-minister",
    title: "BREAKING: Benjamin Netanyahu’s Era Ends As Gadi Eisenkot Elected As Israel Prime Minister",
    summary:
      "Israeli lawmakers have voted to approve a new government led by former military chief Gadi Eisenkot, ending Benjamin Netanyahu's nearly 19-year tenure across three separate terms.",
    body: [
      "The era of Benjamin Netanyahu has ended as Gadi Eisenkot has been elected as Israel Prime Minister.",
      "Benjamin Netanyahu’s tenure ended after having served nearly 19 years in office across three separate tenures.",
      "Israeli lawmakers voted to approve a new government led by former military chief Gadi Eisenkot, following weeks of coalition negotiations after October’s elections failed to produce a clear parliamentary majority.",
      "Israel’s longest-serving prime minister now moves into the opposition.",
      "Details later.",
    ],
    contentBlocks: [
      {
        id: "blk-eisenkot-pm-1",
        type: "paragraph",
        text: "The era of Benjamin Netanyahu has ended as **Gadi Eisenkot** has been elected as Israel Prime Minister.\n\nBenjamin Netanyahu’s tenure ended after having served nearly 19 years in office across three separate tenures.\n\nIsraeli lawmakers voted to approve a new government led by former military chief Gadi Eisenkot, following weeks of coalition negotiations after October’s elections failed to produce a clear parliamentary majority.\n\nIsrael’s longest-serving prime minister now moves into the opposition.\n\n*Details later...*",
      },
    ],
    category: "news",
    tags: ["International", "Middle East", "Israel", "Breaking News"],
    authorId: "auth-1",
    authorName: "D-Path to Jannah Media Hub (DPTJ)",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    artTheme: "community",
    featuredImage: "/uploads/netanyahu-out-gadi-eisenkot-israel-pm.jpg",
    imageCaption:
      "Breaking News: Gadi Eisenkot elected as Israel's new Prime Minister as Benjamin Netanyahu moves into the opposition. Graphic credit: Roya News English.",
    verification: "V",
    sourceName: "Roya News English / International Wire",
    status: "Published",
    featured: true,
    breaking: true,
    views: 15,
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-jamb-registrar-segun-aina-wounds-to-wings-lukman-raimi-2026",
    slug: "new-jamb-registrar-professor-segun-aina-owes-nigerians-an-explanation-on-wounds-to-wings",
    title: "NEW JAMB REGISTRAR, PROFESSOR SEGUN AINA OWES NIGERIANS AN EXPLANATION ON WOUNDS TO WINGS",
    summary:
      "Dr. Lukman Raimi poses five fundamental constitutional, pedagogical, and institutional neutrality questions to the new JAMB Registrar, Professor Segun Aina, over the prescription of 'Wounds to Wings' as compulsory reading for the 2027 UTME.",
    body: [
      "The controversy surrounding the prescription of 'Wounds to Wings', authored by Samuel Adekoya, as the compulsory reading text for candidates sitting the 2027 Unified Tertiary Matriculation Examination (UTME) deserves an institutional response from the new JAMB Registrar, Professor Segun Aina.",
      "The serious allegations of religious undertones and tacit literary evangelism in the book, whether factually substantiated or otherwise, should not be dismissed or taken with levity by the relevant authorities.",
      "For the avoidance of ambiguity, there is absolutely nothing wrong with recommending a book written by a Christian, Muslim or adherent of any other faith. Intellectual excellence has no religious monopoly. What matters is the content, educational relevance, religious sensitivity and ideological neutrality of a compulsory national examination text.",
      "Imagine if Professor Ishaq Oloyede, the immediate past JAMB Registrar, had prescribed 'Sacred Apples' by Abubakar Gimba, an established Nigerian Muslim literary author whose works explore Islamic ethics, morality and social responsibility, as compulsory reading for millions of Nigerian UTME candidates.",
      "Would heavens not have fallen? Would allegations of Islamisation, religious intolerance and an Islamic agenda not have dominated the media space?",
      "Rather than becoming entangled in an avoidable controversy over alleged evangelism, the new Registrar should concentrate on sustaining and raising the bar of institutional excellence, transparency, technological innovation, financial accountability and examination integrity associated with his predecessor's tenure.",
      "FIVE FUNDAMENTAL QUESTIONS PROFESSOR AINA SHOULD ADDRESS:",
      "1. What informed the selection of Wounds to Wings over other literary works by established authors?",
      "2. What are the pedagogical, literary and moral justifications for its compulsory adoption?",
      "3. Was the book subjected to independent scrutiny for religious sensitivity, inclusiveness and ideological neutrality?",
      "4. Who constituted the selection committee, and what objective criteria guided its recommendation?",
      "5. Can JAMB publicly clarify the allegations concerning the book's religious content, authorship, publishing arrangements and procurement process?",
      "Section 10 of the 1999 Constitution of the Federal Republic of Nigeria prohibits the adoption of a state religion, while Section 38 guarantees freedom of thought, conscience and religion.",
      "These constitutional principles should inform the administration of public educational institutions in our religiously pluralistic society.",
      "JAMB belongs to all Nigerians: Muslims, Christians, adherents of traditional religions and citizens without religious affiliations.",
      "Nevertheless, fairness demands that we interrogate the actual contents of the book rather than condemn it solely on account of the author's religious identity or the symbolism on its cover.",
      "If the allegations are unfounded, JAMB should debunk them with verifiable evidence. If religious proselytisation is established, the Board should reconsider its decision by suspending immediately the controversial book.",
      "After all, the Pastor, hurriedly packaged as literary author is not as widely established in Nigerian-African literary circles as Chinua Achebe, Wole Soyinka, Toyin Falola, Ola Rotimi, Cyprian Ekwensi, Ngũgĩ wa Thiong’o, Buchi Emecheta, Chimamanda Ngozi Adichie, Elechi Amadi, Flora Nwapa, Ben Okri, Femi Osofisan, Niyi Osundare, Ama Ata Aidoo, Ayi Kwei Armah, Mariama Bâ and Sembène Ousmane, among others.",
      "While emerging authors deserve opportunities for recognition, given the abundance of celebrated African authors with internationally acclaimed literary works of immense educational, cultural and moral significance, JAMB owes Nigerians a convincing explanation of the objective selection criteria and pedagogical considerations that informed the choice of 'Wounds to Wings' as a compulsory reading text for the 2027 UTME.",
      "Literary merit, educational relevance, religious sensitivity and national inclusiveness should take precedence over religious affiliation or ideological considerations.",
      "We must neither Islamise nor Christianise our public educational institutions. Institutional neutrality is a responsibility, not a favour.",
      "Professor Segun Aina, Nigerians deserve an explanation. A better explanation!",
      "We are waiting!",
    ],
    contentBlocks: [
      {
        id: "blk-jamb-wounds-1",
        type: "paragraph",
        text: "The controversy surrounding the prescription of *'Wounds to Wings'*, authored by Samuel Adekoya, as the compulsory reading text for candidates sitting the 2027 Unified Tertiary Matriculation Examination (UTME) deserves an institutional response from the new JAMB Registrar, Professor Segun Aina.\n\nThe serious allegations of religious undertones and tacit literary evangelism in the book, whether factually substantiated or otherwise, should not be dismissed or taken with levity by the relevant authorities.\n\nFor the avoidance of ambiguity, there is absolutely nothing wrong with recommending a book written by a Christian, Muslim or adherent of any other faith. Intellectual excellence has no religious monopoly. What matters is the content, educational relevance, religious sensitivity and ideological neutrality of a compulsory national examination text.\n\nImagine if Professor Ishaq Oloyede, the immediate past JAMB Registrar, had prescribed *'Sacred Apples'* by Abubakar Gimba, an established Nigerian Muslim literary author whose works explore Islamic ethics, morality and social responsibility, as compulsory reading for millions of Nigerian UTME candidates.\n\nWould heavens not have fallen? Would allegations of Islamisation, religious intolerance and an Islamic agenda not have dominated the media space?\n\nRather than becoming entangled in an avoidable controversy over alleged evangelism, the new Registrar should concentrate on sustaining and raising the bar of institutional excellence, transparency, technological innovation, financial accountability and examination integrity associated with his predecessor's tenure.\n\n## FIVE FUNDAMENTAL QUESTIONS PROFESSOR AINA SHOULD ADDRESS\n\n- **1.** What informed the selection of *Wounds to Wings* over other literary works by established authors?\n- **2.** What are the pedagogical, literary and moral justifications for its compulsory adoption?\n- **3.** Was the book subjected to independent scrutiny for religious sensitivity, inclusiveness and ideological neutrality?\n- **4.** Who constituted the selection committee, and what objective criteria guided its recommendation?\n- **5.** Can JAMB publicly clarify the allegations concerning the book's religious content, authorship, publishing arrangements and procurement process?\n\nSection 10 of the 1999 Constitution of the Federal Republic of Nigeria prohibits the adoption of a state religion, while Section 38 guarantees freedom of thought, conscience and religion.\n\nThese constitutional principles should inform the administration of public educational institutions in our religiously pluralistic society.\n\nJAMB belongs to all Nigerians: Muslims, Christians, adherents of traditional religions and citizens without religious affiliations.\n\nNevertheless, fairness demands that we interrogate the actual contents of the book rather than condemn it solely on account of the author's religious identity or the symbolism on its cover.\n\nIf the allegations are unfounded, JAMB should debunk them with verifiable evidence. If religious proselytisation is established, the Board should reconsider its decision by suspending immediately the controversial book.\n\nAfter all, the Pastor, hurriedly packaged as literary author is not as widely established in Nigerian-African literary circles as Chinua Achebe, Wole Soyinka, Toyin Falola, Ola Rotimi, Cyprian Ekwensi, Ngũgĩ wa Thiong’o, Buchi Emecheta, Chimamanda Ngozi Adichie, Elechi Amadi, Flora Nwapa, Ben Okri, Femi Osofisan, Niyi Osundare, Ama Ata Aidoo, Ayi Kwei Armah, Mariama Bâ and Sembène Ousmane, among others.\n\nWhile emerging authors deserve opportunities for recognition, given the abundance of celebrated African authors with internationally acclaimed literary works of immense educational, cultural and moral significance, JAMB owes Nigerians a convincing explanation of the objective selection criteria and pedagogical considerations that informed the choice of *'Wounds to Wings'* as a compulsory reading text for the 2027 UTME.\n\nLiterary merit, educational relevance, religious sensitivity and national inclusiveness should take precedence over religious affiliation or ideological considerations.\n\nWe must neither Islamise nor Christianise our public educational institutions. Institutional neutrality is a responsibility, not a favour.\n\nProfessor Segun Aina, Nigerians deserve an explanation. A better explanation!\n\nWe are waiting!\n\n#JAMB #UTME2027 #ProfessorSegunAina #ProfessorIshaqOloyede #WoundsToWings #ReligiousNeutrality #InstitutionalAccountability #EducationalIntegrity #ReligiousTolerance #PublicAccountability #GoodGovernance #FederalMinistryOfEducation #NationalAssembly #HouseOfRepresentatives #NigerianSenate #NationalHumanRightsCommission #MURIC #NSCIA #CAN #ChannelsTV #AriseNews #TVCNews #AIT #NTANews #PunchNewspapers #VanguardNews #DailyTrust #PremiumTimes #TheGuardianNigeria #TheNationNewspaper #Saharareporters",
      },
    ],
    category: "news",
    tags: [
      "JAMB",
      "Education policy",
      "Nigeria",
      "UTME 2027",
      "Wounds to Wings",
      "Professor Segun Aina",
    ],
    authorId: "auth-lukman-raimi",
    authorName: "Lukman Raimi, PhD, LL.M, MNIM",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-10",
    artTheme: "library",
    imageCaption: "Editorial illustration — D-Path to Jannah Media Hub.",
    verification: "V",
    status: "Published",
    featured: true,
    breaking: true,
    views: 18,
    seoTitle: "New JAMB Registrar, Professor Segun Aina Owes Nigerians an Explanation on Wounds to Wings",
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-hon-iyepe-masterclass-debunking-misinformation-lukman-raimi-2026",
    slug: "masterclass-lessons-on-debunking-misinformation-hon-iyepe-demonstrated-leadership-accountability-emotional-intelligence-and-islamic-humility-per-excellence",
    title: "MASTERCLASS LESSONS ON DEBUNKING MISINFORMATION: HON. IYẸ̀PẸ̀ DEMONSTRATED LEADERSHIP, ACCOUNTABILITY, EMOTIONAL INTELLIGENCE AND ISLAMIC HUMILITY PER EXCELLENCE",
    summary:
      "Dr. Lukman Raimi highlights six profound Islamic and leadership lessons from Dr. AbdulHakeem AbdulLateef's (Hon. Iyẹ̀pẹ̀) measured, factual, and dignified response to misinformation.",
    body: [
      "I was deeply disturbed, annoyed and angry when I watched what I considered a diabolical video aimed at disparaging the character and personality of Dr. AbdulHakeem AbdulLateef, popularly known as Hon. Iyẹ̀pẹ̀.",
      "As a legal researcher, I anticipated a legal action to be taken on this needless defamation. Alas! Hon Iyepe followed a different route! The route of Islam. After, I watched his measured, intellectually stimulating and dignified response, I realised that there are profound lessons for all of Muslims and followers in leadership, accountability, emotional intelligence and Islamic humility.",
      "Allah says in Surah Al-Furqan: “And the servants of the Most Merciful are those who walk upon the earth with humility, and when the ignorant address them, they say words of peace.” — Qur’an 25:63.",
      "Hon. Iyẹ̀pẹ̀ is indeed, in my estimation, an embodiment of these noble attributes.",
      "His response offers six important lessons on the ethics of debunking misinformation:",
      "1. DEBUNK MISINFORMATION WITH FACTS, NOT INSULTS: He calmly explained what transpired, provided the necessary clarification and defended his integrity without descending into name-calling, tantrums and character disparagement.",
      "2. DEMONSTRATE EMOTIONAL INTELLIGENCE UNDER PROVOCATION: The ability to manage one's emotions in the face of extreme provocation is a distinguishing attribute of mature leadership. Hon. Iyẹ̀pẹ̀ remains conscious of his utterances, temperament and reactions, even when his integrity is publicly questioned.",
      "3. EMBRACE TRANSPARENCY AND ACCOUNTABILITY: Leadership does not confer immunity from public scrutiny. His willingness to provide clarification demonstrates the importance of transparency, forthrightness and accountability in leadership.",
      "4. HUMILITY IS NOT WEAKNESS: Refusing to exchange insults is not cowardice. It is a manifestation of superior character, spiritual maturity and Qur’anic discipline. You do not have to descend into the gutter to prove your innocence to those who drag your name through it.",
      "5. PROTECT THE INTEGRITY OF RELIGIOUS SCHOLARSHIP: We must be careful not to allow the pursuit of public relevance, personal grievances or financial controversies to erode the very Islamic values we claim to defend. The integrity of religious scholarship is measured not merely by the quantum of knowledge one possesses, but also by the wisdom, restraint and ethical responsibility with which one exercises it.",
      "6. RETRACTION AND APOLOGY ARE MORAL RESPONSIBILITIES: Where allegations are established to be false, intellectual honesty and Islamic ethics demand a public retraction and sincere apology, particularly when such allegations have been widely circulated.",
      "Allah admonishes believers to verify information before acting upon it, lest they harm innocent people out of ignorance and subsequently regret their actions (Qur’an 49:6).",
      "It is unfortunate that, at a time when Muslims should be addressing more pressing spiritual, educational, economic and developmental challenges confronting the Ummah, some individuals dissipate their intellectual and spiritual energies on needless controversies, personality attacks and character disparagement.",
      "Islam accommodates constructive criticism and scholarly disagreements, but certainly not malicious insinuations, misinformation, character assassination and public ridicule.",
      "Hon. Iyẹ̀pẹ̀, you have demonstrated that one can defend one's integrity without compromising one's Islamic values. You are indeed an icon of scholarship, humility and emotional intelligence.",
      "I sincerely hope that the individual concerned will demonstrate the moral courage to retract any unfounded allegations and tender an appropriate apology.",
      "May Allah preserve you, grant you longevity in good health, increase you in knowledge and wisdom, and keep you firm upon Khayr and the straight path.",
      "May Allah guide us all towards truth, fairness, intellectual honesty and constructive engagements that strengthen rather than fragment the Ummah. Ameen.",
      "Pride of the Ummah!",
    ],
    contentBlocks: [
      {
        id: "blk-iyepe-masterclass-1",
        type: "paragraph",
        text: "I was deeply disturbed, annoyed and angry when I watched what I considered a diabolical video aimed at disparaging the character and personality of Dr. AbdulHakeem AbdulLateef, popularly known as Hon. Iyẹ̀pẹ̀.\n\nAs a legal researcher, I anticipated a legal action to be taken on this needless defamation. Alas! Hon Iyepe followed a different route! The route of Islam. After, I watched his measured, intellectually stimulating and dignified response, I realised that there are profound lessons for all of Muslims and followers in leadership, accountability, emotional intelligence and Islamic humility.\n\nAllah says in Surah Al-Furqan:\n\n> “And the servants of the Most Merciful are those who walk upon the earth with humility, and when the ignorant address them, they say words of peace.” — Qur’an 25:63.\n\nHon. Iyẹ̀pẹ̀ is indeed, in my estimation, an embodiment of these noble attributes.\n\n## Six Lessons on the Ethics of Debunking Misinformation\n\n**1. DEBUNK MISINFORMATION WITH FACTS, NOT INSULTS:** He calmly explained what transpired, provided the necessary clarification and defended his integrity without descending into name-calling, tantrums and character disparagement.\n\n**2. DEMONSTRATE EMOTIONAL INTELLIGENCE UNDER PROVOCATION:** The ability to manage one's emotions in the face of extreme provocation is a distinguishing attribute of mature leadership. Hon. Iyẹ̀pẹ̀ remains conscious of his utterances, temperament and reactions, even when his integrity is publicly questioned.\n\n**3. EMBRACE TRANSPARENCY AND ACCOUNTABILITY:** Leadership does not confer immunity from public scrutiny. His willingness to provide clarification demonstrates the importance of transparency, forthrightness and accountability in leadership.\n\n**4. HUMILITY IS NOT WEAKNESS:** Refusing to exchange insults is not cowardice. It is a manifestation of superior character, spiritual maturity and Qur’anic discipline. You do not have to descend into the gutter to prove your innocence to those who drag your name through it.\n\n**5. PROTECT THE INTEGRITY OF RELIGIOUS SCHOLARSHIP:** We must be careful not to allow the pursuit of public relevance, personal grievances or financial controversies to erode the very Islamic values we claim to defend.\n\nThe integrity of religious scholarship is measured not merely by the quantum of knowledge one possesses, but also by the wisdom, restraint and ethical responsibility with which one exercises it.\n\n**6. RETRACTION AND APOLOGY ARE MORAL RESPONSIBILITIES:** Where allegations are established to be false, intellectual honesty and Islamic ethics demand a public retraction and sincere apology, particularly when such allegations have been widely circulated.\n\nAllah admonishes believers to verify information before acting upon it, lest they harm innocent people out of ignorance and subsequently regret their actions (Qur’an 49:6).\n\nIt is unfortunate that, at a time when Muslims should be addressing more pressing spiritual, educational, economic and developmental challenges confronting the Ummah, some individuals dissipate their intellectual and spiritual energies on needless controversies, personality attacks and character disparagement.\n\nIslam accommodates constructive criticism and scholarly disagreements, but certainly not malicious insinuations, misinformation, character assassination and public ridicule.\n\nHon. Iyẹ̀pẹ̀, you have demonstrated that one can defend one's integrity without compromising one's Islamic values. You are indeed an icon of scholarship, humility and emotional intelligence.\n\nI sincerely hope that the individual concerned will demonstrate the moral courage to retract any unfounded allegations and tender an appropriate apology.\n\nMay Allah preserve you, grant you longevity in good health, increase you in knowledge and wisdom, and keep you firm upon Khayr and the straight path.\n\nMay Allah guide us all towards truth, fairness, intellectual honesty and constructive engagements that strengthen rather than fragment the Ummah. Ameen.\n\nPride of the Ummah!\n\n#HonIyepe #AbdulHakeemAbdulLateef #EthicsOfDebunkingMisinformation #IslamIsPractical #IslamicEthics #Leadership #Accountability #EmotionalIntelligence #IslamicHumility #QuranicWisdom #IntellectualHonesty #ResponsibleScholarship #MuslimUnity #IslamicBrotherhood #RespectfulDisagreement #SpiritualMaturity #CharacterExcellence #MoralCourage #FactChecking #StopMisinformation #ResponsibleCommunication #Integrity #Wisdom #Ummah #IslamicLeadership",
      },
    ],
    category: "news",
    tags: [
      "Nigeria",
      "Hon. Iyepe",
      "AbdulHakeem AbdulLateef",
      "Islamic Ethics",
      "Leadership",
      "Youth and community",
    ],
    authorId: "auth-lukman-raimi",
    authorName: "Lukman Raimi, PhD, LL.M, MNIM",
    publishedAt: "2026-12-10",
    updatedAt: "2026-12-10",
    artTheme: "quran",
    imageCaption: "Editorial illustration — D-Path to Jannah Media Hub.",
    verification: "V",
    status: "Published",
    featured: true,
    views: 15,
    seoTitle: "Masterclass Lessons on Debunking Misinformation: Hon. Iyẹ̀pẹ̀ Demonstrated Leadership & Islamic Humility",
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-hon-iyepe-clarifications-allegations-mudeer-markaz-2026",
    slug: "hon-iyepe-abdulhakeem-abdullateef-makes-important-clarifications-on-allegations-from-mudeer-markaz",
    title: "Hon. Iyepe, AbdulHakeem Abdullateef Makes Important Clarifications on Allegations from Mudeer Markaz",
    summary:
      "Dr. AbdulHakeem Abdullateef, popularly known as Hon. Iyepe, has released a video address making important clarifications regarding allegations from Mudeer Markaz.",
    body: [
      "Dr. AbdulHakeem Abdullateef, popularly known as Hon. Iyepe, has made important clarifications in response to allegations from Mudeer Markaz.",
      "In the video address circulating on Facebook, Hon. Iyepe directly addresses the issues raised and presents his clarifications to the Muslim community and the general public.",
      "Watch the full video above or open the original broadcast directly on Facebook via the link below.",
    ],
    contentBlocks: [
      {
        id: "blk-iyepe-clarification-1",
        type: "paragraph",
        text: "Dr. AbdulHakeem Abdullateef, popularly known as **Hon. Iyepe**, has made important clarifications regarding allegations from **Mudeer Markaz**.\n\nIn the video address shared publicly on Facebook, Hon. Iyepe responds directly to the allegations and offers his clarifications to members of the Muslim community and the general public.\n\nWatch the embedded video above, or click directly to view the full video on Facebook: [Watch Hon. Iyepe's Video Clarification on Facebook](https://www.facebook.com/share/v/1DjjceZMKj/).",
      },
    ],
    category: "news",
    tags: [
      "Nigeria",
      "Videos",
      "Multimedia",
      "Hon. Iyepe",
      "AbdulHakeem Abdullateef",
      "Mudeer Markaz",
      "Youth and community",
    ],
    authorId: "auth-1",
    authorName: "D-Path to Jannah Media Hub (DPTJ)",
    publishedAt: "2026-12-09",
    updatedAt: "2026-12-09",
    artTheme: "community",
    featuredVideo: "https://www.facebook.com/share/v/1DjjceZMKj/",
    imageCaption:
      "Video address: Hon. Iyepe, Dr. AbdulHakeem Abdullateef making clarifications on allegations from Mudeer Markaz.",
    verification: "V",
    sourceName: "Facebook Video",
    sourceUrl: "https://www.facebook.com/share/v/1DjjceZMKj/",
    status: "Published",
    featured: true,
    breaking: true,
    views: 12,
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-student-accommodation-scarcity-rental-fraud-nigeria-2026",
    slug: "the-struggle-for-a-roof-over-their-heads-how-student-accommodation-scarcity-may-be-exposing-nigerian-undergraduates-to-rental-fraud",
    title: "THE STRUGGLE FOR A ROOF OVER THEIR HEADS: HOW STUDENT ACCOMMODATION SCARCITY MAY BE EXPOSING NIGERIAN UNDERGRADUATES TO RENTAL FRAUD",
    summary:
      "From rising rents and limited hostel spaces to questionable property transactions, Nigerian university students face growing challenges in securing decent accommodation.",
    body: [
      "From rising rents and limited hostel spaces to questionable property transactions, students face growing challenges in securing decent accommodation.",
      "For many Nigerian university students, securing accommodation is becoming almost as stressful as gaining admission into the university itself.",
      "Every academic session, students and their parents face the difficult task of finding a place to live, often within limited budgets and under considerable time pressure. When university accommodation is unavailable, the search moves beyond campus gates to private hostels, rented apartments and shared accommodation in neighbouring communities.",
      "But what happens when the search for a place to live becomes an opportunity for someone to exploit the very students who are desperate for shelter?",
      "A recent experience shared with D-Path to Jannah Media Hub (DPTJ) raises this question.",
      "The ₦900,000 accommodation ordeal",
      "A student whom we will identify as AJ, pending his consent to be named, recently shared an unsettling experience involving a group of students searching for off-campus accommodation.",
      "According to his account, he joined other students to contribute a total of ₦900,000 towards securing a three-bedroom flat outside the university campus. However, after the payment had been made, the students reportedly discovered that the property shown to them was not available.",
      "The students are now exploring legal and law-enforcement channels in an effort to recover their money.",
      "If verified, the incident raises serious concerns about the vulnerability of students in the private rental market, particularly those who are unfamiliar with the local property market and depend on intermediaries to secure accommodation.",
      "For students who already face the financial demands of tuition-related expenses, feeding, transportation, books and other academic needs, losing such a substantial amount of money could be devastating.",
      "A difficult housing market",
      "AJ's experience comes against the background of persistent accommodation challenges in Nigerian universities.",
      "On November 29, 2026, OAU Peeps News Agency reported that some students of Obafemi Awolowo University (OAU), Ile-Ife, were still struggling to secure accommodation following the commencement of the 2026/2027 academic session.",
      "Some students who could not secure university accommodation reportedly turned to off-campus apartments, only to encounter difficulties in finding available properties.",
      "The problem is not peculiar to OAU. A May 2026 report by The Guardian described a national student housing deficit, estimating that Nigeria's universities had more than two million students but only approximately 300,000 available bed spaces.",
      "The report highlighted the consequences of limited supply, including rising rents, overcrowding and increasing dependence on private accommodation.",
      "For students in university towns such as Ile-Ife, the pressure can be particularly difficult when many students are searching for accommodation at the same time.",
      "When desperation creates opportunities for exploitation",
      "The private accommodation market is not inherently problematic. Property owners, legitimate estate agents and caretakers provide services that students genuinely need.",
      "However, a market characterised by high demand, limited information and urgent transactions can create opportunities for dishonest intermediaries.",
      "Some prospective tenants may be asked to pay inspection fees, agency charges, agreement fees, deposits or rent before they have adequately established the availability of a property or the authority of the person presenting it.",
      "In some cases, students may rely on photographs, telephone conversations or assurances from people they have never met before transferring money.",
      "The consequences can be serious.",
      "A March 2025 report by Osun Defender documented complaints by OAU students about high agency and consultancy charges in the communities surrounding the university. Earlier reporting by Punch also highlighted complaints about excessive accommodation-related charges and the difficulties students encounter in securing affordable housing.",
      "These reports do not establish that every agent or landlord engages in misconduct. They do, however, demonstrate why greater transparency and accountability in student accommodation transactions deserve attention.",
      "Who protects students outside the university gates?",
      "One important question is the extent to which universities can assist students who are forced to seek accommodation outside their campuses.",
      "Universities may have rules governing their own halls of residence, but private rental transactions take place beyond the immediate control of university management.",
      "This creates a difficult situation for students, particularly fresh undergraduates who may be unfamiliar with the communities surrounding their institutions.",
      "The Nigerian Police and other relevant law-enforcement agencies have a role to play when suspected fraudulent transactions are reported. Consumer protection and relevant housing authorities may also have responsibilities depending on the nature of the complaint.",
      "However, prevention is equally important.",
      "Could universities, student unions and local authorities work together to provide verified accommodation information, promote safer rental practices and establish accessible channels through which students can report suspected accommodation fraud?",
      "What students and parents should know",
      "Until stronger safeguards are available, students and their parents should take precautions before committing money to an accommodation transaction. These include personally inspecting the property before making payment, establishing the identity of the landlord or verifying the agent's authority, confirming the property is actually available, requesting written documentation, ensuring payments go to verified recipients, keeping records and receipts, and avoiding pressure to pay immediately.",
      "Where possible, students should seek assistance from trusted senior students, student union representatives, parents or people familiar with the local property market.",
      "Questions that deserve answers",
      "The challenges surrounding student accommodation require more than occasional complaints and warnings. DPTJ believes key questions on hostel deficits, off-campus safeguards, agent accountability, fraud reporting channels, verified accommodation directories, student union education, and state regulation deserve serious consideration.",
      "Beyond accommodation: a question of student welfare",
      "A university education should not become a struggle for survival outside the lecture theatre.",
      "Students need safe, affordable and decent accommodation to study effectively, maintain their health and participate meaningfully in university life.",
      "For students who cannot secure campus accommodation, the private rental market should offer a reasonable alternative, not expose them to avoidable financial losses and uncertainty.",
      "AJ's reported experience deserves careful investigation, but it should also prompt a broader conversation about how students find accommodation and who protects them when things go wrong.",
      "A student should not have to risk losing hundreds of thousands of naira simply because he or she needs a place to sleep while pursuing a university education.",
    ],
    contentBlocks: [
      {
        id: "blk-accom-1",
        type: "paragraph",
        text: "*From rising rents and limited hostel spaces to questionable property transactions, students face growing challenges in securing decent accommodation.*\n\nFor many Nigerian university students, securing accommodation is becoming almost as stressful as gaining admission into the university itself.\n\nEvery academic session, students and their parents face the difficult task of finding a place to live, often within limited budgets and under considerable time pressure. When university accommodation is unavailable, the search moves beyond campus gates to private hostels, rented apartments and shared accommodation in neighbouring communities.\n\nBut what happens when the search for a place to live becomes an opportunity for someone to exploit the very students who are desperate for shelter?\n\nA recent experience shared with D-Path to Jannah Media Hub (DPTJ) raises this question.\n\n## The ₦900,000 accommodation ordeal\n\nA student whom we will identify as AJ, pending his consent to be named, recently shared an unsettling experience involving a group of students searching for off-campus accommodation.\n\nAccording to his account, he joined other students to contribute a total of ₦900,000 towards securing a three-bedroom flat outside the university campus. However, after the payment had been made, the students reportedly discovered that the property shown to them was not available.\n\nThe students are now exploring legal and law-enforcement channels in an effort to recover their money.\n\nIf verified, the incident raises serious concerns about the vulnerability of students in the private rental market, particularly those who are unfamiliar with the local property market and depend on intermediaries to secure accommodation.\n\nFor students who already face the financial demands of tuition-related expenses, feeding, transportation, books and other academic needs, losing such a substantial amount of money could be devastating.\n\n## A difficult housing market\n\nAJ's experience comes against the background of persistent accommodation challenges in Nigerian universities.\n\nOn November 29, 2026, OAU Peeps News Agency reported that some students of Obafemi Awolowo University (OAU), Ile-Ife, were still struggling to secure accommodation following the commencement of the 2026/2027 academic session.\n\nSome students who could not secure university accommodation reportedly turned to off-campus apartments, only to encounter difficulties in finding available properties.\n\nThe problem is not peculiar to OAU. A May 2026 report by The Guardian described a national student housing deficit, estimating that Nigeria's universities had more than two million students but only approximately 300,000 available bed spaces.\n\nThe report highlighted the consequences of limited supply, including rising rents, overcrowding and increasing dependence on private accommodation.\n\nFor students in university towns such as Ile-Ife, the pressure can be particularly difficult when many students are searching for accommodation at the same time.\n\n## When desperation creates opportunities for exploitation\n\nThe private accommodation market is not inherently problematic. Property owners, legitimate estate agents and caretakers provide services that students genuinely need.\n\nHowever, a market characterised by high demand, limited information and urgent transactions can create opportunities for dishonest intermediaries.\n\nSome prospective tenants may be asked to pay inspection fees, agency charges, agreement fees, deposits or rent before they have adequately established the availability of a property or the authority of the person presenting it.\n\nIn some cases, students may rely on photographs, telephone conversations or assurances from people they have never met before transferring money.\n\nThe consequences can be serious.\n\nA March 2025 report by Osun Defender documented complaints by OAU students about high agency and consultancy charges in the communities surrounding the university. Earlier reporting by Punch also highlighted complaints about excessive accommodation-related charges and the difficulties students encounter in securing affordable housing.\n\nThese reports do not establish that every agent or landlord engages in misconduct. They do, however, demonstrate why greater transparency and accountability in student accommodation transactions deserve attention.\n\n## Who protects students outside the university gates?\n\nOne important question is the extent to which universities can assist students who are forced to seek accommodation outside their campuses.\n\nUniversities may have rules governing their own halls of residence, but private rental transactions take place beyond the immediate control of university management.\n\nThis creates a difficult situation for students, particularly fresh undergraduates who may be unfamiliar with the communities surrounding their institutions.\n\nThe Nigerian Police and other relevant law-enforcement agencies have a role to play when suspected fraudulent transactions are reported. Consumer protection and relevant housing authorities may also have responsibilities depending on the nature of the complaint.\n\nHowever, prevention is equally important.\n\nCould universities, student unions and local authorities work together to provide verified accommodation information, promote safer rental practices and establish accessible channels through which students can report suspected accommodation fraud?\n\n## What students and parents should know\n\nUntil stronger safeguards are available, students and their parents should take precautions before committing money to an accommodation transaction.\n\nThese include:\n\n- Personally inspecting the property before making payment.\n- Establishing the identity of the landlord or verifying that the agent has genuine authority to act on the landlord's behalf.\n- Confirming that the property is actually available for rent.\n- Requesting written documentation stating the property address, rent, fees, duration of tenancy and payment terms.\n- Ensuring that payments are made to a verified and properly identified recipient.\n- Keeping receipts, bank transfer records, messages and other relevant correspondence.\n- Avoiding pressure to make immediate payments simply because someone claims that other prospective tenants are waiting.\n\nWhere possible, students should seek assistance from trusted senior students, student union representatives, parents or people familiar with the local property market.\n\n## Questions that deserve answers\n\nThe challenges surrounding student accommodation require more than occasional complaints and warnings.\n\nDPTJ believes that the following questions deserve serious consideration:\n\n- **1.** How many students are unable to secure university-owned accommodation each academic session?\n- **2.** What safeguards exist to protect students searching for accommodation outside university campuses?\n- **3.** Are property agents and intermediaries adequately identified and accountable for their transactions?\n- **4.** What channels are available to students who suspect that they have been defrauded?\n- **5.** Can universities collaborate with legitimate property owners and local authorities to establish a verified accommodation directory?\n- **6.** What role can student unions and student associations play in educating students about safer rental transactions?\n- **7.** Should state governments consider clearer rules for agency charges, documentation and accountability in the rental market?\n\n## Beyond accommodation: a question of student welfare\n\nA university education should not become a struggle for survival outside the lecture theatre.\n\nStudents need safe, affordable and decent accommodation to study effectively, maintain their health and participate meaningfully in university life.\n\nFor students who cannot secure campus accommodation, the private rental market should offer a reasonable alternative, not expose them to avoidable financial losses and uncertainty.\n\nAJ's reported experience deserves careful investigation, but it should also prompt a broader conversation about how students find accommodation and who protects them when things go wrong.\n\nA student should not have to risk losing hundreds of thousands of naira simply because he or she needs a place to sleep while pursuing a university education.",
      },
    ],
    category: "campus",
    tags: [
      "Campus News",
      "Student Voices",
      "OAU Ile-Ife",
      "Student Welfare",
      "Accommodation",
      "Nigeria",
    ],
    authorId: "auth-1",
    authorName: "D-Path to Jannah Media Hub (DPTJ)",
    publishedAt: "2026-12-05",
    updatedAt: "2026-12-05",
    artTheme: "campus",
    imageCaption: "Editorial illustration — D-Path to Jannah Media Hub.",
    verification: "V",
    sourceName: "DPTJ Campus Investigation / OAU Peeps / The Guardian",
    status: "Published",
    featured: true,
    views: 19,
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-osun-odour-governor-adeleke-uniosun-investigation-2026",
    slug: "developing-story-odour-spreads-across-osun-communities-as-governor-adeleke-orders-scientific-investigation",
    title: "DEVELOPING STORY: ODOUR SPREADS ACROSS OSUN COMMUNITIES AS GOVERNOR ADELEKE ORDERS SCIENTIFIC INVESTIGATION",
    summary:
      "Residents seek answers as UNIOSUN experts begin a scientific probe into unexplained night-time emissions reported across parts of Osogbo, Ile-Ife, Ilesa and neighbouring Osun communities.",
    body: [
      "Residents seek answers as UNIOSUN experts begin probe into unexplained night-time emissions.",
      "An unexplained and offensive odour reported in several communities across Osun State has raised growing concerns among residents, prompting the state government to initiate a scientific investigation into its possible source and implications for public health.",
      "The unusual smell, described by some residents as chemical-like and by others as sewage-like, has reportedly been noticed in parts of Osogbo, Ile-Ife, Ilesa and neighbouring communities. Residents have particularly expressed concern about its apparent intensity at night and in the early hours of the morning.",
      "In some locations, residents say the smell has persisted for several hours, disrupting their comfort and raising questions about the quality of the air they breathe.",
      "A growing concern among residents",
      "Reports from affected communities indicate that the odour has been experienced in areas including Gbodofon, Dada Estate, Owode Ede, Orioke, Aregbe, Oke-Ayepe, Osunjela and parts of Ile-Ife and Ilesa.",
      "A resident of Gbodofon, Osogbo, identified as Afeez in a report by The Nation, said the smell usually becomes noticeable around 9 p.m. and may persist until approximately 5 a.m.",
      "He explained that residents initially suspected refuse burning but later became concerned when the smell continued without an identifiable local source.",
      "Another resident of Owode Ede, Hamzah Rukayat, told Premium Times that the odour appeared to be spreading to areas that had not previously experienced it. She described it as chemical-like and expressed concern about the difficulty of breathing during periods when it became pronounced.",
      "Although residents have shared different descriptions of the smell, its actual chemical composition and source have not been scientifically established.",
      "Adeleke orders investigation as UNIOSUN assembles experts",
      "Following the growing complaints, Osun State Governor, Senator Ademola Adeleke, on December 1 directed Osun State University (UNIOSUN) to deploy relevant experts to investigate the phenomenon, identify its source and assess its possible effects on residents.",
      "The university subsequently presented a seven-member team comprising specialists drawn from Chemical Engineering, Chemistry, Environmental Engineering and Urban and Regional Planning.",
      "Their areas of expertise include air quality, environmental and analytical chemistry, photochemistry, urban planning and environmental sustainability.",
      "According to the state government's December 2 announcement, the investigation is expected to involve night-time surveillance, the deployment of sensitive gas analysers, air-sample collection and laboratory analysis.",
      "The experts are also expected to trace the movement of the emissions towards their possible source and recommend appropriate measures to address the situation.",
      "A joint technical effort involving UNIOSUN, the state Ministries of Environment and Health, the National Environmental Standards and Regulations Enforcement Agency (NESREA) and the Nigerian Meteorological Agency (NiMet) was also announced.",
      "The state government further indicated that technical teams in Ogun, Ondo and Ekiti States would be consulted because of similar reports of unusual odours in parts of the South-West.",
      "What could be responsible for the odour?",
      "At this stage, there is no confirmed explanation for the phenomenon.",
      "In its preliminary communication, the state government reported that the university team's initial assessment suggested that ground-level emissions could become trapped close to the ground under calm night-time atmospheric conditions, particularly around the onset of the harmattan season.",
      "The sewage-like character of the smell was said to raise the possibility of sulphur compounds, although other chemical sources had not been ruled out.",
      "A number of residents in communities affected in Ile-Ife have also expressed the suspicion that the unusual odour may be connected to incessant mining activities in some parts of the state. However, this remains an unverified claim, as no official investigation has yet established a link between the mining activities and the reported emissions.",
      "These observations are preliminary possibilities, not laboratory-confirmed findings. It would therefore be premature to attribute the odour to a particular industrial facility, chemical, waste-disposal activity or other source.",
      "The distinction is important. Identifying the substance responsible requires appropriate air-quality measurements and laboratory analysis, rather than relying on how the smell is described.",
      "Should residents be worried about their health?",
      "One of the most important issues surrounding the development is whether repeated exposure to the unexplained emissions could pose health risks.",
      "The state government has relayed the experts' preliminary position that there is currently no evidence of an acute toxic hazard. However, it has also acknowledged that the odour and its possible health implications require urgent attention.",
      "From an environmental-health perspective, the presence of an unpleasant smell does not automatically establish that the air contains a harmful concentration of a toxic substance. Equally, the absence of an immediately apparent toxic effect does not establish that repeated or prolonged exposure is harmless.",
      "The health implications of environmental odours depend on several factors, including the substance involved, its concentration in the air, the frequency and duration of exposure, and the susceptibility of the individuals exposed.",
      "The United States Agency for Toxic Substances and Disease Registry (ATSDR) identifies headache, nausea, nasal congestion, eye and throat irritation, coughing, chest tightness and breathing difficulties among symptoms that may occur in response to environmental odours.",
      "Children, older adults, pregnant women and people living with asthma or other respiratory conditions may be particularly sensitive.",
      "It is therefore important that the investigation goes beyond identifying the source of the smell to establish the substances involved, their measured concentrations and whether the levels detected present any health concern.",
      "What are residents being advised to do?",
      "While investigations continue, the Osun State Government has advised residents to take precautionary measures when the odour becomes noticeable, including keeping windows closed, using medical nose masks in affected locations, avoiding exposure of food items, and reporting the location and time of occurrence via 08069057019.",
      "Residents experiencing persistent coughing, breathing difficulty, chest tightness, dizziness or other worrying symptoms should seek medical attention promptly. Anyone who suspects a significant exposure should move away from the affected area where it is safe to do so.",
      "It is also important to understand that ordinary medical or surgical masks do not provide reliable protection against many gases and chemical vapours. Residents should not regard a nose mask as a substitute for identifying and controlling the source of any hazardous emission.",
      "The questions that still need answers",
      "While the establishment of a technical investigation team represents an important step, the concerns of residents will ultimately depend on the quality, transparency and conclusions of the investigation. The government has indicated that an initial update would be provided at the end of the first week, with preliminary findings expected within three weeks.",
      "Beyond identifying the smell: protecting public health",
      "The situation in Osun highlights the importance of environmental surveillance and timely responses to community complaints.",
      "Environmental health concerns should not be dismissed simply because their sources are initially difficult to identify. Equally, public communication should avoid unnecessary alarm or unverified claims about toxic substances.",
      "What residents need is reliable information based on scientific evidence, timely communication from the authorities and appropriate intervention where a source of harmful emissions is identified.",
      "For now, the mystery remains unresolved. The priority should be to establish what residents are being exposed to, determine whether the exposure poses a health risk and ensure that any identified source is appropriately addressed.",
      "For the people of Osun, the most important outcome will not simply be discovering what causes the smell, but ensuring that they can breathe clean and safe air in their homes and communities.",
    ],
    contentBlocks: [
      {
        id: "blk-osun-odour-1",
        type: "paragraph",
        text: "*Residents seek answers as UNIOSUN experts begin probe into unexplained night-time emissions.*\n\nAn unexplained and offensive odour reported in several communities across Osun State has raised growing concerns among residents, prompting the state government to initiate a scientific investigation into its possible source and implications for public health.\n\nThe unusual smell, described by some residents as chemical-like and by others as sewage-like, has reportedly been noticed in parts of Osogbo, Ile-Ife, Ilesa and neighbouring communities. Residents have particularly expressed concern about its apparent intensity at night and in the early hours of the morning.\n\nIn some locations, residents say the smell has persisted for several hours, disrupting their comfort and raising questions about the quality of the air they breathe.\n\n## A growing concern among residents\n\nReports from affected communities indicate that the odour has been experienced in areas including Gbodofon, Dada Estate, Owode Ede, Orioke, Aregbe, Oke-Ayepe, Osunjela and parts of Ile-Ife and Ilesa.\n\nA resident of Gbodofon, Osogbo, identified as Afeez in a report by *The Nation*, said the smell usually becomes noticeable around 9 p.m. and may persist until approximately 5 a.m.\n\nHe explained that residents initially suspected refuse burning but later became concerned when the smell continued without an identifiable local source.\n\nAnother resident of Owode Ede, Hamzah Rukayat, told *Premium Times* that the odour appeared to be spreading to areas that had not previously experienced it. She described it as chemical-like and expressed concern about the difficulty of breathing during periods when it became pronounced.\n\nAlthough residents have shared different descriptions of the smell, its actual chemical composition and source have not been scientifically established.\n\n## Adeleke orders investigation as UNIOSUN assembles experts\n\nFollowing the growing complaints, Osun State Governor, Senator Ademola Adeleke, on December 1 directed Osun State University (UNIOSUN) to deploy relevant experts to investigate the phenomenon, identify its source and assess its possible effects on residents.\n\nThe university subsequently presented a seven-member team comprising specialists drawn from Chemical Engineering, Chemistry, Environmental Engineering and Urban and Regional Planning.\n\nTheir areas of expertise include air quality, environmental and analytical chemistry, photochemistry, urban planning and environmental sustainability.\n\nAccording to the state government's December 2 announcement, the investigation is expected to involve night-time surveillance, the deployment of sensitive gas analysers, air-sample collection and laboratory analysis.\n\nThe experts are also expected to trace the movement of the emissions towards their possible source and recommend appropriate measures to address the situation.\n\nA joint technical effort involving UNIOSUN, the state Ministries of Environment and Health, the National Environmental Standards and Regulations Enforcement Agency (NESREA) and the Nigerian Meteorological Agency (NiMet) was also announced.\n\nThe state government further indicated that technical teams in Ogun, Ondo and Ekiti States would be consulted because of similar reports of unusual odours in parts of the South-West.\n\n## What could be responsible for the odour?\n\nAt this stage, there is no confirmed explanation for the phenomenon.\n\nIn its preliminary communication, the state government reported that the university team's initial assessment suggested that ground-level emissions could become trapped close to the ground under calm night-time atmospheric conditions, particularly around the onset of the harmattan season.\n\nThe sewage-like character of the smell was said to raise the possibility of sulphur compounds, although other chemical sources had not been ruled out.\n\nA number of residents in communities affected in Ile-Ife have also expressed the suspicion that the unusual odour may be connected to incessant mining activities in some parts of the state. However, this remains an unverified claim, as no official investigation has yet established a link between the mining activities and the reported emissions.\n\nThese observations are preliminary possibilities, not laboratory-confirmed findings. It would therefore be premature to attribute the odour to a particular industrial facility, chemical, waste-disposal activity or other source.\n\nThe distinction is important. Identifying the substance responsible requires appropriate air-quality measurements and laboratory analysis, rather than relying on how the smell is described.\n\n## Should residents be worried about their health?\n\nOne of the most important issues surrounding the development is whether repeated exposure to the unexplained emissions could pose health risks.\n\nThe state government has relayed the experts' preliminary position that there is currently no evidence of an acute toxic hazard. However, it has also acknowledged that the odour and its possible health implications require urgent attention.\n\nFrom an environmental-health perspective, the presence of an unpleasant smell does not automatically establish that the air contains a harmful concentration of a toxic substance. Equally, the absence of an immediately apparent toxic effect does not establish that repeated or prolonged exposure is harmless.\n\nThe health implications of environmental odours depend on several factors, including the substance involved, its concentration in the air, the frequency and duration of exposure, and the susceptibility of the individuals exposed.\n\nThe United States Agency for Toxic Substances and Disease Registry (ATSDR) identifies headache, nausea, nasal congestion, eye and throat irritation, coughing, chest tightness and breathing difficulties among symptoms that may occur in response to environmental odours.\n\nChildren, older adults, pregnant women and people living with asthma or other respiratory conditions may be particularly sensitive.\n\nIt is therefore important that the investigation goes beyond identifying the source of the smell to establish the substances involved, their measured concentrations and whether the levels detected present any health concern.\n\n## What are residents being advised to do?\n\nWhile investigations continue, the Osun State Government has advised residents to take precautionary measures when the odour becomes noticeable.\n\nThese include:\n\n- Keeping windows closed during periods when the smell is particularly strong.\n- Using medical nose masks in affected locations, as advised by the state government.\n- Avoiding exposure of food items to the odour.\n- Reporting the location and time of occurrence to assist the investigation.\n\nResidents experiencing persistent coughing, breathing difficulty, chest tightness, dizziness or other worrying symptoms should seek medical attention promptly. Anyone who suspects a significant exposure should move away from the affected area where it is safe to do so.\n\nIt is also important to understand that ordinary medical or surgical masks do not provide reliable protection against many gases and chemical vapours. Residents should not regard a nose mask as a substitute for identifying and controlling the source of any hazardous emission.\n\nThe government has provided **08069057019** as a contact number for residents to report affected locations and times of occurrence.\n\n## The questions that still need answers\n\nWhile the establishment of a technical investigation team represents an important step, the concerns of residents will ultimately depend on the quality, transparency and conclusions of the investigation.\n\nSeveral questions remain unanswered:\n\n- **1.** What specific substance or combination of substances is responsible for the odour?\n- **2.** Is there a common source responsible for the reports across different communities, or are there multiple unrelated sources?\n- **3.** Are the emissions associated with industrial activities, waste management, sewage systems, natural environmental processes or another cause?\n- **4.** What concentrations of the identified substances are present in the air, and how do they compare with relevant health-based standards?\n- **5.** Could repeated exposure pose respiratory or other health risks, particularly to children, older adults and people with pre-existing respiratory conditions?\n- **6.** What measures will be taken if a polluting source or regulatory violation is identified?\n\nThese questions deserve clear, evidence-based answers.\n\nThe government has indicated that an initial update would be provided at the end of the first week, with preliminary findings expected within three weeks. Residents and other stakeholders will be watching closely for the results of the promised investigation.\n\n## Beyond identifying the smell: protecting public health\n\nThe situation in Osun highlights the importance of environmental surveillance and timely responses to community complaints.\n\nEnvironmental health concerns should not be dismissed simply because their sources are initially difficult to identify. Equally, public communication should avoid unnecessary alarm or unverified claims about toxic substances.\n\nWhat residents need is reliable information based on scientific evidence, timely communication from the authorities and appropriate intervention where a source of harmful emissions is identified.\n\nFor now, the mystery remains unresolved. The priority should be to establish what residents are being exposed to, determine whether the exposure poses a health risk and ensure that any identified source is appropriately addressed.\n\nFor the people of Osun, the most important outcome will not simply be discovering what causes the smell, but ensuring that they can breathe clean and safe air in their homes and communities.",
      },
    ],
    category: "news",
    tags: [
      "Nigeria",
      "Osun State",
      "Public Health",
      "UNIOSUN",
      "Environment",
      "Youth and community",
    ],
    authorId: "auth-1",
    authorName: "D-Path to Jannah Media Hub (DPTJ)",
    publishedAt: "2026-12-05",
    updatedAt: "2026-12-05",
    artTheme: "community",
    imageCaption: "Editorial illustration — D-Path to Jannah Media Hub.",
    verification: "V",
    sourceName: "Osun State Government / The Nation / Premium Times",
    status: "Published",
    featured: true,
    breaking: true,
    views: 24,
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-sofiyyah-tayo-oau-pharmacy-distinction-interview-2026",
    slug: "faith-determination-and-a-heart-of-gratitude-an-exclusive-interview-with-sofiyyah-tayo-oau-pharmacy-distinction-graduate",
    title: "FAITH, DETERMINATION AND A HEART OF GRATITUDE: AN EXCLUSIVE INTERVIEW WITH SOFIYYAH TAYO, OAU PHARMACY DISTINCTION GRADUATE",
    summary:
      "D-Path to Jannah Media Hub (DPTJ) speaks with Pharm. Sofiyyah Tayo from Ijebu-Imodi, Ogun State, who graduated with distinction in Pharmacy from Obafemi Awolowo University (OAU), Ile-Ife — reflecting on Part II challenges, Tahajjud, consistency, and her future dreams.",
    body: [
      "An Exclusive DPTJ Interview with Sofiyyah Tayo, OAU Pharmacy Graduate with Distinction",
      "Graduating with distinction is a remarkable academic achievement, but behind every distinction is a story of perseverance, sacrifice, faith and the people who make the journey worthwhile.",
      "As the euphoria surrounding the Induction ceremony into the Pharmacy Profession settles down, D-Path to Jannah Media Hub (DPTJ) speaks with Sofiyyah Tayo, a proud daughter of Ijebu-Imodi, Ogun State, who recently graduated with distinction in Pharmacy from Obafemi Awolowo University (OAU).",
      "In this candid conversation, she reflects on the challenges of Pharmacy school, the place of faith and worship in her academic journey, the people who supported her, and the lessons she hopes other Muslim students will take from her experience.",
      "1. Getting to Know You",
      "DPTJ: Congratulations on graduating with distinction in Pharmacy from Obafemi Awolowo University, Ile-Ife. Kindly introduce yourself and tell us what this achievement means to you.",
      "Sofiyyah: My name is Sofiyyah Tayo, and I am from Ijebu-Imodi, Ogun State. Graduating with distinction means a lot to me because it represents years of prayers, hard work, sacrifices, and, most importantly, the mercy of Allah. It is a testament to a journey that was not always easy, but one that Allah made possible.",
      "2. The Academic Journey",
      "DPTJ: Pharmacy is a demanding course, and every student has moments that test their resilience. What was your biggest academic challenge in Pharmacy school, and how did you overcome it?",
      "Sofiyyah: My biggest academic challenge was in Part II. I was relatively new to the system, had no mentors at the time, and struggled with adjusting to the academic demands. There were days I would read, feel overwhelmed, and cry. I particularly remember when our examination timetable was released. I burst into tears because I couldn't understand why we had to write five examinations in five consecutive days, three of which were sessional examinations! But Alhamdulillah, despite all the anxiety and uncertainty, I ended up having my highest Grade Index in Part II. Looking back, it taught me that sometimes, the situations we fear the most turn out to be the experiences that reveal our strength.",
      "DPTJ: Was there a particular course or level that you found especially overwhelming? How did you push through?",
      "Sofiyyah: Honestly, almost every course had its own challenges, but PCL 408 (Chemotherapy) was particularly overwhelming. It was a very interesting course, but the volume of materials was enormous. Initially, I tried to cover everything, but I eventually realised that I had to be strategic with my reading. I had to prioritise certain areas and manage my time effectively rather than trying to master every single detail. Alhamdulillah, my strategy worked, and I was able to navigate the examination successfully.",
      "3. Faith, Worship and Academic Excellence",
      "DPTJ: As a Muslim student, how did your faith help you stay focused and disciplined through the demanding years of Pharmacy school?",
      "Sofiyyah: My Ibadah has always been a priority for me. Despite my tight academic schedule, I tried as much as possible not to compromise on my Tahajjud, although there were occasional exceptions. Even during Ramadan, regardless of how stressful the academic calendar became, I prioritised my Taraweeh and Qiyamul Layl. Wallahi, it wasn't always easy, but Allah placed good people around me who constantly encouraged and reminded me of what truly mattered. I also had friends in my class who made practising Islam easier. We would leave our lectures or laboratory sessions to observe our prayers, regardless of how packed the schedule was. Most importantly, I always reminded myself that I had no one to depend on except Allah. Attending Islamic gatherings and listening to reminders also helped me remain grounded. My faith was not just something I practised outside academics; it was what kept me going through the academic journey.",
      "DPTJ: Many Muslim students struggle to balance Salah, halaqah, Dawah programmes and other Islamic commitments with a demanding academic workload. How did you manage this balance?",
      "Sofiyyah: Alhamdulillah. Allah has been merciful. I was involved in several extracurricular and Islamic activities, but I made a conscious effort to ensure that they did not come at the expense of my academics. I knew what I wanted, and I was always conscious of the destination I was working towards. So, whenever I returned from programmes or other commitments, I maximised whatever little time I had left to study, sometimes reading until I eventually fell asleep. I believe it was largely about understanding my priorities, managing my time, and seeking Allah's help throughout the process.",
      "4. The People Behind the Achievement",
      "DPTJ: No achievement happens in isolation. Who deserves the most credit for this achievement? Tell us about the role of your parents, lecturers, mentors, friends and Islamic organisations in your journey.",
      "Sofiyyah: My parents deserve a huge part of the credit because they have supported me both financially and spiritually. My mother, especially, has been exceptional. Her Duas and belief in me have been unwavering. She would always tell me, \"Allah will make you number one anywhere you go. Straight pass with distinction, Bi idhnillah.\" And Alhamdulillah, I did not have a single resit throughout my stay in the Faculty of Pharmacy. I am also sincerely grateful to my lecturers, mentors, siblings, and friends who contributed to my journey in different ways. My appreciation also goes to Markazud Dawah and Standard Bearers Islamic Organisation (SB) for believing in me, giving me opportunities to serve and lead, and providing an environment where I could learn, grow, and develop. I am forever grateful for the impact they have had on my journey.",
      "5. The Distinction Question",
      "DPTJ: Many students aspire to graduate with distinction, but only a few attain it. What was your reading routine or strategy, and what do you think made the difference?",
      "Sofiyyah: I think consistency was one of the biggest factors. I tried to read every day, no matter how little I could cover. My usual reading period was after Isha until around midnight. It wasn't always a perfect or uninterrupted routine, but I was intentional about maintaining it. I also learnt the importance of being strategic with my reading and not necessarily measuring productivity by the number of hours spent studying. Sometimes, consistency with little effort makes a bigger difference than occasional intensive reading.",
      "6. Advice, the Future and a Personal Reflection",
      "DPTJ: What is one piece of advice you would give to a young Muslim student in the university who feels overwhelmed or is beginning to consider giving up?",
      "Sofiyyah: Don't give up. There is always light at the end of the tunnel. Trust Allah, keep putting in the effort, and never underestimate what Allah can make possible for you. Your current struggles do not necessarily define how your story will end.",
      "DPTJ: Having successfully completed your Pharmacy degree, what comes next for you? And what is your ultimate dream as a Muslim pharmacist?",
      "Sofiyyah: Next for me is my internship, followed by NYSC, Bi idhnillah. As for my ultimate dream, I want to be excellent wherever I find myself. I don't want to be just another pharmacist; I want to make meaningful contributions and leave a remarkable impact in my career. I am still exploring the different possibilities within the profession, but one thing I know for certain is that I am not settling for less, Bi idhnillah. I want my career to be one through which I can make a difference and positively impact lives.",
      "DPTJ: Before we wrap up, we have one more question. There is a question that often follows a major milestone like graduation: when should we expect the Nikkah announcement? Do you have a timeline for us?",
      "Sofiyyah: [Laughs heartily] Wallahu A'lam! Only Allah knows best. [Smiles] 2027, Bi idhnillah, Rahman!",
      "7. A Final Word",
      "DPTJ: Finally, if you could summarise your entire journey in one sentence for other Muslim youths watching this, what would you say?",
      "Sofiyyah: Grateful, Wallahi. It has been Allah all through. From the beginning to the end, Allah has been merciful, and I owe everything to Him. Alhamdulillah!",
      "DPTJ: Thank you, Sofiyyah, for sharing your journey with us. Your story is a reminder that academic excellence and commitment to one's Deen need not be competing priorities. Through faith, consistency, discipline and the support of good people, young Muslims can strive for excellence while remaining grounded in their relationship with Allah. We wish you success in your internship, NYSC and every stage of the journey ahead. May Allah place barakah in your knowledge, career and future endeavours. Ameen.",
    ],
    contentBlocks: [
      {
        id: "blk-sofiyyah-1",
        type: "paragraph",
        text: "*An Exclusive DPTJ Interview with Sofiyyah Tayo, OAU Pharmacy Graduate with Distinction*\n\nGraduating with distinction is a remarkable academic achievement, but behind every distinction is a story of perseverance, sacrifice, faith and the people who make the journey worthwhile.\n\nAs the euphoria surrounding the Induction ceremony into the Pharmacy Profession settles down, D-Path to Jannah Media Hub (DPTJ) speaks with **Sofiyyah Tayo**, a proud daughter of Ijebu-Imodi, Ogun State, who recently graduated with distinction in Pharmacy from Obafemi Awolowo University (OAU).\n\nIn this candid conversation, she reflects on the challenges of Pharmacy school, the place of faith and worship in her academic journey, the people who supported her, and the lessons she hopes other Muslim students will take from her experience.\n\n## 1. Getting to Know You\n\n**DPTJ:** Congratulations on graduating with distinction in Pharmacy from Obafemi Awolowo University, Ile-Ife. Kindly introduce yourself and tell us what this achievement means to you.\n\n**Sofiyyah:** My name is Sofiyyah Tayo, and I am from Ijebu-Imodi, Ogun State. Graduating with distinction means a lot to me because it represents years of prayers, hard work, sacrifices, and, most importantly, the mercy of Allah. It is a testament to a journey that was not always easy, but one that Allah made possible.\n\n## 2. The Academic Journey\n\n**DPTJ:** Pharmacy is a demanding course, and every student has moments that test their resilience. What was your biggest academic challenge in Pharmacy school, and how did you overcome it?\n\n**Sofiyyah:** My biggest academic challenge was in Part II. I was relatively new to the system, had no mentors at the time, and struggled with adjusting to the academic demands. There were days I would read, feel overwhelmed, and cry.\n\nI particularly remember when our examination timetable was released. I burst into tears because I couldn't understand why we had to write five examinations in five consecutive days, three of which were sessional examinations!\n\nBut Alhamdulillah, despite all the anxiety and uncertainty, I ended up having my highest Grade Index in Part II. Looking back, it taught me that sometimes, the situations we fear the most turn out to be the experiences that reveal our strength.\n\n**DPTJ:** Was there a particular course or level that you found especially overwhelming? How did you push through?\n\n**Sofiyyah:** Honestly, almost every course had its own challenges, but PCL 408 (Chemotherapy) was particularly overwhelming. It was a very interesting course, but the volume of materials was enormous.\n\nInitially, I tried to cover everything, but I eventually realised that I had to be strategic with my reading. I had to prioritise certain areas and manage my time effectively rather than trying to master every single detail.\n\nAlhamdulillah, my strategy worked, and I was able to navigate the examination successfully.\n\n## 3. Faith, Worship and Academic Excellence\n\n**DPTJ:** As a Muslim student, how did your faith help you stay focused and disciplined through the demanding years of Pharmacy school?\n\n**Sofiyyah:** My Ibadah has always been a priority for me. Despite my tight academic schedule, I tried as much as possible not to compromise on my Tahajjud, although there were occasional exceptions. Even during Ramadan, regardless of how stressful the academic calendar became, I prioritised my Taraweeh and Qiyamul Layl.\n\nWallahi, it wasn't always easy, but Allah placed good people around me who constantly encouraged and reminded me of what truly mattered. I also had friends in my class who made practising Islam easier. We would leave our lectures or laboratory sessions to observe our prayers, regardless of how packed the schedule was.\n\nMost importantly, I always reminded myself that I had no one to depend on except Allah. Attending Islamic gatherings and listening to reminders also helped me remain grounded. My faith was not just something I practised outside academics; it was what kept me going through the academic journey.\n\n**DPTJ:** Many Muslim students struggle to balance Salah, halaqah, Dawah programmes and other Islamic commitments with a demanding academic workload. How did you manage this balance?\n\n**Sofiyyah:** Alhamdulillah. Allah has been merciful. I was involved in several extracurricular and Islamic activities, but I made a conscious effort to ensure that they did not come at the expense of my academics.\n\nI knew what I wanted, and I was always conscious of the destination I was working towards. So, whenever I returned from programmes or other commitments, I maximised whatever little time I had left to study, sometimes reading until I eventually fell asleep.\n\nI believe it was largely about understanding my priorities, managing my time, and seeking Allah's help throughout the process.",
      },
      {
        id: "blk-sofiyyah-gallery",
        type: "gallery",
        imageUrl: "/uploads/sofiyyah-tayo-oau-pharmacy-cap.jpg",
        imageCaption:
          "Pharm. Sofiyyah Fadeke Tayo adjusting her graduation cap in her OAU academic regalia and Class of 2025 Pharmacy stole.",
        secondImageUrl: "/uploads/sofiyyah-tayo-oau-pharmacy-gown.jpg",
        secondImageCaption:
          "Pharm. Sofiyyah Tayo celebrating her induction into the Pharmacy profession at Obafemi Awolowo University, Ile-Ife.",
      },
      {
        id: "blk-sofiyyah-2",
        type: "paragraph",
        text: "## 4. The People Behind the Achievement\n\n**DPTJ:** No achievement happens in isolation. Who deserves the most credit for this achievement? Tell us about the role of your parents, lecturers, mentors, friends and Islamic organisations in your journey.\n\n**Sofiyyah:** My parents deserve a huge part of the credit because they have supported me both financially and spiritually. My mother, especially, has been exceptional. Her Duas and belief in me have been unwavering.\n\nShe would always tell me, *\"Allah will make you number one anywhere you go. Straight pass with distinction, Bi idhnillah.\"*\n\nAnd Alhamdulillah, I did not have a single resit throughout my stay in the Faculty of Pharmacy.\n\nI am also sincerely grateful to my lecturers, mentors, siblings, and friends who contributed to my journey in different ways.\n\nMy appreciation also goes to Markazud Dawah and Standard Bearers Islamic Organisation (SB) for believing in me, giving me opportunities to serve and lead, and providing an environment where I could learn, grow, and develop. I am forever grateful for the impact they have had on my journey.\n\n## 5. The Distinction Question\n\n**DPTJ:** Many students aspire to graduate with distinction, but only a few attain it. What was your reading routine or strategy, and what do you think made the difference?\n\n**Sofiyyah:** I think consistency was one of the biggest factors. I tried to read every day, no matter how little I could cover.\n\nMy usual reading period was after Isha until around midnight. It wasn't always a perfect or uninterrupted routine, but I was intentional about maintaining it.\n\nI also learnt the importance of being strategic with my reading and not necessarily measuring productivity by the number of hours spent studying. Sometimes, consistency with little effort makes a bigger difference than occasional intensive reading.\n\n## 6. Advice, the Future and a Personal Reflection\n\n**DPTJ:** What is one piece of advice you would give to a young Muslim student in the university who feels overwhelmed or is beginning to consider giving up?\n\n**Sofiyyah:** Don't give up. There is always light at the end of the tunnel. Trust Allah, keep putting in the effort, and never underestimate what Allah can make possible for you.\n\nYour current struggles do not necessarily define how your story will end.\n\n**DPTJ:** Having successfully completed your Pharmacy degree, what comes next for you? And what is your ultimate dream as a Muslim pharmacist?\n\n**Sofiyyah:** Next for me is my internship, followed by NYSC, Bi idhnillah.\n\nAs for my ultimate dream, I want to be excellent wherever I find myself. I don't want to be just another pharmacist; I want to make meaningful contributions and leave a remarkable impact in my career.\n\nI am still exploring the different possibilities within the profession, but one thing I know for certain is that I am not settling for less, Bi idhnillah. I want my career to be one through which I can make a difference and positively impact lives.\n\n**DPTJ:** Before we wrap up, we have one more question. There is a question that often follows a major milestone like graduation: when should we expect the Nikkah announcement? Do you have a timeline for us?\n\n**Sofiyyah:** [Laughs heartily] Wallahu A'lam! Only Allah knows best.\n\n[Smiles] 2027, Bi idhnillah, Rahman!\n\n## 7. A Final Word\n\n**DPTJ:** Finally, if you could summarise your entire journey in one sentence for other Muslim youths watching this, what would you say?\n\n**Sofiyyah:** Grateful, Wallahi. It has been Allah all through. From the beginning to the end, Allah has been merciful, and I owe everything to Him. Alhamdulillah!\n\n**DPTJ:** Thank you, Sofiyyah, for sharing your journey with us. Your story is a reminder that academic excellence and commitment to one's Deen need not be competing priorities. Through faith, consistency, discipline and the support of good people, young Muslims can strive for excellence while remaining grounded in their relationship with Allah.\n\nWe wish you success in your internship, NYSC and every stage of the journey ahead. May Allah place barakah in your knowledge, career and future endeavours. Ameen.",
      },
    ],
    category: "campus",
    tags: [
      "Campus News",
      "Student Achievements",
      "Student Voices",
      "OAU Ile-Ife",
      "Markazud-Da’wah",
      "Pharmacy",
    ],
    authorId: "auth-1",
    authorName: "D-Path to Jannah Media Hub",
    publishedAt: "2026-12-03",
    updatedAt: "2026-12-03",
    artTheme: "campus",
    featuredImage: "/uploads/sofiyyah-tayo-oau-pharmacy-featured.jpg",
    imageCaption:
      "Pharm. Sofiyyah Fadeke Tayo, OAU Pharmacy distinction graduate, celebrating her induction into the Pharmacy profession.",
    verification: "V",
    sourceName: "D-Path to Jannah Media Hub Exclusive Interview",
    status: "Published",
    featured: true,
    views: 28,
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-eniola-oluwatosin-jamiu-oau-pharmacy-distinction-2026",
    slug: "beyond-the-classroom-how-eniola-oluwatosin-jamiu-combined-tawakkul-discipline-and-consistency-to-graduate-with-distinction-in-pharmacy-at-oau",
    title: "BEYOND THE CLASSROOM: HOW ENIOLA OLUWATOSIN JAMIU COMBINED TAWAKKUL, DISCIPLINE AND CONSISTENCY TO GRADUATE WITH DISTINCTION IN PHARMACY AT OAU",
    summary:
      "For Pharm. Eniola Oluwatosin Jamiu, graduating with distinction in Pharmacy from Obafemi Awolowo University (OAU), Ile-Ife, represents years of discipline, prioritisation, Tawakkul and the mercy of Allah. In this exclusive DPTJ feature, he shares the lessons behind his journey.",
    body: [
      "For Eniola Oluwatosin Jamiu, graduating with distinction in Pharmacy from Obafemi Awolowo University (OAU), Ile-Ife, represents years of hard work, sacrifice, perseverance, prayers and, most importantly, the mercy of Allah.",
      "A native of Ijebu-Ode, Ogun State, Jamiu sees the achievement as much more than an academic grade. To him, it is a reminder that with Allah's help, consistency and determination, goals that once seemed beyond reach can become achievable. He also recognises the responsibility that comes with such an accomplishment: contributing meaningfully to the healthcare profession and humanity.",
      "But behind the distinction was a university experience that demanded difficult decisions, better time management and a deliberate effort to remain consistent. His story is one of learning to balance competing responsibilities without losing sight of what matters most.",
      "The Challenge of Doing Too Much",
      "One of Jamiu's major challenges was maintaining consistency throughout a demanding Pharmacy programme. With tests, assignments, practical activities and an extensive volume of material to understand and retain, the academic workload could sometimes become overwhelming.",
      "He particularly identified his third year as one of the most challenging periods of his university journey. At the time, he was involved in several activities, trying to hustle, explore opportunities and accomplish multiple things simultaneously.",
      "The resulting pressure affected his time management and led to a pile-up of academic activities, leaving him with less time than he needed to prepare adequately for tests and examinations.",
      "That experience taught him an important lesson about prioritisation and the consequences of trying to do too many things at once.",
      "He explained: “I overcame this by learning to prioritise, managing my time better and taking responsibility for my learning. I also understood that success was not necessarily about studying for extremely long hours every day but about being consistent, understanding what I was studying and speaking up early to seek help from my colleagues.”",
      "Rather than allowing temporary difficulties to define his entire academic journey, he learned from his mistakes, sought help when necessary and kept moving. He also came to understand that difficult days are part of the journey; what matters is refusing to allow them to derail one's goals.",
      "Tawakkul: Making the Effort and Trusting Allah",
      "Jamiu's faith played a central role in how he navigated the challenges of university life. For him, the relationship between academic ambition and spirituality was not one of competition, but of proper understanding and balance.",
      "He acknowledged that there were moments when he had done everything he could academically but remained uncertain about the eventual outcome. During such periods, Tawakkul became particularly important.",
      "As he explained: “There were moments when I had done everything I could academically, yet I was still uncertain about the outcome. At such times, Tawakkul became very important to me. I understood that my responsibility was to make the necessary effort, while the final outcome rested with Allah.”",
      "This understanding also shaped how he approached his daily Islamic obligations, particularly Salah. He firmly rejected the notion that prayer should be treated as an interruption to academic activities.",
      "In his words: “I believe the first thing is understanding that Salah is not an interruption to our daily activities; it is a fundamental part of our lives as Muslims.”",
      "He further explained how this conviction influenced his daily routine: “I tried to organise my daily activities around my prayers rather than treating prayers as something to fit into whatever time was left.”",
      "This approach captures an important aspect of his university experience: rather than allowing the demands of Pharmacy school to determine whether he would observe his religious obligations, he consciously made his prayers part of how he organised his day.",
      "His involvement in Halaqah and Da'wah activities also contributed positively to his university experience. He recognised the need to plan and prioritise these commitments alongside his academic responsibilities, rather than treating them as competing demands.",
      "Reflecting on their value, he noted: “Being involved in Da'wah activities actually contributed positively to my university experience. It gave me a support system, opportunities to learn, and reminders that there is more to life than academics.”",
      "For Jamiu, therefore, spirituality was not something to be postponed until after academic success. It was part of the support system and personal discipline that helped him navigate the university experience.",
      "The People Behind the Journey",
      "Jamiu was quick to acknowledge that his achievement was not an individual effort. First and foremost, he attributed it to the mercy of Allah, expressing gratitude for the people who supported him along the way.",
      "His parents and family received special appreciation for their sacrifices, prayers, encouragement and support throughout the years. He also acknowledged his lecturers, teachers and mentors (Murobbis), whose contributions extended beyond academic instruction to his Islamic and personal development.",
      "His friends and colleagues were equally important. He observed that having people who understand the demands of the academic journey, provide useful updates, offer encouragement and sometimes study alongside one another can make a significant difference.",
      "He particularly appreciated the Muslim community, including Markazud-Dawah and the Pharmaceutical Students' Muslim Society of Nigeria (PMSSN), for providing an environment and responsibilities that contributed to his spiritual, social and intellectual development.",
      "Is There a Secret to Graduating with Distinction?",
      "When asked about the secret behind his academic achievement, Jamiu was quick to point out that he did not believe there was any single formula for graduating with distinction.",
      "He explained: “Honestly, I don't think there is a particular secret to graduating with distinction. For me, it was a combination of consistency, understanding, preparation and seeking Allah's help.”",
      "This philosophy was reflected in his approach to learning. Rather than relying solely on memorisation, he emphasised understanding concepts, particularly because Pharmacy is a professional course in which acquired knowledge must eventually be applied in practice.",
      "He described his approach: “One thing I learned was the importance of understanding concepts rather than just memorising information.”",
      "His study strategy included attending lectures and listening attentively, preparing ahead of examinations, revisiting lecture materials, identifying difficult areas, practising questions and discussing challenging topics.",
      "He also highlighted the importance of asking questions and seeking assistance from colleagues, recognising that no student knows everything.",
      "Consistency, however, remained central to his approach. As he put it: “There may be days when you don't feel motivated, but discipline helps you keep going even when motivation is absent.”",
      "This is perhaps one of the most important lessons from his academic journey. Rather than waiting for the right mood or perfect conditions to study, he learned to rely on discipline and sustained effort.",
      "He also offered a word of caution against unhealthy academic comparisons, encouraging students to recognise that everyone has a different learning pace and to identify the approaches that work best for them.",
      "Looking Ahead: A Pharmacist with a Purpose",
      "Having completed his Pharmacy degree and been inducted into the profession, Jamiu is looking forward to his internship training, where he hopes to gain practical experience, improve his clinical competence and learn from experienced professionals.",
      "Beyond internship, he has a strong interest in community pharmacy practice. He hopes to establish a pharmacy where patient education and counselling will receive particular attention, rather than allowing the business aspect of the profession to overshadow the responsibility of patient care.",
      "Ultimately, he hopes to become a well-grounded pharmacist whose knowledge and professional contributions will benefit people and earn the pleasure of Allah.",
      "And What About Nikkah?",
      "As the conversation turned to his plans beyond university and professional development, Jamiu was also asked about another important milestone: when he intended to get married.",
      "He smiled, paused briefly, and then gave a rather straightforward response: “I sincerely pray everything should work well and Allah answer my prayers. No need to waste time. Next year, Bi'idniLlah.”",
      "A response that drew attention to his optimism and readiness to embrace the next chapter of life, by the grace of Allah.",
      "Finally, to the Muslim Undergraduates:",
      "His advice to young Muslim students who may be struggling with university life is equally significant. He encourages them not to allow a difficult phase to convince them that their dreams are beyond reach. Instead, they should continue making efforts, remain connected to Allah, seek help when necessary and avoid measuring their progress solely by comparing themselves with others.",
      "He concludes with a message that captures the lessons of his journey: “Dream big, work hard, remain steadfast upon your Deen, and never underestimate what Allah can make possible through your sincere efforts, patience and trust in Him.”",
      "Jamiu's story is a reminder that academic distinction is not achieved through effort alone, but also through discipline, self-awareness, the courage to learn from mistakes and the ability to keep one's priorities in perspective.",
      "His experience also offers an important message to Muslim students: one does not have to put spirituality on hold in order to pursue academic excellence. With proper planning, commitment and reliance upon Allah, it is possible to nurture one's relationship with the Creator while striving for excellence in one's chosen field.",
      "May Allah bless his knowledge, grant him success in his professional journey and make him a pharmacist whose work brings lasting benefit to humanity.",
    ],
    contentBlocks: [
      {
        id: "blk-eniola-1",
        type: "paragraph",
        text: "For **Eniola Oluwatosin Jamiu**, graduating with distinction in Pharmacy from Obafemi Awolowo University (OAU), Ile-Ife, represents years of hard work, sacrifice, perseverance, prayers and, most importantly, the mercy of Allah.\n\nA native of Ijebu-Ode, Ogun State, Jamiu sees the achievement as much more than an academic grade. To him, it is a reminder that with Allah's help, consistency and determination, goals that once seemed beyond reach can become achievable. He also recognises the responsibility that comes with such an accomplishment: contributing meaningfully to the healthcare profession and humanity.\n\nBut behind the distinction was a university experience that demanded difficult decisions, better time management and a deliberate effort to remain consistent. His story is one of learning to balance competing responsibilities without losing sight of what matters most.\n\n## The Challenge of Doing Too Much\n\nOne of Jamiu's major challenges was maintaining consistency throughout a demanding Pharmacy programme. With tests, assignments, practical activities and an extensive volume of material to understand and retain, the academic workload could sometimes become overwhelming.\n\nHe particularly identified his third year as one of the most challenging periods of his university journey. At the time, he was involved in several activities, trying to hustle, explore opportunities and accomplish multiple things simultaneously.\n\nThe resulting pressure affected his time management and led to a pile-up of academic activities, leaving him with less time than he needed to prepare adequately for tests and examinations.\n\nThat experience taught him an important lesson about prioritisation and the consequences of trying to do too many things at once.\n\nHe explained:\n\n> “I overcame this by learning to prioritise, managing my time better and taking responsibility for my learning. I also understood that success was not necessarily about studying for extremely long hours every day but about being consistent, understanding what I was studying and speaking up early to seek help from my colleagues.”\n\nRather than allowing temporary difficulties to define his entire academic journey, he learned from his mistakes, sought help when necessary and kept moving. He also came to understand that difficult days are part of the journey; what matters is refusing to allow them to derail one's goals.\n\n## Tawakkul: Making the Effort and Trusting Allah\n\nJamiu's faith played a central role in how he navigated the challenges of university life. For him, the relationship between academic ambition and spirituality was not one of competition, but of proper understanding and balance.\n\nHe acknowledged that there were moments when he had done everything he could academically but remained uncertain about the eventual outcome. During such periods, Tawakkul became particularly important.\n\nAs he explained:\n\n> “There were moments when I had done everything I could academically, yet I was still uncertain about the outcome. At such times, Tawakkul became very important to me. I understood that my responsibility was to make the necessary effort, while the final outcome rested with Allah.”\n\nThis understanding also shaped how he approached his daily Islamic obligations, particularly Salah. He firmly rejected the notion that prayer should be treated as an interruption to academic activities.\n\nIn his words:\n\n> “I believe the first thing is understanding that Salah is not an interruption to our daily activities; it is a fundamental part of our lives as Muslims.”\n\nHe further explained how this conviction influenced his daily routine:\n\n> “I tried to organise my daily activities around my prayers rather than treating prayers as something to fit into whatever time was left.”\n\nThis approach captures an important aspect of his university experience: rather than allowing the demands of Pharmacy school to determine whether he would observe his religious obligations, he consciously made his prayers part of how he organised his day.\n\nHis involvement in Halaqah and Da'wah activities also contributed positively to his university experience. He recognised the need to plan and prioritise these commitments alongside his academic responsibilities, rather than treating them as competing demands.\n\nReflecting on their value, he noted:\n\n> “Being involved in Da'wah activities actually contributed positively to my university experience. It gave me a support system, opportunities to learn, and reminders that there is more to life than academics.”\n\nFor Jamiu, therefore, spirituality was not something to be postponed until after academic success. It was part of the support system and personal discipline that helped him navigate the university experience.",
      },
      {
        id: "blk-eniola-gallery",
        type: "gallery",
        imageUrl: "/uploads/eniola-jamiu-oau-pharmacy-suit.jpg",
        imageCaption:
          "Pharm. Eniola Oluwatosin Jamiu wearing his OAU Class of 2025 Pharmacy graduation stole.",
        secondImageUrl: "/uploads/eniola-jamiu-oau-pharmacy-labcoat.jpg",
        secondImageCaption:
          "Pharm. Eniola Oluwatosin Jamiu in his Pharmacy lab coat following his induction at Obafemi Awolowo University, Ile-Ife.",
      },
      {
        id: "blk-eniola-2",
        type: "paragraph",
        text: "## The People Behind the Journey\n\nJamiu was quick to acknowledge that his achievement was not an individual effort. First and foremost, he attributed it to the mercy of Allah, expressing gratitude for the people who supported him along the way.\n\nHis parents and family received special appreciation for their sacrifices, prayers, encouragement and support throughout the years. He also acknowledged his lecturers, teachers and mentors (Murobbis), whose contributions extended beyond academic instruction to his Islamic and personal development.\n\nHis friends and colleagues were equally important. He observed that having people who understand the demands of the academic journey, provide useful updates, offer encouragement and sometimes study alongside one another can make a significant difference.\n\nHe particularly appreciated the Muslim community, including Markazud-Dawah and the Pharmaceutical Students' Muslim Society of Nigeria (PMSSN), for providing an environment and responsibilities that contributed to his spiritual, social and intellectual development.\n\n## Is There a Secret to Graduating with Distinction?\n\nWhen asked about the secret behind his academic achievement, Jamiu was quick to point out that he did not believe there was any single formula for graduating with distinction.\n\nHe explained:\n\n> “Honestly, I don't think there is a particular secret to graduating with distinction. For me, it was a combination of consistency, understanding, preparation and seeking Allah's help.”\n\nThis philosophy was reflected in his approach to learning. Rather than relying solely on memorisation, he emphasised understanding concepts, particularly because Pharmacy is a professional course in which acquired knowledge must eventually be applied in practice.\n\nHe described his approach:\n\n> “One thing I learned was the importance of understanding concepts rather than just memorising information.”\n\nHis study strategy included attending lectures and listening attentively, preparing ahead of examinations, revisiting lecture materials, identifying difficult areas, practising questions and discussing challenging topics.\n\nHe also highlighted the importance of asking questions and seeking assistance from colleagues, recognising that no student knows everything.\n\nConsistency, however, remained central to his approach. As he put it:\n\n> “There may be days when you don't feel motivated, but discipline helps you keep going even when motivation is absent.”\n\nThis is perhaps one of the most important lessons from his academic journey. Rather than waiting for the right mood or perfect conditions to study, he learned to rely on discipline and sustained effort.\n\nHe also offered a word of caution against unhealthy academic comparisons, encouraging students to recognise that everyone has a different learning pace and to identify the approaches that work best for them.",
      },
      {
        id: "blk-eniola-standing-img",
        type: "image",
        imageUrl: "/uploads/eniola-jamiu-oau-pharmacy-standing.jpg",
        imageCaption:
          "Pharm. Eniola Oluwatosin Jamiu — stepping into community pharmacy practice with a mission centred on patient education and care.",
      },
      {
        id: "blk-eniola-3",
        type: "paragraph",
        text: "## Looking Ahead: A Pharmacist with a Purpose\n\nHaving completed his Pharmacy degree and been inducted into the profession, Jamiu is looking forward to his internship training, where he hopes to gain practical experience, improve his clinical competence and learn from experienced professionals.\n\nBeyond internship, he has a strong interest in community pharmacy practice. He hopes to establish a pharmacy where patient education and counselling will receive particular attention, rather than allowing the business aspect of the profession to overshadow the responsibility of patient care.\n\nUltimately, he hopes to become a well-grounded pharmacist whose knowledge and professional contributions will benefit people and earn the pleasure of Allah.\n\n## And What About Nikkah?\n\nAs the conversation turned to his plans beyond university and professional development, Jamiu was also asked about another important milestone: when he intended to get married.\n\nHe smiled, paused briefly, and then gave a rather straightforward response:\n\n> “I sincerely pray everything should work well and Allah answer my prayers. No need to waste time. Next year, Bi'idniLlah.”\n\nA response that drew attention to his optimism and readiness to embrace the next chapter of life, by the grace of Allah.\n\n## Finally, to the Muslim Undergraduates:\n\nHis advice to young Muslim students who may be struggling with university life is equally significant. He encourages them not to allow a difficult phase to convince them that their dreams are beyond reach. Instead, they should continue making efforts, remain connected to Allah, seek help when necessary and avoid measuring their progress solely by comparing themselves with others.\n\nHe concludes with a message that captures the lessons of his journey:\n\n> “Dream big, work hard, remain steadfast upon your Deen, and never underestimate what Allah can make possible through your sincere efforts, patience and trust in Him.”\n\nJamiu's story is a reminder that academic distinction is not achieved through effort alone, but also through discipline, self-awareness, the courage to learn from mistakes and the ability to keep one's priorities in perspective.\n\nHis experience also offers an important message to Muslim students: one does not have to put spirituality on hold in order to pursue academic excellence. With proper planning, commitment and reliance upon Allah, it is possible to nurture one's relationship with the Creator while striving for excellence in one's chosen field.\n\nMay Allah bless his knowledge, grant him success in his professional journey and make him a pharmacist whose work brings lasting benefit to humanity.",
      },
    ],
    category: "campus",
    tags: [
      "Campus News",
      "Student Achievements",
      "Student Voices",
      "OAU Ile-Ife",
      "Markazud-Da’wah",
      "Pharmacy",
    ],
    authorId: "auth-1",
    authorName: "D-Path to Jannah Media Hub",
    publishedAt: "2026-12-03",
    updatedAt: "2026-12-03",
    artTheme: "campus",
    featuredImage: "/uploads/eniola-jamiu-oau-pharmacy-featured.jpg",
    imageCaption:
      "Pharm. Eniola Oluwatosin Jamiu, OAU Pharmacy distinction graduate, in his graduation stole and Pharmacy lab coat.",
    verification: "V",
    sourceName: "D-Path to Jannah Media Hub Exclusive Interview",
    status: "Published",
    featured: true,
    views: 34,
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-1796133737704",
    slug: "board-of-peace-officials-brief-trump-on-gaza-stabilisation-force",
    title: "Board of Peace officials brief Trump on Gaza stabilisation force",
    summary:
      "Senior officials from the Board of Peace have briefed United States President Donald Trump on their “progress in implementing” his 20-point peace plan for Gaza, as preparations for the deployment of a so-called International Stabilization Force (ISF) for the Strip appear to be gaining pace.",
    body: [
      "Senior officials from the Board of Peace have briefed United States President Donald Trump on their “progress in implementing” his 20-point peace plan for Gaza, as preparations for the deployment of a so-called International Stabilization Force (ISF) for the Strip appear to be gaining pace.",
      "A White House official told Al Jazeera that the US-backed board’s envoy, Nickolay Mladenov, attended the meeting on Monday alongside former British Prime Minister Tony Blair and Trump’s peace envoys Steve Witkoff and Jared Kushner.",
      "“Under the United States’ leadership, the Board has made great strides towards solving complex problems that have plagued the region for decades,” the official told Al Jazeera.",
      "“President Trump remains committed to full realisation of the agenda developed by the Board, including the disarmament of Hamas and the establishment of the International Stabilization Force to make Gaza safe and prosperous for generations to come.”",
      "Kushner, who is Trump’s son-in-law, also said in a post on X that the president had reaffirmed his full support for the peace plan during the briefing.",
      "Kushner also called on Israel and Hamas to fulfil their commitments and said there must be a “permanent and verifiable disarmament of Hamas”.",
      "Trump’s plan for Gaza envisions Hamas relinquishing its weapons in exchange for Israeli troops pulling out of the enclave, with reconstruction of the battered coastal Strip to take place under a new Palestinian administration. The United Nations Security Council (UNSC) has endorsed the plan.",
      "Hamas disarmament",
      "The briefing came a day after Israel said it had approved a “pilot” deployment of the multinational force into Gaza.",
      "The ISF, which the board oversees, has a mandate covering border security, the protection of civilians and humanitarian operations, and the disarmament of armed groups. But Israel’s Ministry of Foreign Affairs said the pilot would have one defined mission: “disarming Hamas”.",
      "The Israeli security cabinet, an “inner cabinet” of senior government ministers chaired by the prime minister, first approved the legal framework allowing the ISF to enter Gaza in July.",
      "That same month, the Board of Peace said Hamas had agreed to a roadmap to surrender its weapons and transfer governance of Gaza to a civilian transitional authority. Hamas said it would place its weapons under the authority’s control only after Israel met its ceasefire commitments, including an end to Israeli attacks and the entry of humanitarian aid.",
      "But Israel rejected the roadmap, demanding Hamas be dismantled.",
      "Hamas has thus far rebuffed calls for its disarmament, accusing Israel of violating the truce’s terms by expanding beyond the so-called “Yellow Line” and continuing to carry out attacks in Gaza.",
    ],
    contentBlocks: [
      {
        id: "blk-1796133571324-0p8f",
        type: "paragraph",
        text: "Senior officials from the Board of Peace have briefed United States President Donald Trump on their “progress in implementing” his 20-point peace plan for Gaza, as preparations for the deployment of a so-called International Stabilization Force (ISF) for the Strip appear to be gaining pace.\n\nA White House official told Al Jazeera that the US-backed board’s envoy, Nickolay Mladenov, attended the meeting on Monday alongside former British Prime Minister Tony Blair and Trump’s peace envoys Steve Witkoff and Jared Kushner.\n\n“Under the United States’ leadership, the Board has made great strides towards solving complex problems that have plagued the region for decades,” the official told Al Jazeera.\n\n“President Trump remains committed to full realisation of the agenda developed by the Board, including the disarmament of Hamas and the establishment of the International Stabilization Force to make Gaza safe and prosperous for generations to come.”\n\nKushner, who is Trump’s son-in-law, also said in a post on X that the president had reaffirmed his full support for the peace plan during the briefing.\n\nKushner also called on Israel and Hamas to fulfil their commitments and said there must be a “permanent and verifiable disarmament of Hamas”.\n\nTrump’s plan for Gaza envisions Hamas relinquishing its weapons in exchange for Israeli troops pulling out of the enclave, with reconstruction of the battered coastal Strip to take place under a new Palestinian administration. The United Nations Security Council (UNSC) has endorsed the plan.\n\n## Hamas disarmament\n\nThe briefing came a day after Israel said it had approved a “pilot” deployment of the multinational force into Gaza.\n\nThe ISF, which the board oversees, has a mandate covering border security, the protection of civilians and humanitarian operations, and the disarmament of armed groups. But Israel’s Ministry of Foreign Affairs said the pilot would have one defined mission: “disarming Hamas”.\n\nThe Israeli security cabinet, an “inner cabinet” of senior government ministers chaired by the prime minister, first approved the legal framework allowing the ISF to enter Gaza in July.\n\nThat same month, the Board of Peace said Hamas had agreed to a roadmap to surrender its weapons and transfer governance of Gaza to a civilian transitional authority. Hamas said it would place its weapons under the authority’s control only after Israel met its ceasefire commitments, including an end to Israeli attacks and the entry of humanitarian aid.\n\nBut Israel rejected the roadmap, demanding Hamas be dismantled.\n\nHamas has thus far rebuffed calls for its disarmament, accusing Israel of violating the truce’s terms by expanding beyond the so-called “Yellow Line” and continuing to carry out attacks in Gaza.",
      },
    ],
    category: "news",
    tags: ["International", "Gaza", "Middle East"],
    authorId: "usr-sodiq",
    authorName: "Sodiq Lawal",
    publishedAt: "2026-12-01",
    updatedAt: "2026-12-01",
    artTheme: "community",
    featuredImage: "/uploads/board-of-peace-trump-gaza-stabilisation-force.jpg",
    imageCaption:
      "Board of Peace officials briefing US President Donald Trump on Gaza stabilisation force preparations.",
    verification: "V",
    sourceName: "Al Jazeera",
    status: "Published",
    featured: true,
    views: 15,
    lastEditedBy: "Sodiq Lawal",
    lastEditedById: "usr-sodiq",
    approvedBy: "Sodiq Lawal",
    approvedById: "usr-sodiq",
  },
  {
    id: "art-men-of-fajr-new-campaign-old-obligation-2026",
    slug: "a-new-campaign-an-old-obligation-why-the-ummah-should-encourage-the-men-of-fajr-movement",
    title: "A NEW CAMPAIGN, AN OLD OBLIGATION: WHY THE UMMAH SHOULD ENCOURAGE THE MEN OF FAJR MOVEMENT",
    summary:
      "We have a generation that can wake up at 2 a.m. for a football final, stay awake until dawn scrolling through social media, and rise early for examinations. Yet, when the call of Fajr comes, we struggle to get them out of bed. Here is why the Men of Fajr initiative deserves encouragement, thoughtful support and responsible expansion.",
    body: [
      "We have a generation that can wake up at 2 a.m. for a football final, stay awake until dawn scrolling through social media, and rise early for examinations. Yet, when the call of Fajr comes, we struggle to get them out of bed. Perhaps the problem is not that we have run out of methods to mobilise our youth, but that we have misplaced our priorities.",
      "Something beautiful is happening in parts of the Muslim world.",
      "From the Algerian town of Aïn El Kebira, where a small initiative reportedly began with just six children, a movement known as Rijāl al-Fajr (Men of Fajr) is inspiring young Muslims to wake up, leave their beds and head to the mosques for the dawn prayer.",
      "The sight of children and young people filling mosque rows before sunrise is both refreshing and deeply encouraging. Similar initiatives have emerged in Jordan, Morocco, Egypt and other Muslim communities.",
      "But as the movement attracts attention, it has also generated criticism, including questions about whether organising young people around Fajr prayer constitutes an innovation in religion.",
      "This raises a question worth considering: At a time when the Ummah is searching for ways to reconnect its youth with Islam, should an initiative encouraging an established obligation be met primarily with suspicion or with constructive engagement?",
      "We believe the Men of Fajr initiative deserves encouragement, thoughtful support and responsible expansion.",
      "Here is why.",
      "1. FAJR IS NOT AN OPTIONAL PART OF OUR IDENTITY",
      "Before discussing campaigns, programmes and organisational methods, we must remind ourselves of what Fajr represents.",
      "Salah is one of the foundations of Islam. It is not a cultural practice, a personal preference or an activity reserved for particularly religious individuals. It is an obligation upon every Muslim who has attained the conditions of responsibility.",
      "And among the five daily prayers, Fajr occupies a special place.",
      "Allah says: إِنَّ قُرْآنَ الْفَجْرِ كَانَ مَشْهُودًا — \"Indeed, the recitation of dawn is ever witnessed.\" (Qur'an 17:78)",
      "The Prophet Muhammad ﷺ also said: مَنْ صَلَّى الْبَرْدَيْنِ دَخَلَ الْجَنَّةَ — \"Whoever prays the two cool prayers will enter Paradise.\" (Sahih al-Bukhari, 574; Sahih Muslim, 635)",
      "The two cool prayers refer to Fajr and Asr.",
      "Consider the significance of this promise. The Prophet ﷺ specifically highlighted these two prayers, drawing attention to their importance in a believer's daily life.",
      "Fajr demands a sacrifice that many people find difficult: leaving the comfort of sleep to answer the call of Allah.",
      "It requires discipline, commitment and an awareness that our relationship with Allah must take precedence over our attachment to worldly comfort.",
      "A generation that learns to honour Fajr is learning something much bigger than waking up early. It is learning to place obedience to Allah above personal convenience.",
      "2. WE NEED TO DISTINGUISH BETWEEN WORSHIP AND THE MEANS OF PROMOTING WORSHIP",
      "Perhaps this is where much of the controversy surrounding the initiative needs to be properly examined.",
      "Some have raised objections to the organised nature of the Men of Fajr campaign, describing it as an innovation (bid'ah).",
      "We must approach this discussion with knowledge, fairness and an appreciation of an important distinction in Islamic jurisprudence.",
      "There is a difference between introducing a new act of worship into the religion and adopting a new means of encouraging people to perform an act of worship already established by the Qur'an and Sunnah.",
      "Fajr is prescribed by Allah. Congregational prayer is established in the Sunnah. Encouraging children to attend the mosque, organising reminders, creating attendance challenges and recognising consistent effort are methods of encouraging an established obligation.",
      "The use of a name such as Men of Fajr does not, by itself, transform the campaign into a new act of worship.",
      "Neither does the use of contemporary methods automatically make an initiative religiously objectionable.",
      "Allah says: وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ — \"And cooperate in righteousness and piety.\" (Qur'an 5:2)",
      "This verse establishes the importance of cooperating in good deeds.",
      "The question, therefore, should not simply be whether a campaign has a name, a structure, an attendance record or an organised programme. The more important questions are: Is the objective consistent with the teachings of Islam? Are the methods employed permissible? Is the programme encouraging an established act of worship? Are its organisers avoiding the introduction of religious claims or rituals for which there is no evidence?",
      "These are legitimate questions that deserve scholarly attention.",
      "For instance, organisers should not claim that a particular number of consecutive days has a special religious reward unless there is evidence for that claim. Nor should a voluntary attendance challenge be presented as a newly prescribed religious ritual.",
      "But where the objective is simply to encourage children and young people to establish Fajr prayer, we should be careful not to confuse a new organisational method with a new religious obligation.",
      "We must not allow a disagreement over methods to obscure the importance of the objective.",
      "3. WHEN DID WE BECOME MORE CONCERNED ABOUT THE CAMPAIGN THAN THE CONDITION OF OUR YOUTHS?",
      "Let us ask ourselves some uncomfortable questions.",
      "How many Muslim children can confidently identify their favourite football clubs but struggle to identify the five daily prayers?",
      "How many young people know the statistics of their favourite footballers but cannot maintain consistency in their Salah?",
      "How many can remain awake until 3 a.m. for entertainment but struggle to wake up when the Mu'adhdhin announces: الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ — Prayer is better than sleep.",
      "This is not an argument against recreation, sports or legitimate entertainment. Islam does not require young people to abandon every worldly activity.",
      "It is, however, a reminder that our priorities need serious attention.",
      "We have spent years discussing the challenges confronting Muslim youth: declining religious commitment, excessive social media consumption, unhealthy friendships, moral confusion and weakening family structures.",
      "Yet, when an initiative emerges that seeks to address one of the most fundamental aspects of their religious lives, we should be asking how to make it beneficial, sustainable and accessible.",
      "The mosque must become a familiar place for our children. The Fajr prayer must become part of their daily routine. And the company of righteous young Muslims must become something they actively seek.",
      "Perhaps the Men of Fajr movement is reminding us of something we should never have forgotten.",
      "4. THE MOSQUE MUST BECOME A HOME FOR THE NEXT GENERATION",
      "One of the greatest investments a Muslim community can make is to raise children who love the mosque. Not children who are dragged there reluctantly. Not children who associate the mosque only with scolding, restrictions and reprimands. But children who find friendship, guidance, encouragement and a sense of belonging in the houses of Allah.",
      "The Prophet Muhammad ﷺ mentioned among the seven categories of people who will receive Allah's shade on the Day when there will be no shade but His: وَشَابٌّ نَشَأَ فِي عِبَادَةِ رَبِّهِ — \"A young person who grew up in the worship of his Lord.\" (Sahih al-Bukhari, 660; Sahih Muslim, 1031)",
      "What a beautiful aspiration!",
      "Imagine a young Muslim whose childhood memories are filled with walking to the mosque with his father, praying alongside his friends, learning Qur'an, listening to beneficial reminders and developing a genuine love for Salah.",
      "Imagine a university student whose closest companions are those who remind him of Allah.",
      "Imagine neighbourhoods where young people encourage one another to wake up for Fajr instead of spending the entire night engaged in activities that bring little benefit.",
      "This is not an unrealistic dream. It is a responsibility that Muslim families and communities should take seriously.",
      "The Men of Fajr initiative provides an opportunity to begin rebuilding this culture.",
      "5. TO THOSE WHO HAVE CONCERNS: CRITICISE WITH KNOWLEDGE, BUT DO NOT DISCOURAGE GOODNESS",
      "We recognise that scholars and religious teachers may have different assessments of particular organisational methods.",
      "There may be genuine concerns about how incentives are structured, whether children are adequately supervised, whether programmes are being used for partisan purposes or whether certain practices are being presented as religiously prescribed. These concerns should not be dismissed.",
      "Children's safety, adequate sleep, parental involvement, proper supervision and the integrity of religious teachings must all be protected.",
      "However, we must also distinguish between a legitimate criticism of a particular practice and a blanket rejection of an initiative whose central objective is to encourage an established obligation.",
      "The Islamic tradition places great importance on both sincerity of intention and correctness of action.",
      "The Prophet ﷺ said: مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ — \"Whoever guides someone to goodness will have a reward like the one who does it.\" (Sahih Muslim, 1893)",
      "If a teacher encourages a child to establish Fajr, if a father helps his son develop the habit of attending the mosque, or if a community organises a programme to remind young people of Salah, these are efforts that deserve serious consideration and constructive support.",
      "We should not be so quick to discourage people who are trying to promote goodness.",
      "Where something needs correction, let it be corrected with knowledge. Where something needs improvement, let us improve it. Where a genuine violation of the Shariah exists, let it be addressed. But let us not make suspicion the first response to every organised effort at religious revival.",
      "6. OUR ISLAMIC ORGANISATIONS MUST MOVE FROM DISCUSSION TO ACTION",
      "The Men of Fajr movement should challenge every Muslim organisation, mosque committee, Islamic school and university Muslim community to examine what it is doing to reconnect young people with Salah.",
      "We have seminars, conferences, annual camps, competitions, lectures and social gatherings. These activities have their place. But what deliberate structures have we established to help young Muslims maintain their five daily prayers?",
      "How many organisations have a consistent programme for encouraging their members to attend Fajr? How many university Muslim communities organise their activities around the development of a strong relationship with the mosque? How many parents have made waking up for Fajr a family commitment?",
      "It is time to move beyond occasional reminders. We need sustainable structures.",
      "Our mosques can organise youth-friendly Fajr programmes. Islamic schools can introduce age-appropriate prayer challenges. University Muslim communities can establish Fajr companionship groups. Parents can encourage their children through positive reinforcement.",
      "We should create environments where young Muslims are excited to pray, eager to learn and comfortable developing their religious identity. The objective must not be to produce a temporary social media sensation. It must be to cultivate a lifelong relationship with Allah.",
      "7. A CHALLENGE TO THE YOUTHS OF THE UMMAH",
      "Dear young Muslim brother, this message is especially for you. You have dreams. You want to succeed academically, professionally and financially. You want to build a good future and make a meaningful contribution to society. These are worthy ambitions.",
      "But never allow your worldly ambitions to make you neglect the purpose for which Allah created you. You can be a brilliant student and a committed worshipper. You can be a successful professional and a regular attendant at the mosque. You can love football, enjoy technology, develop businesses and pursue your ambitions while remaining firmly attached to your Salah.",
      "Do not allow the culture of your generation to convince you that religious commitment is outdated. There is nothing backward about waking up for Fajr. There is nothing embarrassing about walking to the mosque with your friends. There is nothing weak about being the young man who leaves his bed to answer the call of Allah.",
      "In fact, there is something profoundly beautiful about a young person who understands that his relationship with his Creator is more important than the temporary attractions of this world.",
      "Do not wait for a campaign before you begin. Do not wait for your friends before you start. Do not wait until you become older before you take your Salah seriously. Begin now. And become the reason another young Muslim begins too.",
      "THE FINAL WORD: LET THE MOSQUES HEAR THE FOOTSTEPS OF OUR YOUTH",
      "Perhaps the most beautiful image emerging from Algeria is not simply the sight of crowded mosques. It is the sight of children learning, from a young age, that the mosque belongs to their lives. It is the sight of young Muslims developing friendships around obedience to Allah. It is the possibility of a generation growing up with Fajr as a natural and permanent part of its identity.",
      "The Ummah needs this kind of awakening. We need initiatives that reconnect our children with the Qur'an, our young people with the mosque, our families with Salah and our communities with the values of Islam. We need people who are willing to start small, remain consistent and inspire others.",
      "If six children can inspire a movement that attracts attention across borders, what could happen if every Muslim community deliberately invested in raising a generation of young people who love Fajr?",
      "Let our mosques become places where young people feel welcomed. Let our homes become places where Salah is established. Let our Islamic organisations become centres of meaningful youth development. And let our young people understand that the greatest achievement is not merely to conquer the world, but to remain obedient to the One who created it.",
      "The call of Fajr is not new. The obligation is not new. What we need is a renewed commitment to answering it.",
      "May Allah make us and our children among those who establish Salah, love His houses and remain steadfast upon His obedience. آمِين يَا رَبَّ الْعَالَمِينَ",
    ],
    contentBlocks: [
      {
        id: "blk-fajr-ed-1",
        type: "paragraph",
        text: "*We have a generation that can wake up at 2 a.m. for a football final, stay awake until dawn scrolling through social media, and rise early for examinations. Yet, when the call of Fajr comes, we struggle to get them out of bed. Perhaps the problem is not that we have run out of methods to mobilise our youth, but that we have misplaced our priorities.*\n\nSomething beautiful is happening in parts of the Muslim world.\n\nFrom the Algerian town of Aïn El Kebira, where a small initiative reportedly began with just six children, a movement known as **Rijāl al-Fajr (Men of Fajr)** is inspiring young Muslims to wake up, leave their beds and head to the mosques for the dawn prayer.\n\nThe sight of children and young people filling mosque rows before sunrise is both refreshing and deeply encouraging. Similar initiatives have emerged in Jordan, Morocco, Egypt and other Muslim communities.\n\nBut as the movement attracts attention, it has also generated criticism, including questions about whether organising young people around Fajr prayer constitutes an innovation in religion.\n\nThis raises a question worth considering: **At a time when the Ummah is searching for ways to reconnect its youth with Islam, should an initiative encouraging an established obligation be met primarily with suspicion or with constructive engagement?**\n\nWe believe the Men of Fajr initiative deserves encouragement, thoughtful support and responsible expansion.\n\nHere is why.\n\n## 1. FAJR IS NOT AN OPTIONAL PART OF OUR IDENTITY\n\nBefore discussing campaigns, programmes and organisational methods, we must remind ourselves of what Fajr represents.\n\nSalah is one of the foundations of Islam. It is not a cultural practice, a personal preference or an activity reserved for particularly religious individuals. It is an obligation upon every Muslim who has attained the conditions of responsibility.\n\nAnd among the five daily prayers, Fajr occupies a special place.\n\nAllah says:\n\n**إِنَّ قُرْآنَ الْفَجْرِ كَانَ مَشْهُودًا**\n\n*\"Indeed, the recitation of dawn is ever witnessed.\"*\n\n(Qur'an 17:78)\n\nThe Prophet Muhammad ﷺ also said:\n\n**مَنْ صَلَّى الْبَرْدَيْنِ دَخَلَ الْجَنَّةَ**\n\n*\"Whoever prays the two cool prayers will enter Paradise.\"*\n\n(Sahih al-Bukhari, 574; Sahih Muslim, 635)\n\nThe two cool prayers refer to Fajr and Asr.\n\nConsider the significance of this promise. The Prophet ﷺ specifically highlighted these two prayers, drawing attention to their importance in a believer's daily life.\n\nFajr demands a sacrifice that many people find difficult: leaving the comfort of sleep to answer the call of Allah.\n\nIt requires discipline, commitment and an awareness that our relationship with Allah must take precedence over our attachment to worldly comfort.\n\nA generation that learns to honour Fajr is learning something much bigger than waking up early. It is learning to place obedience to Allah above personal convenience.\n\n## 2. WE NEED TO DISTINGUISH BETWEEN WORSHIP AND THE MEANS OF PROMOTING WORSHIP\n\nPerhaps this is where much of the controversy surrounding the initiative needs to be properly examined.\n\nSome have raised objections to the organised nature of the Men of Fajr campaign, describing it as an innovation (bid'ah).\n\nWe must approach this discussion with knowledge, fairness and an appreciation of an important distinction in Islamic jurisprudence.\n\nThere is a difference between introducing a new act of worship into the religion and adopting a new means of encouraging people to perform an act of worship already established by the Qur'an and Sunnah.\n\nFajr is prescribed by Allah. Congregational prayer is established in the Sunnah. Encouraging children to attend the mosque, organising reminders, creating attendance challenges and recognising consistent effort are methods of encouraging an established obligation.\n\nThe use of a name such as Men of Fajr does not, by itself, transform the campaign into a new act of worship.\n\nNeither does the use of contemporary methods automatically make an initiative religiously objectionable.\n\nAllah says:\n\n**وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ**\n\n*\"And cooperate in righteousness and piety.\"*\n\n(Qur'an 5:2)\n\nThis verse establishes the importance of cooperating in good deeds.\n\nThe question, therefore, should not simply be whether a campaign has a name, a structure, an attendance record or an organised programme. The more important questions are:\n\n- Is the objective consistent with the teachings of Islam?\n- Are the methods employed permissible?\n- Is the programme encouraging an established act of worship?\n- Are its organisers avoiding the introduction of religious claims or rituals for which there is no evidence?\n\nThese are legitimate questions that deserve scholarly attention.\n\nFor instance, organisers should not claim that a particular number of consecutive days has a special religious reward unless there is evidence for that claim. Nor should a voluntary attendance challenge be presented as a newly prescribed religious ritual.\n\nBut where the objective is simply to encourage children and young people to establish Fajr prayer, we should be careful not to confuse a new organisational method with a new religious obligation.\n\n**We must not allow a disagreement over methods to obscure the importance of the objective.**\n\n## 3. WHEN DID WE BECOME MORE CONCERNED ABOUT THE CAMPAIGN THAN THE CONDITION OF OUR YOUTHS?\n\nLet us ask ourselves some uncomfortable questions.\n\nHow many Muslim children can confidently identify their favourite football clubs but struggle to identify the five daily prayers?\n\nHow many young people know the statistics of their favourite footballers but cannot maintain consistency in their Salah?\n\nHow many can remain awake until 3 a.m. for entertainment but struggle to wake up when the Mu'adhdhin announces:\n\n**الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ**\n\n*Prayer is better than sleep.*\n\nThis is not an argument against recreation, sports or legitimate entertainment. Islam does not require young people to abandon every worldly activity.\n\nIt is, however, a reminder that our priorities need serious attention.\n\nWe have spent years discussing the challenges confronting Muslim youth: declining religious commitment, excessive social media consumption, unhealthy friendships, moral confusion and weakening family structures.\n\nYet, when an initiative emerges that seeks to address one of the most fundamental aspects of their religious lives, we should be asking how to make it beneficial, sustainable and accessible.\n\nThe mosque must become a familiar place for our children.\n\nThe Fajr prayer must become part of their daily routine.\n\nAnd the company of righteous young Muslims must become something they actively seek.\n\nPerhaps the Men of Fajr movement is reminding us of something we should never have forgotten.\n\n## 4. THE MOSQUE MUST BECOME A HOME FOR THE NEXT GENERATION\n\nOne of the greatest investments a Muslim community can make is to raise children who love the mosque.\n\nNot children who are dragged there reluctantly.\n\nNot children who associate the mosque only with scolding, restrictions and reprimands.\n\nBut children who find friendship, guidance, encouragement and a sense of belonging in the houses of Allah.\n\nThe Prophet Muhammad ﷺ mentioned among the seven categories of people who will receive Allah's shade on the Day when there will be no shade but His:\n\n**وَشَابٌّ نَشَأَ فِي عِبَادَةِ رَبِّهِ**\n\n*\"A young person who grew up in the worship of his Lord.\"*\n\n(Sahih al-Bukhari, 660; Sahih Muslim, 1031)\n\nWhat a beautiful aspiration!\n\nImagine a young Muslim whose childhood memories are filled with walking to the mosque with his father, praying alongside his friends, learning Qur'an, listening to beneficial reminders and developing a genuine love for Salah.\n\nImagine a university student whose closest companions are those who remind him of Allah.\n\nImagine neighbourhoods where young people encourage one another to wake up for Fajr instead of spending the entire night engaged in activities that bring little benefit.\n\nThis is not an unrealistic dream. It is a responsibility that Muslim families and communities should take seriously.\n\nThe Men of Fajr initiative provides an opportunity to begin rebuilding this culture.\n\n## 5. TO THOSE WHO HAVE CONCERNS: CRITICISE WITH KNOWLEDGE, BUT DO NOT DISCOURAGE GOODNESS\n\nWe recognise that scholars and religious teachers may have different assessments of particular organisational methods.\n\nThere may be genuine concerns about how incentives are structured, whether children are adequately supervised, whether programmes are being used for partisan purposes or whether certain practices are being presented as religiously prescribed.\n\nThese concerns should not be dismissed.\n\nChildren's safety, adequate sleep, parental involvement, proper supervision and the integrity of religious teachings must all be protected.\n\nHowever, we must also distinguish between a legitimate criticism of a particular practice and a blanket rejection of an initiative whose central objective is to encourage an established obligation.\n\nThe Islamic tradition places great importance on both sincerity of intention and correctness of action.\n\nThe Prophet ﷺ said:\n\n**مَنْ دَلَّ عَلَى خَيْرٍ فَلَهُ مِثْلُ أَجْرِ فَاعِلِهِ**\n\n*\"Whoever guides someone to goodness will have a reward like the one who does it.\"*\n\n(Sahih Muslim, 1893)\n\nIf a teacher encourages a child to establish Fajr, if a father helps his son develop the habit of attending the mosque, or if a community organises a programme to remind young people of Salah, these are efforts that deserve serious consideration and constructive support.\n\nWe should not be so quick to discourage people who are trying to promote goodness.\n\nWhere something needs correction, let it be corrected with knowledge. Where something needs improvement, let us improve it. Where a genuine violation of the Shariah exists, let it be addressed.\n\nBut let us not make suspicion the first response to every organised effort at religious revival.\n\n## 6. OUR ISLAMIC ORGANISATIONS MUST MOVE FROM DISCUSSION TO ACTION\n\nThe Men of Fajr movement should challenge every Muslim organisation, mosque committee, Islamic school and university Muslim community to examine what it is doing to reconnect young people with Salah.\n\nWe have seminars, conferences, annual camps, competitions, lectures and social gatherings. These activities have their place.\n\nBut what deliberate structures have we established to help young Muslims maintain their five daily prayers?\n\nHow many organisations have a consistent programme for encouraging their members to attend Fajr?\n\nHow many university Muslim communities organise their activities around the development of a strong relationship with the mosque?\n\nHow many parents have made waking up for Fajr a family commitment?\n\nIt is time to move beyond occasional reminders.\n\nWe need sustainable structures.\n\nOur mosques can organise youth-friendly Fajr programmes. Islamic schools can introduce age-appropriate prayer challenges. University Muslim communities can establish Fajr companionship groups. Parents can encourage their children through positive reinforcement.\n\nWe should create environments where young Muslims are excited to pray, eager to learn and comfortable developing their religious identity.\n\nThe objective must not be to produce a temporary social media sensation.\n\nIt must be to cultivate a lifelong relationship with Allah.\n\n## 7. A CHALLENGE TO THE YOUTHS OF THE UMMAH\n\nDear young Muslim brother, this message is especially for you.\n\nYou have dreams. You want to succeed academically, professionally and financially. You want to build a good future and make a meaningful contribution to society.\n\nThese are worthy ambitions.\n\nBut never allow your worldly ambitions to make you neglect the purpose for which Allah created you.\n\nYou can be a brilliant student and a committed worshipper.\n\nYou can be a successful professional and a regular attendant at the mosque.\n\nYou can love football, enjoy technology, develop businesses and pursue your ambitions while remaining firmly attached to your Salah.\n\nDo not allow the culture of your generation to convince you that religious commitment is outdated.\n\nThere is nothing backward about waking up for Fajr.\n\nThere is nothing embarrassing about walking to the mosque with your friends.\n\nThere is nothing weak about being the young man who leaves his bed to answer the call of Allah.\n\nIn fact, there is something profoundly beautiful about a young person who understands that his relationship with his Creator is more important than the temporary attractions of this world.\n\nDo not wait for a campaign before you begin.\n\nDo not wait for your friends before you start.\n\nDo not wait until you become older before you take your Salah seriously.\n\nBegin now.\n\nAnd become the reason another young Muslim begins too.\n\n## THE FINAL WORD: LET THE MOSQUES HEAR THE FOOTSTEPS OF OUR YOUTH\n\nPerhaps the most beautiful image emerging from Algeria is not simply the sight of crowded mosques.\n\nIt is the sight of children learning, from a young age, that the mosque belongs to their lives.\n\nIt is the sight of young Muslims developing friendships around obedience to Allah.\n\nIt is the possibility of a generation growing up with Fajr as a natural and permanent part of its identity.\n\nThe Ummah needs this kind of awakening.\n\nWe need initiatives that reconnect our children with the Qur'an, our young people with the mosque, our families with Salah and our communities with the values of Islam.\n\nWe need people who are willing to start small, remain consistent and inspire others.\n\nIf six children can inspire a movement that attracts attention across borders, what could happen if every Muslim community deliberately invested in raising a generation of young people who love Fajr?\n\nLet our mosques become places where young people feel welcomed.\n\nLet our homes become places where Salah is established.\n\nLet our Islamic organisations become centres of meaningful youth development.\n\nAnd let our young people understand that the greatest achievement is not merely to conquer the world, but to remain obedient to the One who created it.\n\n**The call of Fajr is not new. The obligation is not new. What we need is a renewed commitment to answering it.**\n\nMay Allah make us and our children among those who establish Salah, love His houses and remain steadfast upon His obedience.\n\n**آمِين يَا رَبَّ الْعَالَمِينَ**\n\n**D-PATH TO JANNAH MEDIA HUB**",
      },
    ],
    category: "islam",
    tags: [
      "Worship and Daily Practice",
      "Faith and Spirituality",
      "Character and Ethics",
      "Men of Fajr",
      "Youth and community",
      "Editorial",
    ],
    authorId: "auth-1",
    authorName: "D-Path to Jannah Media Hub",
    publishedAt: "2026-11-30",
    updatedAt: "2026-11-30",
    artTheme: "quran",
    imageCaption: "Editorial illustration — D-Path to Jannah Media Hub.",
    verification: "V",
    status: "Published",
    views: 42,
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-men-of-fajr-awakening-algeria-2026",
    slug: "men-of-fajr-an-awakening-the-ummah-needs-from-six-children-in-algeria-to-a-movement-inspiring-the-muslim-world",
    title: "MEN OF FAJR: AN AWAKENING THE UMMAH NEEDS – FROM SIX CHILDREN IN ALGERIA TO A MOVEMENT INSPIRING THE MUSLIM WORLD",
    summary:
      "What reportedly began with just six children at a mosque in Aïn El Kebira, in Algeria's Sétif Province, has grown into Rijāl al-Fajr (Men of Fajr) — a movement encouraging Muslim children and young people to wake up early, attend the mosque and establish the Fajr prayer in congregation.",
    body: [
      "While the world sleeps, a generation is learning to rise for Allah.",
      "In an age when millions of young people can stay awake deep into the night for football matches, video games, social media and entertainment, a remarkable movement emerging from Algeria is asking a different question: What if our young people could be equally enthusiastic about waking up for Fajr?",
      "This is the inspiration behind Rijāl al-Fajr (رجال الفجر), translated as Men of Fajr or Men of Dawn, a growing initiative encouraging Muslim children and young people to wake up early, attend the mosque and establish the Fajr prayer in congregation.",
      "What reportedly began with just six children at a mosque in Aïn El Kebira, in Algeria's Sétif Province, has grown into a movement attracting attention across the Muslim world.",
      "The sight of children and young people gathering at mosques before sunrise, standing shoulder to shoulder in prayer and developing a bond with the houses of Allah has touched many hearts.",
      "FROM ALGERIA TO THE MUSLIM WORLD",
      "The initiative has attracted considerable attention on social media, inspiring similar activities in different countries.",
      "In Jordan, a similar campaign has emerged under the name Nashama al-Fajr. Morocco has embraced the idea through Fursan al-Fajr, while Egypt has witnessed similar activities under the name Regalet al-Fajr.",
      "Reports have also highlighted similar scenes in Sudan, Syria and other Muslim communities.",
      "The initiative has attracted commendation from prominent Islamic figures, including the Grand Mufti of Oman, Sheikh Ahmed bin Hamad Al-Khalili. The International Union of Muslim Scholars has also highlighted its educational and spiritual objectives.",
      "What makes the development particularly remarkable is that its appeal extends beyond the young participants. Parents, teachers, imams and elderly worshippers have also been inspired by the renewed enthusiasm surrounding Fajr prayer.",
      "MORE THAN WAKING UP EARLY: BUILDING A GENERATION",
      "The significance of this initiative goes far beyond filling mosque rows. It is about building a generation whose daily lives are organised around their relationship with Allah. It is about teaching children that the mosque is not merely a place they visit occasionally with their parents, but a home they should grow to love. It is about developing discipline, commitment, responsibility and brotherhood from an early age.",
      "Most importantly, it is about making Salah a central part of a Muslim's identity rather than an occasional religious obligation.",
      "The Messenger of Allah ﷺ said: \"Whoever prays the dawn prayer is under the protection of Allah.\" (Sahih Muslim, 657)",
      "In another narration, the Prophet ﷺ said: \"The two rak'ahs before Fajr are better than the world and everything in it.\" (Sahih Muslim, 725)",
      "If these are the virtues of the Fajr prayer and its accompanying Sunnah, what greater investment can parents and Muslim communities make than raising children who appreciate its importance?",
      "IS THIS BID'AH? ADDRESSING THE CRITICISM",
      "Interestingly, the growing popularity of the initiative has not been without controversy. Some have questioned its organised format, with certain religious voices describing such campaigns as religious innovations (bid'ah).",
      "This calls for an important distinction. There is a difference between introducing a new act of worship into Islam and introducing a new method of encouraging Muslims to perform an act of worship that is already established in the Qur'an and Sunnah.",
      "Fajr prayer is not an innovation. Congregational prayer is not an innovation. Encouraging children to attend the mosque, reminding young people of the virtues of Salah, organising educational activities and using contemporary communication methods to promote religious commitment are not, in themselves, new acts of worship.",
      "Allah says: وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ — \"And cooperate in righteousness and piety.\" (Qur'an 5:2)",
      "The principle of cooperating in righteousness provides an important foundation for understanding the purpose of such initiatives.",
      "A campaign that encourages young people to observe an established obligation should not automatically be condemned simply because its organisers have adopted a contemporary name, an organised programme or a motivational approach.",
      "Of course, the means employed must remain within the boundaries of the Shariah. Organisers must not attribute special religious rewards to an invented number of days, prescribe a new form of worship or present voluntary campaign arrangements as obligations established by revelation.",
      "There may be legitimate discussions about the best methods of organising such programmes. But disagreement over a method should not become a reason to discourage the very objective of establishing Salah.",
      "We should be careful not to confuse a new method of promoting the Sunnah with the introduction of a new Sunnah.",
      "A QUESTION FOR THE MUSLIM YOUTH",
      "Dear young Muslim, how many times have you stayed awake until midnight watching football, following social media trends, playing games or chatting with friends?",
      "How many times have you struggled to wake up for a lecture, an examination, work or an important appointment, yet found it difficult to rise when the call of Allah comes?",
      "What would happen if we gave our relationship with Allah the same seriousness we give our worldly ambitions?",
      "Imagine university campuses where Fajr congregations are filled with young Muslims. Imagine neighbourhoods where children eagerly remind their parents that it is time for Salah. Imagine young people whose friendships are built around the mosque, the Qur'an, knowledge and mutual encouragement towards righteousness. Imagine a generation that is physically present in the modern world but spiritually connected to its Creator.",
      "This is the kind of awakening our Ummah needs.",
      "A CALL TO PARENTS, MOSQUES AND ISLAMIC ORGANISATIONS",
      "The responsibility does not rest on the children alone. Parents must lead by example. Fathers should make the mosque a familiar destination for their children. Mothers should encourage and support the development of good prayer habits. Imams and Islamic organisations should create welcoming environments where young people feel valued, guided and loved.",
      "Islamic organisations, schools, university Muslim communities and youth groups can also develop similar programmes in their respective communities. The approach should be encouraging rather than intimidating. Children should be nurtured with wisdom, affection and patience. Their safety, health, education and individual circumstances must be taken into consideration.",
      "The objective is not to produce children who wake up for a few days to receive applause or prizes. It is to cultivate Muslims who will continue to answer the call of Fajr long after the excitement of the campaign has disappeared.",
      "THE UMMAH MUST RISE!",
      "Perhaps the most powerful aspect of Rijāl al-Fajr is the reminder that meaningful change does not always begin with thousands of people. Sometimes, it begins with six children, one concerned teacher and a simple determination to make a difference.",
      "The Muslim world needs more people willing to initiate such positive changes. We need teachers who inspire beyond the classroom, parents who lead beyond instructions, imams who connect with the youth, and young Muslims who understand that their greatest success is not measured by worldly achievements alone.",
      "The future of the Ummah is not only in the hands of those who will lead its institutions tomorrow. It is also being shaped by the children who are learning to stand before Allah today.",
      "Let our young people be known not only for their talents, academic achievements and professional ambitions, but also for their presence in the mosques when the rest of the world is asleep.",
      "May Allah make our children among the people of Fajr, make our homes places of Salah, and make our mosques vibrant centres of faith, knowledge and brotherhood.",
      "The call of Fajr is sounding. The question is: who will answer?",
    ],
    contentBlocks: [
      {
        id: "blk-fajr-1",
        type: "paragraph",
        text: "*While the world sleeps, a generation is learning to rise for Allah.*\n\nIn an age when millions of young people can stay awake deep into the night for football matches, video games, social media and entertainment, a remarkable movement emerging from Algeria is asking a different question:\n\n**What if our young people could be equally enthusiastic about waking up for Fajr?**\n\nThis is the inspiration behind *Rijāl al-Fajr* (رجال الفجر), translated as **Men of Fajr** or Men of Dawn, a growing initiative encouraging Muslim children and young people to wake up early, attend the mosque and establish the Fajr prayer in congregation.\n\nWhat reportedly began with just six children at a mosque in Aïn El Kebira, in Algeria's Sétif Province, has grown into a movement attracting attention across the Muslim world.\n\nThe sight of children and young people gathering at mosques before sunrise, standing shoulder to shoulder in prayer and developing a bond with the houses of Allah has touched many hearts.\n\n### FROM ALGERIA TO THE MUSLIM WORLD\n\nThe initiative has attracted considerable attention on social media, inspiring similar activities in different countries.\n\nIn Jordan, a similar campaign has emerged under the name *Nashama al-Fajr*. Morocco has embraced the idea through *Fursan al-Fajr*, while Egypt has witnessed similar activities under the name *Regalet al-Fajr*.\n\nReports have also highlighted similar scenes in Sudan, Syria and other Muslim communities.\n\nThe initiative has attracted commendation from prominent Islamic figures, including the Grand Mufti of Oman, Sheikh Ahmed bin Hamad Al-Khalili. The International Union of Muslim Scholars has also highlighted its educational and spiritual objectives.\n\nWhat makes the development particularly remarkable is that its appeal extends beyond the young participants. Parents, teachers, imams and elderly worshippers have also been inspired by the renewed enthusiasm surrounding Fajr prayer.\n\n### MORE THAN WAKING UP EARLY: BUILDING A GENERATION\n\nThe significance of this initiative goes far beyond filling mosque rows.\n\nIt is about building a generation whose daily lives are organised around their relationship with Allah.\n\nIt is about teaching children that the mosque is not merely a place they visit occasionally with their parents, but a home they should grow to love.\n\nIt is about developing discipline, commitment, responsibility and brotherhood from an early age.\n\nMost importantly, it is about making Salah a central part of a Muslim's identity rather than an occasional religious obligation.\n\nThe Messenger of Allah ﷺ said:\n\n**\"Whoever prays the dawn prayer is under the protection of Allah.\"**\n\n*(Sahih Muslim, 657)*\n\nIn another narration, the Prophet ﷺ said:\n\n**\"The two rak'ahs before Fajr are better than the world and everything in it.\"**\n\n*(Sahih Muslim, 725)*\n\nIf these are the virtues of the Fajr prayer and its accompanying Sunnah, what greater investment can parents and Muslim communities make than raising children who appreciate its importance?",
      },
      {
        id: "blk-fajr-img-2",
        type: "image",
        imageUrl: "/uploads/men-of-fajr-dawn-mosque-walk.jpg",
        imageCaption:
          "Fathers and young children walking together into the mosque at dawn to establish the Fajr prayer — cultivating a generation attached to the houses of Allah.",
      },
      {
        id: "blk-fajr-2",
        type: "paragraph",
        text: "### IS THIS BID'AH? ADDRESSING THE CRITICISM\n\nInterestingly, the growing popularity of the initiative has not been without controversy. Some have questioned its organised format, with certain religious voices describing such campaigns as religious innovations (*bid'ah*).\n\nThis calls for an important distinction.\n\nThere is a difference between introducing a new act of worship into Islam and introducing a new method of encouraging Muslims to perform an act of worship that is already established in the Qur'an and Sunnah.\n\nFajr prayer is not an innovation. Congregational prayer is not an innovation. Encouraging children to attend the mosque, reminding young people of the virtues of Salah, organising educational activities and using contemporary communication methods to promote religious commitment are not, in themselves, new acts of worship.\n\nAllah says:\n\n**وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ**\n\n*\"And cooperate in righteousness and piety.\"*\n\n**(Qur'an 5:2)**\n\nThe principle of cooperating in righteousness provides an important foundation for understanding the purpose of such initiatives.\n\nA campaign that encourages young people to observe an established obligation should not automatically be condemned simply because its organisers have adopted a contemporary name, an organised programme or a motivational approach.\n\nOf course, the means employed must remain within the boundaries of the Shariah. Organisers must not attribute special religious rewards to an invented number of days, prescribe a new form of worship or present voluntary campaign arrangements as obligations established by revelation.\n\nThere may be legitimate discussions about the best methods of organising such programmes. But disagreement over a method should not become a reason to discourage the very objective of establishing Salah.\n\n**We should be careful not to confuse a new method of promoting the Sunnah with the introduction of a new Sunnah.**\n\n### A QUESTION FOR THE MUSLIM YOUTH\n\nDear young Muslim, how many times have you stayed awake until midnight watching football, following social media trends, playing games or chatting with friends?\n\nHow many times have you struggled to wake up for a lecture, an examination, work or an important appointment, yet found it difficult to rise when the call of Allah comes?\n\nWhat would happen if we gave our relationship with Allah the same seriousness we give our worldly ambitions?\n\nImagine university campuses where Fajr congregations are filled with young Muslims.\n\nImagine neighbourhoods where children eagerly remind their parents that it is time for Salah.\n\nImagine young people whose friendships are built around the mosque, the Qur'an, knowledge and mutual encouragement towards righteousness.\n\nImagine a generation that is physically present in the modern world but spiritually connected to its Creator.\n\nThis is the kind of awakening our Ummah needs.\n\n### A CALL TO PARENTS, MOSQUES AND ISLAMIC ORGANISATIONS\n\nThe responsibility does not rest on the children alone.\n\nParents must lead by example. Fathers should make the mosque a familiar destination for their children. Mothers should encourage and support the development of good prayer habits. Imams and Islamic organisations should create welcoming environments where young people feel valued, guided and loved.\n\nIslamic organisations, schools, university Muslim communities and youth groups can also develop similar programmes in their respective communities.\n\nThe approach should be encouraging rather than intimidating. Children should be nurtured with wisdom, affection and patience. Their safety, health, education and individual circumstances must be taken into consideration.\n\nThe objective is not to produce children who wake up for a few days to receive applause or prizes. It is to cultivate Muslims who will continue to answer the call of Fajr long after the excitement of the campaign has disappeared.\n\n### THE UMMAH MUST RISE!\n\nPerhaps the most powerful aspect of *Rijāl al-Fajr* is the reminder that meaningful change does not always begin with thousands of people.\n\nSometimes, it begins with six children, one concerned teacher and a simple determination to make a difference.\n\nThe Muslim world needs more people willing to initiate such positive changes.\n\nWe need teachers who inspire beyond the classroom, parents who lead beyond instructions, imams who connect with the youth, and young Muslims who understand that their greatest success is not measured by worldly achievements alone.\n\nThe future of the Ummah is not only in the hands of those who will lead its institutions tomorrow. It is also being shaped by the children who are learning to stand before Allah today.\n\n**Let our young people be known not only for their talents, academic achievements and professional ambitions, but also for their presence in the mosques when the rest of the world is asleep.**\n\nMay Allah make our children among the people of Fajr, make our homes places of Salah, and make our mosques vibrant centres of faith, knowledge and brotherhood.\n\n**The call of Fajr is sounding. The question is: who will answer?**\n\n*D-PATH TO JANNAH MEDIA HUB*",
      },
    ],
    category: "islam",
    tags: [
      "Worship and Daily Practice",
      "Faith and Spirituality",
      "Men of Fajr",
      "Algeria",
      "Youth and community",
      "International",
    ],
    authorId: "auth-1",
    authorName: "D-Path to Jannah Media Hub",
    publishedAt: "2026-11-30",
    updatedAt: "2026-11-30",
    artTheme: "quran",
    featuredImage: "/uploads/men-of-fajr-mosque-congregation.jpg",
    imageCaption:
      "Young Muslim boys standing shoulder to shoulder in congregation at the mosque as part of the growing Men of Fajr (Rijāl al-Fajr) movement.",
    verification: "V",
    status: "Published",
    featured: true,
    views: 74,
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-kingsley-coman-embraces-islam-2026",
    slug: "from-the-football-pitch-to-the-path-of-faith-al-nassr-star-kingsley-coman-reportedly-embraces-islam",
    title: "FROM THE FOOTBALL PITCH TO THE PATH OF FAITH: AL-NASSR STAR KINGSLEY COMAN REPORTEDLY EMBRACES ISLAM",
    summary:
      "Reports from Saudi Arabia indicate that French international footballer and Al-Nassr winger Kingsley Coman, teammate of Cristiano Ronaldo and Sadio Mané, has embraced Islam at King Khalid Grand Mosque in Riyadh.",
    body: [
      "A remarkable story is making waves across the football world, as reports from Saudi Arabia indicate that French international footballer and Al-Nassr winger Kingsley Coman, teammate of Cristiano Ronaldo, has embraced Islam.",
      "According to reports published by Saudi newspaper Al-Riyadiyah and subsequently carried by Saudi Gazette, the 30-year-old footballer embraced Islam at King Khalid Grand Mosque in Riyadh on Sunday, 29 November 2026, where he reportedly pronounced the Shahadah. Several news outlets across the world, including Turkey Today, CNN Indonesia, Goals.com, Foot-Africa.com have since carried the news.",
      "Photographs and videos circulating online appear to show Coman dressed in traditional Saudi attire at a mosque, seated alongside a religious scholar.",
      "THE POWER OF BROTHERHOOD - The Sadio Mané Connection",
      "Interestingly, reports have highlighted the role of Coman's Al-Nassr teammates, particularly Senegalese international Sadio Mané and French defender Mohamed Simakan, in introducing him to Islam.",
      "According to the Saudi media reports, the players' friendship and interactions over the past season provided opportunities for conversations about Islam. Coman was also reportedly seen participating in congregational prayers with teammates at the club's training facility.",
      "While the details of his personal journey are yet to be explained by Coman himself, the story has once again drawn attention to the importance of good companionship, positive influence and the example Muslims can set through their everyday interactions.",
      "BEYOND FOOTBALL: A NEW CHAPTER?",
      "Coman is no ordinary footballer. He has featured for some of Europe's biggest clubs, including Paris Saint-Germain, Juventus and Bayern Munich. He famously scored the winning goal for Bayern Munich in the 2020 UEFA Champions League final against Paris Saint-Germain.",
      "He joined Saudi Arabian side Al-Nassr in 2025, where he shares the dressing room with global football icon Cristiano Ronaldo.",
      "His reported embrace of Islam has generated considerable interest among football enthusiasts and Muslim communities across the world.",
      "A REMINDER FOR THE MUSLIM YOUTH",
      "There is a beautiful lesson here for young Muslims.",
      "Sometimes, the most powerful invitation to Islam is not delivered through a microphone, a lecture or a social media debate. It is demonstrated through character, friendship, sincerity, kindness and the way we live our lives.",
      "The example of Sadio Mané, as described in these reports, reminds us that our relationships and everyday interactions can create opportunities for others to learn about Islam.",
      "The Prophet Muhammad ﷺ said: \"Convey from me, even if it is just one verse.\" (Sahih al-Bukhari, 3461)",
      "May Allah grant Coman steadfastness, increase him in understanding and make his journey a source of goodness.",
      "Guidance belongs to Allah, and every soul has its own journey towards Him.",
    ],
    contentBlocks: [
      {
        id: "blk-coman-1",
        type: "paragraph",
        text: "A remarkable story is making waves across the football world, as reports from Saudi Arabia indicate that French international footballer and Al-Nassr winger **Kingsley Coman**, teammate of Cristiano Ronaldo, has embraced Islam.\n\nAccording to reports published by Saudi newspaper *Al-Riyadiyah* and subsequently carried by *Saudi Gazette*, the 30-year-old footballer embraced Islam at King Khalid Grand Mosque in Riyadh on Sunday, 29 November 2026, where he reportedly pronounced the Shahadah. Several news outlets across the world, including Turkey Today, CNN Indonesia, Goals.com, Foot-Africa.com have since carried the news.\n\nPhotographs and videos circulating online appear to show Coman dressed in traditional Saudi attire at a mosque, seated alongside a religious scholar.\n\n## THE POWER OF BROTHERHOOD — The Sadio Mané Connection\n\nInterestingly, reports have highlighted the role of Coman's Al-Nassr teammates, particularly Senegalese international Sadio Mané and French defender Mohamed Simakan, in introducing him to Islam.\n\nAccording to the Saudi media reports, the players' friendship and interactions over the past season provided opportunities for conversations about Islam. Coman was also reportedly seen participating in congregational prayers with teammates at the club's training facility.\n\nWhile the details of his personal journey are yet to be explained by Coman himself, the story has once again drawn attention to the importance of good companionship, positive influence and the example Muslims can set through their everyday interactions.",
      },
      {
        id: "blk-coman-gallery-2img",
        type: "gallery",
        imageUrl: "/uploads/kingsley-coman-mosque-riyadh.jpg",
        imageCaption:
          "Kingsley Coman dressed in traditional Saudi attire seated alongside a religious scholar at King Khalid Grand Mosque in Riyadh.",
        secondImageUrl: "/uploads/kingsley-coman-al-nassr.jpg",
        secondImageCaption:
          "French international winger Kingsley Coman in action for Saudi Arabian club Al-Nassr.",
      },
      {
        id: "blk-coman-2",
        type: "paragraph",
        text: "## BEYOND FOOTBALL: A NEW CHAPTER?\n\nComan is no ordinary footballer. He has featured for some of Europe's biggest clubs, including Paris Saint-Germain, Juventus and Bayern Munich. He famously scored the winning goal for Bayern Munich in the 2020 UEFA Champions League final against Paris Saint-Germain.\n\nHe joined Saudi Arabian side Al-Nassr in 2025, where he shares the dressing room with global football icon Cristiano Ronaldo.\n\nHis reported embrace of Islam has generated considerable interest among football enthusiasts and Muslim communities across the world.\n\n## A REMINDER FOR THE MUSLIM YOUTH\n\nThere is a beautiful lesson here for young Muslims.\n\nSometimes, the most powerful invitation to Islam is not delivered through a microphone, a lecture or a social media debate. It is demonstrated through character, friendship, sincerity, kindness and the way we live our lives.\n\nThe example of Sadio Mané, as described in these reports, reminds us that our relationships and everyday interactions can create opportunities for others to learn about Islam.\n\nThe Prophet Muhammad ﷺ said:\n\n**\"Convey from me, even if it is just one verse.\"**\n*(Sahih al-Bukhari, 3461)*\n\nMay Allah grant Coman steadfastness, increase him in understanding and make his journey a source of goodness.\n\n**Guidance belongs to Allah, and every soul has its own journey towards Him.**",
      },
    ],
    category: "news",
    tags: [
      "International",
      "Youth and community",
      "Kingsley Coman",
      "Sadio Mané",
      "Al-Nassr",
      "Saudi Arabia",
    ],
    authorId: "auth-1",
    authorName: "D-Path to Jannah Media Hub",
    publishedAt: "2026-11-30",
    updatedAt: "2026-11-30",
    artTheme: "quran",
    featuredImage: "/uploads/kingsley-coman-embraces-islam.jpg",
    imageCaption:
      "French international and Al-Nassr star Kingsley Coman pictured at King Khalid Grand Mosque in Riyadh after reportedly embracing Islam.",
    verification: "V",
    sourceName: "Al-Riyadiyah / Saudi Gazette",
    status: "Published",
    featured: true,
    breaking: true,
    views: 96,
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-hon-iyepe-rebuke-political-opportunism-lukman-raimi-2026",
    slug: "when-political-opportunism-defies-islamic-decorum-and-human-decency-a-timely-rebuke-to-sycophants-and-insensitive-minds-from-hon-iyepe",
    title: "WHEN POLITICAL OPPORTUNISM DEFIES ISLAMIC DECORUM AND HUMAN DECENCY: A TIMELY REBUKE TO SYCOPHANTS AND INSENSITIVE MINDS FROM HON. IYEPE",
    summary:
      "At a time when the nation and the Lagos State Muslim community are mourning the death of Senator Dr Idiat Oluranti Adebule, Dr Abdul Hakeem Abdul Lateef (Hon. Iyepe) issues a dignified and philosophically profound rebuke to political opportunists advocating his adoption as her successor.",
    body: [
      "At a time when the nation, particularly the Lagos political establishment and the Lagos State Muslim community, is mourning the death of our precious gem, Senator Dr Idiat Oluranti Adebule, some insensitive individuals are already testing their dirty political microphones, seemingly driven by diabolical calculations, under the guise of advocating the adoption of Dr Abdul Hakeem Abdul Lateef as her successor.",
      "What an unfortunate display of political hypocrisy, lack of respect for the deceased and moral insensitivity!",
      "The suspicion and unsolicited endorsement from the Fifth columnists is merely a smokescreen for their selfish and undisclosed political ambitions.",
      "Dr Abdul Hakeem Abdul Lateef is far too grounded in Islamic values, intellectually sophisticated, politically informed, culturally refined and spiritually conscious to be distracted by political tokens and pretentious political ambitions.",
      "Must every tragedy become an opportunity for political permutations? Where is our humanity, empathy and moral consciousness?",
      "Interestingly, Dr Abdul Hakeem Abdul Lateef wasted no time in responding. He promptly issued a dignified, unequivocal and philosophically profound rebuke, leaving no room for political misinterpretation. His response offers enduring lessons in humility, contentment, moral integrity, spiritual consciousness and the transient nature of political power.",
      "In his response, he expressed profound disappointment and reminded those advocating his adoption that his present assignment as a global preacher of Islam, whose impact transcends geographical boundaries, political affiliations, ethnic identities and religious differences, is far more fulfilling to him than any political position they could wish for him.",
      "The philosophical implication of his response is that not every elevation is a promotion, and not every political appointment represents progress. There is a fundamental difference between occupying a position of power and fulfilling a divine purpose.",
      "Honourable Iyepe considered the unsolicited recommendation highly disrespectful to the memory of Senator Idiat Oluranti Adebule, particularly at a time when people should be mourning her departure and reflecting on the inevitability of death.",
      "He admonished that, rather than encouraging him to occupy her vacant political seat, people should remind him to prepare for his own grave as she enters hers.",
      "What a powerful spiritual reminder! What a profound lesson in moral consciousness! What an enduring lesson in contentment!",
      "Political offices are temporary. Titles are transient. Power is borrowed. Death is certain, and accountability before Allah is inevitable.",
      "Dr Abdul Hakeem Abdul Lateef has clearly demonstrated that he regards his present assignment as a global preacher of Islam as a sacred responsibility, not something to be abandoned in pursuit of political office.",
      "His response is a timely reminder to people to demonstrate empathy, preserve human dignity and recognise the boundaries between political ambition, decorum and moral consciousness.",
      "May Allah forgive Senator Dr Idiat Oluranti Adebule, illuminate her grave, overlook her shortcomings and grant her Al-Jannatul Firdaus. May Allah also protect Dr Abdul Hakeem Abdul Lateef from evil eyes and sycophants. Ameen.",
    ],
    contentBlocks: [
      {
        id: "blk-iyepe-1",
        type: "paragraph",
        text: "At a time when the nation, particularly the Lagos political establishment and the Lagos State Muslim community, is mourning the death of our precious gem, Senator Dr Idiat Oluranti Adebule, some insensitive individuals are already testing their dirty political microphones, seemingly driven by diabolical calculations, under the guise of advocating the adoption of Dr Abdul Hakeem Abdul Lateef as her successor.\n\nWhat an unfortunate display of political hypocrisy, lack of respect for the deceased and moral insensitivity!\n\nThe suspicion and unsolicited endorsement from the Fifth columnists is merely a smokescreen for their selfish and undisclosed political ambitions.\n\nDr Abdul Hakeem Abdul Lateef is far too grounded in Islamic values, intellectually sophisticated, politically informed, culturally refined and spiritually conscious to be distracted by political tokens and pretentious political ambitions.\n\nMust every tragedy become an opportunity for political permutations? Where is our humanity, empathy and moral consciousness?\n\nInterestingly, Dr Abdul Hakeem Abdul Lateef wasted no time in responding. He promptly issued a dignified, unequivocal and philosophically profound rebuke, leaving no room for political misinterpretation. His response offers enduring lessons in humility, contentment, moral integrity, spiritual consciousness and the transient nature of political power.\n\nIn his response, he expressed profound disappointment and reminded those advocating his adoption that his present assignment as a global preacher of Islam, whose impact transcends geographical boundaries, political affiliations, ethnic identities and religious differences, is far more fulfilling to him than any political position they could wish for him.\n\nThe philosophical implication of his response is that not every elevation is a promotion, and not every political appointment represents progress. There is a fundamental difference between occupying a position of power and fulfilling a divine purpose.\n\nHonourable Iyepe considered the unsolicited recommendation highly disrespectful to the memory of Senator Idiat Oluranti Adebule, particularly at a time when people should be mourning her departure and reflecting on the inevitability of death.\n\nHe admonished that, rather than encouraging him to occupy her vacant political seat, people should remind him to prepare for his own grave as she enters hers.\n\nWhat a powerful spiritual reminder! What a profound lesson in moral consciousness! What an enduring lesson in contentment!\n\nPolitical offices are temporary. Titles are transient. Power is borrowed. Death is certain, and accountability before Allah is inevitable.\n\nDr Abdul Hakeem Abdul Lateef has clearly demonstrated that he regards his present assignment as a global preacher of Islam as a sacred responsibility, not something to be abandoned in pursuit of political office.\n\nHis response is a timely reminder to people to demonstrate empathy, preserve human dignity and recognise the boundaries between political ambition, decorum and moral consciousness.\n\nMay Allah forgive Senator Dr Idiat Oluranti Adebule, illuminate her grave, overlook her shortcomings and grant her Al-Jannatul Firdaus. May Allah also protect Dr Abdul Hakeem Abdul Lateef from evil eyes and sycophants. Ameen.\n\nDr AbdulHakeem AbdulLateef\nDr Lukman Raimi\n\n#PoliticalHypocrisy #HumanDecency #MoralConsciousness #IslamicLeadership #PoliticalOpportunism #SpiritualMaturity #LessonsFromDeath #SpiritualReflection #AbdulHakeemAbdulLateef #IdiatAdebule",
      },
    ],
    category: "news",
    tags: [
      "Nigeria",
      "IslamicLeadership",
      "MoralConsciousness",
      "AbdulHakeemAbdulLateef",
      "IdiatAdebule",
      "Youth and community",
    ],
    authorId: "auth-lukman-raimi",
    authorName: "Lukman Raimi, PhD, LL.M, MNIM",
    publishedAt: "2026-11-30",
    updatedAt: "2026-11-30",
    artTheme: "community",
    imageCaption: "Editorial illustration — D2J Media Hub.",
    verification: "V",
    status: "Published",
    views: 58,
    seoTitle:
      "When Political Opportunism Defies Islamic Decorum and Human Decency: A Timely Rebuke from Hon. Iyepe",
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-1795967751140",
    slug: "15-unwritten-rules-of-workplace-success-what-your-university-degree-may-not-have-taught-you",
    title: "15 UNWRITTEN RULES OF WORKPLACE SUCCESS: WHAT YOUR UNIVERSITY DEGREE MAY NOT HAVE TAUGHT YOU!",
    summary:
      "As promised in my previous article on “7 Types of Bosses You Will Encounter at Work and How to Manage Them Wisely,” I wish to share practical insights on the unwritten rules of workplace success.",
    body: [
      "Beyond official policies, every organisation has unwritten rules embedded in its culture, politics and power dynamics. Below are 15 essential rules for Gen Z, young professionals and aspiring leaders.",
      "1. COMPETENCE GETS YOU EMPLOYED; CHARACTER KEEPS YOU EMPLOYABLE!",
      "✅ How to observe it: Be competent, hardworking, trustworthy, dependable and professional.",
      "2. UNDERSTAND THE WORKPLACE BEFORE ATTEMPTING TO CHANGE IT!",
      "✅ How to observe it: Observe, listen, reflect and understand organisational culture before proposing reforms. Dont be a Bebeto!",
      "3. RESPECT HIERARCHY WITHOUT SURRENDERING YOUR INTELLIGENCE!",
      "✅ How to observe it: Respect authority, disagree constructively and follow appropriate channels.",
      "4. YOUR COLLEAGUES ARE NOT AUTOMATICALLY YOUR FRIENDS!",
      "✅ How to observe it: Be friendly with colleagues but discreet about personal information, family issues and career ambitions.",
      "5. NOT EVERY BATTLE IS WORTH FIGHTING!",
      "✅ How to observe it: As a focused person, learn to Ignore minor disagreements and needless provocations, but defend your rights and ethical principles.",
      "6. DOCUMENT IMPORTANT WORKPLACE TRANSACTIONS!",
      "✅ How to observe it: For accountability and transparent process, learn to keep records of assignments, instructions, agreements, deadlines, approvals and achievements.",
      "7. HARD WORK WITHOUT VISIBILITY CAN LEAD TO STAGNATION!",
      "✅ How to observe it: Communicate your achievements and maintain an updated professional portfolio.",
      "8. AVOID WORKPLACE GOSSIP AND TOXIC FACTIONS!",
      "✅ How to observe it: Speak responsibly, avoid rumours and remain objective in disputes.",
      "9. MANAGE YOUR EMOTIONS BEFORE THEY MANAGE YOUR CAREER!",
      "✅ How to observe it: Exercise restraint and never respond to provocations in anger.",
      "10. BUILD PROFESSIONAL NETWORKS BEFORE YOU NEED THEM!",
      "✅ How to observe it: Look for mentors, attend professional events and build mutually beneficial relationships. This allows you ride on the shoulders of giants.",
      "11. LEARN TO SAY NO WITHOUT BEING RUDE OR DISRESPECTFUL!",
      "✅ How to observe it: Establish boundaries, communicate your workload clearly and negotiate unreasonable demands with your supervisors respectfully.",
      "12. NEVER MAKE YOURSELF PROFESSIONALLY OBSOLETE!",
      "✅ How to observe it: Continuously upgrade your KCEE — Knowledge, Competencies, Experience and Exposure. Unlearn, Learn and Relearn.",
      "13. UNDERSTAND WORKPLACE POLITICS WITHOUT BECOMING POLITICALLY TOXIC!",
      "✅ How to observe it: Understand power dynamics without engaging in manipulation, victimisation or sycophancy.",
      "14. BE LOYAL TO YOUR ORGANISATION, BUT TAKE OWNERSHIP OF YOUR CAREER!",
      "✅ How to observe it: Serve your organisation diligently, build financial resilience and remain open to better opportunities.",
      "15. KNOW WHEN TO STAY, SPEAK UP OR WALK AWAY!",
      "✅ How to observe it: Challenge injustice through appropriate channels, explore alternatives and exit professionally when necessary.",
      "MY FINAL REFLECTION",
      "Dear readers, especially Gen Z, workplace success requires intellectual, emotional, social, ethical and organisational intelligence.",
      "Respect authority without worshipping power. Be loyal without becoming blindly obedient. Be ambitious without becoming desperate. Pursue excellence without sacrificing your dignity.",
      "Allah reminds us:",
      "“Indeed, the best one you can hire is the strong and the trustworthy.” — Qur'an 28:26.",
      "Competence and trustworthiness remain the foundations of sustainable professional @success.",
      "Your employment is part of your life, not the entirety of your existence. Protect your dignity, upgrade your competencies and take responsibility for your professional destiny.",
      "Watch out next for:",
      "10 CAREER MISTAKES THAT CAN KEEP COMPETENT EMPLOYEES PROFESSIONALLY STAGNANT!",
    ],
    contentBlocks: [
      {
        id: "blk-1795967603965-8qnn",
        type: "paragraph",
        text: "Beyond official policies, every organisation has unwritten rules embedded in its culture, politics and power dynamics. Below are 15 essential rules for Gen Z, young professionals and aspiring leaders.\n\n1. COMPETENCE GETS YOU EMPLOYED; CHARACTER KEEPS YOU EMPLOYABLE!\n✅ How to observe it: Be competent, hardworking, trustworthy, dependable and professional.\n\n2. UNDERSTAND THE WORKPLACE BEFORE ATTEMPTING TO CHANGE IT!\n✅ How to observe it: Observe, listen, reflect and understand organisational culture before proposing reforms. Dont be a Bebeto!\n\n3. RESPECT HIERARCHY WITHOUT SURRENDERING YOUR INTELLIGENCE!\n✅ How to observe it: Respect authority, disagree constructively and follow appropriate channels.\n\n4. YOUR COLLEAGUES ARE NOT AUTOMATICALLY YOUR FRIENDS!\n✅ How to observe it: Be friendly with colleagues but discreet about personal information, family issues and career ambitions.\n\n5. NOT EVERY BATTLE IS WORTH FIGHTING!\n✅ How to observe it: As a focused person, learn to Ignore minor disagreements and needless provocations, but defend your rights and ethical principles.\n\n6. DOCUMENT IMPORTANT WORKPLACE TRANSACTIONS!\n✅ How to observe it: For accountability and transparent process, learn to keep records of assignments, instructions, agreements, deadlines, approvals and achievements.\n\n7. HARD WORK WITHOUT VISIBILITY CAN LEAD TO STAGNATION!\n✅ How to observe it: Communicate your achievements and maintain an updated professional portfolio.\n\n8. AVOID WORKPLACE GOSSIP AND TOXIC FACTIONS!\n✅ How to observe it: Speak responsibly, avoid rumours and remain objective in disputes.\n\n9. MANAGE YOUR EMOTIONS BEFORE THEY MANAGE YOUR CAREER!\n✅ How to observe it: Exercise restraint and never respond to provocations in anger.\n\n10. BUILD PROFESSIONAL NETWORKS BEFORE YOU NEED THEM!\n✅ How to observe it: Look for mentors, attend professional events and build mutually beneficial relationships. This allows you ride on the shoulders of giants.\n\n11. LEARN TO SAY NO WITHOUT BEING RUDE OR DISRESPECTFUL!\n✅ How to observe it: Establish boundaries, communicate your workload clearly and negotiate unreasonable demands with your supervisors respectfully.\n\n12. NEVER MAKE YOURSELF PROFESSIONALLY OBSOLETE!\n✅ How to observe it: Continuously upgrade your KCEE — Knowledge, Competencies, Experience and Exposure. Unlearn, Learn and Relearn.\n\n13. UNDERSTAND WORKPLACE POLITICS WITHOUT BECOMING POLITICALLY TOXIC!\n✅ How to observe it: Understand power dynamics without engaging in manipulation, victimisation or sycophancy.\n\n14. BE LOYAL TO YOUR ORGANISATION, BUT TAKE OWNERSHIP OF YOUR CAREER!\n✅ How to observe it: Serve your organisation diligently, build financial resilience and remain open to better opportunities.\n\n15. KNOW WHEN TO STAY, SPEAK UP OR WALK AWAY!\n✅ How to observe it: Challenge injustice through appropriate channels, explore alternatives and exit professionally when necessary.\n\nMY FINAL REFLECTION\n\nDear readers, especially Gen Z, workplace success requires intellectual, emotional, social, ethical and organisational intelligence.\n\nRespect authority without worshipping power. Be loyal without becoming blindly obedient. Be ambitious without becoming desperate. Pursue excellence without sacrificing your dignity.\n\nAllah reminds us:\n\n“Indeed, the best one you can hire is the strong and the trustworthy.” — Qur'an 28:26.\n\nCompetence and trustworthiness remain the foundations of sustainable professional @success.\n\nYour employment is part of your life, not the entirety of your existence. Protect your dignity, upgrade your competencies and take responsibility for your professional destiny.\n\nWatch out next for:\n10 CAREER MISTAKES THAT CAN KEEP COMPETENT EMPLOYEES PROFESSIONALLY STAGNANT!",
      },
    ],
    category: "campus",
    tags: ["Nigeria"],
    authorId: "usr-admin",
    authorName: "Lukman Raimi, PhD, LL.M, MNIM",
    publishedAt: "2026-11-29",
    updatedAt: "2026-11-29",
    artTheme: "campus",
    imageCaption: "Editorial illustration — D2J Media Hub.",
    verification: "V",
    status: "Published",
    views: 3,
    seoTitle:
      "#UnwrittenWorkplaceRules #WorkplaceWisdom #CareerSuccess #Leadership #HumanResourceManagement #WorkplacePolitics #OrganisationalBehaviour #EmotionalIntelligence #ProfessionalGrowth #WorkplaceEthics #GenZ #KCEE #PersonalIntegrity",
    lastEditedBy: "D-Path to Jannah Super Admin",
    lastEditedById: "usr-admin",
    approvedBy: "D-Path to Jannah Super Admin",
    approvedById: "usr-admin",
  },
  {
    id: "art-1795602609830",
    slug: "three-markazud-dawah-members-excel-as-pcn-inducts-139-oau-pharmacy-graduates",
    title: "Three Markazud-Da’wah Members Excel As PCN Inducts 139 OAU Pharmacy Graduates",
    category: "campus",
    tags: [
      "Campus News",
      "Student Achievements",
      "Campus Organisations",
      "OAU Ile-Ife",
      "Markazud-Da’wah",
      "Pharmacy Council of Nigeria",
    ],
    summary:
      "Three members of Markazud-Da’wah Wa Thaqafatil-Islamiyyah have distinguished themselves academically as the Pharmacy Council of Nigeria (PCN) inducted 139 pharmacy graduates of Obafemi Awolowo University (OAU), Ile-Ife, Osun State, into the pharmacy profession.",
    body: [
      "The induction ceremony, held on Tuesday at the university campus in Ile-Ife, marked a significant milestone in the academic and professional journeys of the graduates as they formally joined the pharmacy profession.",
      "The three outstanding graduates are Tayo Sofiyyah, Eniola Jamiu and Abojututu Khadijah, who have all played active leadership roles in Markazud-Da’wah, an Islamic organisation known for its religious, educational and social activities.",
      "Tayo Sofiyyah, a former Female Coordinator of the organisation, and Eniola Jamiu, a former Deputy Coordinator, both graduated with distinctions, demonstrating exceptional academic performance throughout their pharmacy studies.",
      "Similarly, Abojututu Khadijah, who previously served as Chairman of the Sisters Awareness Programme (SAP), a committee under Markazud-Da’wah, successfully completed her pharmacy programme with a pass.",
      "Their academic accomplishments have been described as a source of pride and encouragement to members of the organisation, particularly young Muslim students, as they demonstrate the importance of combining religious commitment, leadership responsibilities and academic excellence.",
      "Their successful induction into the pharmacy profession marks the beginning of a new chapter in their careers, with expectations that they will contribute meaningfully to healthcare delivery and pharmaceutical practice in Nigeria.",
    ],
    contentBlocks: [
      {
        id: "blk-1795601588108-1g36",
        type: "paragraph",
        text: "The induction ceremony, held on Tuesday at the university campus in Ile-Ife, marked a significant milestone in the academic and professional journeys of the graduates as they formally joined the pharmacy profession.\n\nThe three outstanding graduates are Tayo Sofiyyah, Eniola Jamiu and Abojututu Khadijah, who have all played active leadership roles in Markazud-Da’wah, an Islamic organisation known for its religious, educational and social activities.",
      },
      {
        id: "blk-1795602424877-zd9o",
        type: "paragraph",
        text: "Tayo Sofiyyah, a former Female Coordinator of the organisation, and Eniola Jamiu, a former Deputy Coordinator, both graduated with distinctions, demonstrating exceptional academic performance throughout their pharmacy studies.\n\nSimilarly, Abojututu Khadijah, who previously served as Chairman of the Sisters Awareness Programme (SAP), a committee under Markazud-Da’wah, successfully completed her pharmacy programme with a pass.",
      },
      {
        id: "blk-1795602536268-xihq",
        type: "paragraph",
        text: "Their academic accomplishments have been described as a source of pride and encouragement to members of the organisation, particularly young Muslim students, as they demonstrate the importance of combining religious commitment, leadership responsibilities and academic excellence.\n\nTheir successful induction into the pharmacy profession marks the beginning of a new chapter in their careers, with expectations that they will contribute meaningfully to healthcare delivery and pharmaceutical practice in Nigeria.",
      },
    ],
    featuredImage: "/uploads/markazud-dawah-oau-pharmacy-graduates.jpg",
    imageCaption:
      "Three Markazud-Da’wah Wa Thaqafatil-Islamiyyah members — Tayo Sofiyyah, Eniola Jamiu, and Abojututu Khadijah — inducted into the pharmacy profession at Obafemi Awolowo University (OAU), Ile-Ife.",
    authorId: "usr-sodiq",
    authorName: "Sodiq Lawal",
    publishedAt: "2026-11-25",
    updatedAt: "2026-11-25",
    artTheme: "campus",
    verification: "V",
    sourceName: "Markazud-Da’wah Wa Thaqafatil-Islamiyyah / OAU Campus Desk",
    status: "Published",
    featured: true,
    breaking: true,
    views: 245,
  },
  {
    id: "art-from-fear-to-eloquence-lukman-raimi",
    slug: "from-fear-to-eloquence-eight-practical-strategies-for-overcoming-public-speaking-anxiety-and-building-confidence",
    title:
      "From Fear to Eloquence: Eight Practical Strategies for Overcoming Public Speaking Anxiety and Building Confidence",
    category: "education",
    tags: [
      "Public Speaking",
      "Glossophobia",
      "Effective Communication",
      "Confidence Building",
      "Leadership Development",
      "Personal Development",
      "Professional Development",
      "Communication Skills",
      "Academic Leadership",
      "Spiritual Intelligence",
      "Emotional Intelligence",
      "Lifelong Learning",
    ],
    summary:
      "Drawing on over 30 years of cumulative experience as an educational administrator, public speaker, former deputy Imam and lecturer, Dr. Lukman Raimi shares eight practical and spiritual strategies for overcoming glossophobia (public speaking anxiety) and communicating with confidence.",
    body: [
      "By Lukman Raimi, PhD, LL.M, MNIM",
      "As an educational administrator, public speaker, former deputy Imam at two higher education institutions, and lecturer with a cumulative experience spanning over 30 years, I have come to appreciate that effective public speaking is not necessarily an innate talent but a competence developed through continuous learning, deliberate practice and emotional self-regulation.",
      "Public speaking anxiety, commonly referred to as glossophobia, is a challenge experienced by many individuals, irrespective of their educational qualifications, professional accomplishments or intellectual capabilities. Even experienced speakers experience nervousness before addressing an audience.",
      "Drawing on my diverse experiences, I wish to share the eight practical strategies with individuals who experience anxiety or phobia associated with public speaking.",
      "1. Seek Divine Assistance and Spiritual Composure: As a Muslim, I begin by seeking divine assistance, clarity of thought, eloquence and confidence. Spiritual preparation complements intellectual preparation and provides a sense of reassurance and emotional stability.",
      "How: At corporate, academic and secular events, I silently recite the supplication of Prophet Musa (AS):",
      "“My Lord, expand for me my chest, ease for me my task, and untie the knot from my tongue so that they may understand my speech.” (Qur’an 20:25–28).",
      "At Islamic events, I openly commence with Bismillahir-Rahmanir-Rahim, followed by the traditional Khutbatul Hajah. By the time I conclude the opening supplication, much of the initial nervousness has subsided. (Hahaha!)",
      "2. Reframe Nervousness as Positive Energy: A racing heartbeat, sweaty palms and heightened alertness are natural physiological responses to stressful situations. Rather than interpreting these reactions as signs of weakness or impending failure, regard them as indications of readiness and excitement.",
      "How: Replace negative thoughts such as “I am going to fail” with positive affirmations such as “I am prepared, knowledgeable and capable of delivering a meaningful presentation.” I can do it!",
      "3. Prepare Thoroughly Without Excessive Memorisation: Adequate preparation enhances intellectual confidence and reduces uncertainty. However, memorising an entire speech word for word may increase anxiety when a speaker forgets a particular sentence.",
      "How: Develop a structured outline comprising your introduction, key arguments, supporting examples and conclusion. Use brief notes or keywords to guide your presentation while maintaining flexibility and spontaneity.",
      "4. Engage in Deliberate and Consistent Practice: Public speaking is a competence strengthened through repeated exposure and experiential learning. Regular practice gradually reduces apprehension and improves articulation, composure and delivery.",
      "How: Rehearse aloud while standing, practise before a mirror, record yourself using your mobile phone and seek constructive feedback from trusted colleagues, friends or family members. Progress gradually from small audiences to larger gatherings.",
      "5. Regulate Your Breathing: Controlled breathing helps regulate physiological arousal, reduce anxiety and maintain emotional stability before and during presentations.",
      "How: Practise the box-breathing technique: inhale for four seconds, hold for four seconds, exhale for four seconds and hold for another four seconds. Repeat several times if comfortable. Alternatively, breathe slowly with a slightly longer exhalation.",
      "6. Release Physical and Muscular Tension: Anxiety often manifests through muscular stiffness, trembling hands and restricted body movements. Physical relaxation can improve composure and facilitate natural delivery.",
      "How: Before your presentation, take a short walk, stretch gently, relax your shoulders and engage in light physical movements. Adopt an upright but relaxed posture when addressing your audience.",
      "7. Prioritise the Audience and the Message: Excessive self-consciousness frequently intensifies public speaking anxiety. Effective communication requires shifting attention from personal insecurities to the value of the knowledge being communicated.",
      "How: Ask yourself: What knowledge am I sharing? What problem am I addressing? How will my audience benefit from this presentation? Maintain natural eye contact and concentrate on communicating value rather than seeking personal perfection.",
      "8. Embrace Strategic Pauses and Silence: Silence is not necessarily an indication of incompetence or inadequate preparation. Strategic pauses are powerful rhetorical devices that enhance clarity, emphasis, audience engagement and comprehension.",
      "How: Pause briefly after communicating an important point, before introducing a new argument or thought. Avoid filling every moment of silence with unnecessary expressions such as “um,” “actually” or “you know.”",
      "Concluding Reflection",
      "The ultimate objective of public speaking is not perfection but effective communication, knowledge dissemination and meaningful audience engagement. Confidence is not necessarily a prerequisite for public speaking; it is often an outcome of consistent practice, adequate preparation and repeated exposure.",
      "Do not wait until fear disappears before accepting speaking opportunities. Start small, embrace constructive criticism, learn from your mistakes and progressively expand your comfort zone. Where anxiety is severe or persistent, professional psychological support may also be beneficial.",
      "Great public speakers are not necessarily born; they are developed through spiritual composure, intellectual preparation, deliberate practice, perseverance and purposeful engagement.",
      "#PublicSpeaking #Glossophobia #EffectiveCommunication #ConfidenceBuilding #LeadershipDevelopment #PersonalDevelopment #ProfessionalDevelopment #CommunicationSkills #AcademicLeadership #SpiritualIntelligence #EmotionalIntelligence #lifelonglearninglifetimeknowledge #lifelonglearning",
    ],
    contentBlocks: [
      {
        id: "blk-ffe-byline",
        type: "paragraph",
        text: "**Lukman Raimi, PhD, LL.M, MNIM**",
      },
      {
        id: "blk-ffe-intro-1",
        type: "paragraph",
        text: "As an educational administrator, public speaker, former deputy Imam at two higher education institutions, and lecturer with a cumulative experience spanning over 30 years, I have come to appreciate that effective public speaking is not necessarily an innate talent but a competence developed through continuous learning, deliberate practice and emotional self-regulation.",
      },
      {
        id: "blk-ffe-intro-2",
        type: "paragraph",
        text: "Public speaking anxiety, commonly referred to as glossophobia, is a challenge experienced by many individuals, irrespective of their educational qualifications, professional accomplishments or intellectual capabilities. Even experienced speakers experience nervousness before addressing an audience.",
      },
      {
        id: "blk-ffe-intro-3",
        type: "paragraph",
        text: "Drawing on my diverse experiences, I wish to share the eight practical strategies with individuals who experience anxiety or phobia associated with public speaking.",
      },
      {
        id: "blk-ffe-1",
        type: "heading",
        text: "1. Seek Divine Assistance and Spiritual Composure",
      },
      {
        id: "blk-ffe-1-p1",
        type: "paragraph",
        text: "As a Muslim, I begin by seeking divine assistance, clarity of thought, eloquence and confidence. Spiritual preparation complements intellectual preparation and provides a sense of reassurance and emotional stability.",
      },
      {
        id: "blk-ffe-1-p2",
        type: "paragraph",
        text: "**How:** At corporate, academic and secular events, I silently recite the supplication of Prophet Musa (AS):",
      },
      {
        id: "blk-ffe-1-q",
        type: "quote",
        text: "“My Lord, expand for me my chest, ease for me my task, and untie the knot from my tongue so that they may understand my speech.” (Qur’an 20:25–28).",
        quoteAttribution: "Qur’an 20:25–28",
      },
      {
        id: "blk-ffe-1-p3",
        type: "paragraph",
        text: "At Islamic events, I openly commence with Bismillahir-Rahmanir-Rahim, followed by the traditional Khutbatul Hajah. By the time I conclude the opening supplication, much of the initial nervousness has subsided. (Hahaha!)",
      },
      {
        id: "blk-ffe-2",
        type: "heading",
        text: "2. Reframe Nervousness as Positive Energy",
      },
      {
        id: "blk-ffe-2-p1",
        type: "paragraph",
        text: "A racing heartbeat, sweaty palms and heightened alertness are natural physiological responses to stressful situations. Rather than interpreting these reactions as signs of weakness or impending failure, regard them as indications of readiness and excitement.",
      },
      {
        id: "blk-ffe-2-p2",
        type: "paragraph",
        text: "**How:** Replace negative thoughts such as “I am going to fail” with positive affirmations such as “I am prepared, knowledgeable and capable of delivering a meaningful presentation.” I can do it!",
      },
      {
        id: "blk-ffe-3",
        type: "heading",
        text: "3. Prepare Thoroughly Without Excessive Memorisation",
      },
      {
        id: "blk-ffe-3-p1",
        type: "paragraph",
        text: "Adequate preparation enhances intellectual confidence and reduces uncertainty. However, memorising an entire speech word for word may increase anxiety when a speaker forgets a particular sentence.",
      },
      {
        id: "blk-ffe-3-p2",
        type: "paragraph",
        text: "**How:** Develop a structured outline comprising your introduction, key arguments, supporting examples and conclusion. Use brief notes or keywords to guide your presentation while maintaining flexibility and spontaneity.",
      },
      {
        id: "blk-ffe-4",
        type: "heading",
        text: "4. Engage in Deliberate and Consistent Practice",
      },
      {
        id: "blk-ffe-4-p1",
        type: "paragraph",
        text: "Public speaking is a competence strengthened through repeated exposure and experiential learning. Regular practice gradually reduces apprehension and improves articulation, composure and delivery.",
      },
      {
        id: "blk-ffe-4-p2",
        type: "paragraph",
        text: "**How:** Rehearse aloud while standing, practise before a mirror, record yourself using your mobile phone and seek constructive feedback from trusted colleagues, friends or family members. Progress gradually from small audiences to larger gatherings.",
      },
      {
        id: "blk-ffe-5",
        type: "heading",
        text: "5. Regulate Your Breathing",
      },
      {
        id: "blk-ffe-5-p1",
        type: "paragraph",
        text: "Controlled breathing helps regulate physiological arousal, reduce anxiety and maintain emotional stability before and during presentations.",
      },
      {
        id: "blk-ffe-5-p2",
        type: "paragraph",
        text: "**How:** Practise the box-breathing technique: inhale for four seconds, hold for four seconds, exhale for four seconds and hold for another four seconds. Repeat several times if comfortable. Alternatively, breathe slowly with a slightly longer exhalation.",
      },
      {
        id: "blk-ffe-6",
        type: "heading",
        text: "6. Release Physical and Muscular Tension",
      },
      {
        id: "blk-ffe-6-p1",
        type: "paragraph",
        text: "Anxiety often manifests through muscular stiffness, trembling hands and restricted body movements. Physical relaxation can improve composure and facilitate natural delivery.",
      },
      {
        id: "blk-ffe-6-p2",
        type: "paragraph",
        text: "**How:** Before your presentation, take a short walk, stretch gently, relax your shoulders and engage in light physical movements. Adopt an upright but relaxed posture when addressing your audience.",
      },
      {
        id: "blk-ffe-7",
        type: "heading",
        text: "7. Prioritise the Audience and the Message",
      },
      {
        id: "blk-ffe-7-p1",
        type: "paragraph",
        text: "Excessive self-consciousness frequently intensifies public speaking anxiety. Effective communication requires shifting attention from personal insecurities to the value of the knowledge being communicated.",
      },
      {
        id: "blk-ffe-7-p2",
        type: "paragraph",
        text: "**How:** Ask yourself: What knowledge am I sharing? What problem am I addressing? How will my audience benefit from this presentation? Maintain natural eye contact and concentrate on communicating value rather than seeking personal perfection.",
      },
      {
        id: "blk-ffe-8",
        type: "heading",
        text: "8. Embrace Strategic Pauses and Silence",
      },
      {
        id: "blk-ffe-8-p1",
        type: "paragraph",
        text: "Silence is not necessarily an indication of incompetence or inadequate preparation. Strategic pauses are powerful rhetorical devices that enhance clarity, emphasis, audience engagement and comprehension.",
      },
      {
        id: "blk-ffe-8-p2",
        type: "paragraph",
        text: "**How:** Pause briefly after communicating an important point, before introducing a new argument or thought. Avoid filling every moment of silence with unnecessary expressions such as “um,” “actually” or “you know.”",
      },
      {
        id: "blk-ffe-conc-h",
        type: "heading",
        text: "Concluding Reflection",
      },
      {
        id: "blk-ffe-conc-1",
        type: "paragraph",
        text: "The ultimate objective of public speaking is not perfection but effective communication, knowledge dissemination and meaningful audience engagement. Confidence is not necessarily a prerequisite for public speaking; it is often an outcome of consistent practice, adequate preparation and repeated exposure.",
      },
      {
        id: "blk-ffe-conc-2",
        type: "paragraph",
        text: "Do not wait until fear disappears before accepting speaking opportunities. Start small, embrace constructive criticism, learn from your mistakes and progressively expand your comfort zone. Where anxiety is severe or persistent, professional psychological support may also be beneficial.",
      },
      {
        id: "blk-ffe-conc-3",
        type: "paragraph",
        text: "Great public speakers are not necessarily born; they are developed through spiritual composure, intellectual preparation, deliberate practice, perseverance and purposeful engagement.",
      },
      {
        id: "blk-ffe-tags",
        type: "paragraph",
        text: "#PublicSpeaking #Glossophobia #EffectiveCommunication #ConfidenceBuilding #LeadershipDevelopment #PersonalDevelopment #ProfessionalDevelopment #CommunicationSkills #AcademicLeadership #SpiritualIntelligence #EmotionalIntelligence #lifelonglearninglifetimeknowledge #lifelonglearning",
      },
    ],
    featuredImage: "/uploads/from-fear-to-eloquence-public-speaking-strategies.jpg",
    imageCaption:
      "From Fear to Eloquence: Eight Practical Strategies for Overcoming Public Speaking Anxiety and Building Confidence — By Lukman Raimi, PhD, LL.M, MNIM (D-Path to Jannah Media Hub).",
    authorId: "auth-lukman-raimi",
    authorName: "Lukman Raimi, PhD, LL.M, MNIM",
    publishedAt: "2026-11-24",
    updatedAt: "2026-11-24",
    artTheme: "campus",
    verification: "V",
    sourceName: "Lukman Raimi, PhD, LL.M, MNIM",
    status: "Published",
    featured: true,
    breaking: true,
    views: 315,
  },
  {
    id: "art-sb-cmp-2026-results",
    slug: "sb-releases-2026-cmp-results-as-kwara-male-candidate-emerges-overall-best-winner-5752",
    title: "SB Releases 2026 CMP Results As Kwara Male Candidate Emerges Overall Best Winner",
    category: "education",
    tags: [
      "Standard Bearers",
      "Career Mentorship Programme",
      "Scholarships",
      "Student Achievements",
      "Campus News",
      "Kwara State",
    ],
    summary:
      "The Standard Bearers Islamic Organization (SB), in collaboration with The Future Scholars (TFS), has released the results of its 2026 Career Mentorship Programme (CMP) scholarship examination, with Popoola Ridwan from the Kwara Centre emerging as overall best performer with 86 per cent.",
    body: [
      "The Standard Bearers Islamic Organization (SB), in collaboration with The Future Scholars (TFS), has officially released the results of its 2026 Career Mentorship Programme (CMP) scholarship examination, with a male candidate from Kwara State emerging as the overall best performer.",
      "The National Chairman of the Career Mentorship Programme, Mr Gidado Habib Olalekan, announced the release of the results on Monday, disclosing that Popoola Ridwan, who participated in the examination at the Kwara Centre, emerged as the overall best candidate with an impressive score of 86 per cent.",
      "Habib, while announcing the results, said a total of 417 students participated in the examination across centres in Abuja, Kwara, Kano, Ondo and Osun States.",
      "Giving a breakdown of the performance, he disclosed that 54 candidates scored 50 per cent and above, comprising 36 candidates who scored between 50 and 59 per cent, 15 candidates who recorded between 60 and 69 per cent, and three candidates who scored between 70 and 100 per cent.",
      "He, however, noted that 277 candidates scored below 40 per cent, indicating the need for sustained efforts to improve students’ academic performance.",
      "The CMP National Chairman advised candidates to check their individual results using their respective CMP registration numbers: [CHECK YOUR RESULT / VIEW RESULT PDF](https://drive.google.com/file/d/1iIgpYeM_ZpTGwqK3O1xXdrqL3Ux2JGgj/view?usp=drive_link).",
      "He explained that the examination, which assessed candidates in Mathematics and English Language, was designed to identify academically promising Muslim students and provide deserving candidates with scholarship opportunities.",
      "According to him, the programme remains part of the organisation’s commitment to promoting academic excellence, encouraging healthy intellectual competition and supporting the educational development of Muslim students.",
      "The examination was conducted through a Computer-Based Test (CBT) format, with questions prepared in line with the academic standards of the West African Examinations Council (WAEC) and the expected learning capacity of Senior Secondary School Three (SS3) students.",
      "Recall that speaking during the examination exercise, Habib had described the conduct of the test as smooth and hitch-free, expressing satisfaction with the preparedness and comportment of the participating candidates.",
      "He had also emphasised that the Career Mentorship Programme was designed not only to reward outstanding academic performance but also to develop students’ intellectual abilities and prepare them for future academic and career challenges and also support students through extramural classes.",
    ],
    contentBlocks: [
      {
        id: "blk-cmp-1",
        type: "paragraph",
        text: "The Standard Bearers Islamic Organization (SB), in collaboration with The Future Scholars (TFS), has officially released the results of its 2026 Career Mentorship Programme (CMP) scholarship examination, with a male candidate from Kwara State emerging as the overall best performer.",
      },
      {
        id: "blk-cmp-2",
        type: "paragraph",
        text: "The National Chairman of the Career Mentorship Programme, Mr Gidado Habib Olalekan, announced the release of the results on Monday, disclosing that Popoola Ridwan, who participated in the examination at the Kwara Centre, emerged as the overall best candidate with an impressive score of 86 per cent.",
      },
      {
        id: "blk-cmp-img-1",
        type: "image",
        text: "",
        imageUrl: "/uploads/sb-cmp-2026-cbt-exam.jpg",
        imageCaption:
          "Candidates taking the 2026 Standard Bearers Career Mentorship Programme (CMP) Computer-Based Test (CBT) scholarship examination.",
      },
      {
        id: "blk-cmp-3",
        type: "paragraph",
        text: "Habib, while announcing the results, said a total of 417 students participated in the examination across centres in Abuja, Kwara, Kano, Ondo and Osun States.",
      },
      {
        id: "blk-cmp-4",
        type: "paragraph",
        text: "Giving a breakdown of the performance, he disclosed that 54 candidates scored 50 per cent and above, comprising 36 candidates who scored between 50 and 59 per cent, 15 candidates who recorded between 60 and 69 per cent, and three candidates who scored between 70 and 100 per cent.",
      },
      {
        id: "blk-cmp-5",
        type: "paragraph",
        text: "He, however, noted that 277 candidates scored below 40 per cent, indicating the need for sustained efforts to improve students’ academic performance.",
      },
      {
        id: "blk-cmp-6",
        type: "paragraph",
        text: "The CMP National Chairman advised candidates to check their individual results using their respective CMP registration numbers: [CHECK YOUR RESULT / VIEW RESULT PDF](https://drive.google.com/file/d/1iIgpYeM_ZpTGwqK3O1xXdrqL3Ux2JGgj/view?usp=drive_link)",
      },
      {
        id: "blk-cmp-7",
        type: "paragraph",
        text: "He explained that the examination, which assessed candidates in Mathematics and English Language, was designed to identify academically promising Muslim students and provide deserving candidates with scholarship opportunities.",
      },
      {
        id: "blk-cmp-8",
        type: "paragraph",
        text: "According to him, the programme remains part of the organisation’s commitment to promoting academic excellence, encouraging healthy intellectual competition and supporting the educational development of Muslim students.",
      },
      {
        id: "blk-cmp-9",
        type: "paragraph",
        text: "The examination was conducted through a Computer-Based Test (CBT) format, with questions prepared in line with the academic standards of the West African Examinations Council (WAEC) and the expected learning capacity of Senior Secondary School Three (SS3) students.",
      },
      {
        id: "blk-cmp-10",
        type: "paragraph",
        text: "Recall that speaking during the examination exercise, Habib had described the conduct of the test as smooth and hitch-free, expressing satisfaction with the preparedness and comportment of the participating candidates.",
      },
      {
        id: "blk-cmp-11",
        type: "paragraph",
        text: "He had also emphasised that the Career Mentorship Programme was designed not only to reward outstanding academic performance but also to develop students’ intellectual abilities and prepare them for future academic and career challenges and also support students through extramural classes.",
      },
      {
        id: "blk-cmp-12",
        type: "paragraph",
        text: "[CHECK YOUR RESULT / VIEW RESULT PDF](https://drive.google.com/file/d/1iIgpYeM_ZpTGwqK3O1xXdrqL3Ux2JGgj/view?usp=drive_link)",
      },
    ],
    featuredImage: "/uploads/sb-cmp-2026-cbt-exam.jpg",
    imageCaption:
      "Candidates sitting for the 2026 Standard Bearers Career Mentorship Programme (CMP) Computer-Based Test (CBT) scholarship examination — Photo: D2J Campus Desk.",
    authorId: "usr-habeeb",
    authorName: "D2J Editorial Desk",
    publishedAt: "2026-11-19",
    updatedAt: "2026-11-19",
    artTheme: "campus",
    verification: "V",
    sourceName: "CHECK YOUR RESULT / VIEW RESULT PDF",
    sourceUrl: "https://drive.google.com/file/d/1iIgpYeM_ZpTGwqK3O1xXdrqL3Ux2JGgj/view?usp=drive_link",
    status: "Published",
    featured: true,
    breaking: true,
    views: 410,
  },
  {
    id: "art-back-to-campus-avoid-distractions-2026",
    slug: "back-to-campus-how-to-avoid-distractions-and-actually-pass-this-semester",
    title: "Back To Campus: How To Avoid Distractions And Actually Pass This Semester",
    category: "campus",
    tags: [
      "Back to Campus",
      "Study tips",
      "Campus News",
      "Student Voices",
      "Academic Excellence",
      "Muslim Students",
    ],
    summary:
      "Every semester starts with big plans and ends with exam-week panic for many students. As campuses reopen across Nigeria, Dr. Mogaji Ibrahim shares five practical and spiritual principles to beat digital distractions and excel this semester.",
    body: [
      "Hostels are filling up again. Lecture halls are buzzing. The “I’m back to school” pictures are everywhere on Status and Instagram. A new academic session has started — and with it, a new chance.",
      "But let’s be honest: every semester starts with big plans and ends with the same story for many students: “I will start reading next week.” Next week becomes test week. Test week becomes exam week. Exam week becomes panic.",
      "If you are resuming this semester, dpathtojannah media is reminding you of one simple truth: distraction is now the biggest exam you will write before your actual exams.",
      "It’s not just parties and outings anymore. It’s the 3 hours you planned to read that turned into 3 hours of scrolling TikTok, X, and Instagram Reels. It’s the group chat that never sleeps. The “just one episode” that became a whole season. The talking stage that became a full-time job. The side hustle that swallowed your lecture time. Nobody will come and drag you to class. In higher institution, freedom is plenty — and that freedom is the test.",
      "As a Muslim student, your academics are not separate from your Deen. Seeking knowledge is ibadah when your intention is right. Allah says in Surah Al-Asr: “By time, indeed, mankind is in loss, except those who have believed and done righteous deeds…” — Qur’an 103:1-3. Time is your capital. Once this semester’s time is gone, it is gone.",
      "The Prophet (peace be upon him) also advised us to take advantage of “your youth before your old age, your health before your sickness, your free time before your busyness…” That free time you have in week 1 and week 2? That is the free time the hadith is talking about.",
      "1. Fix Your Niyyah First: Don’t just resume to “pass.” Resume to seek knowledge to benefit yourself, your family, your Ummah, and to please Allah. When the intention is clear, discipline becomes easier.",
      "2. Have A Simple Reading Plan, Not A Perfect One: You don’t need a 10-hour timetable you will abandon by Wednesday. Start with 2 focused hours daily — no phone, no music, just you and your books. Consistency beats intensity.",
      "3. Put Your Phone On A Leash: Your phone is not your enemy, but it needs boundaries. Use “Do Not Disturb” during reading. Keep TikTok, X and WhatsApp away for the first 1 hour of study. If you must use your phone, use it to learn — not to escape.",
      "4. Choose Your Circle Wisely: Show us your friends, and we can predict your CGPA. Move with people who go to class, who read, who pray on time, who remind you of your goals. If your circle only calls you for cruise, it will cost you.",
      "5. Balance Deen + Books: Don’t use “I’m busy with school” to abandon Salah, and don’t use “I’m busy with Deen activities” to abandon your books. The best Muslim student is the one who prays on time and submits assignments on time. Both are amanah.",
      "Freshers: This is your foundation. The cruise can wait. Learn your campus, join MSSN and other good associations, know your lecturers, and start strong. First semester CGPA is very hard to correct later.",
      "Finalists: This is not the time to relax. Project, SIWES/IT report, final exams — they all need you now. Finish strong so you don’t carry regret into NYSC and life after school.",
      "Every semester gives you two options: You will either be distracted now and stressed later, or disciplined now and at peace later. Resumption is not just about returning to campus. It is about returning to purpose.",
      "So, as you unpack your bags this week, unpack your goals too. What is your target CGPA this semester? What is your reading plan? What distraction are you dropping? Tell us in the comments. Let’s hold ourselves accountable. May Allah grant every student knowledge that benefits, focus, and success in this new session. Ameen.",
    ],
    contentBlocks: [
      {
        id: "blk-btc-1",
        type: "paragraph",
        text: "Hostels are filling up again. Lecture halls are buzzing. The “I’m back to school” pictures are everywhere on Status and Instagram.",
      },
      {
        id: "blk-btc-2",
        type: "paragraph",
        text: "A new academic session has started — and with it, a new chance.",
      },
      {
        id: "blk-btc-3",
        type: "paragraph",
        text: "But let’s be honest: every semester starts with big plans and ends with the same story for many students: “I will start reading next week.” Next week becomes test week. Test week becomes exam week. Exam week becomes panic.",
      },
      {
        id: "blk-btc-4",
        type: "paragraph",
        text: "If you are resuming this semester, dpathtojannah media is reminding you of one simple truth: distraction is now the biggest exam you will write before your actual exams.",
      },
      {
        id: "blk-btc-5",
        type: "heading",
        text: "The Distractions Are Real",
      },
      {
        id: "blk-btc-6",
        type: "paragraph",
        text: "It’s not just parties and outings anymore. It’s the 3 hours you planned to read that turned into 3 hours of scrolling TikTok, X, and Instagram Reels.",
      },
      {
        id: "blk-btc-7",
        type: "paragraph",
        text: "It’s the group chat that never sleeps. The “just one episode” that became a whole season. The talking stage that became a full-time job. The side hustle that swallowed your lecture time.",
      },
      {
        id: "blk-btc-8",
        type: "paragraph",
        text: "Nobody will come and drag you to class. In higher institution, freedom is plenty — and that freedom is the test.",
      },
      {
        id: "blk-btc-9",
        type: "heading",
        text: "For The Muslim Student, It’s Deeper",
      },
      {
        id: "blk-btc-10",
        type: "paragraph",
        text: "As a Muslim student, your academics are not separate from your Deen. Seeking knowledge is ibadah when your intention is right.",
      },
      {
        id: "blk-btc-11",
        type: "quote",
        text: "By time, indeed, mankind is in loss, except those who have believed and done righteous deeds…",
        quoteAttribution: "Qur’an 103:1–3 (Surah Al-Asr)",
      },
      {
        id: "blk-btc-12",
        type: "paragraph",
        text: "Time is your capital. Once this semester’s time is gone, it is gone.",
      },
      {
        id: "blk-btc-13",
        type: "paragraph",
        text: "The Prophet (peace be upon him) also advised us to take advantage of “your youth before your old age, your health before your sickness, your free time before your busyness…” That free time you have in week 1 and week 2? That is the free time the hadith is talking about.",
      },
      {
        id: "blk-btc-14",
        type: "heading",
        text: "5 Ways To Stay Serious This Semester",
      },
      {
        id: "blk-btc-15",
        type: "paragraph",
        text: "1. Fix Your Niyyah First — Don’t just resume to “pass.” Resume to seek knowledge to benefit yourself, your family, your Ummah, and to please Allah. When the intention is clear, discipline becomes easier.",
      },
      {
        id: "blk-btc-16",
        type: "paragraph",
        text: "2. Have A Simple Reading Plan, Not A Perfect One — You don’t need a 10-hour timetable you will abandon by Wednesday. Start with 2 focused hours daily — no phone, no music, just you and your books. Consistency beats intensity.",
      },
      {
        id: "blk-btc-17",
        type: "paragraph",
        text: "3. Put Your Phone On A Leash — Your phone is not your enemy, but it needs boundaries. Use “Do Not Disturb” during reading. Keep TikTok, X and WhatsApp away for the first 1 hour of study. If you must use your phone, use it to learn — not to escape.",
      },
      {
        id: "blk-btc-18",
        type: "paragraph",
        text: "4. Choose Your Circle Wisely — Show us your friends, and we can predict your CGPA. Move with people who go to class, who read, who pray on time, who remind you of your goals. If your circle only calls you for cruise, it will cost you.",
      },
      {
        id: "blk-btc-19",
        type: "paragraph",
        text: "5. Balance Deen + Books — Don’t use “I’m busy with school” to abandon Salah, and don’t use “I’m busy with Deen activities” to abandon your books. The best Muslim student is the one who prays on time and submits assignments on time. Both are amanah.",
      },
      {
        id: "blk-btc-20",
        type: "heading",
        text: "A Word To Freshers And Finalists",
      },
      {
        id: "blk-btc-21",
        type: "paragraph",
        text: "Freshers: This is your foundation. The cruise can wait. Learn your campus, join MSSN and other good associations, know your lecturers, and start strong. First semester CGPA is very hard to correct later.",
      },
      {
        id: "blk-btc-22",
        type: "paragraph",
        text: "Finalists: This is not the time to relax. Project, SIWES/IT report, final exams — they all need you now. Finish strong so you don’t carry regret into NYSC and life after school.",
      },
      {
        id: "blk-btc-23",
        type: "heading",
        text: "The Bottom Line",
      },
      {
        id: "blk-btc-24",
        type: "paragraph",
        text: "Every semester gives you two options: You will either be distracted now and stressed later, or disciplined now and at peace later. Resumption is not just about returning to campus. It is about returning to purpose.",
      },
      {
        id: "blk-btc-25",
        type: "paragraph",
        text: "So, as you unpack your bags this week, unpack your goals too. What is your target CGPA this semester? What is your reading plan? What distraction are you dropping? Tell us in the comments. Let’s hold ourselves accountable.",
      },
      {
        id: "blk-btc-26",
        type: "paragraph",
        text: "May Allah grant every student knowledge that benefits, focus, and success in this new session. Ameen.",
      },
    ],
    imageCaption:
      "Back to Campus: Balancing Deen, Focus, and Academic Excellence — By Dr. Mogaji Ibrahim | Campus Desk.",
    authorId: "usr-khaleel",
    authorName: "Dr. Mogaji Ibrahim | Campus Desk",
    publishedAt: "2026-11-18",
    updatedAt: "2026-11-18",
    artTheme: "library",
    verification: "V",
    sourceName: "D-Path to Jannah Campus Desk",
    status: "Published",
    featured: true,
    views: 310,
  },
  {
    id: "art-ui-unilag-jamb-masters-2026",
    slug: "for-masters-ui-or-unilag-the-question-that-broke-nigerian-twitter",
    title: "For Masters, UI or UNILAG? The Question That Broke Nigerian Twitter",
    category: "campus",
    tags: [
      "UI",
      "UNILAG",
      "UNILORIN",
      "JAMB",
      "Masters",
      "Campus News",
      "Nigerian Students",
    ],
    summary:
      "It started as a simple question from a prospective postgraduate student on X—'For masters, UI or Unilag?'—and ended as a full-blown war of words and grammar between UI, UNILAG, UNILORIN, and JAMB.",
    body: [
      "It started as a simple question from a prospective postgraduate student. It ended as a full-blown “war of words” — and grammar — between three of Nigeria’s biggest education brands.",
      "On Monday, an X user, Opeyemi Asake, asked Nigerians a question many final-year students and fresh graduates are quietly asking themselves: “For masters, UI or Unilag?” That was all it took.",
      "The University of Ibadan (UI) replied in full “sermon mode”: “Dear Opeyemi, we say unto you, Do not be deceived, for some will mention schools that are not UI. But verily verily, we say unto you, there’s only one First and the Best University in Nigeria and in the World, Our Very own University of ibadan or others.” Yes — “University of ibadan” — with a small ‘i’. And that small ‘i’ became the whole gist.",
      "The University of Lagos (UNILAG) did not waste time. It went straight for the lowercase: “Not to say much, but we worry for anyone who places their Masters education in the hands of a university that writes the name of a city in lowercase. To each their own.” Ouch!",
      "UI was not having it. It reminded UNILAG of its own history — the controversial 2012 renaming saga: “Spelling tips from the school that got renamed on live TV and needed a court to get its name back.”",
      "At this point, Nigerian X was already in chaos — with users pointing out grammatical errors in both schools’ posts. University of Ilorin (UNILORIN) then entered the debate with a classic: “Dear @ibadanuni and @UniLagNigeria, please sheath the sword! There's no need for friendly fire when the real secret to a peaceful Master’s degree is an uninterrupted academic calendar 😉 @opeyemi_Nitemi, come to where excellence meets predictability. It's #BetterByFar here!”",
      "Just when it looked like UI and UNILAG would carry the day, the Joint Admissions and Matriculation Board (JAMB) stepped in with the line that has now gone viral: “Capital letter, small letter, whatever the CASE, this Master’s conversation wouldn’t exist without us.” Mic. Dropped. Because, let’s be honest — no JAMB, no admission. No admission, no Master’s debate.",
      "For Muslim students on campus — from MSSN UI and MSSN UNILAG to MSSN UNI ILORIN and beyond — the exchange has become more than just banter. It’s a reminder of something we see every day in our student associations, fellowships, and WhatsApp groups: rivalry is fun, but adab matters.",
      "You can defend your school, hype your alma mater, and still keep it clean — no insults, no tribal jabs, no crossing the line. As one student put it online: “UI and UNILAG fought with grammar. JAMB fought with fact. That’s how to argue.”",
      "And for those still asking “UI or UNILAG or Better by Far for Masters?” — the real answer, as many Muslim graduates will tell you, is not just about the name on the certificate. It’s about your intention (niyyah), your course, and where Allah has written ease for you. Small letter or capital letter, Ibadan or Lagos — choose with istikhara, do your research, and pray for barakah in the journey.",
      "Which side are you on, Team UI, Team UNILAG, or UNI ILORIN? And do you agree with JAMB’s final blow? Drop your take in the comments. Keep it halal, keep it Islamic.",
    ],
    contentBlocks: [
      {
        id: "blk-ui-1",
        type: "paragraph",
        text: "It started as a simple question from a prospective postgraduate student. It ended as a full-blown “war of words” — and grammar — between three of Nigeria’s biggest education brands.",
      },
      {
        id: "blk-1794982363394-5p7p",
        type: "image",
        text: "",
        imageUrl: "/uploads/ui-unilag-masters-block-1.jpg",
        imageCaption: "",
      },
      {
        id: "blk-ui-2",
        type: "paragraph",
        text: "On Monday, an X user, Opeyemi Asake, asked Nigerians a question many final-year students and fresh graduates are quietly asking themselves:",
      },
      {
        id: "blk-ui-3",
        type: "quote",
        text: "For masters, UI or Unilag?",
        quoteAttribution: "Opeyemi Asake (@opeyemi_Nitemi)",
      },
      {
        id: "blk-ui-4",
        type: "paragraph",
        text: "That was all it took.",
      },
      {
        id: "blk-ui-5",
        type: "heading",
        text: "UI Fires First — With Scripture-Like Style",
      },
      {
        id: "blk-ui-6",
        type: "paragraph",
        text: "The University of Ibadan (UI) replied in full “sermon mode”:",
      },
      {
        id: "blk-1794982416921-tp1c",
        type: "image",
        text: "",
        imageUrl: "/uploads/ui-unilag-masters-block-2.jpg",
        imageCaption: "",
      },
      {
        id: "blk-ui-7",
        type: "quote",
        text: "Dear Opeyemi, we say unto you, Do not be deceived, for some will mention schools that are not UI. But verily verily, we say unto you, there’s only one First and the Best University in Nigeria and in the World, Our Very own University of ibadan or others.",
        quoteAttribution: "University of Ibadan (@ibadanuni)",
      },
      {
        id: "blk-ui-8",
        type: "paragraph",
        text: "Yes — “University of ibadan” — with a small ‘i’. And that small ‘i’ became the whole gist.",
      },
      {
        id: "blk-ui-9",
        type: "heading",
        text: "UNILAG Claps Back — Over Grammar",
      },
      {
        id: "blk-1794982450817-agrf",
        type: "image",
        text: "",
        imageUrl: "/uploads/ui-unilag-masters-block-3.jpg",
        imageCaption: "",
      },
      {
        id: "blk-ui-10",
        type: "paragraph",
        text: "The University of Lagos (UNILAG) did not waste time. It went straight for the lowercase:",
      },
      {
        id: "blk-ui-11",
        type: "quote",
        text: "Not to say much, but we worry for anyone who places their Masters education in the hands of a university that writes the name of a city in lowercase. To each their own.",
        quoteAttribution: "University of Lagos (@UniLagNigeria)",
      },
      {
        id: "blk-ui-12",
        type: "paragraph",
        text: "Ouch!",
      },
      {
        id: "blk-ui-13",
        type: "heading",
        text: "UI Returns Fire — “Renamed on Live TV”",
      },
      {
        id: "blk-ui-14",
        type: "paragraph",
        text: "UI was not having it. It reminded UNILAG of its own history — the controversial 2012 renaming saga:",
      },
      {
        id: "blk-ui-15",
        type: "quote",
        text: "Spelling tips from the school that got renamed on live TV and needed a court to get its name back.",
        quoteAttribution: "University of Ibadan (@ibadanuni)",
      },
      {
        id: "blk-ui-16",
        type: "paragraph",
        text: "At this point, Nigerian X was already in chaos — with users pointing out grammatical errors in both schools’ posts. Uni Ilorin now entered the debate with a classic:",
      },
      {
        id: "blk-ui-17",
        type: "quote",
        text: "Dear @ibadanuni and @UniLagNigeria, please sheath the sword! There's no need for friendly fire when the real secret to a peaceful Master’s degree is an uninterrupted academic calendar 😉 @opeyemi_Nitemi, come to where excellence meets predictability. It's #BetterByFar here!",
        quoteAttribution: "University of Ilorin (UNILORIN)",
      },
      {
        id: "blk-ui-18",
        type: "heading",
        text: "Then JAMB Entered — And Won The Internet",
      },
      {
        id: "blk-ui-19",
        type: "paragraph",
        text: "Just when it looked like UI and UNILAG would carry the day, the Joint Admissions and Matriculation Board (JAMB) stepped in with the line that has now gone viral:",
      },
      {
        id: "blk-ui-20",
        type: "quote",
        text: "Capital letter, small letter, whatever the CASE, this Master’s conversation wouldn’t exist without us.",
        quoteAttribution: "Joint Admissions and Matriculation Board (JAMB)",
      },
      {
        id: "blk-ui-21",
        type: "paragraph",
        text: "Mic. Dropped. Because, let’s be honest — no JAMB, no admission. No admission, no Master’s debate.",
      },
      {
        id: "blk-ui-22",
        type: "heading",
        text: "Why Campus Muslims Are Loving This",
      },
      {
        id: "blk-ui-23",
        type: "paragraph",
        text: "For Muslim students on campus — from MSSN UI and MSSN UNILAG to MSSN UNI ILORIN and beyond — the exchange has become more than just banter. It’s a reminder of something we see every day in our student associations, fellowships, and WhatsApp groups: rivalry is fun, but adab matters.",
      },
      {
        id: "blk-ui-24",
        type: "paragraph",
        text: "You can defend your school, hype your alma mater, and still keep it clean — no insults, no tribal jabs, no crossing the line. As one student put it online: “UI and UNILAG fought with grammar. JAMB fought with fact. That’s how to argue.”",
      },
      {
        id: "blk-ui-25",
        type: "paragraph",
        text: "And for those still asking “UI or UNILAG or Better by Far for Masters?” — the real answer, as many Muslim graduates will tell you, is not just about the name on the certificate. It’s about your intention (niyyah), your course, and where Allah has written ease for you.",
      },
      {
        id: "blk-ui-26",
        type: "paragraph",
        text: "Small letter or capital letter, Ibadan or Lagos — choose with istikhara, do your research, and pray for barakah in the journey.",
      },
      {
        id: "blk-ui-27",
        type: "paragraph",
        text: "Which side are you on, Team UI, Team UNILAG or UNI ILORIN? And do you agree with JAMB’s final blow? Drop your take in the comments. Keep it halal, keep it Islamic.",
      },
    ],
    featuredImage: "/uploads/ui-unilag-masters-featured.jpg",
    imageCaption:
      "Campus & Postgraduate Debate: UI, UNILAG, UNILORIN, and JAMB — Illustration: D2J Campus Desk.",
    authorId: "usr-sodiq",
    authorName: "D2J Campus Desk",
    publishedAt: "2026-11-18",
    updatedAt: "2026-11-18",
    artTheme: "campus",
    verification: "V",
    sourceName: "D2J Campus Desk",
    status: "Published",
    featured: true,
    views: 385,
  },
  {
    id: "art-sb-hic-2026",
    slug: "standard-bearers-islamic-organization-opens-registration-for-2026-holiday-islamic-course-in-ile-ife",
    title: "Standard Bearers Islamic Organization opens registration for 2026 Holiday Islamic Course in Ile-Ife",
    category: "campus",
    tags: [
      "Standard Bearers",
      "SB HIC 2026",
      "Osun State",
      "Campus News",
      "Events",
      "Islamic Education",
    ],
    summary:
      "Standard Bearers Islamic Organization (SB), Osun State, has opened registration for its 2026 Holiday Islamic Course (SB HIC) scheduled for 24–28 December 2026 at Oduduwa College, Ile-Ife, under the theme 'Upholding the Standard'.",
    body: [
      "The Standard Bearers Islamic Organization (SB), Osun State, has officially opened delegate registration for the 2026 edition of its annual Holiday Islamic Course (SB HIC), scheduled to hold from Thursday, 24 December to Monday, 28 December 2026 at Oduduwa College, Ile-Ife, Osun State.",
      "Anchored on the theme 'Upholding the Standard,' the five-day residential camp brings together junior and senior secondary school students, school leavers, undergraduates, and young graduates for intensive spiritual renewal, Qur'anic literacy, digital skills training, career mentorship, and athletics. According to the official camp portal, more than 450 delegates across 19 zones in Osun State and neighbouring states—including Osogbo, Ile-Ife, Ilesa, Abuja, Kano, Ondo, Ekiti, and Kwara—have already registered.",
      "To ensure age-appropriate instruction and mentorship, the 2026 Holiday Islamic Course automatically assigns participants to one of three structured classes based on their educational level: the Lower Class (JSS1 to JSS3) focusing on the fundamentals of Islamic belief and character; the Upper Class (SS1 to SSS3) preparing senior secondary students for higher education and moral resilience; and the Dawah Class for school leavers, undergraduates, and graduates navigating university life, careers, and community leadership.",
      "Each day at SB HIC 2026 is structured around nine core pillars: congregational Tahajjud prayers at 4:00 AM, the five daily obligatory prayers, morning Mu'aayasha and Riyadoh fitness sessions at 6:20 AM (featuring Hisnul Muslim adhkar memorisation), Solaatul Duhaa and Tilawat-ul-Qur'an at 10:31 AM, transformative lectures and Tafsir, IT and digital safety workshops, a Single Seminar Panel on contemporary youth identity and career growth, Qur'anic Musabaqoh and quiz competitions, and outdoor sports.",
      "Confirmed faculty and spiritual guides for the 2026 session include Sheikh Dhikrullah Shafi'i (Eminent Scholar and Spiritual Director), Sheikh Abdulkabir Hamzah (Tafseer Expert and OTM Chief Imam), Ustadh Rasheed Hashim (Digital Safety Counselor), and Sheikh Isa Akindede (Spiritual Guide and Qur'an Scholar).",
      "Registration covers five days of accommodation, feeding, camp materials, and welfare at Oduduwa College, Ile-Ife. The Early Bird rate is ₦8,650 (inclusive of a ₦150 payment gateway charge) and remains open until 30 November 2026. From 1 December 2026 through the start of camp, the standard flat rate of ₦12,150 applies.",
      "Organisers have also provided a two-instalment payment option—requiring completion on or before 30 November 2026 to retain the Early Bird discount—as well as bulk group ticket purchases for schools, zones, and sponsors via the official portal at camp.sbosun.org.ng.",
    ],
    contentBlocks: [
      {
        id: "blk-sb-1",
        type: "paragraph",
        text: "The Standard Bearers Islamic Organization (SB), Osun State, has officially opened delegate registration for the 2026 edition of its annual Holiday Islamic Course (SB HIC), scheduled to hold from Thursday, 24 December to Monday, 28 December 2026 at Oduduwa College, Ile-Ife, Osun State.",
      },
      {
        id: "blk-sb-2",
        type: "paragraph",
        text: "Anchored on the theme 'Upholding the Standard,' the five-day residential camp brings together junior and senior secondary school students, school leavers, undergraduates, and young graduates for intensive spiritual renewal, Qur'anic literacy, digital skills training, career mentorship, and athletics. According to the official camp portal, more than 450 delegates across 19 zones in Osun State and neighbouring states—including Osogbo, Ile-Ife, Ilesa, Abuja, Kano, Ondo, Ekiti, and Kwara—have already registered.",
      },
      {
        id: "blk-sb-3",
        type: "heading",
        text: "Three Structured Learning Classes Across Academic Levels",
      },
      {
        id: "blk-sb-4",
        type: "paragraph",
        text: "To ensure age-appropriate instruction and mentorship, the 2026 Holiday Islamic Course automatically assigns participants to one of three structured classes based on their educational level: the Lower Class (JSS1 to JSS3) focusing on the fundamentals of Islamic belief and character; the Upper Class (SS1 to SSS3) preparing senior secondary students for higher education and moral resilience; and the Dawah Class for school leavers, undergraduates, and graduates navigating university life, careers, and community leadership.",
      },
      {
        id: "blk-sb-5",
        type: "gallery",
        imageUrl: "https://camp.sbosun.org.ng/assets/images/highlights/feature_6_1.jpg",
        imageCaption: "Hands-on IT and digital skills workshop during the Holiday Islamic Course.",
        secondImageUrl: "https://camp.sbosun.org.ng/assets/images/highlights/feature_6_2.jpg",
        secondImageCaption: "Delegates learning cyber ethics, digital safety, and practical computing skills.",
      },
      {
        id: "blk-sb-6",
        type: "heading",
        text: "Daily Spiritual Routine, Digital Literacy, and Scholarly Faculty",
      },
      {
        id: "blk-sb-7",
        type: "paragraph",
        text: "Each day at SB HIC 2026 is structured around nine core pillars: congregational Tahajjud prayers at 4:00 AM, the five daily obligatory prayers, morning Mu'aayasha and Riyadoh fitness sessions at 6:20 AM (featuring Hisnul Muslim adhkar memorisation), Solaatul Duhaa and Tilawat-ul-Qur'an at 10:31 AM, transformative lectures and Tafsir, IT and digital safety workshops, a Single Seminar Panel on contemporary youth identity and career growth, Qur'anic Musabaqoh and quiz competitions, and outdoor sports.",
      },
      {
        id: "blk-sb-8",
        type: "paragraph",
        text: "Confirmed faculty and spiritual guides for the 2026 session include Sheikh Dhikrullah Shafi'i (Eminent Scholar and Spiritual Director), Sheikh Abdulkabir Hamzah (Tafseer Expert and OTM Chief Imam), Ustadh Rasheed Hashim (Digital Safety Counselor), and Sheikh Isa Akindede (Spiritual Guide and Qur'an Scholar).",
      },
      {
        id: "blk-sb-9",
        type: "gallery",
        imageUrl: "https://camp.sbosun.org.ng/assets/images/sports/sports_1.jpg",
        imageCaption: "Delegates competing in the annual Camp Football Cup tournament.",
        secondImageUrl: "https://camp.sbosun.org.ng/assets/images/highlights/feature_9_1.jpg",
        secondImageCaption: "Interactive seminar panel addressing morality, digital ethics, and career development.",
      },
      {
        id: "blk-sb-10",
        type: "heading",
        text: "Registration Fees, Early Bird Deadline, and Instalment Plan",
      },
      {
        id: "blk-sb-11",
        type: "paragraph",
        text: "Registration covers five days of accommodation, feeding, camp materials, and welfare at Oduduwa College, Ile-Ife. The Early Bird rate is ₦8,650 (inclusive of a ₦150 payment gateway charge) and remains open until 30 November 2026. From 1 December 2026 through the start of camp, the standard flat rate of ₦12,150 applies.",
      },
      {
        id: "blk-sb-12",
        type: "paragraph",
        text: "Organisers have also provided a two-instalment payment option—requiring completion on or before 30 November 2026 to retain the Early Bird discount—as well as bulk group ticket purchases for schools, zones, and sponsors via the official portal at camp.sbosun.org.ng.",
      },
    ],
    featuredImage: "https://camp.sbosun.org.ng/assets/images/highlights/feature_5_2.jpg",
    imageCaption:
      "Delegates and scholars at the Standard Bearers Islamic Organization Holiday Islamic Course (SB HIC) — Photo: SB Osun State Camp Portal.",
    authorId: "auth-1",
    authorName: "D2J Editorial Desk",
    publishedAt: "2026-11-09",
    updatedAt: "2026-11-09",
    artTheme: "community",
    verification: "V",
    sourceName: "Standard Bearers Islamic Organization, Osun State",
    sourceUrl: "https://camp.sbosun.org.ng/index.php?r=home",
    status: "Published",
    featured: true,
    breaking: true,
    views: 540,
  },
  {
    id: "art-1",
    slug: "mssn-lagos-new-leadership",
    title: "MSSN Lagos names new leadership and outlines priorities for students",
    category: "campus",
    tags: ["MSSN", "Student leadership", "NELFUND", "Campus News"],
    summary:
      "The Lagos area unit of the Muslim Students’ Society of Nigeria has inaugurated new leaders under Dr Ajibola Salami, who said the focus would be educational advancement, youth empowerment, moral development, leadership training and mentorship.",
    body: [
      "Voice of Nigeria reported on 24 June 2026 that the Lagos State Area unit of the Muslim Students’ Society of Nigeria (MSSN) held a press briefing after inaugurating its new leadership. The new Amir, Dr Ajibola Salami, said the team would concentrate on educational advancement, youth empowerment, moral development, leadership training, mentorship, and protecting the rights and welfare of Muslim students in Lagos State.",
      "On education, the society welcomed the Federal Government’s Nigerian Education Loan Fund (NELFUND) and asked authorities to invest more in educational infrastructure, research, innovation, scholarships and bursaries, noting that many young Nigerians struggle to access quality education.",
      "The briefing also covered national security and the 2027 elections. This summary focuses on the education and student-welfare points, so read the full report at the source for the complete statement.",
    ],
    authorId: "auth-1",
    authorName: "D2J Media Hub (summary)",
    publishedAt: "2026-06-24",
    updatedAt: "2026-10-25",
    artTheme: "community",
    verification: "V",
    sourceName: "Voice of Nigeria",
    sourceUrl: "https://von.gov.ng/stakeholders-seek-capital-punishment-for-convicted-terrorists/",
    status: "Published",
    featured: true,
    breaking: true,
    views: 420,
  },
  {
    id: "art-2",
    slug: "mssn-lagos-jamb-registrar",
    title: "Muslim students’ body urges new JAMB registrar to prioritise transparency and integrity",
    category: "news",
    tags: ["JAMB", "MSSN", "Education policy", "Nigeria"],
    summary:
      "The Lagos chapter of the Muslim Students’ Society of Nigeria has urged Prof Segun Aina, the new registrar of the Joint Admissions and Matriculation Board, to build on the work of his predecessor, Prof Ishaq Oloyede.",
    body: [
      "The Gazette reported on 4 August 2026 that MSSN Lagos issued a statement urging the new JAMB registrar, Prof Segun Aina, to keep improving examination processes, with transparency and integrity as priorities.",
      "The society also acknowledged the service of Prof Ishaq Oloyede, saying his work had advanced educational assessment and strengthened confidence in Nigeria’s admissions system. This is our summary of a third-party report. See the source for the full statement.",
    ],
    authorId: "auth-1",
    authorName: "D2J Media Hub (summary)",
    publishedAt: "2026-08-04",
    updatedAt: "2026-10-25",
    artTheme: "library",
    verification: "S",
    sourceName: "The Gazette",
    sourceUrl: "https://gazettengr.com/muslim-students-urge-new-jamb-registrar-to-build-on-oloyedes-legacy/",
    status: "Published",
    featured: true,
    views: 315,
  },
  {
    id: "art-3",
    slug: "d-study-habits",
    title: "Demo: Study habits that help during examination periods",
    category: "campus",
    tags: ["Study tips", "Campus News"],
    summary: "A demo story layout about planning revision and staying consistent through a heavy semester.",
    body: DEMO_BODY,
    authorId: "auth-2",
    authorName: "Demo author",
    publishedAt: "2026-01-12",
    updatedAt: "2026-01-12",
    artTheme: "well",
    verification: "D",
    status: "Published",
    featured: true,
    views: 198,
  },
  {
    id: "art-4",
    slug: "d-library",
    title: "Demo: Using the library well during a busy semester",
    category: "campus",
    tags: ["Study tips", "Campus News"],
    summary: "A demo story layout about finding quiet study spaces and organising research materials.",
    body: DEMO_BODY,
    authorId: "auth-2",
    authorName: "Demo author",
    publishedAt: "2026-01-11",
    updatedAt: "2026-01-11",
    artTheme: "library",
    verification: "D",
    status: "Published",
    views: 142,
  },
  {
    id: "art-5",
    slug: "d-society",
    title: "Demo: What a campus society can offer new students",
    category: "campus",
    tags: ["Societies", "Campus Organisations", "Student Achievements"],
    summary: "A demo story layout about peer mentorship, orientation programmes and student leadership.",
    body: DEMO_BODY,
    authorId: "auth-2",
    authorName: "Demo author",
    publishedAt: "2026-01-10",
    updatedAt: "2026-01-10",
    artTheme: "campus",
    verification: "D",
    status: "Published",
    views: 175,
  },
  {
    id: "art-6",
    slug: "d-quran-plan",
    title: "Demo: A study plan for reading the Qur’an with understanding",
    category: "islam",
    tags: ["Qur’an and Tafsir"],
    summary: "A demo article layout. It quotes no verses and makes no rulings.",
    body: DEMO_BODY,
    authorId: "auth-2",
    authorName: "Demo author",
    publishedAt: "2026-01-09",
    updatedAt: "2026-01-09",
    artTheme: "quran",
    verification: "D",
    status: "Published",
    featured: true,
    views: 260,
  },
  {
    id: "art-7",
    slug: "d-hadith-sources",
    title: "Demo: Why sources matter when learning from Hadith collections",
    category: "islam",
    tags: ["Hadith and Sunnah"],
    summary: "A demo article layout about checking classical sources and learning with qualified teachers.",
    body: DEMO_BODY,
    authorId: "auth-2",
    authorName: "Demo author",
    publishedAt: "2026-01-08",
    updatedAt: "2026-01-08",
    artTheme: "quran",
    verification: "D",
    status: "Published",
    views: 154,
  },
  {
    id: "art-8",
    slug: "d-ramadan",
    title: "Demo: Preparing for Ramadan as a student",
    category: "islam",
    tags: ["Worship and Daily Practice"],
    summary: "A demo article layout about planning ahead around lectures and exams.",
    body: DEMO_BODY,
    authorId: "auth-2",
    authorName: "Demo author",
    publishedAt: "2026-01-07",
    updatedAt: "2026-01-07",
    artTheme: "library",
    verification: "D",
    status: "Published",
    views: 130,
  },
  {
    id: "art-9",
    slug: "d-cv",
    title: "Demo: A first CV for students with little experience",
    category: "education",
    tags: ["Careers", "Academic development"],
    summary: "A demo guide layout on highlighting coursework, society roles and volunteering.",
    body: DEMO_BODY,
    authorId: "auth-2",
    authorName: "Demo author",
    publishedAt: "2026-01-06",
    updatedAt: "2026-01-06",
    artTheme: "biz",
    verification: "D",
    status: "Published",
    views: 210,
  },
  {
    id: "art-10",
    slug: "d-digital-skills",
    title: "Demo: Digital skills worth learning before graduation",
    category: "education",
    tags: ["Skills", "Careers"],
    summary: "A demo guide layout covering data literacy, clear writing and design basics.",
    body: DEMO_BODY,
    authorId: "auth-2",
    authorName: "Demo author",
    publishedAt: "2026-01-05",
    updatedAt: "2026-01-05",
    artTheme: "biz",
    verification: "D",
    status: "Published",
    views: 185,
  },
  {
    id: "art-11",
    slug: "d-budget",
    title: "Demo: Budgeting on a student allowance",
    category: "business",
    tags: ["Money"],
    summary: "A demo article layout on tracking weekly expenses and saving on campus.",
    body: DEMO_BODY,
    authorId: "auth-2",
    authorName: "Demo author",
    publishedAt: "2026-01-04",
    updatedAt: "2026-01-04",
    artTheme: "biz",
    verification: "D",
    status: "Published",
    views: 118,
  },
  {
    id: "art-12",
    slug: "d-ethical-biz",
    title: "Demo: Starting a small ethical business as a student",
    category: "business",
    tags: ["Entrepreneurship", "Halal Business"],
    summary: "A demo article layout on halal side businesses that fit around university timetables.",
    body: DEMO_BODY,
    authorId: "auth-2",
    authorName: "Demo author",
    publishedAt: "2026-01-03",
    updatedAt: "2026-01-03",
    artTheme: "biz",
    verification: "D",
    status: "Published",
    views: 140,
  },
  {
    id: "art-13",
    slug: "d-wellbeing",
    title: "Demo: Looking after your well-being during exams",
    category: "health",
    tags: ["Well-being", "Student Health"],
    summary: "A demo article layout on sleep, regular meals and managing exam stress.",
    body: DEMO_BODY,
    authorId: "auth-2",
    authorName: "Demo author",
    publishedAt: "2026-01-02",
    updatedAt: "2026-01-02",
    artTheme: "well",
    verification: "D",
    status: "Published",
    views: 165,
  },
  {
    id: "art-14",
    slug: "d-style",
    title: "Demo: Modest style on a budget",
    category: "lifestyle",
    tags: ["Fashion", "Student Living"],
    summary: "A demo article layout on practical, modest wardrobe planning for students.",
    body: DEMO_BODY,
    authorId: "auth-2",
    authorName: "Demo author",
    publishedAt: "2026-01-01",
    updatedAt: "2026-01-01",
    artTheme: "well",
    verification: "D",
    status: "Published",
    views: 95,
  },
  {
    id: "art-15",
    slug: "d-opinion",
    title: "Demo opinion: What student media can do better",
    category: "opinion",
    tags: ["Opinion", "Student Voices"],
    summary: "A demo opinion layout. Opinion is always clearly labelled and separate from news reporting.",
    body: DEMO_BODY,
    authorId: "auth-2",
    authorName: "Demo author",
    publishedAt: "2025-12-31",
    updatedAt: "2025-12-31",
    artTheme: "campus",
    verification: "D",
    status: "Published",
    views: 112,
  },
  {
    id: "art-16",
    slug: "d-community",
    title: "Demo: Planning a neighbourhood clean-up with youth volunteers",
    category: "news",
    tags: ["Youth and community", "Nigeria"],
    summary: "A demo story layout showing community reporting.",
    body: DEMO_BODY,
    authorId: "auth-2",
    authorName: "Demo author",
    publishedAt: "2025-12-30",
    updatedAt: "2025-12-30",
    artTheme: "community",
    verification: "D",
    status: "Published",
    views: 104,
  },
  {
    id: "art-draft-1",
    slug: "unpublished-draft-test",
    title: "Unpublished Draft: Campus correspondents training handbook",
    category: "campus",
    tags: ["Campus News"],
    summary: "Internal draft article for testing editorial workflow and access restrictions.",
    body: ["This draft must never appear in public pages, category archives or search results."],
    authorId: "auth-1",
    authorName: "D2J Editorial Desk",
    publishedAt: "2026-10-26",
    updatedAt: "2026-10-26",
    artTheme: "campus",
    verification: "D",
    status: "Draft",
    views: 0,
  },
];

const DEFAULT_OPPORTUNITIES: Opportunity[] = [
  {
    id: "opp-1",
    slug: "chevening-2027-28",
    title: "Chevening Scholarships 2027/28",
    provider: "UK Government (Foreign, Commonwealth and Development Office)",
    type: "Scholarship",
    summary: "A UK-government-funded scholarship for study in the UK.",
    eligibility: "Set by Chevening. Check the official eligibility criteria and your country page before applying.",
    benefits: "See the official site for exactly what is covered.",
    deadline: "6 October 2026, 11:00 UTC (12:00 noon in Nigeria). Applications are now closed.",
    officialUrl: "https://chevening.org/application-timeline",
    sourceName: "Chevening Official Website",
    openClosedStatus: "Closed",
    lastVerified: "25 October 2026",
    notes:
      "According to Chevening’s published timeline, applications opened on 4 August 2026 and closed on 6 October 2026. Dates for the next cycle have not been checked.",
    workflowStatus: "Published",
  },
  {
    id: "opp-2",
    slug: "commonwealth-masters-2027-28",
    title: "Commonwealth Master’s Scholarships 2027/28",
    provider: "Commonwealth Scholarship Commission in the UK",
    type: "Scholarship",
    summary:
      "UK government scholarships for full-time taught master’s study in the UK, for candidates from eligible low and middle income Commonwealth countries.",
    eligibility:
      "Candidates apply through a nominating body. The CSC does not accept direct applications for these scholarships.",
    benefits: "See the official page for what the award covers.",
    deadline: "Not confirmed in the official text we checked. Third-party sources report 20 October 2026 at 16:00 BST, which has passed.",
    officialUrl: "https://cscuk.fcdo.gov.uk/masters",
    sourceName: "Commonwealth Scholarship Commission",
    openClosedStatus: "Closed (deadline unconfirmed)",
    lastVerified: "25 October 2026",
    notes:
      "The official page confirms applications for 2027/28 opened and that outcomes are expected by July 2027. Nominating agencies can set earlier deadlines. Check the official page for the current status.",
    workflowStatus: "Published",
  },
  {
    id: "opp-3",
    slug: "commonwealth-shared-2027-28",
    title: "Commonwealth Shared Scholarships 2027/28",
    provider: "Commonwealth Scholarship Commission in the UK",
    type: "Scholarship",
    summary: "Scholarships for study in the UK beginning in September or October 2027.",
    eligibility:
      "Only applicants from the eligible countries listed on the official page can apply. Check whether your country is listed. Candidates must also apply and secure admission to a UK university course.",
    benefits: "See the official page for what is covered.",
    deadline: "Applications open on Tuesday 10 November 2026. The closing date was not shown in the text we checked.",
    officialUrl: "https://cscuk.fcdo.gov.uk/shared",
    sourceName: "Commonwealth Scholarship Commission",
    openClosedStatus: "Upcoming",
    lastVerified: "25 October 2026",
    notes: "Applications are made through CSC Central and cannot be edited after submitting.",
    workflowStatus: "Published",
  },
];

const DEFAULT_QAS: ScholarQuestion[] = [
  {
    id: "qa-1",
    slug: "where-should-a-beginner-start-with-quran-study",
    topic: "Qur’an and Tafsir",
    subject: "Demo question: Where should a beginner start with Qur’an study?",
    questionText: "Sample question text with personal details removed.",
    publicQuestionSummary: "Placeholder answer summary. A reviewed response from a qualified scholar will appear here.",
    anonymousPreference: true,
    consentGiven: true,
    submittedAt: "2026-01-15",
    status: "Published",
    answerText: [
      "Placeholder response, not a ruling. Reviewed scholarly content will replace this. This demonstration record contains no real fatwa, verse, Hadith or citation.",
      "Longer answers use short paragraphs, subheadings and lists in the same reading column as articles.",
    ],
    references: ["[Reference 1, checked by the reviewer]", "[Reference 2, checked by the reviewer]"],
    scholarReviewerName: "[Name and verified credentials, when supplied]",
    editorApproverName: "[Editor, date]",
    reviewedAt: "2026-01-18",
    publishedAt: "2026-01-20",
    isDemo: true,
  },
  {
    id: "qa-2",
    slug: "how-can-i-stay-consistent-with-daily-worship-during-exams",
    topic: "Worship and Daily Practice",
    subject: "Demo question: How can I stay consistent with daily worship during exams?",
    questionText: "Sample question text with personal details removed.",
    publicQuestionSummary: "Placeholder answer summary. A reviewed response will appear here.",
    anonymousPreference: true,
    consentGiven: true,
    submittedAt: "2026-01-14",
    status: "Published",
    answerText: [
      "Placeholder response, not a ruling. Reviewed scholarly content will replace this. This demonstration record contains no real fatwa, verse, Hadith or citation.",
    ],
    references: ["[References checked by the reviewer]"],
    scholarReviewerName: "[Name and verified credentials, when supplied]",
    editorApproverName: "[Editor, date]",
    reviewedAt: "2026-01-16",
    publishedAt: "2026-01-17",
    isDemo: true,
  },
  {
    id: "qa-3",
    slug: "how-do-i-choose-a-reliable-islamic-study-resource",
    topic: "Faith and Spirituality",
    subject: "Demo question: How do I choose a reliable Islamic study resource?",
    questionText: "Sample question text with personal details removed.",
    publicQuestionSummary: "Placeholder answer summary. A reviewed response will appear here.",
    anonymousPreference: true,
    consentGiven: true,
    submittedAt: "2026-01-10",
    status: "Published",
    answerText: [
      "Placeholder response, not a ruling. Reviewed scholarly content will replace this. This demonstration record contains no real fatwa, verse, Hadith or citation.",
    ],
    references: ["[References checked by the reviewer]"],
    scholarReviewerName: "[Name and verified credentials, when supplied]",
    editorApproverName: "[Editor, date]",
    reviewedAt: "2026-01-12",
    publishedAt: "2026-01-13",
    isDemo: true,
  },
];

const DEFAULT_USERS: User[] = [
  {
    id: "usr-admin",
    name: "D-Path to Jannah Super Admin",
    email: process.env.D2J_ADMIN_EMAIL || "admin@dpathtojannah.com",
    role: "SUPER_ADMIN",
    title: "Super Administrator",
    passwordHash: hashPassword(process.env.D2J_ADMIN_PASSWORD || "Dpath1Admin2026!"),
    active: true,
    isSuperAdmin: true,
    permissions: getDefaultPermissionsForRole("SUPER_ADMIN"),
    allowedCategories: ["ALL"],
  },
  {
    id: "usr-sodiq",
    name: "Sodiq Lawal",
    email: "lawalsodiq915@gmail.com",
    role: "ADMINISTRATOR",
    title: "Managing Editor",
    passwordHash: hashPassword("Sodiq1995!"),
    active: true,
    isSuperAdmin: false,
    permissions: getDefaultPermissionsForRole("ADMINISTRATOR"),
    allowedCategories: ["ALL"],
  },
  {
    id: "usr-yahaya",
    name: "Mr. Yahaya Badru",
    email: "abiodunbadru4u@gmail.com",
    role: "ADMINISTRATOR",
    title: "Managing Editor",
    passwordHash: hashPassword("Dpath002Admin2026!"),
    active: true,
    isSuperAdmin: false,
    permissions: getDefaultPermissionsForRole("ADMINISTRATOR"),
    allowedCategories: ["ALL"],
  },
  {
    id: "usr-qudus",
    name: "Qudus Ojomo",
    email: "ojomoabiola@gmail.com",
    role: "ADMINISTRATOR",
    title: "Managing Editor",
    passwordHash: hashPassword("Dpath003Admin2026!"),
    active: true,
    isSuperAdmin: false,
    permissions: getDefaultPermissionsForRole("ADMINISTRATOR"),
    allowedCategories: ["ALL"],
  },
  {
    id: "usr-habeeb",
    name: "Habeeb Gidado",
    email: "gidadohabib1@gmail.com",
    role: "ADMINISTRATOR",
    title: "Managing Editor",
    passwordHash: hashPassword("Dpath003Admin2026!"),
    active: true,
    isSuperAdmin: false,
    permissions: getDefaultPermissionsForRole("ADMINISTRATOR"),
    allowedCategories: ["ALL"],
  },
  {
    id: "usr-khaleel",
    name: "Ibraheem Mogaji",
    email: "khaleeltasnan@gmail.com",
    role: "EDITOR",
    title: "Editor",
    passwordHash: hashPassword("Dpath001Admin2026!"),
    active: true,
    isSuperAdmin: false,
    permissions: getDefaultPermissionsForRole("EDITOR"),
    allowedCategories: ["ALL"],
  },
  {
    id: "usr-editor",
    name: "Editorial Lead",
    email: process.env.D2J_EDITOR_EMAIL || "editor@d2jmediahub.local",
    role: "EDITOR",
    title: "Editor-in-Chief",
    passwordHash: hashPassword(process.env.D2J_EDITOR_PASSWORD || "D2J_Editor_Secure_2026!"),
    active: true,
    isSuperAdmin: false,
    permissions: getDefaultPermissionsForRole("EDITOR"),
    allowedCategories: ["ALL"],
  },
  {
    id: "usr-contrib",
    name: "Campus Correspondent",
    email: process.env.D2J_CONTRIBUTOR_EMAIL || "contributor@d2jmediahub.local",
    role: "CONTRIBUTOR",
    title: "Student Reporter",
    passwordHash: hashPassword(process.env.D2J_CONTRIBUTOR_PASSWORD || "D2J_Contrib_Secure_2026!"),
    active: true,
    isSuperAdmin: false,
    permissions: getDefaultPermissionsForRole("CONTRIBUTOR"),
    allowedCategories: ["campus", "news"],
  },
  {
    id: "usr-scholar",
    name: "Scholar Reviewer",
    email: process.env.D2J_SCHOLAR_EMAIL || "scholar@d2jmediahub.local",
    role: "SCHOLAR",
    title: "Specialist Islamic Reviewer",
    passwordHash: hashPassword(process.env.D2J_SCHOLAR_PASSWORD || "D2J_Scholar_Secure_2026!"),
    active: true,
    isSuperAdmin: false,
    permissions: getDefaultPermissionsForRole("SCHOLAR"),
    allowedCategories: ["islam"],
  },
];

const DEFAULT_ACTIVITY_LOGS: AdminActivityLog[] = [
  {
    id: "log-seed-1",
    actorId: "usr-admin",
    actorName: "D2J Super Administrator",
    actorEmail: "admin@d2jmediahub.local",
    actorRole: "SUPER_ADMIN",
    action: "Published Article",
    targetType: "article",
    targetId: "art-1",
    targetTitle: "MSSN Lagos names new leadership and outlines priorities for students",
    statusChange: "Approved → Published",
    details: "Verified primary Voice of Nigeria source report and published to Campus & News desk.",
    superAdminReviewStatus: "Approved",
    superAdminReviewNote: "Source link and verification badge confirmed.",
    reviewedBySuperAdmin: "D2J Super Administrator",
    reviewedAt: "2026-10-28",
    createdAt: "2026-10-28T10:15:00Z",
  },
  {
    id: "log-seed-2",
    actorId: "usr-editor",
    actorName: "Editorial Lead",
    actorEmail: "editor@d2jmediahub.local",
    actorRole: "EDITOR",
    action: "Verified & Published Opportunity",
    targetType: "opportunity",
    targetId: "opp-1",
    targetTitle: "PTDF Overseas Postgraduate Scholarship Scheme",
    statusChange: "Source Verification → Published",
    details: "Checked official PTDF scholarship portal URL and eligibility criteria.",
    superAdminReviewStatus: "Pending Review",
    createdAt: "2026-10-28T14:20:00Z",
  },
  {
    id: "log-seed-3",
    actorId: "usr-scholar",
    actorName: "Scholar Reviewer",
    actorEmail: "scholar@d2jmediahub.local",
    actorRole: "SCHOLAR",
    action: "Reviewed Ask a Scholar Question",
    targetType: "scholar_qa",
    targetId: "qa-1",
    targetTitle: "Balancing university examinations with daily obligatory prayers",
    statusChange: "Scholar Review → Approved Public Answer",
    details: "Reviewed fiqh references and prepared public educational summary for editorial sign-off.",
    superAdminReviewStatus: "Pending Review",
    createdAt: "2026-10-28T16:45:00Z",
  },
];

const DEFAULT_COMMENTS: ArticleComment[] = [
  {
    id: "cmt-seed-1",
    articleId: "art-1",
    articleSlug: "mssn-lagos-names-new-leadership-and-outlines-priorities-for-students",
    articleTitle: "MSSN Lagos names new leadership and outlines priorities for students",
    authorName: "Abdullah Lawal",
    locationOrCampus: "UNILAG Chapter",
    content:
      "Barakallahu feekum to the outgoing and incoming executives. Focusing on academic tutorials and welfare support on campus is exactly what students need right now.",
    createdAt: "2026-10-28T11:30:00Z",
    status: "Approved",
  },
];

const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "D-Path to Jannah Media Hub",
  shortName: "D2J Media Hub",
  tagline: "Voice in propagation of the truth",
  breakingNewsEnabled: true,
  breakingNewsText:
    "Standard Bearers Islamic Organization opens registration for 2026 Holiday Islamic Course (24–28 Dec, Ile-Ife)",
  breakingNewsUrl:
    "/news/campus/standard-bearers-islamic-organization-opens-registration-for-2026-holiday-islamic-course-in-ile-ife",
  newsletterProviderConfigured: false,
  newsletterProviderName: "Pending Provider Configuration",
  officialEmail: "[Official email address, to be supplied]",
  businessEmail: "[Business enquiries contact, to be supplied]",
  officeLocation: "[Office location, only if officially supplied]",
  socialLinks: {
    facebook: "#",
    x: "#",
    whatsapp: "#",
  },
};

const TMP_DB_PATH = path.join(os.tmpdir(), "d2j-media-hub-db.json");
let memoryDbCache: DatabaseSchema | null = null;
let lastSupabaseSyncAt = 0;

function normalizeDatabaseSchema(parsed: DatabaseSchema): DatabaseSchema {
  if (!Array.isArray(parsed.deletedArticleIds)) {
    parsed.deletedArticleIds = [];
  }
  if (Array.isArray(parsed.authors)) {
    for (const authId of ["auth-lukman-raimi", "auth-abdulghanyy-animashaun"]) {
      const seedAuth = DEFAULT_AUTHORS.find((a) => a.id === authId);
      if (seedAuth && !parsed.authors.some((a) => a.id === authId)) {
        parsed.authors.push({ ...seedAuth });
      }
    }
  }
  if (Array.isArray(parsed.articles)) {
    for (const seedId of [
      "art-such-is-life-truth-has-prevailed-animashaun-2026",
      "art-great-ife-anthem-oau-50th-convocation-olasupo-ojo-2026",
      "art-israel-attacks-gaza-west-bank-eisenkot-government-2026",
      "art-netanyahu-era-ends-gadi-eisenkot-israel-pm-2026",
      "art-jamb-registrar-segun-aina-wounds-to-wings-lukman-raimi-2026",
      "art-hon-iyepe-masterclass-debunking-misinformation-lukman-raimi-2026",
      "art-hon-iyepe-clarifications-allegations-mudeer-markaz-2026",
      "art-student-accommodation-scarcity-rental-fraud-nigeria-2026",
      "art-osun-odour-governor-adeleke-uniosun-investigation-2026",
      "art-sofiyyah-tayo-oau-pharmacy-distinction-interview-2026",
      "art-eniola-oluwatosin-jamiu-oau-pharmacy-distinction-2026",
      "art-1796133737704",
      "art-men-of-fajr-new-campaign-old-obligation-2026",
      "art-men-of-fajr-awakening-algeria-2026",
      "art-kingsley-coman-embraces-islam-2026",
      "art-hon-iyepe-rebuke-political-opportunism-lukman-raimi-2026",
      "art-1795967751140",
      "art-1795602609830",
      "art-from-fear-to-eloquence-lukman-raimi",
      "art-sb-cmp-2026-results",
      "art-back-to-campus-avoid-distractions-2026",
      "art-ui-unilag-jamb-masters-2026",
      "art-sb-hic-2026",
    ]) {
      const seedArt = DEFAULT_ARTICLES.find((a) => a.id === seedId);
      if (!seedArt) continue;
      const existingArt = parsed.articles.find((a) => a.id === seedId);
      if (!existingArt && !parsed.deletedArticleIds.includes(seedId)) {
        parsed.articles = [seedArt, ...parsed.articles];
      } else if (existingArt && seedId === "art-1795602609830") {
        existingArt.slug = seedArt.slug;
        existingArt.featured = true;
        if (!existingArt.featuredImage || existingArt.featuredImage.startsWith("data:image/")) {
          existingArt.featuredImage = seedArt.featuredImage;
        }
      } else if (existingArt && seedId === "art-sb-cmp-2026-results") {
        existingArt.slug = seedArt.slug;
        existingArt.category = seedArt.category;
        if (!existingArt.featuredImage) {
          existingArt.featuredImage = seedArt.featuredImage;
        }
        if (!existingArt.sourceUrl) {
          existingArt.sourceUrl = seedArt.sourceUrl;
          existingArt.sourceName = seedArt.sourceName;
          existingArt.contentBlocks = seedArt.contentBlocks;
          existingArt.body = seedArt.body;
        }
      } else if (existingArt && seedId === "art-ui-unilag-jamb-masters-2026") {
        if (!existingArt.featuredImage) {
          existingArt.featuredImage = seedArt.featuredImage;
        }
        const hasImgBlock = (existingArt.contentBlocks || []).some((b) => Boolean(b.imageUrl));
        if (!hasImgBlock) {
          existingArt.contentBlocks = seedArt.contentBlocks;
        }
      }
    }
    // Unpublish all demo articles (verification === "D" or Demo: prefix)
    parsed.articles = parsed.articles.map((a) => {
      if (a.verification === "D" || /^demo(\s+opinion)?:/i.test(a.title || "")) {
        return { ...a, status: "Draft", featured: false };
      }
      return a;
    });
    if (parsed.deletedArticleIds.length > 0) {
      const delSet = new Set(parsed.deletedArticleIds);
      parsed.articles = parsed.articles.filter((a) => !delSet.has(a.id));
    }
    // Deduplicate older auto-suffixed duplicate of From Fear to Eloquence (art-1795521295139)
    parsed.articles = parsed.articles.filter((a) => a.id !== "art-1795521295139");
  }
  if (Array.isArray(parsed.scholarQuestions)) {
    parsed.scholarQuestions = parsed.scholarQuestions.map((q) => {
      if (q.isDemo || /^demo\s+question:/i.test(q.subject || "")) {
        return { ...q, status: "Editorial Screening" };
      }
      return q;
    });
  }
  if (Array.isArray(parsed.users)) {
    const oldAdminHash = hashPassword("D2J_Admin_Secure_2026!");
    parsed.users = parsed.users.map((u) => {
      const isSuper = Boolean(u.isSuperAdmin || u.id === "usr-admin" || u.role === "SUPER_ADMIN");
      const effectiveRole: UserRole = isSuper && u.id === "usr-admin" ? "SUPER_ADMIN" : u.role;
      const updatedEmail =
        u.id === "usr-admin" &&
        (u.email === "admin@d2jmediahub.local" || u.email === "lawalsodiq915@gmail.com")
          ? (process.env.D2J_ADMIN_EMAIL || "admin@dpathtojannah.com").toLowerCase().trim()
          : u.email;
      const updatedHash =
        u.id === "usr-admin" && u.passwordHash === oldAdminHash
          ? hashPassword(process.env.D2J_ADMIN_PASSWORD || "Dpath1Admin2026!")
          : u.passwordHash;
      return {
        ...u,
        email: updatedEmail,
        passwordHash: updatedHash,
        role: effectiveRole,
        isSuperAdmin: isSuper,
        permissions:
          Array.isArray(u.permissions) && u.permissions.length > 0
            ? u.permissions
            : getDefaultPermissionsForRole(effectiveRole),
        allowedCategories:
          Array.isArray(u.allowedCategories) && u.allowedCategories.length > 0
            ? u.allowedCategories
            : ["ALL"],
      };
    });
    const requiredStaffIds = ["usr-sodiq", "usr-yahaya", "usr-qudus", "usr-habeeb", "usr-khaleel"];
    for (const staffId of requiredStaffIds) {
      const seedUser = DEFAULT_USERS.find((u) => u.id === staffId);
      if (!seedUser) continue;
      const existing = parsed.users.find(
        (u) => u.email.toLowerCase() === seedUser.email.toLowerCase() || u.id === seedUser.id
      );
      if (!existing) {
        parsed.users.push({ ...seedUser });
      }
    }
  }
  if (!Array.isArray(parsed.activityLogs)) {
    parsed.activityLogs = DEFAULT_ACTIVITY_LOGS;
  }
  if (!Array.isArray(parsed.comments)) {
    parsed.comments = DEFAULT_COMMENTS;
  }
  if (!Array.isArray(parsed.advertisements)) {
    parsed.advertisements = [];
  } else {
    const todayIso = new Date().toISOString().slice(0, 10);
    parsed.advertisements = parsed.advertisements.map((ad) => {
      if (ad.status === "Active" && ad.endDate && ad.endDate < todayIso) {
        return { ...ad, status: "Expired" };
      }
      return ad;
    });
  }
  if (!Array.isArray(parsed.analyticsRollups)) {
    parsed.analyticsRollups = [];
  }
  if (parsed.settings && parsed.settings.showPublicArticleViews === undefined) {
    parsed.settings.showPublicArticleViews = true;
  }
  if (parsed.settings && parsed.settings.adsenseEnabled === undefined) {
    parsed.settings.adsenseEnabled = false;
  }
  if (
    parsed.settings &&
    (parsed.settings.breakingNewsUrl === "/news/campus/mssn-lagos-new-leadership" ||
      parsed.settings.breakingNewsUrl ===
        "/news/campus/mssn-lagos-names-new-leadership-and-outlines-priorities-for-students" ||
      parsed.settings.breakingNewsText ===
        "MSSN Lagos names new leadership and outlines priorities for students")
  ) {
    parsed.settings.breakingNewsText =
      "Standard Bearers Islamic Organization opens registration for 2026 Holiday Islamic Course (24–28 Dec, Ile-Ife)";
    parsed.settings.breakingNewsUrl =
      "/news/campus/standard-bearers-islamic-organization-opens-registration-for-2026-holiday-islamic-course-in-ile-ife";
  }
  return parsed;
}

export function readDb(): DatabaseSchema {
  if (memoryDbCache && isSupabaseConfigured() && Date.now() - lastSupabaseSyncAt < 10000) {
    return memoryDbCache;
  }

  // If running on a read-only serverless filesystem where TMP_DB_PATH was already written, read from TMP_DB_PATH first
  const activePath = fs.existsSync(TMP_DB_PATH) ? TMP_DB_PATH : DB_PATH;

  if (!fs.existsSync(activePath)) {
    const initial: DatabaseSchema = normalizeDatabaseSchema({
      articles: DEFAULT_ARTICLES,
      categories: DEFAULT_CATEGORIES,
      authors: DEFAULT_AUTHORS,
      opportunities: DEFAULT_OPPORTUNITIES,
      scholarQuestions: DEFAULT_QAS,
      storySubmissions: [],
      contactSubmissions: [],
      media: [
        {
          id: "med-1",
          filename: "logo.webp",
          url: "/logo.webp",
          caption: "Official D2J Media Hub Logo",
          credit: "D-Path to Jannah Media Hub",
          uploadedAt: "2026-10-25",
          uploadedBy: "System",
        },
      ],
      users: DEFAULT_USERS,
      activityLogs: DEFAULT_ACTIVITY_LOGS,
      settings: DEFAULT_SETTINGS,
    });
    writeDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(activePath, "utf8");
    const parsed = normalizeDatabaseSchema(JSON.parse(raw) as DatabaseSchema);
    memoryDbCache = parsed;
    return parsed;
  } catch {
    const fallback = normalizeDatabaseSchema({
      articles: DEFAULT_ARTICLES,
      categories: DEFAULT_CATEGORIES,
      authors: DEFAULT_AUTHORS,
      opportunities: DEFAULT_OPPORTUNITIES,
      scholarQuestions: DEFAULT_QAS,
      storySubmissions: [],
      contactSubmissions: [],
      media: [],
      users: DEFAULT_USERS,
      activityLogs: DEFAULT_ACTIVITY_LOGS,
      settings: DEFAULT_SETTINGS,
    });
    memoryDbCache = fallback;
    return fallback;
  }
}

/**
 * Synchronises in-memory & local cache from Supabase PostgreSQL when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are configured.
 * Safe to call in async Route Handlers and Server Components before `readDb()`.
 */
export async function ensureDbSynced(): Promise<DatabaseSchema> {
  const localFallback = readDb();
  if (!isSupabaseConfigured()) {
    return localFallback;
  }
  try {
    const remoteState = await loadStateFromSupabase(localFallback);
    if (remoteState) {
      const normalized = normalizeDatabaseSchema(remoteState);
      memoryDbCache = normalized;
      lastSupabaseSyncAt = Date.now();
      writeLocalCacheOnly(normalized);
      return normalized;
    }
  } catch {
    // Fallback to local state if network fails
  }
  return localFallback;
}

function writeLocalCacheOnly(data: DatabaseSchema): void {
  const serialized = JSON.stringify(data, null, 2);
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, serialized, "utf8");
  } catch {
    try {
      fs.writeFileSync(TMP_DB_PATH, serialized, "utf8");
    } catch {
      // Ignore if tmp is also unavailable
    }
  }
}

export function writeDb(data: DatabaseSchema): void {
  const normalized = normalizeDatabaseSchema(data);
  memoryDbCache = normalized;
  lastSupabaseSyncAt = Date.now();
  writeLocalCacheOnly(normalized);
  if (isSupabaseConfigured()) {
    void saveStateToSupabase(normalized, false);
  }
}

export async function writeDbAsync(
  data: DatabaseSchema
): Promise<{ persistedToCloud: boolean; cloudConfigured: boolean }> {
  const normalized = normalizeDatabaseSchema(data);
  memoryDbCache = normalized;
  lastSupabaseSyncAt = Date.now();
  writeLocalCacheOnly(normalized);
  const cloudConfigured = isSupabaseConfigured();
  if (cloudConfigured) {
    const ok = await saveStateToSupabase(normalized, false);
    return { persistedToCloud: ok, cloudConfigured: true };
  }
  return { persistedToCloud: false, cloudConfigured: false };
}

// Public-safe query helpers (NEVER return drafts, demo content, or private submissions)
export function getPublishedArticles(category?: string): Article[] {
  const db = readDb();
  const list = db.articles.filter((a) => a.status === "Published" && a.verification !== "D");
  const filtered = category ? list.filter((a) => a.category === category) : list;
  return filtered.sort((a, b) => {
    return a.publishedAt < b.publishedAt ? 1 : -1;
  });
}

export function getPublishedArticleBySlug(slug: string): Article | undefined {
  const db = readDb();
  const exact = db.articles.find(
    (a) => (a.slug === slug || a.id === slug) && a.status === "Published" && a.verification !== "D"
  );
  if (exact) return exact;
  // Also allow matching without or with trailing 4-digit timestamp suffix or hyphenated da-wah vs dawah
  const normalizeSlug = (s: string) =>
    decodeURIComponent(String(s || ""))
      .trim()
      .toLowerCase()
      .replace(/-\d{4}$/, "")
      .replace(/da-wah/g, "dawah")
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");
  const targetNorm = normalizeSlug(slug);
  return db.articles.find((a) => {
    if (a.status !== "Published" || a.verification === "D") return false;
    const cand = normalizeSlug(a.slug);
    if (cand === targetNorm) return true;
    return (
      targetNorm.length >= 24 &&
      (cand.startsWith(targetNorm) || targetNorm.startsWith(cand))
    );
  });
}

export function getApprovedCommentsForArticle(articleId: string, articleSlug?: string): ArticleComment[] {
  const db = readDb();
  const list = Array.isArray(db.comments) ? db.comments : [];
  return list
    .filter(
      (c) =>
        c.status === "Approved" &&
        (c.articleId === articleId || (articleSlug && c.articleSlug === articleSlug))
    )
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function getPublishedOpportunities(): Opportunity[] {
  const db = readDb();
  return db.opportunities.filter((o) => o.workflowStatus === "Published");
}

export function getPublishedOpportunityBySlug(slug: string): Opportunity | undefined {
  const db = readDb();
  return db.opportunities.find((o) => o.slug === slug && o.workflowStatus === "Published");
}

export function getPublishedScholarAnswers(): ScholarQuestion[] {
  const db = readDb();
  return db.scholarQuestions
    .filter((q) => q.status === "Published" && !q.isDemo)
    .map((q) => ({
      ...q,
      // Strip private contact info from public responses
      email: undefined,
      displayName: q.anonymousPreference ? undefined : q.displayName,
    }));
}

export function getPublishedScholarAnswerBySlug(slug: string): ScholarQuestion | undefined {
  const answers = getPublishedScholarAnswers();
  return answers.find((q) => q.slug === slug || q.id === slug);
}

export function getCategories(): Category[] {
  return readDb().categories;
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return readDb().categories.find((c) => c.slug === slug);
}

export function getSiteSettings(): SiteSettings {
  return readDb().settings;
}

export function getActiveAdvertisements(
  placement?: AdPlacement,
  categorySlug?: string
): Advertisement[] {
  const db = readDb();
  const list = Array.isArray(db.advertisements) ? db.advertisements : [];
  const todayIso = new Date().toISOString().slice(0, 10);
  return list.filter((ad) => {
    if (ad.status !== "Active") return false;
    if (ad.startDate && ad.startDate > todayIso) return false;
    if (ad.endDate && ad.endDate < todayIso) return false;
    if (placement && ad.placement !== placement) return false;
    if (
      categorySlug &&
      Array.isArray(ad.targetCategories) &&
      ad.targetCategories.length > 0 &&
      !ad.targetCategories.includes("ALL") &&
      !ad.targetCategories.includes(categorySlug)
    ) {
      return false;
    }
    return true;
  });
}

export const getDb = readDb;
export const saveDb = writeDb;

