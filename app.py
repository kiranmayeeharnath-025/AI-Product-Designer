from flask import Flask, request, jsonify, send_from_directory, session, redirect
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv
from google import genai

import sqlite3
import json
import os
from datetime import datetime


# ==========================================
# LOAD ENVIRONMENT
# ==========================================

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if GEMINI_API_KEY:
    gemini_client = genai.Client(api_key=GEMINI_API_KEY)
else:
    gemini_client = None


# ==========================================
# FLASK APP
# ==========================================

app = Flask(
    __name__,
    static_folder="public",
    static_url_path=""
)

app.secret_key = os.getenv(
    "FLASK_SECRET_KEY",
    "ai-product-designer-secret-key"
)


# ==========================================
# DATABASE
# ==========================================

DATABASE = "designs.db"


def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():

    conn = get_db()
    cursor = conn.cursor()

    # -------------------------------
    # USERS TABLE
    # -------------------------------

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)

    # -------------------------------
    # DESIGNS TABLE
    # -------------------------------

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS designs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            prompt TEXT NOT NULL,
            category TEXT,
            style TEXT,
            color TEXT,
            name TEXT,
            description TEXT,
            material TEXT,
            features TEXT,
            design_suggestions TEXT,
            design_process TEXT,
            image_path TEXT,
            created_at TEXT NOT NULL
        )
    """)

    # --------------------------------
    # MIGRATE OLD DATABASE
    # --------------------------------

    columns = [
        row["name"]
        for row in cursor.execute(
            "PRAGMA table_info(designs)"
        ).fetchall()
    ]

    required_columns = {
        "user_id": "INTEGER",
        "name": "TEXT",
        "description": "TEXT",
        "material": "TEXT",
        "features": "TEXT",
        "design_suggestions": "TEXT",
        "design_process": "TEXT"
    }

    for column, datatype in required_columns.items():

        if column not in columns:

            cursor.execute(
                f"ALTER TABLE designs ADD COLUMN {column} {datatype}"
            )

    conn.commit()
    conn.close()


init_db()


# ==========================================
# HELPER FUNCTIONS
# ==========================================

def login_required():

    if "user_id" not in session:
        return False

    return True


def extract_color_from_prompt(prompt):
    """Find a common requested color/finish in the user's prompt."""
    colors = [
        "matte black", "jet black", "black",
        "sky blue", "navy blue", "royal blue", "blue",
        "light green", "dark green", "green",
        "light pink", "hot pink", "pink",
        "rose gold", "gold", "silver",
        "white", "red", "orange", "yellow", "purple",
        "violet", "grey", "gray", "brown", "beige",
        "cream", "maroon", "teal", "cyan"
    ]

    prompt_lower = prompt.lower()

    # Prefer longer phrases such as "rose gold" or "matte black".
    for color_name in sorted(colors, key=len, reverse=True):
        if color_name in prompt_lower:
            return color_name.title()

    return "As requested"


def create_fallback_product(
    prompt,
    category,
    style,
    color
):

    product_name = prompt.strip().title()

    return {
        "name": product_name,
        "description":
            f"A {style.lower()} {category.lower()} product concept "
            f"based on the requirement: {prompt}. "
            f"The design uses {color.lower()} as the primary color.",
        "material":
            "Durable lightweight materials selected according "
            "to the product's intended use.",
        "features": [
            "User-friendly design",
            "Practical and functional structure",
            "Modern appearance",
            f"{color} color finish",
            "Easy to use and maintain"
        ],
        "designSuggestions": [
            "Keep the main controls simple and accessible.",
            "Use smooth edges and a comfortable shape.",
            "Maintain a clean and modern appearance."
        ],
        "designProcess": [
            "Understand the product requirement.",
            "Identify the main purpose and target users.",
            "Create the basic product shape and structure.",
            "Select suitable materials and components.",
            "Apply the requested color and visual style.",
            "Add useful features based on the requirement.",
            "Review the design for usability and appearance."
        ]
    }


def generate_product_with_ai(
    prompt,
    category,
    style,
    color
):

    if not gemini_client:

        return create_fallback_product(
            prompt,
            category,
            style,
            color
        )

    product_prompt = f"""
You are an AI product designer.

Create a detailed conceptual product design based on the user's requirement.

USER PRODUCT IDEA:
{prompt}

CATEGORY:
{category}

STYLE:
{style}

COLOR REQUIREMENT:
{color}

Important: If the user mentioned a specific color or finish in the product idea,
identify that exact color/finish and use it in the design. Do not invent a different color.

Return ONLY valid JSON.

Use exactly this structure:

{{
    "name": "Product name",
    "description": "Detailed but simple product description",
    "material": "Recommended materials",
    "features": [
        "Feature 1",
        "Feature 2",
        "Feature 3",
        "Feature 4"
    ],
    "designSuggestions": [
        "Design suggestion 1",
        "Design suggestion 2",
        "Design suggestion 3"
    ],
    "designProcess": [
        "Step 1",
        "Step 2",
        "Step 3",
        "Step 4",
        "Step 5",
        "Step 6"
    ]
}}

Important:
- Respect the user's requested color.
- Do not generate an image.
- Explain how a product designer could design the product.
- Make the process practical and easy to understand.
"""

    try:

        response = gemini_client.interactions.create(
            model="gemini-3.8-flash",
            input=product_prompt,
            response_format={
                "type": "text",
                "mime_type": "application/json"
            }
        )

        product_text = response.output_text

        product_data = json.loads(product_text)

        return product_data

    except Exception as error:

        print("Gemini error:", error)

        # Use fallback so the project still works
        return create_fallback_product(
            prompt,
            category,
            style,
            color
        )


# ==========================================
# PAGE ROUTES
# ==========================================

@app.route("/")
def home():

    if "user_id" not in session:
        return redirect("/login.html")

    return send_from_directory(
        app.static_folder,
        "index.html"
    )


@app.route("/login")
def login_page():

    if "user_id" in session:
        return redirect("/")

    return send_from_directory(
        app.static_folder,
        "login.html"
    )


@app.route("/register")
def register_page():

    if "user_id" in session:
        return redirect("/")

    return send_from_directory(
        app.static_folder,
        "register.html"
    )


@app.route("/history")
def history_page():

    if "user_id" not in session:
        return redirect("/login.html")

    return send_from_directory(
        app.static_folder,
        "history.html"
    )


@app.route("/design/<int:design_id>")
def design_page(design_id):

    if "user_id" not in session:
        return redirect("/login.html")

    return send_from_directory(
        app.static_folder,
        "design.html"
    )


# ==========================================
# REGISTER
# ==========================================

@app.route("/api/register", methods=["POST"])
def register():

    data = request.get_json()

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name or not email or not password:

        return jsonify({
            "success": False,
            "error": "All fields are required."
        }), 400

    if len(password) < 6:

        return jsonify({
            "success": False,
            "error": "Password must contain at least 6 characters."
        }), 400

    conn = get_db()

    existing = conn.execute(
        "SELECT id FROM users WHERE email = ?",
        (email,)
    ).fetchone()

    if existing:

        conn.close()

        return jsonify({
            "success": False,
            "error": "An account with this email already exists."
        }), 400

    hashed_password = generate_password_hash(
        password
    )

    cursor = conn.execute(
        """
        INSERT INTO users
        (name, email, password, created_at)
        VALUES (?, ?, ?, ?)
        """,
        (
            name,
            email,
            hashed_password,
            datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        )
    )

    user_id = cursor.lastrowid

    conn.commit()
    conn.close()

    session["user_id"] = user_id
    session["user_name"] = name

    return jsonify({
        "success": True
    })


# ==========================================
# LOGIN
# ==========================================

@app.route("/api/login", methods=["POST"])
def login():

    data = request.get_json()

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:

        return jsonify({
            "success": False,
            "error": "Email and password are required."
        }), 400

    conn = get_db()

    user = conn.execute(
        """
        SELECT *
        FROM users
        WHERE email = ?
        """,
        (email,)
    ).fetchone()

    conn.close()

    if not user:

        return jsonify({
            "success": False,
            "error": "Invalid email or password."
        }), 401

    if not check_password_hash(
        user["password"],
        password
    ):

        return jsonify({
            "success": False,
            "error": "Invalid email or password."
        }), 401

    session["user_id"] = user["id"]
    session["user_name"] = user["name"]

    return jsonify({
        "success": True,
        "name": user["name"]
    })


# ==========================================
# LOGOUT
# ==========================================

@app.route("/api/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "success": True
    })


# ==========================================
# CURRENT USER
# ==========================================

@app.route("/api/me")
def current_user():

    if "user_id" not in session:

        return jsonify({
            "logged_in": False
        })

    return jsonify({
        "logged_in": True,
        "id": session["user_id"],
        "name": session["user_name"]
    })


# ==========================================
# GENERATE DESIGN
# ==========================================

@app.route("/api/design", methods=["POST"])
def generate_design():

    if not login_required():

        return jsonify({
            "success": False,
            "error": "Please login first."
        }), 401

    data = request.get_json()

    prompt = data.get("prompt", "").strip()
    category = data.get("category", "Other")
    style = data.get("style", "Modern")

    # Color is taken from the user's product description.
    # No separate color picker is required.
    color = extract_color_from_prompt(prompt)

    if not prompt:

        return jsonify({
            "success": False,
            "error": "Please describe your product."
        }), 400

    product = generate_product_with_ai(
        prompt,
        category,
        style,
        color
    )

    conn = get_db()

    cursor = conn.execute(
        """
        INSERT INTO designs
        (
            user_id,
            prompt,
            category,
            style,
            color,
            name,
            description,
            material,
            features,
            design_suggestions,
            design_process,
            image_path,
            created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            session["user_id"],
            prompt,
            category,
            style,
            color,
            product.get("name", ""),
            product.get("description", ""),
            product.get("material", ""),
            json.dumps(
                product.get("features", [])
            ),
            json.dumps(
                product.get("designSuggestions", [])
            ),
            json.dumps(
                product.get("designProcess", [])
            ),
            None,
            datetime.now().strftime(
                "%Y-%m-%d %H:%M:%S"
            )
        )
    )

    design_id = cursor.lastrowid

    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "id": design_id,
        "name": product.get("name", ""),
        "description": product.get("description", ""),
        "material": product.get("material", ""),
        "features": product.get("features", []),
        "designSuggestions":
            product.get("designSuggestions", []),
        "designProcess":
            product.get("designProcess", []),
        "prompt": prompt,
        "category": category,
        "style": style,
        "color": color,
        "image": None
    })


# ==========================================
# USER HISTORY
# ==========================================

@app.route("/api/history")
def history():

    if not login_required():

        return jsonify({
            "error": "Please login first."
        }), 401

    conn = get_db()

    designs = conn.execute(
        """
        SELECT
            id,
            prompt,
            name,
            category,
            style,
            color,
            created_at
        FROM designs
        WHERE user_id = ?
        ORDER BY id DESC
        """,
        (session["user_id"],)
    ).fetchall()

    conn.close()

    result = []

    for design in designs:

        result.append({
            "id": design["id"],
            "prompt": design["prompt"],
            "name": design["name"],
            "category": design["category"],
            "style": design["style"],
            "color": design["color"],
            "created_at": design["created_at"]
        })

    return jsonify(result)


# ==========================================
# SINGLE DESIGN
# ==========================================

@app.route("/api/history/<int:design_id>")
def get_design(design_id):

    if not login_required():

        return jsonify({
            "error": "Please login first."
        }), 401

    conn = get_db()

    design = conn.execute(
        """
        SELECT *
        FROM designs
        WHERE id = ?
        AND user_id = ?
        """,
        (
            design_id,
            session["user_id"]
        )
    ).fetchone()

    conn.close()

    if not design:

        return jsonify({
            "success": False,
            "error": "Design not found."
        }), 404

    try:
        features = json.loads(
            design["features"] or "[]"
        )
    except:
        features = []

    try:
        suggestions = json.loads(
            design["design_suggestions"] or "[]"
        )
    except:
        suggestions = []

    try:
        process = json.loads(
            design["design_process"] or "[]"
        )
    except:
        process = []

    return jsonify({
        "success": True,
        "id": design["id"],
        "prompt": design["prompt"],
        "name": design["name"],
        "description": design["description"],
        "material": design["material"],
        "features": features,
        "designSuggestions": suggestions,
        "designProcess": process,
        "category": design["category"],
        "style": design["style"],
        "color": design["color"],
        "created_at": design["created_at"]
    })


# ==========================================
# DELETE DESIGN
# ==========================================

@app.route("/api/history/<int:design_id>", methods=["DELETE"])
def delete_design(design_id):

    if not login_required():

        return jsonify({
            "success": False,
            "error": "Please login first."
        }), 401

    conn = get_db()

    result = conn.execute(
        """
        DELETE FROM designs
        WHERE id = ?
        AND user_id = ?
        """,
        (
            design_id,
            session["user_id"]
        )
    )

    conn.commit()
    conn.close()

    if result.rowcount == 0:

        return jsonify({
            "success": False,
            "error": "Design not found."
        }), 404

    return jsonify({
        "success": True
    })


# ==========================================
# RUN
# ==========================================

if __name__ == "__main__":

    print("AI Product Designer running at:")
    print("http://127.0.0.1:3000")

    app.run(
        host="127.0.0.1",
        port=3000,
        debug=True
    )