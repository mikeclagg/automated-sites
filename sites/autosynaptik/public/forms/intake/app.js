/* Data-driven intake survey. Questions live in survey.json (?survey=other.json loads another).
   Answers are kept in localStorage only. Nothing is sent anywhere. */
(function () {
  var params = new URLSearchParams(location.search);
  var surveyFile = (params.get('survey') || 'survey.json').replace(/[^\w.-]/g, '');
  var client = (params.get('client') || '').replace(/[^\w .-]/g, '').slice(0, 60);
  var app = document.getElementById('app');
  var S, key, state; // state: {answers, step, started}

  function h(tag, attrs) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'class') el.className = attrs[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return el;
  }
  function save() { try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) {} }
  function load() { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
  function clear() { try { localStorage.removeItem(key); } catch (e) {} }
  function A(id) { return state.answers[id]; }
  function set(id, v) { state.answers[id] = v; save(); }

  fetch(surveyFile).then(function (r) { return r.json(); }).then(function (s) {
    S = s;
    key = 'survey:' + S.id + ':' + (client || 'default');
    var saved = load();
    state = saved || { answers: {}, step: -1, started: false };
    if (saved && saved.started) renderResume(); else renderIntro();
  }).catch(function () { app.textContent = 'Could not load the survey questions.'; });

  function show(node) { app.replaceChildren(node); app.focus({ preventScroll: true }); window.scrollTo(0, 0); }

  function renderIntro() {
    show(h('div', { class: 'card' },
      h('h1', {}, S.title), h('p', { class: 'sub' }, S.subtitle + (client ? ' · ' + client : '')),
      h('p', {}, S.intro),
      h('div', { class: 'notice' }, h('strong', {}, 'Before you start: '), S.confidentiality),
      h('p', { class: 'sub' }, S.storageNote),
      h('div', { class: 'nav' }, h('span'), h('button', { class: 'primary', onclick: function () { state.started = true; state.step = 0; save(); renderStep(); } }, 'I understand, start'))));
  }
  function renderResume() {
    show(h('div', { class: 'card' }, h('h1', {}, S.title),
      h('div', { class: 'resume' }, h('p', {}, 'You have a saved survey in this browser (section ' + Math.min(state.step + 1, S.sections.length) + ' of ' + S.sections.length + (state.step >= S.sections.length ? ', finished' : '') + ').'),
        h('div', { class: 'nav' },
          h('button', { class: 'primary', onclick: function () { state.step < 0 ? renderIntro() : (state.step >= S.sections.length ? renderSummary() : renderStep()); } }, 'Continue'),
          h('button', { onclick: function () { if (confirm('Delete your saved answers and start over?')) { clear(); state = { answers: {}, step: -1, started: false }; renderIntro(); } } }, 'Start over'))),
      h('div', { class: 'notice' }, h('strong', {}, 'Reminder: '), S.confidentiality)));
  }

  function field(q) {
    var name = q.id, wrap = h('fieldset', { class: 'q' });
    var legend = h('legend', {}, q.label); wrap.appendChild(legend);
    if (q.help) wrap.appendChild(h('p', { class: 'help' }, q.help));
    var cur = A(name);
    if (q.type === 'T' || q.type === 'L') {
      legend.replaceWith(h('label', { class: 'lbl', for: 'f-' + name }, q.label));
      var inp = q.type === 'T' ? h('input', { type: 'text', id: 'f-' + name }) : h('textarea', { id: 'f-' + name });
      inp.value = cur || '';
      inp.addEventListener('input', function () { set(name, inp.value); });
      wrap.appendChild(inp);
      return wrap;
    }
    var opts = q.type === 'Y' ? ['Yes', 'No'] : q.options.slice();
    var multi = q.type === 'M';
    var detail = null, other = null;
    function sel() { return multi ? (A(name) || []) : (A(name) ? [A(name)] : []); }
    function refresh() {
      var s = sel();
      if (other) other.style.display = s.indexOf('Other') > -1 ? '' : 'none';
      if (detail) {
        var d = q.detail, show = !d.when || (s.length && s[0].toLowerCase() === d.when);
        detail.style.display = show ? '' : 'none';
      }
    }
    opts.forEach(function (o, i) {
      var id = 'f-' + name + '-' + i;
      var inp = h('input', { type: multi ? 'checkbox' : 'radio', name: name, id: id, value: o });
      inp.checked = sel().indexOf(o) > -1;
      inp.addEventListener('change', function () {
        if (multi) { var s = sel().filter(function (x) { return x !== o; }); if (inp.checked) s.push(o); set(name, s); }
        else set(name, o);
        refresh();
      });
      wrap.appendChild(h('label', { class: 'opt', for: id }, inp, o));
    });
    if (q.other && opts.indexOf('Other') > -1) {
      other = h('div', { class: 'sub-input' }, h('input', { type: 'text', 'aria-label': q.label + ': other, please specify', placeholder: 'Other: please specify', value: A(name + '__other') || '' }));
      other.firstChild.addEventListener('input', function (e) { set(name + '__other', e.target.value); });
      wrap.appendChild(other);
    }
    if (q.detail) {
      detail = h('div', { class: 'sub-input' }, h('input', { type: 'text', 'aria-label': q.detail.label, placeholder: q.detail.label, value: A(name + '__detail') || '' }));
      detail.firstChild.addEventListener('input', function (e) { set(name + '__detail', e.target.value); });
      wrap.appendChild(detail);
    }
    refresh();
    return wrap;
  }

  function renderStep() {
    var n = S.sections.length, sec = S.sections[state.step];
    var pct = Math.round((state.step / n) * 100);
    var card = h('div', { class: 'card' },
      h('div', { class: 'step' }, 'Section ' + (state.step + 1) + ' of ' + n),
      h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct, 'aria-label': 'Survey progress' }, h('i', { style: 'width:' + pct + '%' })),
      h('h2', {}, sec.title));
    if (sec.intro) card.appendChild(h('p', { class: 'sub' }, sec.intro));
    sec.questions.forEach(function (q) { card.appendChild(field(q)); });
    card.appendChild(h('p', { class: 'help' }, S.confidentiality));
    card.appendChild(h('div', { class: 'nav' },
      h('button', { onclick: function () { if (state.step === 0) { state.step = -1; save(); renderIntro(); } else { state.step--; save(); renderStep(); } } }, 'Back'),
      h('button', { class: 'primary', onclick: function () { state.step++; save(); state.step >= n ? renderSummary() : renderStep(); } }, state.step === n - 1 ? 'Finish' : 'Next')));
    show(card);
  }

  /* ---------- answers helpers ---------- */
  function vals(id) { var v = A(id); var a = v == null ? [] : Array.isArray(v) ? v.slice() : [v]; var o = A(id + '__other'); if (o && a.indexOf('Other') > -1) a.push(o); return a; }
  function text(id) { return vals(id).join(' ').toLowerCase(); }
  function yes(id) { return A(id) === 'Yes'; }
  function num(id) { var m = String(A(id) || '').match(/\d+/); return m ? parseInt(m[0], 10) : 0; }
  function label(q) { return q.label; }

  /* ---------- Routing Summary ---------- */
  function route() {
    var r = { setup: [], connectors: [], bridges: [], risks: [], structure: [], effort: [] };
    var ms = 0, g = 0;
    if (/outlook|microsoft/.test(text('email'))) ms++; if (/gmail|google/.test(text('email'))) g++;
    if (/outlook/.test(text('calendar'))) ms++; if (/google/.test(text('calendar'))) g++;
    if (/microsoft word/.test(text('word_processing'))) ms++; if (/google docs/.test(text('word_processing'))) g++;
    if (/onedrive|sharepoint/.test(text('file_storage'))) ms++; if (/google drive/.test(text('file_storage'))) g++;
    var wp = /wordperfect/.test(text('word_processing'));
    var local = /local|network|dropbox/.test(text('file_storage'));
    var other = /imap|other|apple/.test(text('email') + ' ' + text('calendar'));
    var cms = vals('case_software').filter(function (x) { return x !== 'None'; });
    var path = ms && g ? 'hybrid' : ms ? 'm365' : g ? 'google' : 'unknown';
    var answered = Object.keys(state.answers).length > 0;
    var effort = 4;

    if (path === 'm365') {
      r.setup.push('Microsoft 365 path: Outlook email, OneDrive/SharePoint and Word.');
      r.connectors.push('Microsoft 365 connectors for mail, calendar and files.');
      r.structure.push('Claude projects hold the dossiers; source documents stay in SharePoint/OneDrive.');
    } else if (path === 'google') {
      r.setup.push('Google path: Gmail, Drive and Docs.');
      r.connectors.push('Gmail, Google Calendar, Google Drive and Google Docs connectors.');
      r.structure.push('Claude projects hold the dossiers; source documents stay in Google Drive.');
    } else if (path === 'hybrid') {
      effort += 2;
      r.setup.push('Hybrid setup: pick one primary email/calendar connector, one primary file store, and bridge the rest by hand.');
      var pm = /outlook|microsoft/.test(text('email')) ? 'Microsoft 365' : 'Google';
      r.connectors.push('Suggested primary email and calendar connector: ' + pm + ' (based on your email answer). Confirm before enabling.');
      r.connectors.push('Suggested primary file store: ' + (/onedrive|sharepoint/.test(text('file_storage')) && !/google drive/.test(text('file_storage')) ? 'OneDrive/SharePoint' : /google drive/.test(text('file_storage')) && !/onedrive|sharepoint/.test(text('file_storage')) ? 'Google Drive' : 'choose one of OneDrive/SharePoint or Google Drive') + '.');
      r.bridges.push('List each remaining tool from Sections B as a manual bridge (export, then upload to the project).');
    } else if (answered) {
      r.setup.push('No Microsoft 365 or Google tools were selected, so connector choice is open. Review Section B with the client.');
    }
    if (wp || local) {
      effort += 2;
      r.setup.push('WordPerfect or local files: no direct connector.');
      r.bridges.push('Use a synced cloud folder (OneDrive or Google Drive) as the bridge between local files and Claude.');
      r.bridges.push('Convert key documents to .docx or PDF on upload.');
      r.bridges.push('Plan a recurring routine: drop new filings into the project (weekly is a good start).');
    }
    if (other) r.bridges.push('Email or calendar outside Microsoft/Google (IMAP, Apple, other): no direct connector. Export or forward what matters into the project.');
    if (cms.length) {
      effort += 3;
      r.setup.push('Case management software present (' + cms.join(', ') + '): flagged "review for integration".');
      r.bridges.push('Default for ' + cms.join(', ') + ': export from the case software and upload to the project. Check for an official integration before building anything.');
    }
    if (/spreadsheet|paper|case software/.test(text('deadlines'))) r.bridges.push('Deadlines live in ' + text('deadlines') + ': copy them to a calendar Claude can read, or paste the list into each project at the start of a session.');
    var cc = A('connector_comfort');
    if (cc === 'Only specific folders' || cc === 'No') {
      r.risks.push('Connector comfort is "' + cc + '": recommend ' + (cc === 'No' ? 'manual upload only' : 'folder-scoped access (a dedicated folder shared with Claude, nothing else)') + '.');
      r.risks.push('Confirm with your bar\'s guidance before enabling any connector. This summary is not legal advice.');
      if (cc === 'No') { r.connectors = ['None for now (manual upload only).']; effort += 1; }
    }
    if (yes('ai_restrictions') || A('ai_restrictions') === 'Yes') r.risks.push('Some clients or courts restrict AI use or require disclosure' + (A('ai_restrictions__detail') ? ' (' + A('ai_restrictions__detail') + ')' : '') + '. List which matters are affected and confirm disclosure duties.');
    if (A('ai_restrictions') === 'Not sure') r.risks.push('Unsure whether clients or courts restrict AI use. Check engagement letters and local court rules.');
    if (!A('ethics_rules')) r.risks.push('No ethics rules or bar guidance listed for AI use. Find and read your bar\'s current guidance before cutover.');
    if (A('retention')) r.risks.push('Retention and deletion practices to confirm for Claude projects and chat history: ' + A('retention'));
    else r.risks.push('Retention and deletion requirements not provided. Confirm what applies before uploading client documents.');
    if (A('memory_reliance') === 'Heavily') r.risks.push('Heavy reliance on ChatGPT memory or custom instructions: these do not export cleanly. Rewrite them as project instructions.');
    if (!A('export_date')) r.risks.push('ChatGPT data export not yet requested. Request it first; it can take a day or more.');
    if (yes('uploaded_files')) r.risks.push('Files uploaded to ChatGPT projects are still needed' + (A('uploaded_files__detail') ? ' (' + A('uploaded_files__detail') + ')' : '') + '. Retrieve them before cancelling.');
    if (A('integrations')) r.risks.push('ChatGPT integrations in use to replace or re-create: ' + A('integrations'));
    if (yes('staff_shared')) { r.risks.push('Staff need access to the same case files: decide who owns each project and which Claude plan supports sharing.'); effort += 1; }

    r.structure.push('One "Practice playbook" project: custom instructions, templates and the ' + (A('top_uses') ? 'top uses you listed' : 'workflows you rely on') + '.');
    var naming = A('matter_naming') ? ' named like your matters today (' + A('matter_naming') + ')' : '';
    r.structure.push('One project per active matter' + naming + ', without client names in titles if your guidance requires it.');
    var d = vals('dossier_contents');
    if (d.length) r.structure.push('Dossier contents per matter: ' + d.join(', ') + '.');
    if (A('closed_matters')) r.structure.push('A shared "Closed matters reference" project for the closed matters you still consult.');
    if (A('time_sinks')) r.structure.push('Reusable workflows (Skills or saved prompts) for your biggest time sinks: ' + A('time_sinks'));

    var matters = num('active_matters'); effort += Math.min(6, Math.floor(matters / 25));
    if (A('comfort') === 'Low') effort += 2; else if (A('comfort') === 'Medium') effort += 1;
    var lo = Math.max(2, effort), hi = Math.ceil(effort * 1.5);
    r.effort.push('Rough estimate: ' + lo + ' to ' + hi + ' hours of setup (connectors, project structure, migration prompts), plus time to cut over.');
    if (A('cancel_date')) r.effort.push('Target cancel date: ' + A('cancel_date') + '. Work back from it: export data, set up, run both tools in parallel, then cut over.');
    if (A('learning')) r.effort.push('Preferred learning format: ' + A('learning').toLowerCase() + '.');
    if (!r.setup.length) r.setup.push('Answer Sections A and B to see a recommendation.');
    if (!r.connectors.length) r.connectors.push('None recommended yet.');
    if (!r.bridges.length) r.bridges.push('None identified.');
    return r;
  }
  var ROUTE_TITLES = [['setup', 'Recommended setup'], ['connectors', 'Connectors to enable'], ['bridges', 'Manual bridges'], ['risks', 'Risks and questions'], ['structure', 'Suggested Claude project structure'], ['effort', 'Estimated effort']];

  function readable() {
    var out = [S.title + ' (' + S.subtitle + ')'];
    if (client) out.push('Client: ' + client);
    out.push('Completed: ' + new Date().toISOString().slice(0, 10), '');
    S.sections.forEach(function (sec) {
      out.push('## ' + sec.title);
      sec.questions.forEach(function (q) {
        var v = vals(q.id).join(', ');
        var det = A(q.id + '__detail');
        out.push('- ' + label(q) + ' ' + (v || '(no answer)') + (det ? ' | ' + det : ''));
      });
      out.push('');
    });
    var r = route();
    out.push('# Routing Summary', '');
    ROUTE_TITLES.forEach(function (t) { out.push('## ' + t[1]); r[t[0]].forEach(function (x) { out.push('- ' + x); }); out.push(''); });
    return out.join('\n');
  }
  function download(name, mime, data) {
    var a = h('a', { href: URL.createObjectURL(new Blob([data], { type: mime })), download: name });
    document.body.appendChild(a); a.click(); a.remove();
  }
  function fileBase() { return (client || 'intake').replace(/\W+/g, '-').toLowerCase() + '-' + S.id; }

  function renderSummary() {
    var r = route();
    var sum = h('div', { class: 'summary' });
    ROUTE_TITLES.forEach(function (t) { sum.appendChild(h('h3', {}, t[1])); var ul = h('ul'); r[t[0]].forEach(function (x) { ul.appendChild(h('li', {}, x)); }); sum.appendChild(ul); });
    show(h('div', { class: 'card' },
      h('div', { class: 'step' }, 'Done'),
      h('div', { class: 'bar', role: 'progressbar', 'aria-valuenow': 100, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': 'Survey progress' }, h('i', { style: 'width:100%' })),
      h('h2', {}, 'Routing Summary'),
      h('p', { class: 'sub' }, 'Generated from your answers, in your browser. It is a starting point, not legal advice.'),
      sum,
      h('div', { class: 'actions' },
        h('button', { class: 'primary', onclick: function () { download(fileBase() + '.json', 'application/json', JSON.stringify({ survey: S.id, version: S.version, client: client || null, completed: new Date().toISOString(), answers: state.answers, routing: r }, null, 2)); } }, 'Download answers (JSON)'),
        h('button', { onclick: function () { download(fileBase() + '-summary.txt', 'text/plain', readable()); } }, 'Download readable summary'),
        h('button', { onclick: function () { window.print(); } }, 'Print')),
      h('p', { class: 'help' }, 'Send both files to us when you are ready. Nothing has been uploaded.'),
      h('div', { class: 'nav' },
        h('button', { onclick: function () { state.step = S.sections.length - 1; save(); renderStep(); } }, 'Back to edit'),
        h('button', { onclick: function () { if (confirm('Delete your saved answers from this browser?')) { clear(); state = { answers: {}, step: -1, started: false }; renderIntro(); } } }, 'Clear my answers'))));
  }
})();
