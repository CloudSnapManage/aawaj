export type IssueCategory = 'Road' | 'Electricity' | 'Water' | 'Drainage' | 'Other';
export type IssueStatus = 'Submitted' | 'Under Review' | 'In Progress' | 'Resolved';

export interface CivicIssue {
  id: string;
  title: string;
  description: string;
  category: IssueCategory;
  status: IssueStatus;
  wardNumber: number;
  latitude: number;
  longitude: number;
  landmarkText: string;
  imageUrl?: string;
  upvotes: number;
  createdAt: string;
  trackingToken?: string;
  assignedTeam?: string;
  officialResponse?: string;
}

export interface UserRole {
  isAdmin: boolean;
}

export interface Authority {
  id: string;
  name: string;
  email: string;
  department: IssueCategory | 'All';
  ward: number; // 0 for All Wards, or 1-19
  role: 'admin' | 'authority';
  createdAt: string;
}

