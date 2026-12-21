import { ActivitySession, Animal, BusinessProfile, Kindergarten } from '../types';

export const DEFAULT_BUSINESS_PROFILE: BusinessProfile = {
  businessName: 'ממלכת החיות של גאולה',
  ownerName: 'גאולה',
  phone: '050-6030039',
};

export const DEFAULT_ANIMALS: Animal[] = [
  { id: 'ani-rabbit', name: 'ארנבת', category: 'יונקים', careNote: 'אוהבת ליטוף עדין וירקות טריים', active: true },
  { id: 'ani-guinea', name: 'שרקן', category: 'יונקים', careNote: 'שקט ורגוע בידיים של ילדים צעירים', active: true },
  { id: 'ani-tortoise', name: 'צב יבשה', category: 'זוחלים', careNote: 'מרתק להסבר על שריון והרגלי תזונה', active: true },
  { id: 'ani-parrot', name: 'תוכי', category: 'ציפורים', careNote: 'צבעוני ומרשים לפתיחת פעילות', active: true },
  { id: 'ani-duckling', name: 'אפרוח / ברווזון', category: 'ציפורים', careNote: 'רך ומתאים במיוחד לגיל הרך', active: true },
  { id: 'ani-chicken', name: 'תרנגולת', category: 'ציפורים', careNote: 'מאפשרת היכרות קרובה עם נוצות וביצים', active: true },
  { id: 'ani-dragon', name: 'חרדון מזוקן (לטאה)', category: 'זוחלים', careNote: 'לטאה ידידותית ורגועה למגע', active: true },
  { id: 'ani-snake', name: 'נחש כרכן / פיתון', category: 'זוחלים', careNote: 'מוציאים בליווי והשגחה צמודה', active: true },
  { id: 'ani-tarantula', name: 'טרנטולה (עכביש)', category: 'פרוקי רגליים', careNote: 'לתצוגה מבוקרת והפגת פחדים', active: true },
];

export const DEFAULT_KINDERGARTENS: Kindergarten[] = [
  {
    id: 'kg-smadar',
    name: 'גן סמדר',
    type: 'גן ילדים',
    contactName: 'סמדר הגננת',
    phone: '052-4189021',
    address: 'רח׳ התמר 14',
    notes: 'קבוצה של 24 ילדים בני 4–5',
    defaultPrice: 350,
  },
  {
    id: 'kg-hadas',
    name: 'מעון הדס',
    type: 'מעון',
    contactName: 'אורלי (מנהלת מעון)',
    phone: '054-7723104',
    address: 'שד׳ הדקל 8',
    notes: 'שתי קבוצות ברצף בחצר הפנימית',
    defaultPrice: 400,
    groups: [
      { id: 'grp-hadas-1', name: 'מעון הדס — תינוקייה', price: 180 },
      { id: 'grp-hadas-2', name: 'מעון הדס — בוגרים', price: 220 },
    ],
  },
  {
    id: 'kg-shaked',
    name: 'משפחתון שקד',
    type: 'משפחתון',
    contactName: 'שקד',
    phone: '050-8941120',
    address: 'רח׳ הרימון 3',
    notes: 'גילאי 1.5–3, עדיפות לחיות רכות ושקטות',
    defaultPrice: 300,
  },
  {
    id: 'kg-alon',
    name: 'גן אלון',
    type: 'גן ילדים',
    contactName: 'מיכל',
    phone: '053-6210048',
    address: 'רח׳ הזית 22',
    notes: 'כניסה מהשער האחורי',
    defaultPrice: 350,
  },
  {
    id: 'kg-hug-matnas',
    name: 'חוג טבע מתנ״ס שיקמה',
    type: 'חוג',
    contactName: 'דנה רכזת חוגים',
    phone: '052-8834190',
    address: 'מרכז קהילתי שיקמה',
    notes: 'חוג חיות שבועי לגילאי 4–7',
    defaultPrice: 450,
  },
  {
    id: 'kg-bday-noa',
    name: 'יום הולדת נועה',
    type: 'יום הולדת',
    contactName: 'רונית (אמא של נועה)',
    phone: '050-7123456',
    address: 'רח׳ הגפן 9',
    notes: 'הפעלת יום הולדת בגינה עם פינת ליטוף',
    defaultPrice: 1200,
  },
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/**
 * Generates realistic starter sessions anchored to the user's current month
 * so the calendar, animal repeat warning ("גן סמדר + ארנבת"), monthly earnings summary,
 * and today's daily report work immediately out of the box on first visit.
 */
export function buildInitialSessions(baseDate = new Date()): ActivitySession[] {
  const year = baseDate.getFullYear();
  const month = baseDate.getMonth();
  const todayIso = toIsoDate(baseDate);

  const sundays: string[] = [];
  const mondays: string[] = [];
  const tuesdays: string[] = [];
  const fridays: string[] = [];
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let day = 1; day <= daysInMonth; day++) {
    const dt = new Date(year, month, day);
    const dow = dt.getDay();
    if (dow === 0) sundays.push(toIsoDate(dt));
    if (dow === 1) mondays.push(toIsoDate(dt));
    if (dow === 2) tuesdays.push(toIsoDate(dt));
    if (dow === 5) fridays.push(toIsoDate(dt));
  }

  const sevenDaysAgo = new Date(baseDate);
  sevenDaysAgo.setDate(baseDate.getDate() - 7);
  const pastSundayIso = sundays.find((d) => d < todayIso) || toIsoDate(sevenDaysAgo);
  const nextSundayIso =
    sundays.find((d) => d > todayIso) || sundays[sundays.length - 1] || todayIso;

  const sessions: ActivitySession[] = [
    {
      id: 'sess-past-smadar',
      date: pastSundayIso,
      startTime: '09:00',
      endTime: '09:45',
      kindergartenId: 'kg-smadar',
      animalsBrought: ['ani-rabbit'],
      status: 'בוצע',
      price: 350,
      notes: 'הילדים התלהבו מאוד מהארנבת',
    },
    {
      id: 'sess-past-hadas',
      date: pastSundayIso,
      startTime: '10:15',
      endTime: '11:00',
      kindergartenId: 'kg-hadas',
      animalsBrought: ['ani-guinea'],
      status: 'בוצע',
      price: 400,
      notes: 'פעילות רגועה לתינוקיה ובוגרים',
    },
    {
      id: 'sess-today-1',
      date: todayIso,
      startTime: '09:15',
      endTime: '10:00',
      kindergartenId: 'kg-smadar',
      animalsBrought: [],
      status: 'מתוכנן',
      price: 350,
      notes: 'שימי לב לא להביא שוב ארנבת',
    },
    {
      id: 'sess-today-2',
      date: todayIso,
      startTime: '10:30',
      endTime: '11:15',
      kindergartenId: 'kg-shaked',
      animalsBrought: ['ani-duckling'],
      status: 'בוצע',
      price: 300,
      notes: 'מפגש חוויתי עם הברווזון',
    },
  ];

  if (nextSundayIso !== todayIso && nextSundayIso !== pastSundayIso) {
    sessions.push({
      id: 'sess-next-smadar',
      date: nextSundayIso,
      startTime: '09:00',
      endTime: '09:45',
      kindergartenId: 'kg-smadar',
      animalsBrought: [],
      status: 'מתוכנן',
      price: 350,
      notes: 'ביקור שבועי קבוע',
    });
    sessions.push({
      id: 'sess-next-hadas',
      date: nextSundayIso,
      startTime: '10:15',
      endTime: '11:00',
      kindergartenId: 'kg-hadas',
      animalsBrought: [],
      status: 'מתוכנן',
      price: 400,
    });
  }

  if (mondays[0] && mondays[0] !== todayIso) {
    sessions.push({
      id: 'sess-mon-alon',
      date: mondays[0],
      startTime: '09:30',
      endTime: '10:20',
      kindergartenId: 'kg-alon',
      animalsBrought: mondays[0] <= todayIso ? ['ani-tortoise'] : [],
      status: mondays[0] < todayIso ? 'בוצע' : 'מתוכנן',
      price: 350,
    });
  }

  if (mondays[1] && mondays[1] !== todayIso) {
    sessions.push({
      id: 'sess-mon-alon-2',
      date: mondays[1],
      startTime: '09:30',
      endTime: '10:20',
      kindergartenId: 'kg-alon',
      animalsBrought: [],
      status: 'מתוכנן',
      price: 350,
    });
  }

  if (tuesdays[0] && tuesdays[0] !== todayIso) {
    sessions.push({
      id: 'sess-tue-hug',
      date: tuesdays[0],
      startTime: '16:30',
      endTime: '17:15',
      kindergartenId: 'kg-hug-matnas',
      animalsBrought: tuesdays[0] <= todayIso ? ['ani-parrot'] : [],
      status: tuesdays[0] < todayIso ? 'בוצע' : 'מתוכנן',
      price: 450,
    });
  }

  if (fridays[1] && fridays[1] !== todayIso) {
    sessions.push({
      id: 'sess-fri-bday',
      date: fridays[1],
      startTime: '14:30',
      endTime: '16:00',
      kindergartenId: 'kg-bday-noa',
      animalsBrought: fridays[1] <= todayIso ? ['ani-rabbit', 'ani-dragon'] : [],
      status: fridays[1] < todayIso ? 'בוצע' : 'מתוכנן',
      price: 1200,
    });
  }

  return sessions;
}
