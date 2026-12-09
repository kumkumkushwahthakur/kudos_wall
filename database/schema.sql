CREATE TABLE IF NOT EXISTS campuses (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    campus VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'member'
        CHECK (role IN ('member', 'campus_admin', 'org_admin')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tags (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS kudos (
    id SERIAL PRIMARY KEY,
    giver_id INTEGER NOT NULL REFERENCES users(id),
    receiver_id INTEGER NOT NULL REFERENCES users(id),
    message VARCHAR(280) NOT NULL
        CHECK (char_length(message) BETWEEN 10 AND 280),
    week_key VARCHAR(8) NOT NULL,
    is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
    withdrawn_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_no_self_kudos CHECK (giver_id <> receiver_id)
);

CREATE TABLE IF NOT EXISTS kudos_tags (
    kudos_id INTEGER REFERENCES kudos(id) ON DELETE CASCADE,
    tag_id INTEGER REFERENCES tags(id),
    PRIMARY KEY (kudos_id, tag_id)
);

CREATE TABLE IF NOT EXISTS reactions (
    id SERIAL PRIMARY KEY,
    kudos_id INTEGER NOT NULL REFERENCES kudos(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reaction_type VARCHAR(20) NOT NULL
        CHECK (reaction_type IN ('clap', 'fire', 'bulb', 'heart')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (kudos_id, user_id)
);

CREATE TABLE IF NOT EXISTS reports (
    id SERIAL PRIMARY KEY,
    kudos_id INTEGER NOT NULL REFERENCES kudos(id) ON DELETE CASCADE,
    reporter_id INTEGER NOT NULL REFERENCES users(id),
    reason VARCHAR(500) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (kudos_id, reporter_id)
);

CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kudos_id INTEGER REFERENCES kudos(id) ON DELETE SET NULL,
    notification_type VARCHAR(50) NOT NULL DEFAULT 'kudos_received',
    message VARCHAR(280) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS weekly_digests (
    id SERIAL PRIMARY KEY,
    week_key VARCHAR(8) NOT NULL,
    campus_name VARCHAR(100),
    total_kudos INTEGER NOT NULL DEFAULT 0,
    distinct_givers INTEGER NOT NULL DEFAULT 0,
    top_receivers JSONB NOT NULL DEFAULT '[]'::jsonb,
    top_givers JSONB NOT NULL DEFAULT '[]'::jsonb,
    tag_of_week VARCHAR(50),
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_org_digest
ON weekly_digests (week_key)
WHERE campus_name IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_campus_digest
ON weekly_digests (week_key, campus_name)
WHERE campus_name IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_kudos_week
ON kudos (week_key);

CREATE INDEX IF NOT EXISTS idx_kudos_receiver
ON kudos (receiver_id);

CREATE INDEX IF NOT EXISTS idx_kudos_giver
ON kudos (giver_id);

CREATE INDEX IF NOT EXISTS idx_notifications_user
ON notifications (user_id, created_at DESC);