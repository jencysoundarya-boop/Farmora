export type UserRole =
  | "CUSTOMER"
  | "BUSINESS_BUYER"
  | "FARMER"
  | "FARM_STAFF"
  | "ADMIN"
  | "SUPER_ADMIN";

export interface FarmerProfileSummary {
  id: string;
  farmName: string;
  district: string;
  location: string;
  state: string;
  farmingMethod: string;
  verificationStatus: string;
  rating: number;
}

export interface SmartInsight {
  id: string;
  type: "warning" | "info" | "action";
  message: string;
  href: string;
}

export interface AIConversationResponse {
  answer: string;
  dataSourcesUsed: string[];
  suggestedActions: Array<{ label: string; href: string }>;
  isAdvisory: true;
}
