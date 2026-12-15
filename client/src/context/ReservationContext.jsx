import { createContext, useContext, useState, useEffect } from "react";
import { apiRequest } from "../api";
import { useAuth } from "./AuthContext";

const ReservationContext = createContext();

// turns a reservation from the API into the shape our pages use
function formatReservation(r) {
  return {
    id: r.id,
    userId: r.user_id,
    name: r.name,
    email: r.email,
    phone: r.phone,
    date: r.reservation_date,
    time: r.reservation_time,
    guests: r.guests,
    type: r.type,
    requirements: r.requirements,
    status: r.status,
    createdAt: r.created_at,
  };
}

export function ReservationProvider({ children }) {
  const { user } = useAuth();
  const [reservations, setReservations] = useState([]);

  // customers get their own bookings, admins get all of them
  async function loadReservations() {
    if (!user) {
      setReservations([]);
      return;
    }
    try {
      const data = await apiRequest("/reservations");
      setReservations(data.reservations.map(formatReservation));
    } catch {
      setReservations([]);
    }
  }

  useEffect(() => {
    loadReservations();
  }, [user?.id]);

  // throws an error with the API's message, e.g. "This time slot is fully booked."
  async function addReservation(details) {
    const data = await apiRequest("/reservations", {
      method: "POST",
      body: details,
    });
    await loadReservations();
    return formatReservation(data.reservation);
  }

  async function updateReservationStatus(id, status) {
    try {
      await apiRequest(`/reservations/${id}/status`, {
        method: "PATCH",
        body: { status },
      });
      await loadReservations();
    } catch (err) {
      alert(err.message);
    }
  }

  function cancelReservation(id) {
    return updateReservationStatus(id, "Cancelled");
  }

  return (
    <ReservationContext.Provider
      value={{
        reservations,
        loadReservations,
        addReservation,
        updateReservationStatus,
        cancelReservation,
      }}
    >
      {children}
    </ReservationContext.Provider>
  );
}

export function useReservations() {
  return useContext(ReservationContext);
}
