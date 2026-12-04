// fixed answers for questions that don't need the database
const chatResponses = [
  {
    keywords: ["gluten"],
    answer: "Yes. We offer gluten-free pasta and selected salads.",
  },
  {
    keywords: ["hour", "open", "close"],
    answer: "We are open every day from 11 AM to 10 PM.",
  },
  {
    keywords: ["deliver", "pickup"],
    answer:
      "We offer delivery for a $4.99 fee, or free pickup. You can choose at checkout.",
  },
  {
    keywords: ["reserv", "book", "table", "birthday", "event"],
    answer:
      "You can book a table on the Reservations page. We also host birthday parties and corporate events!",
  },
  {
    keywords: ["thank", "nice", "great", "awesome", "cool"],
    answer: "Glad I could help! Is there anything else you'd like to know?",
  },
  {
    keywords: ["hello", "hi ", "hey", "good morning", "good evening"],
    answer:
      "Hello! Ask me about today's special, dietary options or recommendations.",
  },
];

const fallbackAnswer =
  "Sorry, I'm not sure about that. Try asking about today's special, vegetarian or gluten-free options, desserts, or recommendations.";

module.exports = { chatResponses, fallbackAnswer };
