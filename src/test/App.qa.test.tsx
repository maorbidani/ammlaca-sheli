import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';

describe('E2E Integration, UX/UI, Accessibility & Regression QA — הממלכה שלי', () => {
  it('opens on the full-screen blocking Welcome Guide & Demo Video modal, steps through explanation windows, controls video scenes, and enters app via button below explanation panel', async () => {
    const user = userEvent.setup();
    render(<App />);

    const blockingDialog = screen.getByRole('dialog');
    expect(
      within(blockingDialog).getByRole('heading', {
        name: /מדריך הפתיחה — ממלכת החיות של גאולה/i,
      })
    ).toBeInTheDocument();
    expect(within(blockingDialog).getByText('חלון 1 מתוך 5')).toBeInTheDocument();

    // Verify "כניסה ללוח החודשי" button sits OUTSIDE / BELOW the main explanation card
    const explanationHeading = within(blockingDialog).getByRole('heading', {
      name: /מדריך הפתיחה — ממלכת החיות של גאולה/i,
    });
    const mainExplanationCard = explanationHeading.closest('.bg-white.border-2');
    const calendarEnterBtn = within(blockingDialog).getByRole('button', {
      name: /כניסה ללוח החודשי/i,
    });
    expect(mainExplanationCard).not.toBeNull();
    expect(mainExplanationCard?.contains(calendarEnterBtn)).toBe(false);

    // Step forward and back through process windows
    await user.click(within(blockingDialog).getByRole('button', { name: /דף הבא/i }));
    expect(within(blockingDialog).getByText('חלון 2 מתוך 5')).toBeInTheDocument();
    expect(
      within(blockingDialog).getByText(/קביעת לו"ז חודשי, שבועי ויומי עד הדקה/i)
    ).toBeInTheDocument();

    await user.click(within(blockingDialog).getByRole('button', { name: /דף קודם/i }));
    expect(within(blockingDialog).getByText('חלון 1 מתוך 5')).toBeInTheDocument();

    // Switch to Demo Video tab inside the modal and control scenes
    await user.click(
      within(blockingDialog).getByRole('button', { name: /הפעל סרטון הדגמה/i })
    );
    await user.click(
      within(blockingDialog).getByRole('button', { name: /6\. הפקת דו״ח יומי/i })
    );
    expect(within(blockingDialog).getByText('סצנה 6 מתוך 6')).toBeInTheDocument();
    expect(
      within(blockingDialog).getByText('דו״ח יומי מסכם — סוף יום')
    ).toBeInTheDocument();

    await user.click(within(blockingDialog).getByRole('button', { name: /השהה סרטון/i }));
    expect(
      within(blockingDialog).getByRole('button', { name: /נגן סרטון/i })
    ).toBeInTheDocument();

    // Enter main Monthly Calendar app via the button below the explanation panel
    await user.click(calendarEnterBtn);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /פעילות חדשה/i })).toBeInTheDocument();
    expect(localStorage.getItem('geula_animals_onboarding_seen_v1')).toBe('1');
  });

  it('dismisses the blocking Welcome Guide modal with both דלג and X buttons', async () => {
    const user = userEvent.setup();
    render(<App />);

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'דלג' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(localStorage.getItem('geula_animals_onboarding_seen_v1')).toBe('1');

    // Re-open from TopBar and close with X
    await user.click(screen.getAllByRole('button', { name: /מדריך וסרטון/i })[0]);
    const reopened = screen.getByRole('dialog');
    await user.click(
      within(reopened).getByRole('button', { name: 'סגור חלון הדרכה' })
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('navigates across Monthly, Weekly, Daily, Kindergartens, and Animals views smoothly', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getAllByText('ממלכת החיות של גאולה').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: /התקן אותי כאפליקציה/i })).toBeInTheDocument();

    const weeklyButtons = screen.getAllByRole('button', { name: /תצוגה שבועית/i });
    await user.click(weeklyButtons[0]);
    expect(screen.getByRole('heading', { name: 'תצוגה שבועית' })).toBeInTheDocument();
    expect(screen.getByText('מקרא מסגרות:')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'סדר יום' }));
    expect(
      screen.getByRole('heading', { name: 'סדר יום ופעילויות בגנים' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'גנים ולקוחות' }));
    expect(
      screen.getByRole('heading', { name: 'גנים, מעונות, משפחתונים, חוגים ולקוחות' })
    ).toBeInTheDocument();
    expect(screen.getAllByText('גן סמדר').length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: 'החיות שלי' }));
    expect(
      screen.getByRole('heading', { name: 'החיות של ממלכת החיות והגדרות עסק' })
    ).toBeInTheDocument();
  });

  it('prevents repeating animals by alerting about the last animal brought to גן סמדר', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'סדר יום' }));

    expect(screen.getByText(/היסטוריית גן סמדר:/i)).toBeInTheDocument();
    expect(screen.getByText('ארנבת', { selector: 'strong' })).toBeInTheDocument();

    const editButtons = screen.getAllByRole('button', { name: /עריכה/i });
    await user.click(editButtons[0]);

    const dialog = screen.getByRole('dialog');
    const rabbitOption = within(dialog).getByRole('button', { name: /^ארנבת/ });
    await user.click(rabbitOption);

    expect(
      within(dialog).getByText(/אזהרה: סימנת חיה שכבר הובאה לגן סמדר בביקור האחרון/i)
    ).toBeInTheDocument();
  });

  it('validates end time > start time and adds weekly recurring sessions with exact minutes', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /פעילות חדשה/i }));
    const dialog = screen.getByRole('dialog');

    const dateInput = within(dialog).getByLabelText(/^תאריך/i);
    fireEvent.change(dateInput, { target: { value: '2026-12-08' } });

    const startInput = within(dialog).getByLabelText(/שעת התחלה/i);
    fireEvent.change(startInput, { target: { value: '11:20' } });

    const endInput = within(dialog).getByLabelText(/שעת סיום/i);
    fireEvent.change(endInput, { target: { value: '10:00' } });
    await user.click(within(dialog).getByRole('button', { name: /הוסף ליומן/i }));
    expect(
      within(dialog).getByText('שעת הסיום צריכה להיות מאוחרת משעת ההתחלה.')
    ).toBeInTheDocument();

    fireEvent.change(endInput, { target: { value: '12:05' } });
    const repeatCheckbox = within(dialog).getByRole('checkbox');
    await user.click(repeatCheckbox);

    await user.click(within(dialog).getByRole('button', { name: /הוסף ליומן/i }));

    expect(
      await screen.findByText(/נוספו \d+ פעילויות קבועות לחודש/i)
    ).toBeInTheDocument();
  });

  it('supports multiple kindergartens on the same day, weekly view status toggling, and adding a kindergarten with all required fields', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'גנים ולקוחות' }));
    await user.click(screen.getByRole('button', { name: /הוסף גן \/ חוג \/ לקוח/i }));
    const kgDialog = screen.getByRole('dialog');
    await user.type(within(kgDialog).getByPlaceholderText(/לדוגמה: גן סמדר/i), 'מעון תמר');
    await user.type(within(kgDialog).getByPlaceholderText('050-0000000'), '054-9998877');
    await user.type(within(kgDialog).getByPlaceholderText('שם איש קשר'), 'תמר המנהלת');
    await user.type(within(kgDialog).getByPlaceholderText('רחוב ומספר'), 'רח׳ הכלנית 5');
    await user.type(within(kgDialog).getByPlaceholderText('לדוגמה: 350'), '420');
    await user.type(
      within(kgDialog).getByPlaceholderText('גילאי ילדים, שער כניסה וכו׳'),
      'גילאי 2-3 בחצר מוצלת'
    );
    await user.click(within(kgDialog).getByRole('button', { name: 'שמור גן' }));
    expect(screen.getAllByText('מעון תמר').length).toBeGreaterThanOrEqual(1);

    const weeklyButtons = screen.getAllByRole('button', { name: /תצוגה שבועית/i });
    await user.click(weeklyButtons[0]);
    const statusButtons = screen.getAllByRole('button', { name: /סמן כ/i });
    expect(statusButtons.length).toBeGreaterThan(0);
    await user.click(statusButtons[0]);
  });

  it('syncs the next month from the current month preserving times and previous animal alerts', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /סנכרן לחודש הבא/i }));
    const dialog = screen.getByRole('dialog');

    expect(
      within(dialog).getByText(/סנכרון חודש הבא לפי חודש קודם/i)
    ).toBeInTheDocument();

    const confirmBtn = within(dialog).getByRole('button', {
      name: /סנכרן \d+ פעילויות לחודש הבא/i,
    });
    await user.click(confirmBtn);

    expect(
      await screen.findByText(/סונכרנו \d+ פעילויות לחודש החדש/i)
    ).toBeInTheDocument();
  });

  it('generates End-of-Day report with times, phones, animals, and copies text to clipboard', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    const writeSpy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'דו״ח יומי' }));
    const dialog = screen.getByRole('dialog');

    expect(within(dialog).getByText('דו״ח יומי מסכם')).toBeInTheDocument();
    expect(within(dialog).getByText('גן סמדר')).toBeInTheDocument();
    expect(within(dialog).getByText('052-4189021')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /העתק דו״ח לטקסט/i }));
    expect(writeSpy).toHaveBeenCalled();
    expect(await within(dialog).findByText('הדו״ח הועתק!')).toBeInTheDocument();
  });

  it('allows adding animals and revisiting guide cleanly', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'החיות שלי' }));
    await user.type(
      screen.getByPlaceholderText(/שם החיה \(למשל: אוגר\)/i),
      'אוגר סורי'
    );
    await user.click(screen.getByRole('button', { name: 'הוסף חיה' }));
    expect(screen.getByText('אוגר סורי')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: /מדריך וסרטון/i })[0]);
    const guideDialog = screen.getByRole('dialog');
    expect(
      within(guideDialog).getByRole('heading', {
        name: /מדריך הפתיחה — ממלכת החיות של גאולה/i,
      })
    ).toBeInTheDocument();
  });

  it('triggers native PWA beforeinstallprompt directly when user clicks התקן אותי כאפליקציה', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    const mockPrompt = vi.fn().mockResolvedValue(undefined);
    const mockEvent = new Event('beforeinstallprompt') as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
    };
    mockEvent.prompt = mockPrompt;
    mockEvent.userChoice = Promise.resolve({ outcome: 'accepted', platform: 'web' });

    act(() => {
      window.dispatchEvent(mockEvent);
    });

    const installBtn = screen.getByRole('button', { name: /התקן אותי כאפליקציה/i });
    await user.click(installBtn);

    await waitFor(() => {
      expect(mockPrompt).toHaveBeenCalledTimes(1);
    });
  });

  it('shows tailored iPhone Safari Add-to-Home-Screen instructions on iOS devices', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const originalUA = navigator.userAgent;
    Object.defineProperty(navigator, 'userAgent', {
      value:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
      configurable: true,
    });

    try {
      const user = userEvent.setup();
      render(<App />);

      const installBtn = screen.getByRole('button', {
        name: /התקן אותי כאפליקציה/i,
      });
      await user.click(installBtn);

      const guideDialog = screen.getByRole('dialog');
      expect(
        within(guideDialog).getByText(/הוראות הוספה מהירות למכשירי אייפון ואייפד/i)
      ).toBeInTheDocument();
      expect(
        within(guideDialog).getByText(/הוסף למסך הבית \(Add to Home Screen\)/i)
      ).toBeInTheDocument();
    } finally {
      Object.defineProperty(navigator, 'userAgent', {
        value: originalUA,
        configurable: true,
      });
    }
  });

  it('shows tailored Chrome-on-iOS Share instructions when running Chrome on iPhone', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const originalUA = navigator.userAgent;
    Object.defineProperty(navigator, 'userAgent', {
      value:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/123.0.0.0 Mobile/15E148 Safari/604.1',
      configurable: true,
    });

    try {
      const user = userEvent.setup();
      render(<App />);

      await user.click(
        screen.getByRole('button', { name: /התקן אותי כאפליקציה/i })
      );

      const guideDialog = screen.getByRole('dialog');
      expect(
        within(guideDialog).getByText(/בשורת הכתובת למעלה בדפדפן Chrome/i)
      ).toBeInTheDocument();
    } finally {
      Object.defineProperty(navigator, 'userAgent', {
        value: originalUA,
        configurable: true,
      });
    }
  });

  it('deletes an existing activity session and updates the schedule cleanly', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'סדר יום' }));
    const editButtons = screen.getAllByRole('button', { name: /עריכה/i });
    const initialCount = editButtons.length;
    await user.click(editButtons[0]);

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /מחק/i }));

    expect(await screen.findByText('הפעילות נמחקה מהיומן')).toBeInTheDocument();
    expect(screen.queryAllByRole('button', { name: /עריכה/i }).length).toBe(
      initialCount - 1
    );
  });

  it('controls DemoVideoPlayer speed toggle and restart button inside the guide modal', async () => {
    const user = userEvent.setup();
    render(<App />);

    const dialog = screen.getByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: /הפעל סרטון הדגמה/i })
    );

    const speedBtn = within(dialog).getByRole('button', { name: /מהירות: 1x/i });
    await user.click(speedBtn);
    expect(
      within(dialog).getByRole('button', { name: /מהירות: 1\.5x/i })
    ).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole('button', { name: /4\. מניעת חזרה על חיה/i })
    );
    expect(within(dialog).getByText('סצנה 4 מתוך 6')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /מההתחלה/i }));
    expect(within(dialog).getByText('סצנה 1 מתוך 6')).toBeInTheDocument();
  });

  it('exports backup JSON and handles clearing & restoring demo sessions safely', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    const createObjectUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:mock-url');
    const revokeObjectUrlSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});

    try {
      render(<App />);
      await user.click(screen.getByRole('button', { name: 'החיות שלי' }));

      await user.click(
        screen.getByRole('button', { name: /הורד קובץ גיבוי/i })
      );
      expect(screen.getByText('קובץ הגיבוי הורד בהצלחה.')).toBeInTheDocument();
      expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);

      await user.click(
        screen.getByRole('button', {
          name: /נקה את כל הפעילויות ביומן \(התחל דף חלק\)/i,
        })
      );
      await user.click(screen.getByRole('button', { name: 'אישור' }));
      expect(await screen.findByText('היומן נוקה')).toBeInTheDocument();

      await user.click(
        screen.getByRole('button', { name: /שחזר נתוני דוגמה/i })
      );
      await user.click(screen.getByRole('button', { name: 'אישור' }));
      expect(await screen.findByText('שוחזרו נתוני הדוגמה')).toBeInTheDocument();
    } finally {
      createObjectUrlSpy.mockRestore();
      revokeObjectUrlSpy.mockRestore();
    }
  });

  it('displays actual kindergarten/daycare names instead of "גנים" count in Monthly, Weekly, and Daily views and shows End-of-Month financial summary', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    const writeSpy = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue(undefined);
    render(<App />);

    // Monthly view: must NOT show "1 גנים" or "2 גנים", must show place names & End-of-Month summary
    expect(screen.queryByText(/\d+\s*גנים/)).not.toBeInTheDocument();
    expect(screen.getAllByText(/גן סמדר/).length).toBeGreaterThanOrEqual(1);

    const monthSummary = screen.getByRole('region', {
      name: /סיכום סוף חודש וכספים/i,
    });
    expect(within(monthSummary).getByText('חוגים')).toBeInTheDocument();
    expect(within(monthSummary).getByText('ימי הולדת')).toBeInTheDocument();
    expect(within(monthSummary).getAllByText(/כלל רווחים:/).length).toBe(3);
    expect(
      within(monthSummary).getByText(/הרווחתי החודש בפועל \(בוצע\)/i)
    ).toBeInTheDocument();

    await user.click(
      within(monthSummary).getByRole('button', { name: /העתק סיכום חודשי/i })
    );
    expect(writeSpy).toHaveBeenCalled();
    expect(
      await within(monthSummary).findByText('הסיכום הועתק!')
    ).toBeInTheDocument();

    // Weekly view: must show place names instead of "גנים" count
    const weeklyButtons = screen.getAllByRole('button', {
      name: /תצוגה שבועית/i,
    });
    await user.click(weeklyButtons[0]);
    expect(screen.queryByText(/·\s*\d+\s*גנים/)).not.toBeInTheDocument();
    expect(screen.getAllByText(/גן סמדר/).length).toBeGreaterThanOrEqual(1);

    // Daily view: must show place names instead of "גנים" count
    await user.click(screen.getByRole('button', { name: 'סדר יום' }));
    expect(screen.queryByText(/^\d+\s*גנים$/)).not.toBeInTheDocument();
    expect(screen.getAllByText(/גן סמדר/).length).toBeGreaterThanOrEqual(1);
  });

  it('updates quick-add button text dynamically for חוג & יום הולדת and enforces all quick-add fields as required', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /פעילות חדשה/i }));
    const dialog = screen.getByRole('dialog');

    await user.click(
      within(dialog).getByRole('button', { name: /הוסף גן \/ חוג \/ יום הולדת חדש/i })
    );

    const typeSelect = within(dialog).getAllByRole('combobox')[0];
    await user.selectOptions(typeSelect, 'חוג');
    expect(
      within(dialog).getByRole('button', { name: /שמור ובחר חוג זה/i })
    ).toBeInTheDocument();

    // Missing required fields must trigger validation error
    await user.type(
      within(dialog).getByPlaceholderText(/לדוגמה: חוג חיות מתנ״ס/i),
      'חוג חיות'
    );
    await user.click(
      within(dialog).getByRole('button', { name: /שמור ובחר חוג זה/i })
    );
    expect(
      within(dialog).getByText(/כל השדות בהוספת מסגרת חדשה הם שדות חובה/i)
    ).toBeInTheDocument();

    await user.selectOptions(typeSelect, 'יום הולדת');
    expect(
      within(dialog).getByRole('button', { name: /שמור ובחר יום הולדת זה/i })
    ).toBeInTheDocument();

    await user.clear(within(dialog).getByPlaceholderText(/לדוגמה: יום הולדת נועה/i));
    await user.type(
      within(dialog).getByPlaceholderText(/לדוגמה: יום הולדת נועה/i),
      'יום הולדת שירה'
    );
    await user.type(within(dialog).getByPlaceholderText('050-0000000'), '052-3334455');
    await user.type(within(dialog).getByPlaceholderText('שם ההורה'), 'אמא מיכל');
    const priceInputs = within(dialog).getAllByPlaceholderText('לדוגמה: 350');
    await user.type(priceInputs[0], '1200');
    await user.click(
      within(dialog).getByRole('button', { name: /שמור ובחר יום הולדת זה/i })
    );

    expect(within(dialog).getByText(/יום הולדת שירה \(יום הולדת\)/i)).toBeInTheDocument();
  });

  it('allows adding a custom-named priced group inside a kindergarten, selecting it in ActivityModal, and seeing separate group totals in monthly summary', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    // Open Kindergartens tab, add a group to גן סמדר
    await user.click(screen.getByRole('button', { name: 'גנים ולקוחות' }));
    await user.click(screen.getByRole('button', { name: /הוסף קבוצה/i }));

    const nameInput = screen.getByPlaceholderText(/גן תמר קבוצה א גיל 6/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'גן סמדר קבוצה א גיל 6');
    const priceInput = screen.getByPlaceholderText('מחיר ₪');
    await user.clear(priceInput);
    await user.type(priceInput, '180');
    await user.click(screen.getByRole('button', { name: 'הוסף קבוצה' }));

    // Both default group (גן סמדר) and the new group (180 ₪) should appear inside the kindergarten unit
    expect(screen.getAllByText('גן סמדר קבוצה א גיל 6').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/180 ₪/).length).toBeGreaterThanOrEqual(1);

    // Schedule a session for the new group in ActivityModal and verify price auto-fills to 180
    await user.click(screen.getByRole('button', { name: 'לוח חודשי' }));
    await user.click(screen.getByRole('button', { name: /פעילות חדשה/i }));
    const dialog = screen.getByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: /גן סמדר קבוצה א גיל 6/i })
    );
    expect(within(dialog).getByLabelText(/מחיר לפעילות/i)).toHaveValue(180);
    await user.click(within(dialog).getByRole('button', { name: /הוסף ליומן/i }));

    // Verify per-group monthly breakdown shows both groups separately under גן סמדר
    const monthSummary = screen.getByRole('region', {
      name: /סיכום סוף חודש וכספים/i,
    });
    expect(
      within(monthSummary).getByText(/סיכום לפי גנים וקבוצות/i)
    ).toBeInTheDocument();
    expect(
      within(monthSummary).getByText('גן סמדר קבוצה א גיל 6')
    ).toBeInTheDocument();
  });

  it('allows removing a single animal unit or clearing all animals from the brought-animals history list', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'סדר יום' }));

    // גן סמדר starts with ארנבת in its brought-animals history list
    const removeRabbitBtn = screen.getByRole('button', {
      name: /הסר את ארנבת מתאריך/i,
    });
    await user.click(removeRabbitBtn);

    expect(
      await screen.findByText('החיה הוסרה מרשימת החיות שהובאו')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /הסר את ארנבת מתאריך/i })
    ).not.toBeInTheDocument();

    // Open Kindergartens tab and verify "נקה הכל" works on a kindergarten with brought animals
    await user.click(screen.getByRole('button', { name: 'גנים ולקוחות' }));
    await user.click(screen.getAllByText('מעון הדס')[0]);
    const clearAllBtn = screen.getByRole('button', { name: /נקה הכל/i });
    await user.click(clearAllBtn);
    await user.click(screen.getByRole('button', { name: 'אישור' }));

    expect(
      await screen.findByText('רשימת החיות שהובאו נוקתה — אפשר להתחיל מחדש')
    ).toBeInTheDocument();
  });

  it('edits kindergarten name & groups with total sum inside ActivityModal and KindergartensView, and shows chronological DD/MM - animal rows', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    // Open ActivityModal -> edit selected kindergarten & add a second group -> check total sum
    await user.click(screen.getByRole('button', { name: /פעילות חדשה/i }));
    const dialog = screen.getByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: /ערוך פרטי גן סמדר וקבוצותיו/i })
    );

    // Add group 2 inside edit form
    await user.click(within(dialog).getByRole('button', { name: /הוסף קבוצה/i }));
    const grp1Name = within(dialog).getByLabelText('שם קבוצה 1');
    const grp1Price = within(dialog).getByLabelText('מחיר קבוצה 1');
    const grp2Name = within(dialog).getByLabelText('שם קבוצה 2');
    const grp2Price = within(dialog).getByLabelText('מחיר קבוצה 2');

    await user.clear(grp1Name);
    await user.type(grp1Name, 'קבוצה א בוגרים');
    await user.clear(grp1Price);
    await user.type(grp1Price, '180');
    await user.clear(grp2Name);
    await user.type(grp2Name, 'קבוצה ב צעירים');
    await user.clear(grp2Price);
    await user.type(grp2Price, '220');

    expect(
      within(dialog).getByText(/סה״כ מחיר לכל 2 הקבוצות:/i)
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/400 ₪/)).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole('button', { name: /שמור שינויי גן וקבוצות/i })
    );
    expect(within(dialog).getByText('קבוצה א בוגרים')).toBeInTheDocument();
    expect(within(dialog).getByText('קבוצה ב צעירים')).toBeInTheDocument();
    expect(within(dialog).getAllByText(/400 ₪/).length).toBeGreaterThanOrEqual(1);
    await user.click(within(dialog).getByRole('button', { name: 'ביטול' }));

    // Check KindergartensView shows ordered groups table + total sum + "ערוך גן וקבוצות" button
    await user.click(screen.getByRole('button', { name: 'גנים ולקוחות' }));
    expect(
      screen.getByRole('button', { name: /ערוך גן וקבוצות/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/סה״כ מחיר לכל 2 הקבוצות \(ביקור מלא\):/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/400 ₪/).length).toBeGreaterThanOrEqual(1);
  });

  it('selects all 3 groups in ActivityModal to sum exact total (560 ₪), displays "(3 קבוצות)" across Monthly/Weekly/Daily views, and splits earnings per group', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    // Open ActivityModal -> edit גן סמדר to have 3 groups: 180, 180, 200 (= 560 ₪)
    await user.click(screen.getByRole('button', { name: /פעילות חדשה/i }));
    const dialog = screen.getByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: /ערוך פרטי גן סמדר וקבוצותיו/i })
    );
    await user.click(within(dialog).getByRole('button', { name: /הוסף קבוצה/i }));
    await user.click(within(dialog).getByRole('button', { name: /הוסף קבוצה/i }));

    await user.clear(within(dialog).getByLabelText('שם קבוצה 1'));
    await user.type(within(dialog).getByLabelText('שם קבוצה 1'), 'גיל שנה');
    await user.clear(within(dialog).getByLabelText('מחיר קבוצה 1'));
    await user.type(within(dialog).getByLabelText('מחיר קבוצה 1'), '180');

    await user.clear(within(dialog).getByLabelText('שם קבוצה 2'));
    await user.type(within(dialog).getByLabelText('שם קבוצה 2'), 'גיל שנתיים');
    await user.clear(within(dialog).getByLabelText('מחיר קבוצה 2'));
    await user.type(within(dialog).getByLabelText('מחיר קבוצה 2'), '180');

    await user.clear(within(dialog).getByLabelText('שם קבוצה 3'));
    await user.type(within(dialog).getByLabelText('שם קבוצה 3'), 'גיל 3');
    await user.clear(within(dialog).getByLabelText('מחיר קבוצה 3'));
    await user.type(within(dialog).getByLabelText('מחיר קבוצה 3'), '200');

    await user.click(
      within(dialog).getByRole('button', { name: /שמור שינויי גן וקבוצות/i })
    );

    // All 3 groups are now automatically selected after adding them -> price input is 560
    expect(within(dialog).getByLabelText(/מחיר לפעילות/i)).toHaveValue(560);
    expect(
      within(dialog).getByRole('button', { name: /נבחרו כל הקבוצות/i })
    ).toBeInTheDocument();

    // Set a clean date in current month (today) and save
    await user.click(within(dialog).getByRole('button', { name: /הוסף ליומן/i }));

    // Monthly view must display "גן סמדר (3 קבוצות)" and include 560 in summary breakdown
    expect(screen.getAllByText(/גן סמדר \(3 קבוצות\)/).length).toBeGreaterThanOrEqual(1);
    const monthSummary = screen.getByRole('region', {
      name: /סיכום סוף חודש וכספים/i,
    });
    expect(within(monthSummary).getByText('גיל שנה')).toBeInTheDocument();
    expect(within(monthSummary).getByText('גיל שנתיים')).toBeInTheDocument();
    expect(within(monthSummary).getByText('גיל 3')).toBeInTheDocument();
    expect(within(monthSummary).getByText(/3 קבוצות/)).toBeInTheDocument();

    // Weekly view displays "גן סמדר (3 קבוצות)"
    await user.click(screen.getAllByRole('button', { name: /תצוגה שבועית/i })[0]);
    expect(screen.getAllByText(/גן סמדר \(3 קבוצות\)/).length).toBeGreaterThanOrEqual(1);

    // Daily view displays "גן סמדר (3 קבוצות)"
    await user.click(screen.getByRole('button', { name: 'סדר יום' }));
    expect(screen.getAllByText(/גן סמדר \(3 קבוצות\)/).length).toBeGreaterThanOrEqual(1);
  });

  it('uses kindergarten.name (never group 1 name) for גן חני, auto-sums 3×180=540 ₪ when marked בוצע, and provides one-click include-all for single-group legacy sessions', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    // Create גן חני with 3 groups (180 each = 540 ₪)
    await user.click(screen.getByRole('button', { name: /פעילות חדשה/i }));
    const dialog = screen.getByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: /הוסף גן \/ חוג \/ יום הולדת חדש/i })
    );

    await user.type(within(dialog).getByPlaceholderText(/לדוגמה: גן סמדר/i), 'גן חני');
    await user.type(within(dialog).getByPlaceholderText('050-0000000'), '050-5554433');
    await user.type(within(dialog).getByPlaceholderText('שם הגננת'), 'חני');
    await user.type(within(dialog).getByPlaceholderText('לדוגמה: 350'), '180');

    await user.click(within(dialog).getByRole('button', { name: /הוסף קבוצה/i }));
    await user.click(within(dialog).getByRole('button', { name: /הוסף קבוצה/i }));

    const g1Input = within(dialog).getByPlaceholderText('שם קבוצה 1');
    const g2Input = within(dialog).getByPlaceholderText('שם קבוצה 2');
    const g3Input = within(dialog).getByPlaceholderText('שם קבוצה 3');
    await user.clear(g1Input);
    await user.type(g1Input, 'גן חני גיל שנה');
    await user.clear(g2Input);
    await user.type(g2Input, 'גן חני גיל שנתיים');
    await user.clear(g3Input);
    await user.type(g3Input, 'גן חני גיל 3');

    await user.click(
      within(dialog).getByRole('button', { name: /שמור ובחר גן זה/i })
    );

    // Must auto-select ALL 3 groups and sum 540 ₪
    expect(within(dialog).getByLabelText(/מחיר לפעילות/i)).toHaveValue(540);

    // First save as single group to verify legacy display uses "גן חני" (NOT "גן חני גיל שנה")
    await user.click(
      within(dialog).getByRole('button', { name: /גן חני גיל שנה/i })
    );
    expect(within(dialog).getByLabelText(/מחיר לפעילות/i)).toHaveValue(180);
    await user.click(within(dialog).getByRole('button', { name: /ארנבת/i }));
    await user.click(within(dialog).getByRole('button', { name: /הוסף ליומן/i }));

    // Heading in selected-day inspector must be "גן חני" (never "גן חני גיל שנה")
    expect(screen.getByRole('heading', { name: 'גן חני' })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /גן חני גיל שנה/i })
    ).not.toBeInTheDocument();

    // One-click button upgrades single-group visit to all 3 groups (540 ₪)
    await user.click(
      screen.getByRole('button', { name: /כלול את כל 3 הקבוצות \(540 ₪\)/i })
    );
    expect(screen.getAllByText(/גן חני \(3 קבוצות\)/).length).toBeGreaterThanOrEqual(1);

    // Mark the גן חני visit as בוצע and verify 540 ₪ is included in actual monthly profit
    const haniHeading = screen.getByRole('heading', { name: 'גן חני (3 קבוצות)' });
    const haniCard = haniHeading.closest('div.p-4') as HTMLElement;
    await user.click(within(haniCard).getByRole('button', { name: 'מתוכנן' }));

    const monthSummary = screen.getByRole('region', {
      name: /סיכום סוף חודש וכספים/i,
    });
    expect(within(monthSummary).getByText('גן חני')).toBeInTheDocument();
    expect(within(monthSummary).getByText('גן חני גיל שנה')).toBeInTheDocument();
    expect(within(monthSummary).getByText('גן חני גיל שנתיים')).toBeInTheDocument();
    expect(within(monthSummary).getByText('גן חני גיל 3')).toBeInTheDocument();
    expect(within(monthSummary).getAllByText(/540 ₪/).length).toBeGreaterThanOrEqual(1);
    expect(within(monthSummary).getAllByText(/בוצע: 180 ₪/).length).toBe(3);
  });

  it('shows circular bottom-center scroll-to-top button when scrolled down and scrolls back to top on click', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true, writable: true });
    render(<App />);

    // Hidden at top of page
    expect(screen.queryByRole('button', { name: 'חזרה לראש הדף' })).not.toBeInTheDocument();

    // Visible when scrolled down
    Object.defineProperty(window, 'scrollY', { value: 250, configurable: true, writable: true });
    fireEvent.scroll(window);
    const scrollBtn = screen.getByRole('button', { name: 'חזרה לראש הדף' });
    expect(scrollBtn).toBeInTheDocument();
    expect(scrollBtn.className).toContain('rounded-full');
    expect(scrollBtn.className).toContain('left-1/2');

    // Clicking scrolls back to top smoothly
    await user.click(scrollBtn);
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });

    // Hidden again at top
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true, writable: true });
    fireEvent.scroll(window);
    expect(screen.queryByRole('button', { name: 'חזרה לראש הדף' })).not.toBeInTheDocument();

    scrollToSpy.mockRestore();
  });

  it('closes modals via Escape key, blocks duplicate animal names, and rejects corrupted backup JSON safely', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    // ActivityModal closes on Escape
    await user.click(screen.getByRole('button', { name: /פעילות חדשה/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // DailyReportModal closes on Escape
    await user.click(screen.getByRole('button', { name: /דו״ח יומי/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Duplicate animal prevention
    await user.click(screen.getByRole('button', { name: 'החיות שלי' }));
    const animalNameInput = screen.getByPlaceholderText(/שם החיה/i);
    await user.type(animalNameInput, 'ארנבת');
    await user.click(screen.getByRole('button', { name: 'הוסף חיה' }));
    expect(screen.getByText(/החיה "ארנבת" כבר קיימת ברשימה/i)).toBeInTheDocument();

    // Corrupted backup JSON rejected safely
    const fileInput = screen.getByLabelText('בחר קובץ גיבוי JSON');
    const badFile = new File(['{not valid json'], 'bad.json', {
      type: 'application/json',
    });
    await user.upload(fileInput, badFile);
    expect(
      await screen.findByText(/לא ניתן לקרוא את קובץ ה-JSON/i)
    ).toBeInTheDocument();

    // Structurally malformed backup JSON rejected safely (no crash)
    const malformedFile = new File(
      [JSON.stringify({ kindergartens: [null], animals: [], sessions: [null] })],
      'malformed.json',
      { type: 'application/json' }
    );
    await user.upload(fileInput, malformedFile);
    expect(
      await screen.findByText(/נתוני הגנים בקובץ הגיבוי אינם תקינים/i)
    ).toBeInTheDocument();
  });

  it('passes DOM accessibility checks: every button and image has an accessible name/alt', () => {
    const { container } = render(<App />);
    const buttons = Array.from(container.querySelectorAll('button'));
    for (const btn of buttons) {
      const hasName =
        Boolean(btn.textContent?.trim()) ||
        Boolean(btn.getAttribute('aria-label')) ||
        Boolean(btn.getAttribute('title'));
      expect(hasName).toBe(true);
    }
    const images = Array.from(container.querySelectorAll('img'));
    for (const img of images) {
      expect(Boolean(img.getAttribute('alt')?.trim())).toBe(true);
    }
  });

  it('displays kindergarten address directly below phone number in Monthly, Weekly, and Daily views', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    // Add a visit for גן סמדר (which has address "רח׳ התמר 14") on the selected day
    await user.click(screen.getByRole('button', { name: /פעילות חדשה/i }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /הוסף ליומן/i }));

    // Monthly selected-day panel: address appears inside the same card directly after phone link
    const inspector = screen.getByRole('complementary');
    const monthlyAddresses = within(inspector).getAllByText('רח׳ התמר 14');
    expect(monthlyAddresses.length).toBeGreaterThanOrEqual(1);
    const monthlyPhone = within(inspector).getAllByText('052-4189021')[0].closest('a')!;
    const monthlyAddress = monthlyAddresses[0].closest('div')!;
    expect(
      monthlyPhone.compareDocumentPosition(monthlyAddress) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    // Weekly view: address appears directly after phone link
    await user.click(screen.getAllByRole('button', { name: /תצוגה שבועית/i })[0]);
    const weeklyPhone = screen.getAllByText('052-4189021')[0].closest('a')!;
    const weeklyAddress = screen.getAllByText('רח׳ התמר 14')[0].closest('div')!;
    expect(
      weeklyPhone.compareDocumentPosition(weeklyAddress) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    // Daily view: address appears on its own line below phone row
    await user.click(screen.getByRole('button', { name: 'סדר יום' }));
    const dailyPhone = screen.getAllByText('052-4189021')[0].closest('a')!;
    const dailyAddress = screen.getAllByText('רח׳ התמר 14')[0].closest('div')!;
    expect(
      dailyPhone.compareDocumentPosition(dailyAddress) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('supports Reminders sub-tab inside Animals with separate General Notes & Price Quotes views, edit/delete, and unsaved-changes guard dialog', async () => {
    localStorage.setItem('geula_animals_onboarding_seen_v1', '1');
    const user = userEvent.setup();
    render(<App />);

    // Open Animals tab -> click top "תזכורות" tab button
    await user.click(screen.getAllByRole('button', { name: 'החיות שלי' })[0]);
    await user.click(screen.getByRole('tab', { name: /תזכורות/i }));

    // Initially shows the 2 category buttons without showing both forms
    expect(screen.getByRole('button', { name: /הודעות כלליות/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /הצעות מחיר שהוצעו/i })).toBeInTheDocument();
    expect(screen.queryByLabelText('תוכן הפתק / ההודעה')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('שם לקוח')).not.toBeInTheDocument();

    // Open Category 1: הודעות כלליות (ONLY notes visible)
    await user.click(screen.getByRole('button', { name: /הודעות כלליות/i }));
    const noteInput = screen.getByLabelText('תוכן הפתק / ההודעה');
    expect(noteInput).toBeInTheDocument();
    expect(screen.queryByLabelText('שם לקוח')).not.toBeInTheDocument();

    // Type unsaved note -> try switching top tab -> alert appears!
    await user.type(noteInput, 'לקנות חציר לארנבת');
    await user.click(screen.getAllByRole('button', { name: 'לוח חודשי' })[0]);
    const alertDialog = screen.getByRole('dialog');
    expect(within(alertDialog).getByText('יש שינויים שלא נשמרו')).toBeInTheDocument();

    // Click "חזור לשמור" -> stays on notes with draft preserved
    await user.click(within(alertDialog).getByRole('button', { name: 'חזור לשמור' }));
    expect(screen.getByLabelText('תוכן הפתק / ההודעה')).toHaveValue('לקנות חציר לארנבת');

    // Save note
    await user.click(screen.getByRole('button', { name: 'שמירה' }));
    expect(screen.getByText('לקנות חציר לארנבת')).toBeInTheDocument();

    // Edit note
    await user.click(screen.getByRole('button', { name: 'ערוך הודעה' }));
    const editNoteInput = screen.getByLabelText('תוכן הפתק / ההודעה');
    await user.clear(editNoteInput);
    await user.type(editNoteInput, 'לקנות חציר ותפוחים לארנבת');
    await user.click(screen.getByRole('button', { name: 'שמור שינויים' }));
    expect(screen.getByText('לקנות חציר ותפוחים לארנבת')).toBeInTheDocument();

    // Switch to Category 2: הצעות מחיר שהוצעו (ONLY quotes visible)
    await user.click(screen.getByRole('button', { name: 'הצעות מחיר שהוצעו' }));
    expect(screen.queryByLabelText('תוכן הפתק / ההודעה')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('שם לקוח'), 'דנה כהן');
    await user.type(screen.getByLabelText('מה ביקש'), 'הפעלת יום הולדת ל-25 ילדים');
    await user.type(screen.getByLabelText('הצעת מחיר (₪)'), '850');

    // Try switching back to notes before saving -> alert appears!
    await user.click(screen.getByRole('button', { name: 'הודעות כלליות' }));
    const switchAlert = screen.getByRole('dialog');
    await user.click(within(switchAlert).getByRole('button', { name: 'חזור לשמור' }));
    expect(screen.getByLabelText('שם לקוח')).toHaveValue('דנה כהן');

    // Save quote
    await user.click(screen.getByRole('button', { name: 'שמירה' }));
    expect(screen.getByText('דנה כהן')).toBeInTheDocument();
    expect(screen.getByText(/850 ₪/)).toBeInTheDocument();

    // Re-open quote by clicking it, edit price, and save
    await user.click(screen.getByText('דנה כהן'));
    const priceInput = screen.getByLabelText('הצעת מחיר (₪)');
    await user.clear(priceInput);
    await user.type(priceInput, '900');
    await user.click(screen.getByRole('button', { name: 'שמור שינויים' }));
    expect(screen.getByText(/900 ₪/)).toBeInTheDocument();

    // Delete quote via trash icon + inline confirmation
    await user.click(screen.getByRole('button', { name: 'מחק הצעת מחיר עבור דנה כהן' }));
    await user.click(screen.getByRole('button', { name: 'אישור מחיקה' }));
    expect(screen.queryByText('דנה כהן')).not.toBeInTheDocument();

    // Go back to notes and delete note via trash icon + inline confirmation
    await user.click(screen.getByRole('button', { name: 'הודעות כלליות' }));
    await user.click(screen.getByRole('button', { name: 'מחק הודעה' }));
    await user.click(screen.getByRole('button', { name: 'אישור מחיקה' }));
    expect(screen.queryByText('לקנות חציר ותפוחים לארנבת')).not.toBeInTheDocument();
  });
});
