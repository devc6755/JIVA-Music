from googleapiclient.discovery import build
import os
import sqlite3

from flask import session, flash

from flask_bcrypt import Bcrypt



from dotenv import load_dotenv
import os

from flask import Flask, render_template, request, redirect, url_for
from flask import jsonify

from werkzeug.utils import secure_filename

load_dotenv()
youtube = build(
    "youtube",
    "v3",
    developerKey=os.getenv("YOUTUBE_API_KEY")
)



app = Flask(__name__)

app.secret_key = os.getenv("SECRET_KEY") or "jiva_secret_key"

bcrypt = Bcrypt(app)
def get_db():

    conn = sqlite3.connect("users.db")

    conn.row_factory = sqlite3.Row

    return conn


conn = get_db()

conn.execute("""

CREATE TABLE IF NOT EXISTS users(

id INTEGER PRIMARY KEY AUTOINCREMENT,

name TEXT,

email TEXT UNIQUE,

password TEXT

)

""")

conn.commit()

conn.close()





SONG_FOLDER = os.path.join("static", "songs")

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

        and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
    )


def load_songs():

    songs = []

    if not os.path.exists(SONG_FOLDER):
        os.makedirs(SONG_FOLDER)

    for file in sorted(os.listdir(SONG_FOLDER)):

        if allowed_file(file):

            songs.append({
                "name": os.path.splitext(file)[0],
                "filename": file,
                "url": f"/static/songs/{file}"
            })

    return songs

@app.route("/")
def home():

    songs = load_songs()
    print("Songs:", songs)
    return render_template(
    "index.html",
    songs=songs,
    user=session.get("user")

)

@app.route("/signup",methods=["GET","POST"])
def signup():

    if request.method=="POST":

        name=request.form["name"]

        email=request.form["email"]

        password=request.form["password"]

        conn=get_db()

        user=conn.execute(

            "SELECT * FROM users WHERE email=?",

            (email,)

        ).fetchone()

        if user:

            flash("Email already exists. Please Login.")

            return redirect("/signup")

        hashed=bcrypt.generate_password_hash(password).decode("utf-8")

        conn.execute(

            "INSERT INTO users(name,email,password) VALUES(?,?,?)",

            (name,email,hashed)

        )

        conn.commit()

        conn.close()

        flash("Signup Successful")

        return redirect("/login")

    return render_template("signup.html")


@app.route("/login",methods=["GET","POST"])

def login():

    if request.method=="POST":

        email=request.form["email"]

        password=request.form["password"]

        conn=get_db()

        user=conn.execute(

            "SELECT * FROM users WHERE email=?",

            (email,)

        ).fetchone()

        conn.close()

        if user and bcrypt.check_password_hash(

            user["password"],

            password

        ):

            session["user"]=dict(user)

            return redirect("/")

        flash("Invalid Email or Password")

    return render_template("login.html")


@app.route("/logout")

def logout():

    session.clear()

    return redirect("/")
@app.route("/upload", methods=["GET", "POST"])
def upload():

    if request.method == "POST":

        if "file" not in request.files:
            return redirect(url_for("home"))

        files = request.files.getlist("file")

        for file in files:

            if file.filename == "":
                continue

            if allowed_file(file.filename):

                filename = secure_filename(file.filename)

                file.save(
                    os.path.join(
                        SONG_FOLDER,
                        filename
                    )
                )

        return redirect(url_for("home"))

    return render_template("upload.html")


@app.route("/delete/<filename>")
def delete(filename):

    filename = secure_filename(filename)

    path = os.path.join(
        SONG_FOLDER,
        filename
    )

    if os.path.exists(path):
        os.remove(path)

    return redirect(url_for("home"))

@app.route("/forgot-password", methods=["GET","POST"])
def forgot_password():

    if request.method=="POST":

        email=request.form["email"]
        password=request.form["password"]

        conn=get_db()

        user=conn.execute(
            "SELECT * FROM users WHERE email=?",
            (email,)
        ).fetchone()

        if not user:

            flash("Email not registered")
            conn.close()
            return redirect("/forgot-password")

        hashed=bcrypt.generate_password_hash(password).decode("utf-8")

        conn.execute(
            "UPDATE users SET password=? WHERE email=?",
            (hashed,email)
        )

        conn.commit()
        conn.close()

        flash("Password Updated Successfully")

        return redirect("/login")

    return render_template("forgot_password.html")


from flask import jsonify

@app.route("/youtube-search")
def youtube_search():

    query = request.args.get("q")

    if not query:
        return jsonify([])

    request_api = youtube.search().list(
    q=query + " official audio OR official video",
    part="snippet",
    maxResults=10,
    type="video"
)
    print(os.getenv("YOUTUBE_API_KEY"))
    try:
        response = request_api.execute(num_retries=3)
    except Exception as e:
        print("YouTube Error:", repr(e))
        return jsonify([])

    songs = []

    for item in response["items"]:
        songs.append({
            "title": item["snippet"]["title"],
            "channel": item["snippet"]["channelTitle"],
            "thumbnail": item["snippet"]["thumbnails"]["medium"]["url"],
            "videoId": item["id"]["videoId"]
        })

    return jsonify(songs)

if __name__ == "__main__":
    app.run(debug=True)

