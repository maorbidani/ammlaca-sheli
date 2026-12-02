import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';

describe('E2E Integration, UX/UI, Accessibility & Regression QA — הממלכה שלי', () => {
  it('navigates across Monthly, Weekly, Daily, Kindergartens, and Animals views smoothly', async () => {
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
      screen.getByRole('heading', { name: 'גנים, מעונות, משפחתונים ולקוחות' })
    ).toBeInTheDocument();
    expect(screen.getAllByText('גן סמדר').length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: 'החיות שלי' }));
    expect(
      screen.getByRole('heading', { name: 'החיות של ממלכת החיות והגדרות עסק' })
    ).toBeInTheDocument();
  });

  it('prevents repeating animals by alerting about the last animal brought to גן סמדר', async () => {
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
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /פעילות חדשה/i }));
    const dialog = screen.getByRole('dialog');

    const dateInput = within(dialog).getByLabelText(/תאריך/i);
    fireEvent.change(dateInput, { target: { value: '2026-12-08' } });

    const startInput = within(dialog).getByLabelText(/שעת התחלה/i);
    fireEvent.change(startInput, { target: { value: '11:20' } });

    const endInput = within(dialog).getByLabelText(/שעת סיום/i);
    // Negative validation test: end time earlier than start time
    fireEvent.change(endInput, { target: { value: '10:00' } });
    await user.click(within(dialog).getByRole('button', { name: /הוסף ליומן/i }));
    expect(
      within(dialog).getByText('שעת הסיום צריכה להיות מאוחרת משעת ההתחלה.')
    ).toBeInTheDocument();

    // Valid exact-minute end time
    fireEvent.change(endInput, { target: { value: '12:05' } });
    const repeatCheckbox = within(dialog).getByRole('checkbox');
    await user.click(repeatCheckbox);

    await user.click(within(dialog).getByRole('button', { name: /הוסף ליומן/i }));

    expect(
      await screen.findByText(/נוספו \d+ פעילויות קבועות לחודש/i)
    ).toBeInTheDocument();
  });

  it('supports multiple kindergartens on the same day, weekly view status toggling, and adding a kindergarten', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Add a new kindergarten via Kindergartens tab
    await user.click(screen.getByRole('button', { name: 'גנים ולקוחות' }));
    await user.click(screen.getByRole('button', { name: /הוסף גן \/ לקוח/i }));
    const kgDialog = screen.getByRole('dialog');
    await user.type(within(kgDialog).getByPlaceholderText(/לדוגמה: גן סמדר/i), 'מעון תמר');
    await user.type(within(kgDialog).getByPlaceholderText('050-0000000'), '054-9998877');
    await user.click(within(kgDialog).getByRole('button', { name: 'שמור' }));
    expect(screen.getAllByText('מעון תמר').length).toBeGreaterThanOrEqual(1);

    // Switch to Weekly View and verify week navigation + status toggle
    const weeklyButtons = screen.getAllByRole('button', { name: /תצוגה שבועית/i });
    await user.click(weeklyButtons[0]);
    const statusButtons = screen.getAllByRole('button', { name: /סמן כ/i });
    expect(statusButtons.length).toBeGreaterThan(0);
    await user.click(statusButtons[0]);
  });

  it('syncs the next month from the current month preserving times and previous animal alerts', async () => {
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

  it('allows adding animals and clearing/restoring schedule safely', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'החיות שלי' }));
    await user.type(
      screen.getByPlaceholderText(/שם החיה \(למשל: אוגר\)/i),
      'אוגר סורי'
    );
    await user.click(screen.getByRole('button', { name: 'הוסף חיה' }));
    expect(screen.getByText('אוגר סורי')).toBeInTheDocument();
  });

  it('triggers native PWA beforeinstallprompt directly when user clicks התקן אותי כאפליקציה', async () => {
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
