export const HANDSOFF_PATH = '/intelligence/handsoff-ai/';
export const HANDSOFF_GUIDE = '/downloads/handsoff-user-guide.pdf';
export const HANDSOFF_DEMO_MESSAGE = 'Hi Tech 172, I would like to book a HandsOff.ai demo.';
export const HANDSOFF_DASHBOARD_ACCESS_MESSAGE = 'Hi Tech 172, I am interested in HandsOff.ai. Please help me access the dashboard and arrange a demo.';
export const HANDSOFF_TEAM_MESSAGE = 'Hi Tech 172, I would like to talk to the team about HandsOff.ai.';

export const HANDSOFF_STEPS = [
  { n: '01', title: 'Capture', text: 'Messages, contacts and campaigns land in one inbox.' },
  { n: '02', title: 'Understand', text: 'AI reads each chat and scores buying intent.' },
  { n: '03', title: 'Follow Up', text: 'Reminders, templates and campaigns keep leads moving.' },
  { n: '04', title: 'Convert', text: 'A prioritised pipeline shows who to call next.' },
] as const;

export const HANDSOFF_MODULES = [
  {
    id: 'inbox',
    name: 'Inbox',
    short: 'Chats and results',
    text: 'All WhatsApp conversations and campaign results in one screen. Search by name, phone or notes. Filter All, Unread, Open or Hot. See sent, replies, reply rate, hot leads and conversion across Today, 7 days, 30 days or custom dates. Analyze Now returns AI campaign insights.',
    shot: '/handsoff/inbox.png',
    alt: 'HandsOff.ai Inbox with campaign analytics, reply rate and lead pipeline',
  },
  {
    id: 'contacts',
    name: 'Contacts',
    short: 'Your lead database',
    text: 'The full lead database with phone, industry, score, tag and last activity. Sort by score to build the day’s call list, filter by date, run bulk actions, search, AI Analyze, export, or import contacts from CSV.',
    shot: '/handsoff/contacts.png',
    alt: 'HandsOff.ai Contacts list with score, tag and lead filters',
  },
  {
    id: 'campaigns',
    name: 'Campaigns',
    short: 'Bulk messages',
    text: 'Send one approved template to many people. Upload a CSV, pick existing leads or type numbers, then send now or schedule. Preview and cost are shown before launch. Messages go out 1.2 seconds apart. Analyze returns AI campaign coaching.',
    shot: '/handsoff/campaigns.png',
    alt: 'HandsOff.ai Campaigns screen for CSV lists, templates and scheduling',
  },
  {
    id: 'templates',
    name: 'Templates',
    short: 'Meta-approved messages',
    text: 'Message formats that Meta must approve before sending. Create with AI Generate or Manual, add text, image, video or document headers, and attach quick reply, call or link buttons. English and Hindi are supported. A Rejected template cannot be used until it is edited and submitted again.',
    shot: '/handsoff/templates.png',
    alt: 'HandsOff.ai Templates library with Active and Rejected statuses',
  },
  {
    id: 'ai-agent',
    name: 'AI Agent',
    short: 'Auto replies and scoring',
    text: 'The AI sales assistant answers WhatsApp using the last 50 messages as context, your instructions and tone. It can send PDFs or images when a keyword appears and show a typing indicator. The agent runs on OpenAI GPT-4o-mini.',
    shot: '/handsoff/ai-agent.png',
    alt: 'HandsOff.ai AI Agent settings with training instructions and media triggers',
  },
  {
    id: 'people',
    name: 'People',
    short: 'Hot lead alerts',
    text: 'Alerts the sales team on WhatsApp when a lead turns hot. Add team numbers, share hot leads in turn, and send name, phone, score and reason. Team analytics are available. Outside the 24-hour window an approved template is required.',
    shot: '/handsoff/people.png',
    alt: 'HandsOff.ai People module for hot lead alerts to the sales team',
  },
  {
    id: 'chatbox',
    name: 'Chatbox',
    short: 'Website chat bubble',
    text: 'A WhatsApp chat bubble for any website. Visitor messages arrive in the same inbox. The embed uses the business WhatsApp number, a pre-filled message and the HandsOff.ai brand name.',
    shot: '',
    alt: '',
  },
  {
    id: 'profile',
    name: 'Profile',
    short: 'Business details',
    text: 'What leads see on the WhatsApp Business profile, plus CRM settings. Check number quality and connection, edit about, category, email and address, add up to two websites, and set the business name and support contact.',
    shot: '/handsoff/profile.png',
    alt: 'HandsOff.ai Profile and settings for the WhatsApp Business number',
  },
  {
    id: 'reminders',
    name: 'Reminders',
    short: 'Automatic follow-ups',
    text: 'Automatic follow-ups, checked every hour. Cold leads default to every 7 days and warm leads every 4 days. Hot leads are not auto-reminded; the team calls. Daily limits, logs and an approved template for each stage can be set.',
    shot: '/handsoff/reminders.png',
    alt: 'HandsOff.ai Reminders for cold and warm follow-ups',
  },
] as const;

export const HANDSOFF_SCORE = [
  { label: 'Intent Signals', weight: '40%', text: 'Buying words such as price, demo or payment.' },
  { label: 'Engagement', weight: '25%', text: 'How actively the lead replies and asks questions.' },
  { label: 'Recency', weight: '20%', text: 'How recently the lead messaged.' },
  { label: 'Response Rate', weight: '15%', text: 'How often the lead answers your messages.' },
] as const;

export const HANDSOFF_STAGES = [
  { name: 'Open', text: 'New, not yet classified.' },
  { name: 'Cold', text: 'Little interest yet. Keep nurturing.' },
  { name: 'Warm', text: 'Interest detected. Follow up.' },
  { name: 'Hot', text: 'Clear buying intent. Contact now.' },
  { name: 'Acquired', text: 'Became a customer.' },
  { name: 'Disqualified', text: 'Not a fit. No more follow-up.' },
] as const;

export const HANDSOFF_INDUSTRIES = [
  { name: 'Pharma', text: 'Product questions, franchise interest and follow-up across a long buying conversation.' },
  { name: 'Real Estate', text: 'Project questions, budget and visit timing collected before a salesperson calls.' },
  { name: 'Immigration', text: 'Eligibility questions and document follow-up kept in one WhatsApp thread.' },
  { name: 'Automotive', text: 'Model, finance and test-drive interest scored before the showroom calls.' },
  { name: 'Education', text: 'Course, intake and campus questions answered, then handed to counselling.' },
  { name: 'Food & Beverage', text: 'Orders, catering and reservation chats stay visible to the team on duty.' },
  { name: 'Technology', text: 'Demo requests and product questions qualified before a specialist replies.' },
] as const;

export const HANDSOFF_STACK = [
  { label: 'WhatsApp', text: 'Official Meta WhatsApp Business Cloud API' },
  { label: 'AI', text: 'OpenAI GPT-4o-mini' },
  { label: 'Backend', text: 'Cloudflare Worker' },
  { label: 'Database', text: 'D1 Database' },
  { label: 'Scheduler', text: 'Hourly scheduler' },
  { label: 'Dashboard', text: 'React dashboard' },
] as const;

export const HANDSOFF_ONBOARDING = [
  { n: '1', title: 'Connect WhatsApp.', text: 'Link your Business number and templates through the Meta dashboard.' },
  { n: '2', title: 'Sign in.', text: 'Open the dashboard with your secure access key.' },
  { n: '3', title: 'Configure the AI Agent.', text: 'Add the OpenAI key and instructions, then switch on auto replies.' },
] as const;
