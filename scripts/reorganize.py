import os
import shutil

ROOT = r"c:\Users\Pong dicky\Desktop\NN_web"

print("Starting architecture reorganization...")

# 1. Directories to create
frontend_dir = os.path.join(ROOT, "frontend")
backend_dir = os.path.join(ROOT, "backend")
database_dir = os.path.join(ROOT, "database")
sql_scripts_dir = os.path.join(ROOT, "database", "sql_scripts")
docs_dir = os.path.join(ROOT, "docs")

for d in [frontend_dir, database_dir, sql_scripts_dir, docs_dir]:
    os.makedirs(d, exist_ok=True)
    print(f"Created/verified directory: {d}")

# 2. Move server/ to backend/ first (to avoid conflict with other moves)
server_path = os.path.join(ROOT, "server")
if os.path.exists(server_path):
    try:
        shutil.move(server_path, backend_dir)
        print("✅ Renamed server/ -> backend/")
    except Exception as e:
        print(f"⚠️ Error renaming server/: {e}")

# 3. Files/folders to move to frontend/
frontend_items = [
    "src", "public", "package.json", "package-lock.json", 
    "vite.config.ts", "tailwind.config.ts", "postcss.config.js", 
    "tsconfig.json", "tsconfig.app.json", "tsconfig.node.json", 
    "index.html", ".env", ".env.example", "eslint.config.js", 
    "components.json", "vitest.config.ts", "node_modules", "capacitor.config.ts"
]

for item in frontend_items:
    src_path = os.path.join(ROOT, item)
    dst_path = os.path.join(frontend_dir, item)
    if os.path.exists(src_path):
        try:
            shutil.move(src_path, dst_path)
            print(f"✅ Moved {item} -> frontend/{item}")
        except Exception as e:
            print(f"⚠️ Error moving {item}: {e}")

# 4. Move database_scripts/ to database/sql_scripts/
db_scripts_old = os.path.join(ROOT, "database_scripts")
if os.path.exists(db_scripts_old):
    for item in os.listdir(db_scripts_old):
        src_path = os.path.join(db_scripts_old, item)
        dst_path = os.path.join(sql_scripts_dir, item)
        try:
            shutil.move(src_path, dst_path)
            print(f"✅ Moved database_scripts/{item} -> database/sql_scripts/{item}")
        except Exception as e:
            print(f"⚠️ Error moving database script {item}: {e}")
    try:
        os.rmdir(db_scripts_old)
        print("✅ Removed empty database_scripts/")
    except Exception as e:
        print(f"⚠️ Error removing database_scripts/: {e}")

# 5. Move supabase/ config and migrations to database/
supabase_old = os.path.join(ROOT, "supabase")
if os.path.exists(supabase_old):
    # Move migrations
    migrations_old = os.path.join(supabase_old, "migrations")
    if os.path.exists(migrations_old):
        try:
            shutil.move(migrations_old, os.path.join(database_dir, "migrations"))
            print("✅ Moved supabase/migrations -> database/migrations")
        except Exception as e:
            print(f"⚠️ Error moving migrations: {e}")
    # Move config.toml
    config_old = os.path.join(supabase_old, "config.toml")
    if os.path.exists(config_old):
        try:
            shutil.move(config_old, os.path.join(database_dir, "config.toml"))
            print("✅ Moved supabase/config.toml -> database/config.toml")
        except Exception as e:
            print(f"⚠️ Error moving config.toml: {e}")
    # Move functions if exists
    functions_old = os.path.join(supabase_old, "functions")
    if os.path.exists(functions_old):
        try:
            shutil.move(functions_old, os.path.join(database_dir, "functions"))
            print("✅ Moved supabase/functions -> database/functions")
        except Exception as e:
            print(f"⚠️ Error moving functions: {e}")
    # Remove empty supabase/
    try:
        shutil.rmtree(supabase_old)
        print("✅ Removed empty supabase/")
    except Exception as e:
        print(f"⚠️ Error removing supabase/: {e}")

# 6. Move HUONG_DAN.md to docs/
huong_dan_old = os.path.join(ROOT, "HUONG_DAN.md")
if os.path.exists(huong_dan_old):
    try:
        shutil.move(huong_dan_old, os.path.join(docs_dir, "HUONG_DAN.md"))
        print("✅ Moved HUONG_DAN.md -> docs/HUONG_DAN.md")
    except Exception as e:
        print(f"⚠️ Error moving HUONG_DAN.md: {e}")

# 7. Delete junk files/folders
junk_items = [
    os.path.join(ROOT, "frontend", "src", ".env"), # Empty .env inside src
    os.path.join(ROOT, "scripts", "fetch-keys.mjs"),
    os.path.join(ROOT, "scripts", "fetch-keys-test.mjs"),
    os.path.join(ROOT, "scripts", "test-db-connection.mjs"),
    os.path.join(ROOT, "scripts", "check-db.mjs"),
    os.path.join(ROOT, "BACKEND_FULL_CODE.md"),
    os.path.join(ROOT, "frontend", "dist"),
    os.path.join(ROOT, "frontend", "tsconfig.app.tsbuildinfo"),
    os.path.join(ROOT, "frontend", "tsconfig.node.tsbuildinfo"),
]

for junk in junk_items:
    if os.path.exists(junk):
        try:
            if os.path.isdir(junk):
                shutil.rmtree(junk)
            else:
                os.remove(junk)
            print(f"🗑️ Deleted junk: {junk}")
        except Exception as e:
            print(f"⚠️ Error deleting junk {junk}: {e}")

print("Reorganization completed successfully!")
