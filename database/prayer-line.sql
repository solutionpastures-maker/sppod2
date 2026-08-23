-- Prayer Line feature tables
-- Run in Supabase SQL editor after schema-complete.sql

-- Active session config (admin manages via spadmin / service role)
CREATE TABLE IF NOT EXISTS prayer_line_config (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL DEFAULT 'Night Prayer Line',
    description TEXT,
    google_meet_url TEXT NOT NULL,
    session_starts_at TIMESTAMP WITH TIME ZONE NOT NULL,
    design_image_url TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_prayer_line_config_active ON prayer_line_config(is_active, session_starts_at DESC);

-- User-submitted prayer requests
CREATE TABLE IF NOT EXISTS prayer_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    firebase_uid VARCHAR(255) NOT NULL,
    text TEXT NOT NULL,
    is_anonymous BOOLEAN DEFAULT false,
    status VARCHAR(50) DEFAULT 'visible' CHECK (status IN ('visible', 'flagged', 'removed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_prayer_requests_created_at ON prayer_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_prayer_requests_status ON prayer_requests(status);

-- Community comments on the prayer line
CREATE TABLE IF NOT EXISTS prayer_line_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    firebase_uid VARCHAR(255) NOT NULL,
    text TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'visible' CHECK (status IN ('visible', 'flagged', 'removed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_prayer_line_comments_created_at ON prayer_line_comments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_prayer_line_comments_status ON prayer_line_comments(status);

DROP TRIGGER IF EXISTS update_prayer_line_config_updated_at ON prayer_line_config;
CREATE TRIGGER update_prayer_line_config_updated_at BEFORE UPDATE ON prayer_line_config
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_prayer_requests_updated_at ON prayer_requests;
CREATE TRIGGER update_prayer_requests_updated_at BEFORE UPDATE ON prayer_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_prayer_line_comments_updated_at ON prayer_line_comments;
CREATE TRIGGER update_prayer_line_comments_updated_at BEFORE UPDATE ON prayer_line_comments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE prayer_line_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE prayer_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE prayer_line_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read prayer line config" ON prayer_line_config;
CREATE POLICY "Public read prayer line config" ON prayer_line_config
    FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Public read prayer requests" ON prayer_requests;
CREATE POLICY "Public read prayer requests" ON prayer_requests
    FOR SELECT USING (status = 'visible');

DROP POLICY IF EXISTS "Public read prayer line comments" ON prayer_line_comments;
CREATE POLICY "Public read prayer line comments" ON prayer_line_comments
    FOR SELECT USING (status = 'visible');

DROP POLICY IF EXISTS "Users create prayer requests" ON prayer_requests;
CREATE POLICY "Users create prayer requests" ON prayer_requests
    FOR INSERT WITH CHECK (
        auth.jwt() ->> 'firebase_uid' IS NOT NULL AND
        auth.jwt() ->> 'firebase_uid' = firebase_uid
    );

DROP POLICY IF EXISTS "Users delete own prayer requests" ON prayer_requests;
CREATE POLICY "Users delete own prayer requests" ON prayer_requests
    FOR DELETE USING (auth.jwt() ->> 'firebase_uid' = firebase_uid);

DROP POLICY IF EXISTS "Users create prayer line comments" ON prayer_line_comments;
CREATE POLICY "Users create prayer line comments" ON prayer_line_comments
    FOR INSERT WITH CHECK (
        auth.jwt() ->> 'firebase_uid' IS NOT NULL AND
        auth.jwt() ->> 'firebase_uid' = firebase_uid
    );

DROP POLICY IF EXISTS "Users delete own prayer line comments" ON prayer_line_comments;
CREATE POLICY "Users delete own prayer line comments" ON prayer_line_comments
    FOR DELETE USING (auth.jwt() ->> 'firebase_uid' = firebase_uid);

-- Admin writes use service role (bypasses RLS)
DROP POLICY IF EXISTS "Admin write prayer line config" ON prayer_line_config;
CREATE POLICY "Admin write prayer line config" ON prayer_line_config FOR ALL USING (false);

DROP POLICY IF EXISTS "Admin write prayer requests" ON prayer_requests;
CREATE POLICY "Admin write prayer requests" ON prayer_requests FOR ALL USING (false);

DROP POLICY IF EXISTS "Admin write prayer line comments" ON prayer_line_comments;
CREATE POLICY "Admin write prayer line comments" ON prayer_line_comments FOR ALL USING (false);

-- Enable realtime for design updates (run in Supabase dashboard if needed):
-- ALTER PUBLICATION supabase_realtime ADD TABLE prayer_line_config;
