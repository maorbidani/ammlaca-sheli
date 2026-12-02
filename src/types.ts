export type ActivityType =
  | 'גן ילדים'
  | 'מעון'
  | 'משפחתון'
  | 'יום הולדת'
  | 'קייטנה';

export type ActivityStatus = 'מתוכנן' | 'בוצע' | 'בוטל';

export interface Kindergarten {
  id: string;
  name: string;
  type: ActivityType;
  contactName: string;
  phone: string;
  address?: string;
  notes?: string;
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
  animalsBrought: string[]; // array of Animal IDs
  status: ActivityStatus;
  notes?: string;
  syncedFromMonth?: string; // YYYY-MM
}

export interface AnimalVisitRecord {
  activityId: string;
  date: string;
  startTime: string;
  animalIds: string[];
  animalNames: string[];
  status: ActivityStatus;
}

export interface KindergartenAnimalHistory {
  lastVisit: AnimalVisitRecord | null;
  recentVisits: AnimalVisitRecord[];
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
  previousAnimalNames: string[];
  lastVisitDate: string | null;
  notes?: string;
}

export interface BusinessProfile {
  businessName: string;
  ownerName: string;
  phone: string;
}

export type AppTab =
  | 'calendar'
  | 'weekly'
  | 'daily'
  | 'kindergartens'
  | 'animals';
