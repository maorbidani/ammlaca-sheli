export type ActivityType =
  | 'גן ילדים'
  | 'מעון'
  | 'משפחתון'
  | 'חוג'
  | 'יום הולדת'
  | 'קייטנה';

export type ActivityStatus = 'מתוכנן' | 'בוצע' | 'בוטל';

export interface KindergartenGroup {
  id: string;
  name: string;
  price: number;
}

export interface Kindergarten {
  id: string;
  name: string;
  type: ActivityType;
  contactName: string;
  phone: string;
  address?: string;
  notes?: string;
  defaultPrice?: number;
  groups?: KindergartenGroup[];
}

export interface Animal {
  id: string;
  name: string;
  category: string;
  careNote?: string;
  active: boolean;
}

export interface ActivitySession {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM (24h, minute precision)
  endTime: string; // HH:MM (24h, minute precision)
  kindergartenId: string;
  groupId?: string;
  groupName?: string;
  groupIds?: string[];
  groupNames?: string[];
  animalsBrought: string[]; // array of Animal IDs
  status: ActivityStatus;
  price?: number; // Price in ILS (₪)
  notes?: string;
  syncedFromMonth?: string; // YYYY-MM
}

export interface AnimalVisitRecord {
  activityId: string;
  date: string;
  startTime: string;
  groupId?: string;
  groupName?: string;
  animalIds: string[];
  animalNames: string[];
  status: ActivityStatus;
}

export interface BroughtAnimalEntry {
  activityId: string;
  animalId: string;
  name: string;
  date: string;
  startTime: string;
  groupId?: string;
  groupName?: string;
  isLastVisit: boolean;
}

export interface BroughtAnimalSummary {
  animalId: string;
  name: string;
  count: number;
  firstDate: string;
  lastDate: string;
  dates: string[];
  sessionIds: string[];
}

export interface KindergartenAnimalHistory {
  lastVisit: AnimalVisitRecord | null;
  recentVisits: AnimalVisitRecord[];
  broughtEntries: BroughtAnimalEntry[];
  broughtAnimals: BroughtAnimalSummary[];
  lastBroughtDateByAnimal: Record<string, string>;
  visitCountByAnimal: Record<string, number>;
}

export interface MonthSyncCandidate {
  sourceActivityId: string;
  targetDate: string;
  startTime: string;
  endTime: string;
  kindergartenId: string;
  kindergartenName: string;
  kindergartenType: ActivityType;
  groupId?: string;
  groupName?: string;
  groupIds?: string[];
  groupNames?: string[];
  previousAnimalNames: string[];
  lastVisitDate: string | null;
  price?: number;
  notes?: string;
}

export interface MonthlyCategoryBreakdown {
  count: number;
  completedCount: number;
  plannedCount: number;
  actualEarnings: number;
  plannedEarnings: number;
  totalEarnings: number;
}

export interface MonthlySummaryStats {
  totalActive: number;
  completedCount: number;
  plannedCount: number;
  activationsCount: number; // גנים, מעונות, משפחתונים, קייטנות
  classesCount: number; // חוגים
  birthdaysCount: number; // ימי הולדת
  earnedActual: number; // הכנסה מפעילויות שבוצעו (בוצע)
  expectedPlanned: number; // צפי מפעילויות מתוכננות (מתוכנן)
  totalProjected: number; // סה"כ הכנסה חודשית צפויה
  earnedByGroup: {
    activations: number;
    classes: number;
    birthdays: number;
  };
  totalByGroup: {
    activations: number;
    classes: number;
    birthdays: number;
  };
  categories: {
    activations: MonthlyCategoryBreakdown;
    classes: MonthlyCategoryBreakdown;
    birthdays: MonthlyCategoryBreakdown;
  };
}

export interface MonthlyGroupEarnings {
  groupKey: string;
  groupId?: string;
  groupName: string;
  sessionsCount: number;
  completedCount: number;
  plannedCount: number;
  actualEarnings: number;
  plannedEarnings: number;
  totalEarnings: number;
}

export interface MonthlyKindergartenSummary {
  kindergartenId: string;
  kindergartenName: string;
  kindergartenType: ActivityType;
  totalSessions: number;
  actualEarnings: number;
  plannedEarnings: number;
  totalEarnings: number;
  hasMultipleGroups: boolean;
  groups: MonthlyGroupEarnings[];
}

export interface BusinessProfile {
  businessName: string;
  ownerName: string;
  phone: string;
}

export interface GeneralNote {
  id: string;
  text: string;
  createdAt: string;
  updatedAt: string;
}

export interface PriceQuote {
  id: string;
  clientName: string;
  requestDetails: string;
  quotedPrice: number;
  createdAt: string;
  updatedAt: string;
}

export type AppTab =
  | 'calendar'
  | 'weekly'
  | 'daily'
  | 'kindergartens'
  | 'animals';
