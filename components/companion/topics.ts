export type Topic = { id: string; line: string; aside: string; prefill: string };

function topic(id: string, line: string, aside: string, name: string): Topic {
  return {
    id,
    line,
    aside,
    prefill: `Hi Tech 172, TEKO suggested I look at ${name}. I'd like to know more.`,
  };
}

const CATALOG: Record<string, Topic> = {
  'we build': topic('home', 'Looking to grow your business?', 'I can point you to the right team.', 'your services'),
  "what's next.": topic('home', 'Looking to grow your business?', 'I can point you to the right team.', 'your services'),
  'create. market. automate. grow.': topic('home', 'Looking to grow your business?', 'Tell us which part you want first.', 'growing your business'),
  'one universe.': topic('universe', 'Three worlds, one team.', 'Technology, intelligence and creative.', 'the Tech 172 ecosystem'),
  'three worlds.': topic('universe', 'Three worlds, one team.', 'Technology, intelligence and creative.', 'the Tech 172 ecosystem'),
  'infinite possibilities.': topic('universe', 'Three worlds, one team.', 'Technology, intelligence and creative.', 'the Tech 172 ecosystem'),
  'everything your growth needs, under one roof.': topic('services', 'Looking to grow your business?', 'Web, ads and creative sit together.', 'your growth plan'),
  'selected projects': topic('contact', 'Want to talk through a similar project?', 'We can share examples in conversation.', 'your project'),
  'our work': topic('contact', 'Want to talk through a similar project?', 'We can share examples in conversation.', 'your project'),
  'who we work with': topic('industries', 'See who we work with?', 'Your industry can sit here too.', 'working with Tech 172'),
  'more than an agency.': topic('about', 'Want one team, not five vendors?', 'The work stays in one place.', 'how Tech 172 works'),
  'a complete growth ecosystem.': topic('about', 'Want one team, not five vendors?', 'The work stays in one place.', 'how Tech 172 works'),
  'ready to build': topic('contact', 'Ready to start a project?', 'WhatsApp is the fastest way in.', 'starting a project'),
  'something big?': topic('contact', 'Ready to start a project?', 'WhatsApp is the fastest way in.', 'starting a project'),
  "let's talk.": topic('contact', 'Ready to start a project?', 'WhatsApp is the fastest way in.', 'starting a project'),
  'about tech172': topic('about', 'Want to know what drives us?', 'One team for the whole journey.', 'Tech 172'),
  'one team.': topic('about', 'Want to know what drives us?', 'One team for the whole journey.', 'the team'),
  'one ecosystem.': topic('about', 'Want to know what drives us?', 'One team for the whole journey.', 'the team'),
  'our approach': topic('approach', 'Want to see how the pieces connect?', 'Creative, campaigns and follow-up.', 'your approach'),
  'what drives us': topic('about', 'Want to know what drives us?', 'Four disciplines, one team.', 'what drives Tech 172'),
  'four disciplines, working as one': topic('about', 'Want to know what drives us?', 'Four disciplines, one team.', 'what drives Tech 172'),
  'explore the ecosystem': topic('universe', 'Want to explore the three worlds?', 'Tech, intelligence and creative.', 'the ecosystem'),
  'from brief to growth': topic('process', 'Want the path from brief to launch?', 'Discover, plan, build, then grow.', 'how a project runs'),
  'how we work': topic('process', 'Want the path from brief to launch?', 'Discover, plan, build, then grow.', 'how a project runs'),
  discover: topic('process', 'We start by learning the business.', 'Then the plan gets specific.', 'starting a project'),
  plan: topic('process', 'Want a plan before the build?', 'Channels and deliverables, mapped.', 'planning a project'),
  build: topic('process', 'Ready for us to build it?', 'Design, production and launch.', 'building a project'),
  grow: topic('process', 'Want the work to keep improving?', 'We measure, refine and scale.', 'growing a project'),
  'marketing packages': topic('packages', 'Want a monthly growth plan?', 'Three retainers, ad budget extra.', 'marketing packages'),
  'monthly retainers': topic('packages', 'Want a monthly growth plan?', 'Three retainers, ad budget extra.', 'marketing packages'),
  'complete growth': topic('packages', 'Want the full monthly programme?', 'Reels, ads and WhatsApp together.', 'Complete Growth'),
  'business growth': topic('packages', 'Want a mid-size monthly plan?', 'Reels, ads and social together.', 'Business Growth'),
  'digital growth': topic('packages', 'Want a lighter monthly plan?', 'A focused starting point.', 'Digital Growth'),

  'technology & marketing': topic('tech', 'Looking to grow your business?', 'Sites, stores and campaigns.', 'websites and marketing'),
  'technology & digital marketing': topic('tech', 'Looking to grow your business?', 'Sites, stores and campaigns.', 'websites and marketing'),
  'build and market': topic('tech', 'Looking to grow your business?', 'Sites, stores and campaigns.', 'websites and marketing'),
  'website design & development': topic('websites', 'Need a website that brings enquiries?', 'Built to turn visits into leads.', 'website design'),
  'e-commerce websites': topic('ecommerce', 'Ready to sell online properly?', 'A store that keeps working.', 'an online store'),
  'e-commerce website': topic('ecommerce-work', 'Want to see a store we built?', 'A working shop, not a mockup.', 'e-commerce work'),
  'meta ads': topic('meta', 'Looking for better ad performance?', 'We can tune the campaigns with you.', 'Meta Ads'),
  'google ads': topic('google', 'Want to reach customers searching for you?', 'Search campaigns, set up with care.', 'Google Ads'),
  'search engine optimization': topic('seo', 'Want to be found on Google?', 'Search that compounds over time.', 'SEO'),
  'social media marketing': topic('social', 'Want a social presence that converts?', 'Content tied to real enquiries.', 'social media marketing'),
  'performance marketing': topic('performance', 'Want campaigns that earn their keep?', 'Spend tied to enquiries.', 'performance marketing'),
  'performance campaign': topic('performance-work', 'Want to see a live campaign?', 'A look at how the ads ran.', 'a performance campaign'),
  'lead generation': topic('leads', "Let's turn enquiries into opportunities.", 'From the click to the conversation.', 'lead generation'),
  'digital marketing': topic('digital', 'Need the channels to work together?', 'Site, search, social and ads.', 'digital marketing'),
  'digital strategy': topic('strategy', 'Need a clearer growth plan?', 'Channels chosen for the goal.', 'digital strategy'),

  'ai & automation': topic('intelligence', 'Want smarter lead management?', 'AI and WhatsApp, working together.', 'AI and automation'),
  'ai, automation & smart systems': topic('intelligence', 'Want smarter lead management?', 'AI and WhatsApp, working together.', 'AI and automation'),
  automate: topic('intelligence', 'Want smarter lead management?', 'AI and WhatsApp, working together.', 'AI and automation'),
  'tech172 intelligence': topic('intelligence', 'Want smarter lead management?', 'AI and WhatsApp, working together.', 'Tech 172 Intelligence'),
  'ai sales executives': topic('ai-sales', 'Want an AI teammate for sales?', 'It can answer and follow up.', 'AI sales executives'),
  'ai sales executive': topic('ai-sales-work', 'Want to see an AI sales build?', 'A look at the assistant in action.', 'an AI sales executive'),
  'whatsapp business api': topic('wa-api', 'Ready to connect WhatsApp properly?', 'The business API, set up cleanly.', 'WhatsApp Business API'),
  'whatsapp business api integration': topic('wa-api', 'Ready to connect WhatsApp properly?', 'The business API, set up cleanly.', 'WhatsApp Business API'),
  'whatsapp automation': topic('wa-auto', 'Still handling every lead manually?', 'Replies and follow-ups can run themselves.', 'WhatsApp automation'),
  'ai lead qualification': topic('qualify', 'Want AI to qualify your enquiries?', 'The serious leads rise to the top.', 'AI lead qualification'),
  'smart crm systems': topic('crm', 'Want every lead in one place?', 'A CRM your team will actually use.', 'a smart CRM'),
  'handsoff.ai': topic('handsoff', 'Want WhatsApp leads on autopilot?', 'HandsOff.ai captures, scores and follows up.', 'HandsOff.ai'),
  'your whatsapp leads.': topic('handsoff', 'Want WhatsApp leads on autopilot?', 'HandsOff.ai captures, scores and follows up.', 'HandsOff.ai'),
  'lead management': topic('lead-mgmt', 'Want smarter lead management?', 'No more leads left in a chat.', 'lead management'),
  'automated follow-ups': topic('followups', 'Still following up by hand?', 'The next message can send itself.', 'automated follow-ups'),
  'ai chatbots': topic('chatbots', 'Want a WhatsApp assistant that knows the brief?', 'It answers, then hands over.', 'an AI chatbot'),
  'business process automation': topic('workflows', 'Want the busywork handled?', 'Repeat steps can run quietly.', 'process automation'),
  'business workflow automation': topic('workflows', 'Want the busywork handled?', 'Repeat steps can run quietly.', 'workflow automation'),
  'custom ai solutions': topic('custom-ai', 'Have a process AI could run?', 'Built around how you work.', 'a custom AI solution'),
  'business intelligence': topic('bi', 'Want clearer numbers to act on?', 'See what is working.', 'business intelligence'),

  'video, photo & audio': topic('creative', 'Need professional videos and creatives?', 'Film, photo and sound together.', 'video and creative'),
  'visual production, design & content': topic('creative', 'Need professional videos and creatives?', 'Film, photo and sound together.', 'video and creative'),
  create: topic('creative', 'Need professional videos and creatives?', 'Film, photo and sound together.', 'video and creative'),
  'tech172 creative': topic('creative', 'Need professional videos and creatives?', 'Film, photo and sound together.', 'Tech 172 Creative'),
  'video production': topic('video', 'Planning your next brand video?', 'From the shoot to the finished cut.', 'video production'),
  'professional video production': topic('video', 'Planning your next brand video?', 'From the shoot to the finished cut.', 'video production'),
  'corporate video production': topic('corporate-video', 'Planning a company film?', 'A shoot built around the message.', 'a corporate video'),
  'corporate video shoots': topic('corporate-video', 'Planning a company film?', 'A shoot built around the message.', 'a corporate video'),
  'product photography': topic('photo', "Let's make your products stand out.", 'Stills that belong in the campaign.', 'product photography'),
  'social media reels': topic('reels', 'Need reels people actually watch?', 'Short films made for the feed.', 'social reels'),
  'social reels series': topic('reels-work', 'Want to see a reels series?', 'A run of films, not one post.', 'a reels series'),
  'video editing': topic('edit', 'Have footage that needs finishing?', 'A cut with pace and purpose.', 'video editing'),
  'motion graphics': topic('motion', 'Want motion that explains the offer?', 'Graphics that carry the message.', 'motion graphics'),
  'typography animation': topic('type-anim', 'Want type that moves with purpose?', 'Words, timed to the story.', 'typography animation'),
  'sound effects & sound design': topic('sound', 'Want the picture to sound right?', 'Design, not just a music bed.', 'sound design'),
  'colour grading': topic('grade', 'Want the picture to feel finished?', 'Colour with a point of view.', 'colour grading'),
  'audio production': topic('audio', 'Need sound that matches the picture?', 'Voice, music and effects.', 'audio production'),
  'creative design': topic('design', 'Need artwork that can carry the offer?', 'Campaign frames, not templates.', 'creative design'),
  'creative campaigns': topic('campaigns', 'Need a campaign people remember?', 'Film and design in one idea.', 'a creative campaign'),
  'brand film': topic('brand-film', 'Want to see a brand film?', 'A film with a point of view.', 'a brand film'),

  technology: topic('pillar-tech', 'Need a site that keeps selling?', 'Your always-open storefront.', 'technology'),
  marketing: topic('pillar-mkt', 'Want the right people to find you?', 'Meta, Google and social.', 'marketing'),
  intelligence: topic('pillar-ai', 'Want follow-up that never sleeps?', 'AI and WhatsApp on every lead.', 'intelligence'),
  creative: topic('pillar-creative', 'Need pictures people stop for?', 'Video, photo and sound.', 'creative'),

  pharmaceutical: topic('pharma', 'Working in pharmaceutical?', 'We can shape the right enquiry.', 'pharmaceutical marketing'),
  'real estate': topic('realestate', 'Selling property right now?', 'Show the work to the right buyers.', 'real estate'),
  hospitality: topic('hospitality', 'Looking after guests and bookings?', 'A clearer path to the booking.', 'hospitality'),
  'restaurants & cafes': topic('restaurants', 'Want more covers this month?', 'The offer, seen by nearby guests.', 'restaurants and cafes'),
  retail: topic('retail', 'Want shoppers to find you?', 'From the shelf to the screen.', 'retail'),
  healthcare: topic('healthcare', 'Need patients to find the practice?', 'Clear, careful enquiries.', 'healthcare'),
  education: topic('education', 'Want more student enquiries?', 'Courses explained, then followed up.', 'education'),
  'other businesses': topic('other', 'Tell us what you are building.', 'We will match the right work.', 'your business'),
};

const KEYS = Object.keys(CATALOG).sort((a, b) => b.length - a.length);

export function matchTopic(raw: string | null | undefined): Topic | null {
  const text = (raw || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
  if (text.length < 2) return null;
  if (CATALOG[text]) return CATALOG[text];
  const hit = KEYS.find(key => key.length >= 10 && text.includes(key));
  return hit ? CATALOG[hit] : null;
}

export function topicFromElement(el: Element | null): Topic | null {
  if (!el || el.closest('header, nav, footer, [data-space-companion]')) return null;
  const service = el.closest<HTMLElement>('[data-service]');
  if (service && !service.closest('footer')) {
    const named = matchTopic(service.getAttribute('data-service'));
    if (named) return named;
  }
  const heading = el.closest('h1, h2, h3, h4, .kicker');
  if (heading) {
    const named = matchTopic(heading.textContent);
    if (named) return named;
  }
  const block = el.closest('section, article, li');
  const label = block?.querySelector('h1, h2, h3, h4, [data-service], .kicker');
  if (label) return matchTopic(label.getAttribute('data-service') || label.textContent);
  return null;
}
