export type ReportTargetType = 'RECIPE' | 'COMMENT' | 'PHOTO';

export type ReportStatus = 'NEW' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN';

export interface Report {
  id: number;
  targetType: ReportTargetType;
  targetId: number;
  targetTitle: string;
  photoUrl: string | null;
  reporter: string;
  reason: string;
  status: ReportStatus;
  rejectionReason: string | null;
  handledBy: string | null;
  createdAt: string;
  handledAt: string | null;
}

export interface CreateReportRequest {
  targetType: ReportTargetType;
  targetId: number;
  reason: string;
}