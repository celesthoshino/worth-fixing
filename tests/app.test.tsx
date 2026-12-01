import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App.tsx';

// The hero figure in the result card (the phone-only summary bar repeats the same words).
const heroText = (): string | null | undefined =>
  screen.getByText(/chance it can be fixed/i, { selector: '.hero-caption' }).parentElement?.textContent;

describe('Worth Fixing? app', () => {
  it('finds an item from the home page and shows its odds', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: /broken\? don’t bin it yet/i })).toBeInTheDocument();

    await user.type(screen.getByRole('combobox'), 'hoover');
    await user.click(await screen.findByRole('option', { name: /vacuum cleaner/i }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Vacuum cleaner' })).toBeInTheDocument();
    expect(heroText()).toMatch(/^\d{1,3}%/);
    expect(screen.getByRole('img', { name: /outcomes for vacuum cleaners/i })).toBeInTheDocument();
  });

  it('picks up the symptom from a sentence typed into the search box', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByRole('combobox'), "my kettle won't heat up{Enter}");
    expect(await screen.findByRole('heading', { level: 1, name: 'Kettle' })).toBeInTheDocument();
    expect(window.location.hash).toContain('symptom=heating');
    expect(screen.getByRole('button', { name: 'Heating problem' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('updates the odds when a symptom and age are chosen', async () => {
    window.history.replaceState(null, '', '#/check?item=flat-screen');
    const user = userEvent.setup();
    render(<App />);
    const before = heroText();

    await user.click(screen.getByRole('button', { name: 'Screen or display' }));
    await waitFor(() => expect(heroText()).not.toBe(before));
    expect(window.location.hash).toContain('symptom=screen');

    await user.click(screen.getByRole('button', { name: '10–20 years' }));
    await waitFor(() => expect(window.location.hash).toContain('age=10-20'));
    expect(screen.getByText(/aged 10–20 years/i)).toBeInTheDocument();
  });

  it('detects a symptom from a free-text description', async () => {
    window.history.replaceState(null, '', '#/check?item=kettle');
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText(/describe it in your own words/i), 'Wasserkocher heizt nicht');
    expect(await screen.findByText(/Matched: Heating problem/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Heating problem' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows non-electric tips for non-electric items', async () => {
    window.history.replaceState(null, '', '#/check?item=bicycle');
    render(<App />);
    expect(await screen.findByText(/patching an inner tube/i)).toBeInTheDocument();
    expect(screen.queryByText(/fresh batteries/i)).not.toBeInTheDocument();
  });

  it('logs a plan and records the outcome in My repairs', async () => {
    window.history.replaceState(null, '', '#/check?item=laptop');
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Take it to a repair café' }));
    expect(screen.getByRole('status')).toHaveTextContent(/saved to my repairs/i);

    window.location.hash = '#/log';
    expect(await screen.findByRole('heading', { level: 1, name: 'My repairs' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Laptop' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Fixed it' }));
    const stored = JSON.parse(window.localStorage.getItem('worth-fixing:repairs:v1') ?? '[]') as Array<{ outcome: string }>;
    expect(stored[0]?.outcome).toBe('fixed');
  });

  it('keeps one My repairs entry per check when the plan changes', async () => {
    window.history.replaceState(null, '', '#/check?item=laptop');
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Take it to a repair café' }));
    await user.click(screen.getByRole('button', { name: 'Fix it myself' }));
    await user.click(screen.getByRole('button', { name: 'Fix it myself' }));

    const stored = JSON.parse(window.localStorage.getItem('worth-fixing:repairs:v1') ?? '[]') as Array<{ plan: string }>;
    expect(stored).toHaveLength(1);
    expect(stored[0]?.plan).toBe('diy');
    expect(screen.getByRole('button', { name: 'Fix it myself' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('undoes a symptom it picked from a description once the text stops matching', async () => {
    window.history.replaceState(null, '', '#/check?item=kettle');
    const user = userEvent.setup();
    render(<App />);
    const box = screen.getByLabelText(/describe it in your own words/i);

    await user.type(box, "it won't heat up");
    await waitFor(() => expect(window.location.hash).toContain('symptom=heating'));
    await user.clear(box);
    await user.type(box, 'hmm');
    await waitFor(() => expect(window.location.hash).not.toContain('symptom='));
  });

  it('links back from My repairs to the exact check, including “20+ years”', () => {
    window.localStorage.setItem(
      'worth-fixing:repairs:v1',
      JSON.stringify([
        { id: 'a', slug: 'lamp', symptom: null, age: '20+', plan: 'diy', odds: 0.9, outcome: null, createdAt: '2026-11-20T10:00:00.000Z' },
      ]),
    );
    window.history.replaceState(null, '', '#/log');
    render(<App />);
    expect(screen.getByRole('link', { name: 'Lamp' })).toHaveAttribute('href', '#/check?item=lamp&age=20%2B');
  });

  it('renders the data page with a table view for its charts', async () => {
    window.history.replaceState(null, '', '#/data');
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: /repairs tell us/i })).toBeInTheDocument();

    const toggles = screen.getAllByRole('button', { name: 'Show table' });
    expect(toggles.length).toBeGreaterThanOrEqual(5);
    const tablesBefore = screen.getAllByRole('table').length;
    await user.click(toggles[0] as HTMLElement);
    expect(screen.getAllByRole('table').length).toBe(tablesBefore + 1);
  });
});
