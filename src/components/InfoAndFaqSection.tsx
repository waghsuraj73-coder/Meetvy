import {useState} from 'react';
import {ChevronDown} from 'lucide-react';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const HOW_IT_WORKS = [
  {
    step: '01.',
    title: 'Add your details',
    text: 'Enter your name, contact info, hometown, work or study, hobbies, social media handles, and any custom headings you want.',
  },
  {
    step: '02.',
    title: 'Create your branded QR code',
    text: 'Tap Create to generate a clean digital profile card with a scannable Meetvy QR code saved privately on your device.',
  },
  {
    step: '03.',
    title: 'Share in one scan',
    text: 'Show your QR code, download it as a PNG, or share the link so anyone can view your profile and tap straight into your socials.',
  },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'what-is-meetvy',
    question: 'What is Meetvy?',
    answer:
      'Meetvy is a free QR code profile card and digital business card web app. It lets you share your name, contact info, social media profiles, and custom details in a single instant scan with no signup or login required.',
  },
  {
    id: 'how-to-create',
    question: 'How do I create a free QR code profile card with Meetvy?',
    answer:
      'Fill in fields like Name, Age, Language, Hometown or Place, Work or Study, Hobbies, Contact, and Social Media platforms, add any custom headings below, and tap Create to generate your scannable Meetvy QR code.',
  },
  {
    id: 'no-app-needed',
    question: 'Does the other person need an app to scan my Meetvy QR code?',
    answer:
      'No. Anyone can scan your Meetvy QR code with the built-in iPhone or Android camera app to immediately view your full profile card and tap directly into your linked social profiles.',
  },
  {
    id: 'supported-socials',
    question: 'Which social media platforms can I add?',
    answer:
      'You can add Instagram, Snapchat, WhatsApp, LinkedIn, X, YouTube, Facebook, Telegram, TikTok, GitHub, or choose Other to enter any custom platform name and link.',
  },
  {
    id: 'add-to-home-screen',
    question: 'How do I add Meetvy to my iPhone or Android home screen?',
    answer:
      'On Android Chrome or Edge, tap the Install button in the top bar. On iPhone Safari, tap Share and then Add to Home Screen to launch Meetvy full screen like an installed app.',
  },
  {
    id: 'privacy',
    question: 'Is my profile information stored privately?',
    answer:
      'Yes. Your details are stored locally on your own device and packed directly into the QR code link you choose to share—no login or external database is required.',
  },
  {
    id: 'download-qr',
    question: 'Can I download and print my Meetvy QR code?',
    answer:
      'Yes. After creating your profile, tap Download QR below your code to save a high-resolution Meetvy PNG image ready for sharing, lock screens, badges, or print.',
  },
  {
    id: 'custom-fields',
    question: 'Can I add my own custom fields or headings?',
    answer:
      'Yes. Tap Add new field below Social Media to create unlimited custom headings such as Website, Portfolio, Nickname, or Bio.',
  },
];

export function InfoAndFaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  const toggleItem = (id: string) => {
    setOpenId((current) => (current === id ? null : id));
  };

  return (
    <section
      aria-label="About Meetvy and Frequently Asked Questions"
      className="w-full max-w-md mt-16 pt-10 border-t border-purple-100 flex flex-col gap-10"
    >
      <div className="flex flex-col gap-4">
        <h2 className="scan-get-label text-base font-semibold tracking-tight">
          How Meetvy works
        </h2>
        <ol className="flex flex-col gap-4">
          {HOW_IT_WORKS.map((item) => (
            <li key={item.step} className="flex flex-col gap-1">
              <p className="text-sm font-semibold text-slate-900">
                <span className="text-orange-500 mr-1.5 tabular-nums">
                  {item.step}
                </span>
                {item.title}
              </p>
              <p className="text-sm leading-relaxed text-slate-600">
                {item.text}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="scan-get-label text-base font-semibold tracking-tight">
          Frequently asked questions
        </h2>
        <div className="flex flex-col">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className="border-b border-purple-100 py-1"
              >
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${item.id}`}
                  className="w-full flex items-center justify-between gap-3 py-3 text-left min-h-[44px] text-sm font-semibold text-slate-900 hover:text-purple-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200 rounded-md transition-colors"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-purple-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-orange-500' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p
                    id={`faq-panel-${item.id}`}
                    className="pb-3.5 pr-4 text-sm leading-relaxed text-slate-600"
                  >
                    {item.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
