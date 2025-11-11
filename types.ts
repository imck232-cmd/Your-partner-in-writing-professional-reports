// FIX: Removed an incorrect import of 'ClassSessionCriterionGroup'. The type is defined in this file.
export type Language = 'ar' | 'en';

export interface School {
  id: string;
  name: string;
}

export interface Teacher {
  id: string;
  name: string;
  schoolName: string; 
  // --- Expanded Fields ---
  qualification?: string;
  specialization?: string;
  subjects?: string; // Comma-separated list
  gradesTaught?: string; // Comma-separated list
  sectionsTaught?: string; // Comma-separated list
  weeklyHours?: number | string;
  otherSchoolTasks?: string;
  yearsOfExperience?: number | string;
  yearsInSchool?: number | string;
  phoneNumber?: string;
  // --- Deprecated fields, kept for backward compatibility, but new data should use the expanded fields ---
  subject?: string;
  grades?: string;
  branch?: string; 
}

export interface BaseReport {
  id: string;
  teacherId: string;
  date: string;
  school: string;
  subject: string;
  grades: string;
  branch: string;
  // --- New Global Fields ---
  supervisorName?: string;
  semester?: 'الأول' | 'الثاني';
}

// General Evaluation Types
export interface GeneralCriterion {
  id:string;
  label: string;
  score: 0 | 1 | 2 | 3 | 4;
  progress?: 'متقدم' | 'مطابق' | 'متأخر';
  lastLessonTitle?: string;
}

export interface GeneralEvaluationReport extends BaseReport {
  evaluationType: 'general';
  criteria: GeneralCriterion[];
  strategies: string;
  tools: string;
  programs: string;
  sources: string;
}


// Class Session Evaluation Types
export type VisitType = 'استطلاعية' | 'تقييمية 1' | 'تقييمية 2' | 'فنية إشرافية' | 'تطويرية' | 'تبادلية' | 'تشخيصية' | 'علاجية';
export type ClassNumber = 'الأول' | 'الثاني' | 'الثالث' | 'الرابع' | 'الخامس' | 'السادس' | 'السابع' | 'الثامن' | 'التاسع' | 'العاشر' | 'الحادي عشر' | 'الثاني عشر';
export type Section = 'أ' | 'ب' | 'ج' | 'د' | 'هـ' | 'و' | 'ز' | 'ح' | 'ط';

export interface ClassSessionCriterion {
  id: string;
  label: string;
  score: 0 | 1 | 2 | 3 | 4;
}

export interface ClassSessionCriterionGroup {
  id: string;
  title: string;
  criteria: ClassSessionCriterion[];
}

export interface ClassSessionEvaluationReport extends BaseReport {
  evaluationType: 'class_session';
  subType: 'brief' | 'extended' | 'subject_specific';
  // supervisorName: string; // Moved to BaseReport
  // semester: 'الأول' | 'الثاني'; // Moved to BaseReport
  visitType: VisitType;
  class: ClassNumber;
  section: Section;
  lessonNumber: string;
  lessonName: string;
  criterionGroups: ClassSessionCriterionGroup[];
  positives: string;
  notesForImprovement: string;
  recommendations: string;
  employeeComment: string;
  // Added fields
  strategies: string;
  tools: string;
  sources: string;
  programs: string;
}

// Special, user-defined report
export interface SpecialReport extends BaseReport {
    evaluationType: 'special';
    templateId: string; // Links to the SpecialReportTemplate
    templateName: string;
    criteria: GeneralCriterion[];
}

export type Report = GeneralEvaluationReport | ClassSessionEvaluationReport | SpecialReport;

export type EvaluationType = 'general' | 'class_session' | 'special';

export interface CustomCriterion {
  id: string;
  school: string;
  evaluationType: 'general' | 'class_session';
  subType?: 'brief' | 'extended' | 'subject_specific';
  groupTitle?: string; // For class session criteria
  criterion: Omit<GeneralCriterion | ClassSessionCriterion, 'score'>;
  // --- New field for teacher-specific criteria ---
  teacherIds?: string[]; // Empty or null means general for all
}


// --- New Feature Types ---

export type SpecialReportPlacement = 'teacher_reports' | 'main' | 'aggregated_reports' | 'performance_dashboard' | 'other';

export interface SpecialReportTemplate {
    id: string;
    schoolName: string;
    name: string;
    criteria: Omit<GeneralCriterion, 'score'>[];
    placement: SpecialReportPlacement[];
}

export interface Syllabus {
    id: string;
    schoolName: string;
    subject: string;
    grade: string;
    topics: string;
}

// --- Task Plan Types ---
export interface Task {
    id: string;
    description: string;
    type: 'يومية' | 'أسبوعية' | 'شهرية' | 'فصلية';
    dueDate: string;
    status: 'لم يتم' | 'تم التنفيذ';
    completionPercentage: number;
    postponedTo?: string;
    notes?: string;
    isOffPlan?: boolean; // New field for off-plan tasks
}

// --- Supervisory Tools Types ---
export interface SchoolCalendarEvent {
    id: string;
    fromDay: string;
    fromDate: string;
    toDay: string;
    toDate: string;
    program: string;
    deliveryDate: string;
    notes: string;
    // For future file uploads
    attachment?: {
      name: string;
      type: string;
      content: string; // base64 content
    };
}

export interface MeetingOutcome {
    id: string;
    outcome: string;
    assignee: string;
    deadline: string;
    status: 'لم يتم' | 'قيد التنفيذ' | 'تم التنفيذ';
    completionPercentage: number | string;
}
export interface Meeting {
    id: string;
    day: string;
    date: string;
    time: string;
    attendees: string;
    subject: string;
    outcomes: MeetingOutcome[];
    signatures: { [attendeeName: string]: string };
}

export interface PeerVisit {
    id: string;
    visitingTeacher: string;
    visitingSubject: string;
    visitingGrade: string;
    visitedTeacher: string;
    visitedSpecialization: string;
    visitedSubject: string;
    visitedGrade: string;
}

export interface DeliveryRecord {
    id: string;
    grade: string;
    subject: string;
    formCount: number | string;
    receiveDate: string;
    deliveryDate: string;
    teacherName: string;
}

export interface DeliverySheet {
    id: string;
    name: string;
    records: DeliveryRecord[];
}

// --- Bulk Message Type ---
export interface BulkMessage {
    id: string;
    text: string;
    date: string;
    recipientType: 'all' | 'specific';
    recipients: string[]; // teacher names
}