import os
from flask import Flask, request, jsonify, send_from_directory
from state import state
from indexer import index_folder
from schema_builder import start_conversation, continue_conversation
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
    action_index = data.get("index", 0)
    if action_index >= len(state.plan):
        return jsonify({"error": "No more actions"}), 400
    action = state.plan[action_index]
    result = execute_action(action, state.folder_path)
    return jsonify(result)


@app.route("/api/execute/auto", methods=["POST"])
def execute_auto():
    result = execute_hands_off(state.plan, state.folder_path, state.confidence_threshold)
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
    if result.get("actions"):
        executed = []
        for action in result["actions"]:
            res = execute_action(action, state.folder_path)
            executed.append(res)
        result["executed"] = executed
    return jsonify(result)


if __name__ == "__main__":
    app.run(debug=True, port=8080)
