import os
from pathlib import Path
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise ValueError("Supabase credentials are missing from .env")

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

SONGS_FOLDER = Path("static/songs")
BUCKET_NAME = "jiva-songs"

songs = list(SONGS_FOLDER.glob("*"))

uploaded = 0
failed = 0

print(f"Found {len(songs)} files. Starting upload...\n")

for song in songs:
    if not song.is_file():
        continue

    try:
        with open(song, "rb") as file:
            supabase.storage.from_(BUCKET_NAME).upload(
                path=song.name,
                file=file,
                file_options={
                    "content-type": "audio/mpeg",
                    "upsert": "true"
                }
            )

        uploaded += 1
        print(f"SUCCESS: {song.name}")

    except Exception as error:
        failed += 1
        print(f"FAILED: {song.name} - {error}")

print("\n========== UPLOAD SUMMARY ==========")
print(f"Uploaded: {uploaded}")
print(f"Failed: {failed}")
print("====================================")