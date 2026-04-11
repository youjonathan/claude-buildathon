import os
from dotenv import load_dotenv
load_dotenv(override=True)
from flask import Flask, request, jsonify, send_from_directory
from state import state
from indexer import index_folder
from schema_builder import start_conversation, continue_conversation, generate_questions, build_schema_from_answers
from organizer import generate_plan
from executor import execute_action, execute_hands_off, undo_last
from query_engine import query

app = Flask(__name__, static_folder="static", static_url_path="")


@app.route("/")
def serve_index():
    return send_from_directory("static", "index.html")


@app.route("/api/state")
def get_state():
    return jsonify({
        "mode": state.mode,
        "threshold": state.confidence_threshold,
        "has_schema": state.schema is not None,
        "file_count": len(state.index),
        "action_count": len(state.action_log),
    })


@app.route("/api/index", methods=["POST"])
def index_files():
    data = request.json
    folder_path = data.get("folder_path")
    if not folder_path or not os.path.isdir(folder_path):
        return jsonify({"error": "Invalid folder path"}), 400
    folder_path = os.path.realpath(folder_path)
    state.folder_path = folder_path
    state.index = index_folder(folder_path)
    return jsonify({"file_count": len(state.index), "files": state.index})


@app.route("/api/schema/start", methods=["POST"])
def start_schema():
    if not state.index:
        return jsonify({"error": "Index files first"}), 400
    response_text, conversation = start_conversation(state.index)
    state.conversation = conversation
    return jsonify({"message": response_text, "schema": None})


@app.route("/api/schema/chat", methods=["POST"])
def schema_chat():
    data = request.json
    user_message = data.get("message", "")
    if len(user_message) > 10000:
        return jsonify({"error": "Message too long (max 10,000 characters)"}), 400
    response_text, schema = continue_conversation(state.conversation, user_message)
    if schema:
        state.schema = schema
    return jsonify({"message": response_text, "schema": schema})


@app.route("/api/organize", methods=["POST"])
def organize():
    if not state.schema:
        return jsonify({"error": "Build schema first"}), 400
    if not state.index:
        return jsonify({"error": "Index files first"}), 400
    state.plan = generate_plan(state.schema, state.index)
    return jsonify({"plan": state.plan, "count": len(state.plan)})


@app.route("/api/mode", methods=["POST"])
def set_mode():
    data = request.json
    state.mode = data.get("mode", "hands_on")
    state.confidence_threshold = data.get("threshold", 75)
    return jsonify({"mode": state.mode, "threshold": state.confidence_threshold})


@app.route("/api/execute/single", methods=["POST"])
def execute_single():
    data = request.json
    # Support direct action dict (from query results) or plan index
    if "action" in data:
        action = data["action"]
        if not isinstance(action, dict) or "source" not in action or "destination" not in action:
            return jsonify({"error": "Invalid action"}), 400
        result = execute_action(action, state.folder_path)
        state.index = index_folder(state.folder_path)
        return jsonify(result)
    action_index = data.get("index", 0)
    if not isinstance(action_index, int) or action_index < 0 or action_index >= len(state.plan):
        return jsonify({"error": "Invalid action index"}), 400
    action = state.plan[action_index]
    result = execute_action(action, state.folder_path)
    # Re-index so query engine sees current file locations
    state.index = index_folder(state.folder_path)
    return jsonify(result)


@app.route("/api/execute/auto", methods=["POST"])
def execute_auto():
    result = execute_hands_off(state.plan, state.folder_path, state.confidence_threshold)
    # Re-index so query engine sees current file locations
    state.index = index_folder(state.folder_path)
    return jsonify(result)


@app.route("/api/undo", methods=["POST"])
def undo():
    result = undo_last()
    return jsonify(result)


@app.route("/api/query", methods=["POST"])
def handle_query():
    data = request.json
    question = data.get("question", "")
    if not state.schema or not state.index:
        return jsonify({"error": "Index and schema required first"}), 400
    result = query(question, state.index, state.schema)
    # Don't auto-execute — return actions for the frontend to display with Execute buttons
    return jsonify(result)


@app.route("/api/schema/questions", methods=["POST"])
def schema_questions():
    """Generate yes/no questions based on the file index."""
    if not state.index:
        return jsonify({"error": "Index files first"}), 400
    questions = generate_questions(state.index)
    state.questions = questions
    state.qa_pairs = []
    return jsonify({"questions": questions})


@app.route("/api/schema/answer", methods=["POST"])
def schema_answer():
    """Accept an answer to a schema question. Returns schema after the last answer."""
    data = request.json
    question_index = data.get("question_index", -1)
    answer = data.get("answer", "")

    # Special case: question_index == -1 means "build schema now"
    if question_index == -1:
        schema = build_schema_from_answers(state.index, state.qa_pairs)
        state.schema = schema
        return jsonify({"schema": schema})

    # Record the answer
    if 0 <= question_index < len(state.questions):
        state.qa_pairs.append({
            "question": state.questions[question_index],
            "answer": answer,
        })

    # If this was the last question, build the schema
    if question_index >= len(state.questions) - 1:
        schema = build_schema_from_answers(state.index, state.qa_pairs)
        state.schema = schema
        return jsonify({"schema": schema})

    # More questions remain
    return jsonify({"schema": None, "next_question": question_index + 1})


if __name__ == "__main__":
    app.run(debug=True, port=8080, use_reloader=False)
