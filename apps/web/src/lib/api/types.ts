/**
 * Tipos das respostas da API. Campos em snake_case vêm direto do banco
 * (Prisma); campos em camelCase são calculados pela API.
 */

export type PersonRole = "MINISTRY" | "ASSISTANT" | "GUARDIAN" | "LAMB";
export type Gender = "MALE" | "FEMALE";
export type RecordStatus = "A" | "I";
export type ReactionType = "HEART" | "CLAP";
export type QuizState = "DRAFT" | "ACTIVE" | "CLOSED";
export type RecitativeGroup = "FIRST" | "SECOND" | "THIRD" | "FOURTH";
/** Contato conferido pelo admin na confirmação manual de conta. */
export type ContactChannel = "EMAIL" | "WHATSAPP";
export type GuardianRelationship =
  | "FATHER"
  | "MOTHER"
  | "GRANDFATHER"
  | "GRANDMOTHER"
  | "LEGAL_GUARDIAN"
  | "OTHER";
export type ImageAuthorizationStatus = "AUTHORIZED" | "NOT_AUTHORIZED";

export type CongregationRef = { id: number; name: string };

// ---------------------------------------------------------------- Auth

export type AuthUser = {
  id: number;
  personId: number;
  username: string;
  isSystemAdmin: boolean;
  preferredName: string;
  fullName: string;
  role: PersonRole;
  gender: Gender;
  birthDate: string;
  congregation: CongregationRef;
};

export type SessionResponse = {
  accessToken: string;
  user: AuthUser;
};

export type CodeResponse = {
  message: string;
  /** Só fora de produção. */
  developmentCode?: string;
};

export type MessageResponse = { message: string };

// ---------------------------------------------------------------- Me

export type MyProfile = {
  account: {
    id: number;
    username: string;
    isSystemAdmin: boolean;
    emailVerifiedAt: string | null;
    whatsappVerifiedAt: string | null;
    createdAt: string;
  };
  person: {
    id: number;
    fullName: string;
    preferredName: string;
    role: PersonRole;
    gender: Gender;
    birthDate: string;
    age: number;
    email: string | null;
    whatsapp: string | null;
    street: string | null;
    number: string | null;
    complement: string | null;
    district: string | null;
    city: string | null;
    state: string | null;
    zipCode: string | null;
    congregation: CongregationRef;
  };
  /** Números do topo do perfil. */
  stats: {
    posts: number;
    reactionsReceived: number;
    reactionsGiven: number;
  };
  imageAuthorization: {
    canAuthorizeSelf: boolean;
    status: ImageAuthorizationStatus;
    acceptedAt: string | null;
    termsVersion: string | null;
  };
};

export type Dependent = {
  personId: number;
  fullName: string;
  preferredName: string;
  birthDate: string;
  age: number;
  relationship: GuardianRelationship;
  canGuardianAuthorize: boolean;
  imageAuthorization: {
    status: ImageAuthorizationStatus;
    acceptedAt: string | null;
  };
};

// ---------------------------------------------------------------- Congregations

export type Congregation = {
  id: number;
  name: string;
  street: string | null;
  number: string | null;
  complement: string | null;
  district: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  status: RecordStatus;
  created_at: string;
  updated_at: string;
  _count?: { people: number };
};

// ---------------------------------------------------------------- People / accounts

export type AccountSummary = {
  id: number;
  username: string;
  is_system_admin: boolean;
  email_verified_at: string | null;
  whatsapp_verified_at: string | null;
  status: RecordStatus;
  created_at: string;
};

type PersonBase = {
  id: number;
  congregation_id: number;
  role: PersonRole;
  gender: Gender;
  full_name: string;
  preferred_name: string;
  birth_date: string;
  age: number;
  email: string | null;
  whatsapp: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  district: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  notes: string | null;
  status: RecordStatus;
  created_at: string;
  updated_at: string;
  congregations: CongregationRef;
  account: AccountSummary | null;
};

export type PersonListItem = PersonBase & {
  imageAuthorization: {
    status: ImageAuthorizationStatus;
    acceptedAt: string | null;
  };
};

export type PersonSummary = {
  id: number;
  full_name: string;
  preferred_name: string;
  birth_date: string;
  status: RecordStatus;
};

export type PersonDetail = PersonBase & {
  guardians: {
    id: number;
    child_person_id: number;
    guardian_person_id: number;
    relationship: GuardianRelationship;
    status: RecordStatus;
    guardian: PersonSummary;
  }[];
  dependents: {
    id: number;
    child_person_id: number;
    relationship: GuardianRelationship;
    child: PersonSummary;
  }[];
  imageAuthorization: {
    status: ImageAuthorizationStatus;
    acceptedAt: string | null;
    termsVersion: string | null;
    authorizedBy: {
      id: number;
      full_name: string;
      preferred_name: string;
    } | null;
    requiresGuardian: boolean;
  };
};

export type PersonPayload = {
  congregationId: number;
  role: PersonRole;
  gender: Gender;
  fullName: string;
  preferredName: string;
  birthDate: string;
  email?: string | null;
  whatsapp?: string | null;
  street?: string | null;
  number?: string | null;
  complement?: string | null;
  district?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  notes?: string | null;
  status?: RecordStatus;
};

export type AccountListItem = AccountSummary & {
  person_id: number;
  person: {
    id: number;
    full_name: string;
    preferred_name: string;
    role: PersonRole;
    status: RecordStatus;
    congregations: CongregationRef;
  };
  lastSeenAt: string | null;
};

// ---------------------------------------------------------------- Posts / media

export type UserRef = {
  id: number;
  username: string;
  person: {
    id: number;
    full_name: string;
    preferred_name: string;
    role?: PersonRole;
    congregations?: CongregationRef;
  };
};

export type PostMedia = {
  id: number;
  position: number;
  media: {
    id: number;
    original_filename: string;
    mime_type: string;
    size_bytes: number;
    status: RecordStatus;
    url: string | null;
  };
};

export type Post = {
  id: number;
  author_user_id: number;
  congregation_id: number | null;
  caption: string | null;
  status: RecordStatus;
  created_at: string;
  updated_at: string;
  users: UserRef;
  congregations: CongregationRef | null;
  post_reactions: {
    id: number;
    user_id: number;
    reaction_type: ReactionType;
    created_at: string;
  }[];
  post_media: PostMedia[];
  reactionCounts: Record<ReactionType, number>;
  reactionTotal: number;
  myReaction: ReactionType | null;
  canManage: boolean;
  commentCount: number;
  /** Data até quando está fixado no topo (só enquanto vale). */
  pinnedUntil: string | null;
  /** Ministério/Auxiliar da congregação do post, ou Admin. */
  canPin: boolean;
};

export type PostComment = {
  id: number;
  postId: number;
  body: string;
  createdAt: string;
  author: { id: number; name: string; role: PersonRole };
  canDelete: boolean;
  canReport: boolean;
};

export type CommentsPage = {
  items: PostComment[];
  hasMore: boolean;
};

export type NotificationType =
  | "POST_COMMENT"
  | "POST_REACTION"
  | "QUIZ_PUBLISHED"
  | "CONTENT_HIDDEN"
  | "REPORT_CREATED"
  | "PINNED_NOTICE"
  | "BIRTHDAY"
  | "EVENT_REMINDER_WEEK"
  | "EVENT_REMINDER_DAY"
  | "EVENT_REMINDER_HOUR"
  | "POLL_CREATED"
  | "INVITE_REQUEST";

export type AppNotification = {
  id: number;
  type: NotificationType;
  entityType:
    | "post"
    | "quiz"
    | "report"
    | "person"
    | "event"
    | "poll"
    | "invite_request"
    | null;
  entityId: number | null;
  preview: string | null;
  readAt: string | null;
  createdAt: string;
  actor: { id: number; name: string } | null;
};

export type ReportTargetType = "POST" | "COMMENT";

export type ReportReason =
  "OFFENSIVE" | "INAPPROPRIATE" | "SPAM" | "PRIVACY" | "OTHER";

export type ReportStatus = "PENDING" | "HIDDEN" | "KEPT";

export type ReportGroup = {
  targetType: ReportTargetType;
  targetId: number;
  reportsCount: number;
  lastReportedAt: string;
  resolvedAt: string | null;
  resolvedBy: string | null;
  reasons: Partial<Record<ReportReason, number>>;
  reports: {
    id: number;
    reason: ReportReason;
    details: string | null;
    createdAt: string;
    reporterName: string;
  }[];
  target: {
    postId: number;
    authorUserId: number;
    authorName: string;
    text: string | null;
    active: boolean;
    mediaCount: number;
  } | null;
};

export type UploadUrlResponse = {
  storageKey: string;
  uploadUrl: string;
  expiresIn: number;
  requiredHeaders: Record<string, string>;
};

export type MediaRecord = {
  id: number;
  storage_key: string;
  original_filename: string;
  mime_type: string;
  size_bytes: number;
};

// ---------------------------------------------------------------- Quizzes

export type QuizListItem = {
  id: number;
  title: string;
  description: string | null;
  quiz_state: QuizState;
  max_attempts: number;
  created_by_user_id: number;
  created_at: string;
  updated_at: string;
  users: UserRef;
  questionCount: number;
  totalPoints: number;
  /** Respondidas + canceladas. */
  myAttemptsCount: number;
  /** Canceladas (saiu do quiz antes de terminar). */
  myCancelledCount: number;
  myBestScore: number | null;
  myBestCorrectAnswers: number | null;
  canManage: boolean;
};

export type QuizOption = {
  id: number;
  option_text: string;
  position: number;
  /** Só para quem gerencia o quiz (rascunho). */
  is_correct?: boolean;
};

export type QuizQuestion = {
  id: number;
  question_text: string;
  points: number;
  position: number;
  quiz_options: QuizOption[];
};

export type QuizDetail = Omit<QuizListItem, "users"> & {
  quiz_questions: QuizQuestion[];
};

export type QuizStructurePayload = {
  questions: {
    questionText: string;
    points: number;
    position: number;
    options: { optionText: string; isCorrect: boolean; position: number }[];
  }[];
};

export type AttemptResult = {
  id: number;
  quizId: number;
  attemptNumber: number;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  totalPoints: number;
  attemptsRemaining: number;
  createdAt: string;
};

export type MyAttempt = {
  id: number;
  score: number;
  correct_answers: number;
  total_questions: number;
  congregation_id: number;
  created_at: string;
};

export type AttemptDetail = {
  id: number;
  quizId: number;
  quizTitle: string;
  quizState: QuizState;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  totalPoints: number;
  createdAt: string;
  attemptsUsed: number;
  maxAttempts: number;
  correctAnswersRevealed: boolean;
  answers: {
    questionId: number;
    questionText: string;
    position: number;
    points: number;
    pointsAwarded: number;
    isCorrect: boolean;
    selectedOptionId: number;
    correctOptionId: number | null;
    options: { id: number; optionText: string; position: number }[];
  }[];
};

export type QuizRankingEntry = {
  position: number;
  attemptId: number;
  user: UserRef;
  congregationId: number;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  createdAt: string;
};

export type GeneralRankingEntry = {
  position: number;
  userId: number;
  totalScore: number;
  totalCorrectAnswers: number;
  quizzesCount: number;
  user: UserRef | null;
};

export type GeneralRanking = {
  congregationId: number | null;
  totalParticipants: number;
  items: GeneralRankingEntry[];
  me: GeneralRankingEntry | null;
};

// ---------------------------------------------------------------- Recitatives

export type Recitative = {
  id: number;
  name: string;
  group_number: RecitativeGroup;
  bible_book: string;
  bible_chapter: number;
  bible_verse: string;
  /** Do verso... (nulo em registros antigos com formato livre) */
  verse_start: number | null;
  /** ...ao verso */
  verse_end: number | null;
  gender: Gender;
  congregation_id: number;
  created_by_user_id: number;
  recitative_date: string;
  after_text: string | null;
  reciters_count: number | null;
  created_at: string;
  updated_at: string;
  congregations: CongregationRef;
  users: UserRef;
};

export type RecitativePayload = {
  name: string;
  groupNumber: RecitativeGroup;
  bibleBook: string;
  bibleChapter: number;
  verseStart: number;
  verseEnd: number | null;
  gender: Gender;
  congregationId?: number;
  recitativeDate: string;
  afterText?: string | null;
  recitersCount?: number | null;
};

// ---------------------------------------------------------------- Audit

export type AuditLog = {
  id: number;
  user_id: number | null;
  action: string;
  entity_type: string | null;
  entity_id: number | null;
  metadata: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
  users: UserRef | null;
};

export type Paginated<T> = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  items: T[];
};
