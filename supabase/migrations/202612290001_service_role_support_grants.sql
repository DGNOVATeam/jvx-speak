GRANT USAGE ON SCHEMA core_learning TO service_role;
GRANT ALL ON TABLE core_learning.support_threads TO service_role;
GRANT ALL ON TABLE core_learning.support_messages TO service_role;
GRANT ALL ON TABLE core_learning.lesson_progress TO service_role;
GRANT ALL ON TABLE core_learning.daily_presence TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA core_learning TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA core_learning TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA core_learning GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA core_learning GRANT ALL ON SEQUENCES TO service_role;
