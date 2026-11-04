export interface Company {
  id: string;
  name: string;
  timezone: string;
  createdAt: string;
}

export interface CompanyUser {
  id: string;
  companyId: string;
  displayName: string;
  role: "admin";
}

export interface AdminSession {
  userId: string;
  userName: string;
  companyId: string;
}
