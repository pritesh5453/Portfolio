import { useState } from 'react';
import { ArrowUpRight, Mail, MapPin, Phone, Send } from 'lucide-react';
import { profile } from '../data/portfolio';

const emailLink = `mailto:${profile.email}`;
const contactEndpoint = `https://formsubmit.co/ajax/${profile.email}`;

export default function Contact() {
  const [status, setStatus] = useState('idle');
  const [fallback, setFallback] = useState(emailLink);
  const sending = status === 'sending';

  async function sendMessage(event) {
    event.preventDefault();
    if (sending) return;

    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    const name = fields.name.trim();
    const email = fields.email.trim();
    const message = fields.message.trim();

    if (!name || !message) {
      setStatus('incomplete');
      form.elements[!name ? 'name' : 'message'].focus();
      return;
    }

    const subject = 'Message from your portfolio';
    const body = `${message}\n\n${name}\n${email}`;
    setFallback(`${emailLink}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
    setStatus('sending');

    try {
      const response = await fetch(contactEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name, email, message, _honey: fields._honey, _captcha: 'false', _subject: subject }),
        signal: AbortSignal.timeout(12000),
      });
      const result = await response.json();

      if (!response.ok || (result?.success !== true && result?.success !== 'true')) {
        setStatus('failed');
        return;
      }

      form.reset();
      setStatus('sent');
    } catch {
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
            <a href={emailLink}><Mail size={19} aria-hidden="true" /> {profile.email}<ArrowUpRight size={15} aria-hidden="true" /></a>
            <a href={`tel:${profile.phone.replaceAll(' ', '')}`}><Phone size={19} aria-hidden="true" /> {profile.phone}</a>
            <span><MapPin size={19} aria-hidden="true" /> {profile.location}</span>
          </address>
        </div>

        <form className="contact-form" onSubmit={sendMessage} aria-label="Send Pritesh a message" data-reveal="right">
          <div className="form-row">
            <label htmlFor="contact-name">Name
              <input id="contact-name" name="name" autoComplete="name" placeholder="Your name" maxLength={100} required readOnly={sending} />
            </label>
            <label htmlFor="contact-email">Email
              <input id="contact-email" type="email" name="email" autoComplete="email" placeholder="you@example.com" maxLength={254} required readOnly={sending} />
            </label>
          </div>
          <label htmlFor="contact-message">Message
            <textarea id="contact-message" name="message" rows={5} maxLength={3000} placeholder="Tell me a bit about what you have in mind." required readOnly={sending} />
          </label>
          <input type="text" name="_honey" autoComplete="off" hidden />
          <button className="button button-primary" type="submit" disabled={sending}>
            {sending ? 'Sending…' : 'Send message'} <Send size={17} aria-hidden="true" />
          </button>
          <div className="form-status" role="status">
            {status === 'sent' && <p>Message sent. Thanks for reaching out!</p>}
            {status === 'incomplete' && <p>Enter your name and a message to continue.</p>}
            {status === 'failed' && (
              <p>Delivery couldn’t be confirmed. <a href={fallback}>Open this message in your email app</a> or try again.</p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
