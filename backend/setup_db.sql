-- Cria o banco vetremoto_dev caso nao exista
SELECT 'CREATE DATABASE vetremoto_dev OWNER postgres'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'vetremoto_dev')\gexec

-- Cria o usuario de aplicacao app_user (menos privilegiado)
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'app_user') THEN
    CREATE ROLE app_user LOGIN PASSWORD 'app_user_dev';
  END IF;
END
\$\$;
