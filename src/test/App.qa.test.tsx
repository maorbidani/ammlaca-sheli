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
    const rabbitOption = within(dialog).getByRole('button', { name: /ארנבת/i });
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

    const dateInput = within(dialog).getByLabelText(/תאריך/i);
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
});
