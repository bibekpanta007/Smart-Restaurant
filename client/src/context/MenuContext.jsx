import { createContext, useContext, useState, useEffect } from "react";
import { apiRequest } from "../api";

const MenuContext = createContext();

export function MenuProvider({ children }) {
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadMenu() {
    try {
      const data = await apiRequest("/menu");
      setMenuItems(data.items);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // load the menu when the app starts, then check for changes every 10 seconds
  useEffect(() => {
    loadMenu();
    const timer = setInterval(loadMenu, 10000);
    return () => clearInterval(timer);
  }, []);

  // today's special is the item marked is_special in the database
  const special = menuItems.find((item) => item.is_special) || null;
  const specialId = special ? special.id : null;

  // runs an admin change, then reloads the menu so every page is up to date
  async function saveChange(request) {
    try {
      await request();
      await loadMenu();
    } catch (err) {
      alert(err.message);
    }
  }

  function addMenuItem(item) {
    return saveChange(() =>
      apiRequest("/menu", { method: "POST", body: item }),
    );
  }

  function updateMenuItem(id, item) {
    return saveChange(() =>
      apiRequest(`/menu/${id}`, { method: "PUT", body: item }),
    );
  }

  function deleteMenuItem(id) {
    return saveChange(() => apiRequest(`/menu/${id}`, { method: "DELETE" }));
  }

  function toggleAvailability(id) {
    const item = menuItems.find((i) => i.id === id);
    return saveChange(() =>
      apiRequest(`/menu/${id}`, {
        method: "PUT",
        body: { available: !item.available },
      }),
    );
  }

  function setSpecial(id) {
    return saveChange(() =>
      apiRequest(`/menu/${id}/special`, { method: "PATCH" }),
    );
  }

  return (
    <MenuContext.Provider
      value={{
        menuItems,
        loading,
        error,
        loadMenu,
        special,
        specialId,
        setSpecial,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        toggleAvailability,
      }}
    >
      {children}
    </MenuContext.Provider>
  );
}

export function useMenu() {
  return useContext(MenuContext);
}
