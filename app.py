import os

import psycopg
from psycopg.rows import dict_row

from dotenv import load_dotenv

from flask import (
    Flask,
    render_template,
    request,
    redirect,
    session,
    flash,
    jsonify
)

from flask_bcrypt import Bcrypt

from werkzeug.utils import secure_filename

from googleapiclient.discovery import build

from supabase import create_client


# =====================================
#       LOAD ENVIRONMENT VARIABLES
# =====================================

load_dotenv()


# =====================================
#             FLASK CONFIG
# =====================================

app = Flask(__name__)

app.secret_key = os.getenv("SECRET_KEY")

bcrypt = Bcrypt(app)


# =====================================
#           SUPABASE STORAGE
# =====================================

supabase = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_SERVICE_ROLE_KEY")
)

BUCKET_NAME = "jiva-songs"


# =====================================
#              YOUTUBE API
# =====================================

youtube = build(
    "youtube",
    "v3",
    developerKey=os.getenv("YOUTUBE_API_KEY")
)


# =====================================
#          DATABASE CONNECTION
# =====================================

def get_db():

    database_url = os.getenv("DATABASE_URL")

    if not database_url:

        raise RuntimeError(
            "DATABASE_URL environment variable is missing"
        )

    return psycopg.connect(
        database_url,
        row_factory=dict_row
    )


# =====================================
#              MUSIC CONFIG
# =====================================

ALLOWED_EXTENSIONS = {
    "mp3",
    "wav",
    "ogg",
    "m4a",
    "flac"
}


def allowed_file(filename):

    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower()
        in ALLOWED_EXTENSIONS
    )


# =====================================
#          LOAD SUPABASE SONGS
# =====================================

def load_songs():

    songs = []

    try:

        files = supabase.storage.from_(
            BUCKET_NAME
        ).list()

        for file in sorted(
            files,
            key=lambda x: x["name"].lower()
        ):

            filename = file["name"]

            if allowed_file(filename):

                public_url = supabase.storage.from_(
                    BUCKET_NAME
                ).get_public_url(filename)

                songs.append({

                    "name": os.path.splitext(filename)[0],

                    "filename": filename,

                    "url": public_url

                })

    except Exception as e:

        print(
            "Supabase Storage Error:",
            repr(e)
        )

    return songs


# =====================================
#                  HOME
# =====================================

@app.route("/")
def home():

    songs = load_songs()

    return render_template(
        "index.html",
        songs=songs,
        user=session.get("user")
    )


# =====================================
#                 SIGNUP
# =====================================

@app.route("/signup", methods=["GET", "POST"])
def signup():

    if request.method == "POST":

        name = request.form["name"]

        email = request.form["email"]

        password = request.form["password"]

        hashed = bcrypt.generate_password_hash(
            password
        ).decode("utf-8")

        try:

            with get_db() as conn:

                user = conn.execute(
                    "SELECT * FROM users WHERE email = %s",
                    (email,)
                ).fetchone()

                if user:

                    flash(
                        "Email already exists. Please Login."
                    )

                    return redirect("/signup")

                conn.execute(
                    """
                    INSERT INTO users(name, email, password)
                    VALUES (%s, %s, %s)
                    """,
                    (name, email, hashed)
                )

            flash("Signup Successful")

            return redirect("/login")

        except psycopg.Error as e:

            print(
                "Signup Database Error:",
                repr(e)
            )

            flash(
                "Something went wrong. Please try again."
            )

    return render_template("signup.html")


# =====================================
#                  LOGIN
# =====================================

@app.route("/login", methods=["GET", "POST"])
def login():

    if request.method == "POST":

        email = request.form["email"]

        password = request.form["password"]

        try:

            with get_db() as conn:

                user = conn.execute(
                    "SELECT * FROM users WHERE email = %s",
                    (email,)
                ).fetchone()

            if user and bcrypt.check_password_hash(
                user["password"],
                password
            ):

                session["user"] = {

                    "id": user["id"],

                    "name": user["name"],

                    "email": user["email"]

                }

                return redirect("/")

            flash("Invalid Email or Password")

        except psycopg.Error as e:

            print(
                "Login Database Error:",
                repr(e)
            )

            flash(
                "Unable to login. Please try again."
            )

    return render_template("login.html")


# =====================================
#                 LOGOUT
# =====================================

@app.route("/logout")
def logout():

    session.clear()

    return redirect("/")


# =====================================
#              DELETE SONGS
# =====================================

@app.route("/delete/<filename>")
def delete(filename):

    filename = secure_filename(filename)

    # Existing local-file deletion behavior.
    # This does not delete songs from Supabase Storage.

    path = os.path.join(
        "static",
        "songs",
        filename
    )

    if os.path.exists(path):

        os.remove(path)

    return redirect("/")


# =====================================
#            FORGOT PASSWORD
# =====================================

@app.route("/forgot-password", methods=["GET", "POST"])
def forgot_password():

    if request.method == "POST":

        email = request.form["email"]

        password = request.form["password"]

        hashed = bcrypt.generate_password_hash(
            password
        ).decode("utf-8")

        try:

            with get_db() as conn:

                user = conn.execute(
                    "SELECT * FROM users WHERE email = %s",
                    (email,)
                ).fetchone()

                if not user:

                    flash("Email not registered")

                    return redirect("/forgot-password")

                conn.execute(
                    """
                    UPDATE users
                    SET password = %s
                    WHERE email = %s
                    """,
                    (hashed, email)
                )

            flash("Password Updated Successfully")

            return redirect("/login")

        except psycopg.Error as e:

            print(
                "Password Update Error:",
                repr(e)
            )

            flash(
                "Unable to update password. Please try again."
            )

    return render_template("forgot_password.html")


# =====================================
#             YOUTUBE SEARCH
# =====================================

@app.route("/youtube-search")
def youtube_search():

    query = request.args.get("q")

    if not query:

        return jsonify([])

    try:

        request_api = youtube.search().list(

            q=query + " official audio OR official video",

            part="snippet",

            maxResults=10,

            type="video"

        )

        response = request_api.execute(
            num_retries=3
        )

        songs = []

        for item in response["items"]:

            songs.append({

                "title": item["snippet"]["title"],

                "channel": item["snippet"]["channelTitle"],

                "thumbnail": item["snippet"]["thumbnails"]["medium"]["url"],

                "videoId": item["id"]["videoId"]

            })

        return jsonify(songs)

    except Exception as e:

        print(
            "YouTube Error:",
            repr(e)
        )

        return jsonify([])


# =====================================
#               RUN APP
# =====================================

if __name__ == "__main__":

    app.run(debug=True)