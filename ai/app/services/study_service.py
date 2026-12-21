
from app.core.gemini import generate_text
from app.core.prompts import STUDY_AI_SYSTEM_PROMPT


def ask_study_ai(
    message: str,
    history: list[dict] | None = None,
    language: str | None = None,
):
    history = history or []

    # Keep only recent messages to control token usage.
    recent_history = history[-12:]

    conversation = []

    for item in recent_history:
        role = item.get("role", "user")

        if role not in ("user", "assistant"):
            continue

        content = str(item.get("content", "")).strip()

        if not content:
            continue

        conversation.append(
            f"{role.upper()}: {content[:5000]}"
        )

    history_text = "\n\n".join(conversation)

    prompt = f"""
STUDENT CONVERSATION:

{history_text or "No previous conversation."}

CURRENT STUDENT REQUEST:

{message}

ADDITIONAL LANGUAGE PREFERENCE:

{language or "Automatically match the student's language."}

INSTRUCTIONS:

Understand the student's exact requirement before answering.

If the student wants a summary, prioritize concise and complete
revision notes.

If the student wants a deep explanation, teach the topic
systematically with intuition, examples and important details.

If the student wants beginner-level teaching, start from the basics.

If the student asks for interview preparation, focus on concepts,
practical examples and likely interview questions.

Do not unnecessarily repeat previous explanations.
Continue naturally from the existing conversation.
"""

    answer = generate_text(
        prompt=prompt,
        system_instruction=STUDY_AI_SYSTEM_PROMPT,
        temperature=0.35,
        max_output_tokens=8192,
    )

    return {
        "answer": answer,
        "metadata": {
            "model": "gemini",
            "history_messages_used": len(conversation),
        },
    }
