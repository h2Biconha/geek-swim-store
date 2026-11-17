"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useLocalState } from "@/lib/local-state";
import { type Address } from "@/lib/customer";
import { track } from "@/lib/analytics";
import type { OrderShipping } from "@/lib/shipping";
import type { OrderTracking } from "@/lib/order-tracking";
export type CustomerProfile = {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  cpf: string;
  address: Address;
  giftAddress?: Address;
  ownedProductIds?: string[];
};
export type LocalReservation = {
  id: string;
  createdAt: string;
  items: {
    productId: string;
    name: string;
    size: string;
    quantity: number;
    giftNote?: string;
    unitPriceCents?: number | null;
  }[];
  status:
    | "request_prepared"
    | "paid"
    | "preparing"
    | "shipped"
    | "completed"
    | "cancelled"
    | "expired";
  expiresAt?: string;
  paidAt?: string;
  updatedAt?: string;
  intent: string;
  deliveryAddress?: Address;
  requestKey?: string;
  shipping?: OrderShipping;
  tracking?: OrderTracking;
};
type ReservationInput = Omit<
  LocalReservation,
  "id" | "createdAt" | "status" | "shipping"
> & {
  shippingServiceCode?: string;
  shippingTableVersion?: string;
  shippingPriceCents?: number;
};
export type SupportTicket = {
  id: string;
  createdAt: string;
  topic: string;
  message: string;
  status: "prepared";
};
type AccountState = {
  profile: CustomerProfile | null;
  loading: boolean;
  wishlist: string[];
  reservations: LocalReservation[];
  tickets: SupportTicket[];
  saveProfile: (
    profile: Omit<CustomerProfile, "id">,
    password?: string,
  ) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  toggleWishlist: (id: string) => void;
  addReservation: (reservation: ReservationInput) => Promise<string>;
  addTicket: (topic: string, message: string) => string;
  refresh: () => Promise<void>;
  updateCollection: (productIds: string[]) => Promise<void>;
  completeSocialProfile: (
    profile: Omit<CustomerProfile, "id">,
  ) => Promise<void>;
};
const AccountContext = createContext<AccountState | null>(null);
async function api(path: string, method = "GET", body?: unknown) {
  const response = await fetch(path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      typeof data.error === "string"
        ? data.error
        : "Não foi possível concluir.",
    );
  return data;
}
function identity(id: string | null) {
  try {
    localStorage.removeItem("geek_swim_profile");
    if (id) localStorage.setItem("geek_swim_identity_id", id);
    else localStorage.removeItem("geek_swim_identity_id");
  } catch {}
}
export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [reservations, setReservations] = useState<LocalReservation[]>([]);
  const [storedWishlist, setWishlist] = useLocalState<string[]>(
    "geek_swim_wishlist",
    [],
  );
  const [storedTickets, setTickets] = useLocalState<SupportTicket[]>(
    "geek_swim_support_tickets",
    [],
  );
  const wishlist = Array.isArray(storedWishlist) ? storedWishlist : [];
  const tickets = Array.isArray(storedTickets) ? storedTickets : [];
  const refresh = useCallback(async () => {
    try {
      const data = await api("/api/auth/session");
      setProfile(data.profile);
      setReservations(data.reservations || []);
      identity(data.profile?.id || null);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void refresh().catch(() => {});
  }, [refresh]);
  async function saveProfile(
    input: Omit<CustomerProfile, "id">,
    password?: string,
  ) {
    const data = await api(
      profile ? "/api/account" : "/api/auth/register",
      profile ? "PATCH" : "POST",
      { ...input, ...(!profile ? { password } : {}) },
    );
    const created = !profile;
    setProfile(data.profile);
    identity(data.profile.id);
    setLoading(false);
    if (created) track("user_registered", { source: "server-account" });
    if (created) setReservations([]);
    else {
      const history = await api("/api/reservations");
      setReservations(history.reservations);
    }
  }
  async function updateCollection(productIds: string[]) {
    const data = await api("/api/account/collection", "PATCH", { productIds });
    setProfile(data.profile);
  }
  async function completeSocialProfile(input: Omit<CustomerProfile, "id">) {
    const data = await api("/api/auth/oauth/complete", "POST", input);
    setProfile(data.profile);
    identity(data.profile.id);
    setReservations([]);
    setLoading(false);
    track("user_registered", { source: "social-account" });
  }
  async function login(email: string, password: string) {
    const data = await api("/api/auth/login", "POST", { email, password });
    setProfile(data.profile);
    identity(data.profile.id);
    setLoading(false);
    const history = await api("/api/reservations");
    setReservations(history.reservations);
  }
  async function signOut() {
    await api("/api/auth/logout", "POST", {});
    setProfile(null);
    setReservations([]);
    identity(null);
  }
  function toggleWishlist(id: string) {
    setWishlist((current) => {
      const list = Array.isArray(current) ? current : [];
      return list.includes(id)
        ? list.filter((item) => item !== id)
        : [...list, id];
    });
  }
  async function addReservation(input: ReservationInput) {
    const data = await api("/api/reservations", "POST", input);
    setReservations((current) => [
      data.reservation,
      ...current.filter((order) => order.id !== data.reservation.id),
    ]);
    return data.reservation.id as string;
  }
  function addTicket(topic: string, message: string) {
    const id = "GS-C-" + crypto.randomUUID().slice(0, 8).toUpperCase();
    setTickets(
      (current) =>
        [
          {
            id,
            topic,
            message,
            status: "prepared",
            createdAt: new Date().toISOString(),
          },
          ...(Array.isArray(current) ? current : []),
        ].slice(0, 100) as SupportTicket[],
    );
    return id;
  }
  return (
    <AccountContext.Provider
      value={{
        profile,
        loading,
        wishlist,
        reservations,
        tickets,
        saveProfile,
        login,
        signOut,
        toggleWishlist,
        addReservation,
        addTicket,
        refresh,
        updateCollection,
        completeSocialProfile,
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}
export function useAuth() {
  const account = useContext(AccountContext);
  if (!account) throw new Error("useAuth requires AuthProvider");
  return account;
}
