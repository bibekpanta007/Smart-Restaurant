import { Link } from "react-router-dom";
import { LuShoppingBag, LuCalendarDays, LuSparkles } from "react-icons/lu";
import { useMenu } from "../context/MenuContext";
import { restaurant } from "../data/restaurantInfo";

// small feature boxes under the special
const features = [
  {
    icon: <LuShoppingBag />,
    title: "Order Online",
    text: "Choose your favourite dishes for pickup or delivery.",
    path: "/menu",
  },
  {
    icon: <LuCalendarDays />,
    title: "Book a Table",
    text: "Reserve a table or plan a birthday or corporate event.",
    path: "/reservations",
  },
  {
    icon: <LuSparkles />,
    title: "AI Assistant",
    text: "Ask about specials, dietary options or get recommendations.",
  },
];

// tells the ChatBot component to open its window
function openChat() {
  window.dispatchEvent(new Event("open-chat"));
}

function Home() {
  // today's special, chosen by the admin
  const { special } = useMenu();

  return (
    <>
      <section className="hero">
        <span className="hero-tag">{restaurant.tagline}</span>
        <h2>
          Great food,
          <br />
          made with love
        </h2>
        <p>
          Order your favourite dishes for pickup or delivery, or book a table
          for your next celebration.
        </p>
        <div className="hero-buttons">
          <Link to="/menu" className="btn">
            View Menu
          </Link>
          <Link to="/reservations" className="btn btn-outline">
            Book a Table
          </Link>
        </div>
      </section>

      {/* only show the special if it exists and is available */}
      {special && special.available && (
        <section className="special-banner">
          {special.image && (
            <img
              src={special.image}
              alt={special.name}
              onError={(e) => (e.target.style.display = "none")}
            />
          )}
          <div className="special-text">
            <span className="hero-tag">Today's Special</span>
            <h3>{special.name}</h3>
            <p>{special.description}</p>
            <p className="special-price">${special.price.toFixed(2)}</p>
            <Link to="/menu" className="btn">
              Order Now
            </Link>
          </div>
        </section>
      )}

      <section className="features">
        {features.map((feature) => {
          const content = (
            <>
              <div className="feature-icon">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </>
          );

          // cards with a path go to that page, the AI card opens the chat
          return feature.path ? (
            <Link
              key={feature.title}
              to={feature.path}
              className="feature-card"
            >
              {content}
            </Link>
          ) : (
            <button
              key={feature.title}
              className="feature-card"
              onClick={openChat}
            >
              {content}
            </button>
          );
        })}
      </section>
    </>
  );
}

export default Home;
