export const JOB_STATUSES = ['saved', 'applied', 'assessment', 'interview', 'offer', 'rejected', 'withdrawn'] as const;
export const JOB_TYPES = ['internship', 'full_time', 'part_time', 'contract', 'other'] as const;
export const WORK_MODES = ['onsite', 'hybrid', 'remote', 'unknown'] as const;
export const COMP_STATUSES = ['paid', 'unpaid', 'unknown'] as const;
export const CERT_STATUSES = ['wishlist', 'planned', 'enrolled', 'in_progress', 'exam_scheduled', 'completed', 'dropped'] as const;
export const COST_STATUSES = ['free', 'paid', 'financial_aid', 'unknown'] as const;
export const CERT_FORMATS = ['online', 'in_person', 'hybrid', 'unknown'] as const;
export const TODO_STATUSES = ['todo', 'doing', 'done'] as const;
export const PRIORITIES = ['low', 'medium', 'high'] as const;
export const ROLES = ['admin', 'demo'] as const;
export const ADMIN_CAPABILITIES = ['settings', 'gmail', 'inbox', 'setting', 'suggestion'] as const;
export const ENTITIES = ['job', 'certification', 'todo'] as const;
export const CREATED_FROM = ['manual', 'text', 'voice', 'image', 'url', 'email'] as const;
export const TODO_CREATED_FROM = ['manual', 'text', 'voice', 'image'] as const;
export const DEADLINE_BADGES = ['none', 'closed', 'critical', 'soon', 'ok'] as const;
export const TODO_VIEWS = ['done', 'backlog', 'overdue', 'today', 'upcoming'] as const;
export const SUGGESTION_TYPES = ['status_update', 'new_job'] as const;
export const SUGGESTION_STATES = ['pending', 'accepted', 'dismissed'] as const;
export const ACTION_OPS = ['create', 'update', 'delete', 'setting'] as const;
export const ACTION_LOG_ENTITIES = [...ENTITIES, 'setting', 'suggestion'] as const;
export const GMAIL_EVENTS = ['application_confirmation', 'assessment_invite', 'interview_invite', 'rejection', 'offer', 'job_alert', 'other'] as const;
export const GMAIL_QUERY = 'newer_than:7d (application OR applied OR interview OR assessment OR "thank you for applying" OR unfortunately OR "offer" OR internship OR "job alert" OR "new jobs")';
export const AI_CREATE_SOURCES = ['text', 'voice', 'image', 'url'] as const;
export const CHAT_ROLES = ['user', 'assistant'] as const;
export const AI_INTENTS = ['act', 'query', 'chat'] as const;
export const AI_ACTIONS = ['update', 'delete', 'bulk_update', 'bulk_delete', 'append_note', 'undo_last', 'sync_gmail', 'update_setting', 'accept_suggestion', 'dismiss_suggestion'] as const;
export const AI_FIELD_SOURCES = ['url', 'image', 'voice', 'text'] as const;
export const AI_QUERY_SORTS = ['deadline', 'name', 'created'] as const;
export const AI_SETTING_KEYS = ['groundingEnabled', 'aiDailyLimit'] as const;
export const AI_SUGGESTION_DECISIONS = ['accept', 'dismiss'] as const;
export const CHAT_EXAMPLE_COMMANDS = ['Add Microsoft 2027 internships', 'Mark Contoso as applied', 'Move all overdue to-dos to tomorrow'] as const;
export const DEMO_CHAT_EXAMPLES = [
  ['Add this job screenshot', 'Review a job proposal with the details found in your screenshot.'],
  ['Mark Contoso as applied', 'Review a status change for your tracked Contoso role.'],
  ['Move all overdue to-dos to tomorrow', 'Review the matching tasks and their proposed new dates.'],
] as const;
export const TIMEZONE = 'Asia/Dhaka';
export const MAX_LIST = 500;
export const DEMO_TTL_HOURS = 24;
export const AUTH_MODES = ['user', 'cron', 'none'] as const;
export const CONTENT_TYPES = ['json', 'multipart'] as const;
export const ERROR_STATUSES = { VALIDATION: 400, UNAUTHENTICATED: 401, FORBIDDEN: 403, NOT_FOUND: 404, CONFLICT: 409, TOO_LARGE: 413, RATE_LIMITED: 429, INTERNAL: 500 } as const;
export type JobStatus = typeof JOB_STATUSES[number];
export type CertStatus = typeof CERT_STATUSES[number];
export type Role = typeof ROLES[number];
export type Entity = typeof ENTITIES[number];
export type CreatedFrom = typeof CREATED_FROM[number];

export const MAX_JOB_KEYWORDS = 20;
export const MAX_KEYWORD_LENGTH = 60;
export const REMOTE_SOURCES = ['Himalayas', 'We Work Remotely', 'Bdjobs', 'The CV Guy'] as const;
