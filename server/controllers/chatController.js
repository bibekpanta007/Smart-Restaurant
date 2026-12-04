const Menu = require("../models/menuModel");
const Order = require("../models/orderModel");
const Dashboard = require("../models/dashboardModel");
const createError = require("../utils/createError");
const { chatResponses, fallbackAnswer } = require("../data/chatResponses");

// turns ['A', 'B', 'C'] into "A, B and C"
function joinNames(names) {
  if (names.length === 1) return names[0];
  return names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
}

async function dishesWithTag(tag) {
  const items = await Menu.findAll({ dietary: tag });
  return items.filter((item) => item.available).map((item) => item.name);
}

// answers that come from the database
async function answerFromDatabase(text, user) {
  if (text.includes("special")) {
    const special = await Menu.findSpecial();
    if (special && special.available) {
      return `Today's special is ${special.name} for $${special.price.toFixed(2)}.`;
    }
    return "We don't have a special today, but I'm happy to recommend something!";
  }

  if (
    text.includes("last time") ||
    text.includes("last order") ||
    text.includes("previous order")
  ) {
    if (!user) return "Please log in so I can check your order history.";

    const orders = await Order.findAll({ userId: user.id });
    if (orders.length === 0)
      return "You haven't ordered anything yet. Would you like a recommendation?";

    const names = orders[0].items.map((item) => item.item_name); // newest order first
    return `Your previous order was ${joinNames(names)}.`;
  }

  if (text.includes("vegan")) {
    const names = await dishesWithTag("Vegan");
    return names.length > 0
      ? `Our vegan options are ${joinNames(names)}.`
      : null;
  }

  if (text.includes("vegetarian") || text.includes("veggie")) {
    const names = await dishesWithTag("Vegetarian");
    return names.length > 0 ? `We offer ${joinNames(names)}.` : null;
  }

  if (text.includes("dessert") || text.includes("sweet")) {
    const desserts = await Menu.findAll({ category: "Desserts" });
    const dessertNames = desserts.map((item) => item.name);
    const popular = await Dashboard.getPopularItems(50);
    const top = popular.find((item) => dessertNames.includes(item.name));
    if (top) return `Our ${top.name} is our most popular dessert.`;
    return "Our Chocolate Lava Cake is our most popular dessert.";
  }

  if (text.includes("recommend") || text.includes("suggest")) {
    const [top] = await Dashboard.getPopularItems(1);
    if (top) return `Based on popular orders, we recommend our ${top.name}.`;
    return "We recommend our Chicken Alfredo.";
  }

  return null; // not a database question
}

// POST /api/chat
async function chat(req, res) {
  const { message } = req.body;
  if (typeof message !== "string" || message.trim() === "") {
    throw createError(400, "Message is required.");
  }
  if (message.length > 300) {
    throw createError(400, "Message must be under 300 characters.");
  }

  // spaces around the text so short keywords like "hi " also match at the end
  const text = ` ${message.trim().toLowerCase()} `;

  const databaseAnswer = await answerFromDatabase(text, req.user);
  if (databaseAnswer) {
    return res.json({ reply: databaseAnswer, source: "database" });
  }

  const match = chatResponses.find((response) =>
    response.keywords.some((keyword) => text.includes(keyword)),
  );
  if (match) {
    return res.json({ reply: match.answer, source: "dataset" });
  }

  res.json({ reply: fallbackAnswer, source: "fallback" });
}

module.exports = { chat };
