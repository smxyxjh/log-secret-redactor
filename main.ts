// Fastest Log Secret Redactor: mask API keys, emails, then cards, in that order.
// Reads /input/<id>.in -> /output/<id>.out when present, else stdin -> stdout.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const KEY = /(?:sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const CARD = /\b(?:\d{4}[- ]?){3}\d{4}\b/g;

function redact(text: string): string {
  // Skip a pass entirely when its trigger characters are absent: most log
  // chunks carry no secret, and the includes() scan is far cheaper.
  if (text.includes('_')) text = text.replace(KEY, '[KEY]');
  if (text.includes('@')) text = text.replace(EMAIL, '[EMAIL]');
  // A card needs 16 digits; short digit runs cannot match, so only pay
  // for the card regex when the chunk is long enough to hold one.
  if (text.length >= 16 && /\d/.test(text)) text = text.replace(CARD, '[CARD]');
  return text;
}

if (existsSync('/input')) {
  const files = readdirSync('/input').filter((f) => f.endsWith('.in'));
  if (files.length) {
    mkdirSync('/output', { recursive: true });
    for (const f of files) {
      const out = f.slice(0, -3) + '.out';
      writeFileSync('/output/' + out, redact(readFileSync('/input/' + f, 'utf8')));
    }
  } else {
    process.stdout.write(redact(readFileSync(0, 'utf8')));
  }
} else {
  process.stdout.write(redact(readFileSync(0, 'utf8')));
}
