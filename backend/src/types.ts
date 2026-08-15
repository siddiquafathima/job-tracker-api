export type ApplicationStatus = "APPLIED" | "INTERVIEW" | "OFFER" | "REJECTED";

export interface User {
  id: number;
  email: string;
  password_hash: string;
  reset_token: string | null;
  reset_token_expires: string | null;
  created_at: string;
}

export interface JobApplication {
  id: number;
  user_id: number;
  company: string;
  role: string;
  status: ApplicationStatus;
  applied_date: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthPayload {
  userId: number;
  email: string;
}

// Extend Express's Request type so req.user is typed after auth middleware
declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}
