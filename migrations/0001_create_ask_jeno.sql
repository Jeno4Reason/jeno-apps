CREATE TABLE questions (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  email TEXT NOT NULL CHECK (length(email) BETWEEN 3 AND 254),
  category TEXT NOT NULL CHECK (
    category IN (
      'General',
      'Jeno Music',
      'Swara',
      'Bug Report',
      'Feature Request',
      'Collaboration',
      'Other'
    )
  ),
  question TEXT NOT NULL CHECK (length(question) BETWEEN 3 AND 2000),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'answered', 'archived')),
  answer_draft TEXT NOT NULL DEFAULT '' CHECK (length(answer_draft) <= 5000),
  public_answer TEXT CHECK (public_answer IS NULL OR length(public_answer) BETWEEN 1 AND 5000),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  published_at TEXT,
  CHECK (
    (status = 'answered' AND public_answer IS NOT NULL AND published_at IS NOT NULL)
    OR (status != 'answered' AND public_answer IS NULL AND published_at IS NULL)
  )
) STRICT;

CREATE INDEX questions_public_order ON questions (status, published_at DESC, id DESC);
CREATE INDEX questions_admin_order ON questions (status, created_at DESC);

CREATE TABLE submission_rate_limits (
  key_hash TEXT PRIMARY KEY NOT NULL,
  window_start INTEGER NOT NULL,
  request_count INTEGER NOT NULL CHECK (request_count > 0)
) STRICT;
