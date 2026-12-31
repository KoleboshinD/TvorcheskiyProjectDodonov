import React, { useState } from 'react';

export default function Feedback() {
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState('');

  async function send(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setSending(true);
    setResult('');
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values)
      });
      const data = await response.json();
      if (response.ok) {
        form.reset();
        setResult('Спасибо! Ваше сообщение отправлено.');
      } else {
        setResult(data.error);
      }
    } catch {
      setResult('Не удалось отправить сообщение. Попробуйте ещё раз.');
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={send} className="feedback">
      <label>Имя<input name="name" autoComplete="name" required minLength="2" maxLength="80" /></label>
      <label>Электронная почта<input type="email" name="email" autoComplete="email" required maxLength="254" /></label>
      <label className="full">Сообщение<textarea name="message" rows="4" required minLength="5" maxLength="2000" /></label>
      <button className="button dark" disabled={sending}>{sending ? 'Отправка…' : 'Отправить сообщение'}</button>
      <p className="full" role="status">{result}</p>
    </form>
  );
}
