import { useState, useRef, useEffect } from "react";
import { LuMessageCircle, LuX, LuSparkles } from "react-icons/lu";
import { suggestedQuestions } from "../data/aiResponses";
import { restaurant } from "../data/restaurantInfo";
import { apiRequest } from "../api";

function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      from: "bot",
      text: `Hi! Welcome to ${restaurant.name}. I'm your AI assistant. How can I help you today?`,
    },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  // used to scroll to the newest message
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // the AI Assistant card on the Home page can open the chat
  useEffect(() => {
    function handleOpen() {
      setIsOpen(true);
    }
    window.addEventListener("open-chat", handleOpen);
    return () => window.removeEventListener("open-chat", handleOpen);
  }, []);

  async function sendMessage(text) {
    if (text.trim() === "" || isTyping) return;

    setMessages((prev) => [...prev, { from: "user", text }]);
    setInput("");
    setIsTyping(true);

    try {
      // the backend answers from the database
      // (the login token is sent automatically by apiRequest)
      const data = await apiRequest("/chat", {
        method: "POST",
        body: { message: text },
      });
      setMessages((prev) => [...prev, { from: "bot", text: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          from: "bot",
          text: "Sorry, I can't reach the server right now. Please try again later.",
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <>
      {isOpen && (
        <div className="chat-window">
          <div className="chat-header">
            <span className="chat-title">
              <LuSparkles /> {restaurant.name} Assistant
            </span>
            <button
              className="close-btn"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
            >
              <LuX />
            </button>
          </div>

          <div className="chat-messages">
            {messages.map((msg, index) => (
              <div key={index} className={`chat-bubble ${msg.from}`}>
                {msg.text}
              </div>
            ))}
            {isTyping && (
              <div className="chat-bubble bot typing">Typing...</div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* quick questions, only shown before the first question */}
          {messages.length === 1 && (
            <div className="chat-suggestions">
              {suggestedQuestions.map((q) => (
                <button key={q} onClick={() => sendMessage(q)}>
                  {q}
                </button>
              ))}
            </div>
          )}

          <form className="chat-input" onSubmit={handleSubmit}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me anything..."
            />
            <button type="submit" className="btn" disabled={isTyping}>
              Send
            </button>
          </form>
        </div>
      )}

      {/* floating button to open / close the chat */}
      <button
        className="chat-toggle"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Close chat" : "Open chat"}
      >
        {isOpen ? <LuX /> : <LuMessageCircle />}
      </button>
    </>
  );
}

export default ChatBot;
