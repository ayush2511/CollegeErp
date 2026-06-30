import { useState } from "react";

export default function AiAssistant() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  const askAI = async () => {
    if (!question.trim()) return;

    setLoading(true);

    try {
      const res = await fetch(
        "http://localhost:5233/api/Ai/ask",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            question,
          }),
        }
      );

      const data = await res.json();

      const text =
        data.candidates?.[0]?.content?.parts?.[0]?.text ||
        "No response";

      setAnswer(text);
    } catch {
      setAnswer("AI error");
    }

    setLoading(false);
  };

  return (
    <div
      style={{
        background: "white",
        padding: "20px",
        borderRadius: "15px",
        marginTop: "20px",
      }}
    >
      <h2>🤖 AI Academic Assistant</h2>

      <textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        rows={4}
        placeholder="Ask any academic question..."
        style={{
          width: "100%",
          padding: "10px",
        }}
      />

      <button
        onClick={askAI}
        style={{
          marginTop: "10px",
          padding: "10px 20px",
        }}
      >
        {loading ? "Thinking..." : "Ask AI"}
      </button>

      {answer && (
        <div
          style={{
            marginTop: "20px",
            whiteSpace: "pre-wrap",
          }}
        >
          {answer}
        </div>
      )}
    </div>
  );
}