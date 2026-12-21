import { useRef, useState } from 'react';
import { MapPin, Phone, Send } from 'lucide-react';
import { profile } from '../data/portfolio';

export default function Contact() {
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const submission = useRef(null);
  const sending = status === 'sending';

  async function sendMessage(event) {
    event.preventDefault();
    if (sending) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const name = fields.get('name').trim();
    const email = fields.get('email').trim();
    const phone = fields.get('phone').trim();
    const message = fields.get('message').trim();

    if (!name || !message) {
      setError('Enter your name and a message to continue.');
      setStatus('failed');
      form.elements[!name ? 'name' : 'message'].focus();
      return;
    }

    const previous = submission.current;
    if (!previous || previous.name !== name || previous.email !== email || previous.phone !== phone || previous.message !== message) {
      submission.current = { id: `${9999999999999 - Date.now()}-${crypto.randomUUID()}`, name, email, phone, message };
    }
    setStatus('sending');
    setError('');

    try {
      const response = await fetch('/api/portfolio?action=message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...submission.current, _honey: fields.get('_honey') }),
        signal: AbortSignal.timeout(12000),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.saved) throw new Error(result?.error || 'Please try again.');

      form.reset();
      submission.current = null;
      setStatus('sent');
    } catch (error) {
      setError(error.name === 'TimeoutError' ? 'The request timed out. Please try again.' : error.message);
      setStatus('failed');
    }
  }

  return (
    <section className="section contact-section" id="contact" aria-labelledby="contact-heading">
      <div className="container contact-grid">
        <div data-reveal="left">
          <p className="eyebrow">Contact</p>
          <h2 id="contact-heading">Let’s talk<span>.</span></h2>
          <p className="contact-intro">Have a Flutter project, a role, or an idea you want to discuss? Send me a message.</p>
          <address className="contact-methods">
            <a href={`tel:${profile.phone.replaceAll(' ', '')}`}><Phone size={19} aria-hidden="true" /> {profile.phone}</a>
            <span><MapPin size={19} aria-hidden="true" /> {profile.location}</span>
          </address>
        </div>

        <form className="contact-form" onSubmit={sendMessage} aria-label="Send Pritesh a message" data-reveal="right">
          <label htmlFor="contact-name">Name
            <input id="contact-name" name="name" autoComplete="name" placeholder="Your name" maxLength={100} required readOnly={sending} />
          </label>
          <div className="contact-fields">
            <label htmlFor="contact-email">Email (optional)
              <input id="contact-email" name="email" type="email" autoComplete="email" maxLength={254} readOnly={sending} />
            </label>
            <label htmlFor="contact-phone">Phone number (optional)
              <input id="contact-phone" name="phone" type="tel" autoComplete="tel" maxLength={50} readOnly={sending} />
            </label>
          </div>
          <label htmlFor="contact-message">Message
            <textarea id="contact-message" name="message" rows={5} maxLength={3000} placeholder="Tell me what you have in mind." required readOnly={sending} />
          </label>
          <input type="text" name="_honey" autoComplete="off" hidden />
          <button className="button button-primary" type="submit" disabled={sending}>
            {sending ? 'Sending…' : 'Send message'} <Send size={17} aria-hidden="true" />
          </button>
          <div className="form-status" role="status">
            {status === 'sent' && <p>Message sent. Thanks for reaching out!</p>}
            {status === 'failed' && <p>{error}</p>}
          </div>
        </form>
      </div>
    </section>
  );
}
