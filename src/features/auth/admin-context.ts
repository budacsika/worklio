"use client";

import { createContext, useContext } from "react";
import { type CurrentAdmin } from "@/application/views";

export const AdminContext = createContext<CurrentAdmin | null>(null);

export function useAdmin(): CurrentAdmin {
  const admin = useContext(AdminContext);
  if (!admin) throw new Error("Az AdminShellen kívül nem érhető el a bejelentkezett admin.");
  return admin;
}
