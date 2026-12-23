/* Juani Melia — herramientas WebMCP para asistentes de IA dentro del navegador.
   Script aparte de main.js para que se registren apenas carga la página, pase lo que pase
   con el resto. Solo lectura, más una que completa el formulario sin enviarlo.
   Los datos salen de /data/sitio.json (la misma fuente del JSON-LD, llms.txt y el servidor MCP). */
(() => {
  const $ = s => document.querySelector(s);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let data;
    const load = async () => (data ??= await fetch('/data/sitio.json').then(r => r.json()));
    const pick = (v, l) => (v && typeof v === 'object' && !Array.isArray(v) ? v[l] ?? v.es : v);
    const out = obj => ({ content: [{ type: 'text', text: typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2) }] });
    const langProp = { lang: { type: 'string', enum: ['es', 'en'], description: 'Answer language (default: the page language)' } };
    const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'es');
    const L = a => (a && (a.lang === 'es' || a.lang === 'en') ? a.lang : lang());
    const tools = [
      { name: 'get_profile', description: 'Who Juani Melia is: product designer and creative technologist in Buenos Aires, Argentina. Role, summary, services, skills, availability and profile links.',
        inputSchema: { type: 'object', properties: langProp, additionalProperties: false },
        annotations: { readOnlyHint: true },
        execute: async a => { const d = await load(), p = d.person, l = L(a);
          return out({ name: p.name, ...p[l], location: `${p.city}, ${p.country}`, email: p.email, cv: d.site + p.cv[l], profiles: p.sameAs, site: d.site + (l === 'en' ? '/en/' : '/') }); } },
      { name: 'list_projects', description: 'List Juani Melia’s projects (web apps, client websites, UX/UI and industrial design) with type, year, description and link.',
        inputSchema: { type: 'object', properties: { ...langProp, featured_only: { type: 'boolean', description: 'Only the featured case studies' } }, additionalProperties: false },
        annotations: { readOnlyHint: true },
        execute: async a => { const d = await load(), l = L(a);
          return out(d.projects.filter(p => !(a && a.featured_only) || p.featured).map(p => ({
            name: pick(p.name, l), type: pick(p.type, l), year: p.year, description: pick(p.description, l), url: p.url, ...(p.code ? { code: p.code } : {}) }))); } },
      { name: 'get_contact_info', description: 'How to contact Juani Melia for a project or a job offer.',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
        annotations: { readOnlyHint: true },
        execute: async () => { const d = await load();
          return out({ email: d.person.email, contactForm: d.site + (lang() === 'en' ? '/en/' : '/') + '#contact', linkedin: d.person.sameAs[0], timezone: d.person.timezone }); } },
      { name: 'prepare_contact_message', description: 'Fill in the contact form on this page with a message for Juani Melia and scroll to it. It does NOT send it: the person reviews it and presses Send.',
        inputSchema: { type: 'object', additionalProperties: false, required: ['name', 'email', 'message'], properties: {
          name: { type: 'string', description: 'Sender name or company' }, email: { type: 'string', description: 'Sender email (where the reply goes)' },
          subject: { type: 'string', description: 'Short subject' }, message: { type: 'string', description: 'The message (10+ characters)' } } },
        execute: async a => { const f = $('#contact-form');
          if (!f) return out('The contact form is on the homepage: ' + location.origin + (lang() === 'en' ? '/en/' : '/') + '#contact');
          for (const k of ['name', 'email', 'subject', 'message']) if (a && a[k] != null && f.elements[k]) f.elements[k].value = String(a[k]);
          f.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
          return out('The form is filled in. Ask the person to review it and press Send.'); } },
      { name: 'go_to_section', description: 'Scroll this page to a section so the person can see it.',
        inputSchema: { type: 'object', additionalProperties: false, required: ['section'], properties: { section: { type: 'string', enum: ['work', 'about', 'contact'] } } },
        execute: async a => { const sec = a && a.section;
          const el = sec === 'about' ? $('.about-band, .about-hero') : document.getElementById(sec || '');
          if (!el) { location.href = (lang() === 'en' ? '/en/' : '/') + (sec === 'about' ? 'about' : '#' + sec); return out('Opening ' + sec + '.'); }
          el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); return out('Scrolled to ' + sec + '.'); } },
    ];

  const done = new WeakSet();
  const register = () => {
    const mc = document.modelContext || navigator.modelContext;
    if (!mc || typeof mc.registerTool !== 'function' || done.has(mc)) return;
    done.add(mc);
    for (const tool of tools) { try { Promise.resolve(mc.registerTool(tool)).catch(() => {}); } catch {} }
  };
  register();
  // Si el navegador o la extensión del agente expone modelContext después, registrarlas igual
  document.addEventListener('DOMContentLoaded', register);
  addEventListener('load', register);
  setTimeout(register, 1500);
})();
