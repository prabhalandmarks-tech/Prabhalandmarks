-- Official Prabha Landmarks social media accounts (only filled where an admin has not set one).
INSERT INTO app_settings (setting_key, setting_value) VALUES
    ('facebook_url', 'https://www.facebook.com/share/1AMLndUccv/'),
    ('instagram_url', 'https://www.instagram.com/prabhalandmarks'),
    ('youtube_url', 'https://www.youtube.com/@prabhalandmarks')
ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value
WHERE app_settings.setting_value IS NULL OR app_settings.setting_value = '';
