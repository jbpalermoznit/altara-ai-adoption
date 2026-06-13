/* Altara v2 — interaction layer (ported from v1, adapted to v2 classes).
   Lesson MCQ + feedback, onboarding selects, tabs/toggles, team filters,
   catalog/recursos search, conversational chat, real copy, coach fab,
   live personalization, and a demo toast fallback so nothing feels broken. */
(function () {
  'use strict';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* new-case flow state — carried between screens via URL (robust on file://) */
  var caseText = '';
  try { var _m = /[?&]case=([^&]*)/.exec(location.search || ''); if (_m && _m[1]) caseText = decodeURIComponent(_m[1].replace(/\+/g, ' ')); } catch (e) {}

  /* ---------- toast ---------- */
  var holder = null;
  function toast(msg) {
    if (!holder) { holder = document.createElement('div'); holder.className = 'demo-toast-holder'; document.body.appendChild(holder); }
    var t = document.createElement('div'); t.className = 'demo-toast'; t.textContent = msg;
    holder.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('show'); });
    setTimeout(function () { t.classList.remove('show'); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 260); }, 2200);
  }
  function messageFor(el) {
    var s = (el.textContent || '').trim().toLowerCase();
    function t(re) { return re.test(s); }
    if (t(/exportar|csv/)) return 'Exportando CSV… (demo)';
    if (t(/pdf|relatório/)) return 'Gerando relatório PDF… (demo)';
    if (t(/compartilh|linkedin|post/)) return 'Pronto pra compartilhar no LinkedIn (demo)';
    if (t(/baixar|download|png/)) return 'Download iniciado (demo)';
    if (t(/lembrete|disparar|enviar|anúncio|anuncio/)) return 'Mensagem enviada para o time (demo)';
    if (t(/copiar link/)) return 'Link copiado ✓ (demo)';
    if (t(/salvar|favorit/)) return 'Salvo ✓ (demo)';
    if (t(/editar|arquivar|destaque|revisar|manter/)) return 'Ação de gestão disponível no produto completo';
    if (t(/configur/)) return 'Configurações disponíveis no produto completo';
    return 'Recurso disponível no produto completo';
  }

  function selectSingle(el, sel) {
    var g = el.parentElement;
    [].forEach.call(g.querySelectorAll(sel), function (c) { c.classList.remove('selected'); });
    el.classList.add('selected');
  }

  /* ---------- lesson ---------- */
  function revealLesson(btn) {
    var choices = [].slice.call(document.querySelectorAll('.choice-list .choice'));
    if (!choices.length) return false;
    var sel = document.querySelector('.choice-list .choice.selected') || choices[0];
    var correct = choices[0];
    var ok = sel === correct;
    if (!document.querySelector('.feedback')) {
      var fb = document.createElement('div');
      fb.className = 'feedback ' + (ok ? 'ok' : 'warn');
      fb.style.marginBottom = '16px';
      fb.innerHTML = ok
        ? '<strong>✓ Isso aí.</strong> Copilot já vive dentro do M365 — acessa Word, Excel e PDFs sem upload manual. Aqui a integração no fluxo ganha de “modelo mais potente”.'
        : '<strong>Quase.</strong> A escolha mais forte é <strong>Microsoft Copilot</strong>: já integrado ao M365, acessa os arquivos sem upload. A integração no fluxo importa mais que o modelo.';
      var actions = document.querySelector('.licao-actions');
      actions.parentElement.insertBefore(fb, actions);
      correct.classList.add('is-correct');
      if (!ok) sel.classList.add('is-wrong');
    }
    btn.dataset.revealed = '1';
    var tn = [].filter.call(btn.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); })[0];
    if (tn) tn.nodeValue = ' Continuar ';
    return true;
  }

  /* ---------- tabs ---------- */
  function switchTab(tab) {
    var g = tab.parentElement;
    [].forEach.call(g.children, function (c) { if (c.classList) c.classList.remove('active'); });
    tab.classList.add('active');
  }

  /* ---------- chat ---------- */
  function chatContainer() { var m = document.querySelector('.thread .msg, .msg'); return m ? m.parentElement : null; }
  function addMsg(c, html, cls) {
    var sug = c.querySelector(':scope > .suggested');
    var d = document.createElement('div'); d.className = 'msg' + (cls ? ' ' + cls : ''); d.innerHTML = html;
    if (sug) c.insertBefore(d, sug); else c.appendChild(d);
    c.scrollTop = c.scrollHeight; return d;
  }
  function genHref() { return 'aprender-output.html' + (caseText ? '?case=' + encodeURIComponent(caseText) : ''); }
  function revealGenerate() {
    var a = document.querySelector('.chat-generate');
    if (a) { a.setAttribute('href', genHref()); return; }   // static button already on the page — just refresh its target
    var area = document.querySelector('.chat-input-area'); if (!area) return;
    a = document.createElement('a');
    a.href = genHref();
    a.className = 'btn btn-dark chat-generate'; a.textContent = 'Gerar Action Plan →';
    area.parentElement.insertBefore(a, area);
  }
  function chatSay(text) {
    var c = chatContainer(); if (!c) return;
    if (!caseText) caseText = text;
    addMsg(c, '<div class="av">JB</div><div class="bubble">' + esc(text) + '</div>', 'user');
    setTimeout(function () {
      addMsg(c, '<div class="av"></div><div class="bubble">Perfeito, anotado. Já tenho contexto suficiente pra montar seu plano. Adicione mais detalhes ou gere o Action Plan agora.</div>', '');
      revealGenerate();
    }, 600);
  }
  function chatSendInput() {
    var ta = document.querySelector('.chat-input textarea'); if (!ta) return;
    var v = ta.value.trim(); if (!v) { revealGenerate(); return; }
    ta.value = '';
    chatSay(v);
  }

  /* ---------- new-case flow: build a fresh chat (blank for "criar do zero", framed for a template) ---------- */
  function threadHTML(html) { return '<div class="thread"><div class="msg"><div class="av">AC</div><div class="bubble">' + html + '</div></div></div>'; }
  function suggestedHTML(items) { return '<div class="suggested">' + items.map(function (t) { return '<a href="aprender-output.html">' + esc(t) + '</a>'; }).join('') + '</div>'; }
  function planListHTML(items, nowIdx) {
    return items.map(function (t, i) {
      var cls = i < nowIdx ? ' done' : (i === nowIdx ? ' now' : '');
      return '<div class="plan-row' + cls + '"><span class="dot"></span><span class="pt">' + esc(t) + '</span></div>';
    }).join('');
  }
  function setupChat() {
    var scroll = document.querySelector('.chat-scroll');
    if (!scroll) return; // only the Coach chat screen
    var head = document.querySelector('.chat-head p');
    var planName = document.querySelector('.plan-name');
    var planList = document.querySelector('.plan-list');

    if (caseText) {
      if (head) head.textContent = 'Construindo: ' + caseText;
      if (planName) planName.textContent = caseText;
      if (planList) planList.innerHTML = planListHTML(['Caso de uso definido', 'Adicione seu contexto', 'Gere o Action Plan'], 1);
      scroll.innerHTML =
        threadHTML('Boa escolha! Vamos montar o seu <strong>' + esc(caseText) + '</strong>. Me conta rapidinho seu contexto — setor, ferramenta que usa, o que não pode faltar — ou já gera o plano base.') +
        suggestedHTML(['Meu setor e tamanho da empresa', 'A ferramenta que eu uso (Copilot/GPT/Claude)', 'O que o resultado precisa ter', 'Já gerar o plano base']);
    } else {
      if (head) head.textContent = 'Novo use case, do zero';
      if (planName) planName.textContent = 'Novo use case';
      if (planList) planList.innerHTML = planListHTML(['Descreva sua tarefa', 'Adicione contexto (opcional)', 'Gere o Action Plan'], 0);
      scroll.innerHTML =
        threadHTML('Oi! Bora criar um use case do zero. <strong>Qual tarefa do seu dia você quer resolver com IA?</strong> Me conta em uma frase — eu monto o plano e o prompt pra você.') +
        suggestedHTML(['Resumir reuniões em ata + tarefas', 'Qualificar leads automaticamente', 'Responder e-mails de suporte', 'Analisar concorrência']);
    }
  }

  /* ---------- new-case flow: carry the typed case into the output ---------- */
  function injectCase() {
    var c = caseText;
    if (!c) return;
    var h1 = document.querySelector('.canvas .h1-serif');
    if (!h1 || !/plano/i.test(h1.textContent || '')) return; // only the Action Plan output screen
    if (!document.querySelector('.case-banner')) {
      var b = document.createElement('div'); b.className = 'case-banner';
      b.innerHTML = '<span class="eyebrow">Seu caso</span><p>' + esc(c) + '</p>';
      h1.insertAdjacentElement('afterend', b);
    }
    var pb = document.querySelector('.promptbox');
    if (pb && !pb.querySelector('.case-note')) {
      var note = document.createElement('div'); note.className = 'case-note';
      note.style.color = '#C7B8FC'; note.style.marginBottom = '10px';
      note.textContent = '# Contexto do caso: ' + c;
      var copy = pb.querySelector('.copy');
      if (copy) copy.insertAdjacentElement('afterend', note); else pb.insertBefore(note, pb.firstChild);
    }
  }

  /* ---------- copy ---------- */
  function doCopy(btn) {
    var box = btn.closest('.promptbox');
    var text = box ? box.textContent.replace(/^\s*copiar\s*/i, '').trim() : '';
    function done() { toast('Prompt copiado ✓'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    else fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
    try { var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); done(); }
    catch (e) { toast('Copiado ✓ (demo)'); }
  }

  /* ---------- filters / search ---------- */
  function applyTeamFilters() {
    var sels = document.querySelectorAll('.vselect');
    var active = [];
    sels.forEach(function (s) {
      var v = s.options ? s.options[s.selectedIndex].text : s.value;
      if (v && !/todos|todas|ordenar|departamento:|status:|senioridade:/i.test(v)) active.push(v.trim());
    });
    var si = document.querySelector('.vsearch-wrap input, input.vsearch');
    var q = (si ? si.value : '').toLowerCase();
    document.querySelectorAll('.vtable tbody tr').forEach(function (tr) {
      var txt = tr.textContent;
      var ok = active.every(function (v) { return txt.indexOf(v) >= 0 || txt.indexOf(v.replace(/s$/, '')) >= 0; }) && (!q || txt.toLowerCase().indexOf(q) >= 0);
      tr.style.display = ok ? '' : 'none';
    });
  }
  function filterCards(sel, q, skip) {
    q = (q || '').toLowerCase();
    document.querySelectorAll(sel).forEach(function (card) {
      if (skip && card.matches(skip)) { card.style.display = ''; return; }
      card.style.display = card.textContent.toLowerCase().indexOf(q) >= 0 ? '' : 'none';
    });
  }

  /* ---------- personalization ---------- */
  var P_KEY = 'altara-demo-v2';
  function pGet() { try { return JSON.parse(localStorage.getItem(P_KEY) || '{}'); } catch (e) { return {}; } }
  function escAttr(s) { return s ? String(s).replace(/"/g, '&quot;') : ''; }
  function pInit(name) { var w = String(name).trim().split(/\s+/).filter(Boolean); return (((w[0] || '').charAt(0) + (w[1] || '').charAt(0)).toUpperCase()) || (w[0] || '').slice(0, 2).toUpperCase(); }
  function setAvatars(oldT, init) { document.querySelectorAll('.av, .avatar').forEach(function (a) { if (a.textContent.trim() === oldT) a.textContent = init; }); }
  function pWalk(pairs) {
    var skip = { SCRIPT: 1, STYLE: 1, INPUT: 1, TEXTAREA: 1 };
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var p = n.parentNode;
        if (p && skip[p.nodeName]) return NodeFilter.FILTER_REJECT;
        if (p && p.closest && p.closest('#altara-demo-panel, #altara-demo-gear, .av, .avatar')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n; while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var v = node.nodeValue;
      for (var i = 0; i < pairs.length; i++) if (v.indexOf(pairs[i][0]) >= 0) v = v.split(pairs[i][0]).join(pairs[i][1]);
      if (v !== node.nodeValue) node.nodeValue = v;
    });
  }
  function personalize() {
    var c = pGet(), pairs = [];
    if (c.company) { pairs.push(['ZNIT Consultoria', c.company]); pairs.push(['ZNIT', c.company.split(/[\s·]/)[0]]); }
    if (c.employee) { pairs.push(['João Bruno Palermo', c.employee]); pairs.push(['João Bruno', c.employee.split(/\s+/).slice(0, 2).join(' ')]); pairs.push(['João', c.employee.split(/\s+/)[0]]); }
    if (c.leader) { pairs.push(['Brittany Moore', c.leader]); pairs.push(['Brittany', c.leader.split(/\s+/)[0]]); }
    if (pairs.length) pWalk(pairs);
    if (c.employee) { setAvatars('JB', pInit(c.employee)); document.querySelectorAll('input').forEach(function (i) { if (/jo[ãa]o bruno/i.test(i.value || '')) i.value = c.employee; }); }
    if (c.leader) setAvatars('BM', pInit(c.leader));
  }
  function injectGear() {
    if (document.getElementById('altara-demo-gear')) return;
    var c = pGet();
    var g = document.createElement('button'); g.id = 'altara-demo-gear'; g.type = 'button'; g.innerHTML = '⚙ Personalizar';
    var p = document.createElement('div'); p.id = 'altara-demo-panel'; p.hidden = true;
    p.innerHTML = '<h4>Personalizar demo</h4><p class="hint">Coloque os dados do cliente — reflete em todas as telas.</p>' +
      '<label>Empresa<input data-k="company" placeholder="ZNIT" value="' + escAttr(c.company) + '"></label>' +
      '<label>Líder / CEO<input data-k="leader" placeholder="Brittany" value="' + escAttr(c.leader) + '"></label>' +
      '<label>Colaborador<input data-k="employee" placeholder="João Bruno" value="' + escAttr(c.employee) + '"></label>' +
      '<div class="row2"><button type="button" class="btn btn-dark btn-sm" id="altara-demo-apply">Aplicar</button><button type="button" class="btn btn-light btn-sm" id="altara-demo-reset">Resetar</button></div>';
    document.body.appendChild(g); document.body.appendChild(p);
    g.addEventListener('click', function () { p.hidden = !p.hidden; });
    p.querySelector('#altara-demo-apply').addEventListener('click', function () {
      var next = {}; p.querySelectorAll('input').forEach(function (i) { var v = i.value.trim(); if (v) next[i.getAttribute('data-k')] = v; });
      localStorage.setItem(P_KEY, JSON.stringify(next)); location.reload();
    });
    p.querySelector('#altara-demo-reset').addEventListener('click', function () { localStorage.removeItem(P_KEY); location.reload(); });
  }

  /* ================= delegation ================= */
  document.addEventListener('click', function (e) {
    var el = e.target;

    // new-case flow: a chosen template carries its title to the chat via URL (?case=…); "criar do zero" stays clean
    var uc = el.closest('a.uc');
    if (uc && !uc.classList.contains('uc-create')) {
      var h = uc.querySelector('h3');
      if (h) uc.setAttribute('href', 'aprender-chat.html?case=' + encodeURIComponent(h.textContent.trim()));
    }

    // lesson choice
    var choice = el.closest('.choice');
    if (choice && choice.closest('.choice-list')) { selectSingle(choice, '.choice'); return; }
    // lesson confirm
    var lc = el.closest('a.btn');
    if (lc && lc.closest('.licao-actions') && !lc.dataset.revealed) { if (revealLesson(lc)) { e.preventDefault(); return; } }
    if (el.closest('.confused-link')) { e.preventDefault(); toast('Obrigado pelo feedback! (demo)'); return; }

    // onboarding
    var opt = el.closest('.opt');
    if (opt) { if (/em breve/i.test(opt.textContent)) return; selectSingle(opt, '.opt'); return; }
    var chip = el.closest('.pill-chip');
    if (chip) { if (/adicionar/i.test(chip.textContent)) { toast('Adicione tarefas próprias no produto completo'); return; } chip.classList.toggle('selected'); return; }

    // tabs / segmented toggles
    var tab = el.closest('.ctab, .ptab, .seg-btn, .toggle-opt');
    if (tab) { switchTab(tab); return; }

    // coach fab -> open full coach
    if (el.closest('.coach-fab')) { e.preventDefault(); location.href = 'aprender-chat.html'; return; }

    // chat: "Gerar Action Plan" — capture whatever is typed (even if not sent) then let it navigate
    var cg = el.closest('.chat-generate');
    if (cg) {
      var ta0 = document.querySelector('.chat-input textarea');
      var tv = ta0 && ta0.value.trim();
      if (tv) caseText = tv;
      cg.setAttribute('href', genHref());
      return;
    }
    // chat
    var sr = el.closest('.suggested a');
    if (sr) { e.preventDefault(); chatSay(sr.textContent.trim()); return; }
    if (el.closest('.send') && document.querySelector('.chat-input')) { e.preventDefault(); chatSendInput(); return; }

    // copy
    if (el.closest('.copy')) { e.preventDefault(); doCopy(el.closest('.copy')); return; }

    // generic tab fallback: a button whose sibling button is .active
    var gb = el.closest('button');
    if (gb && gb.parentElement) {
      var par = gb.parentElement;
      if (par.querySelector(':scope > button.active, :scope > .active') && par.querySelectorAll(':scope > button').length >= 2 && !gb.classList.contains('active')) {
        switchTab(gb); return;
      }
    }

    // ---- fallback toast ----
    var act = el.closest('button, a');
    if (!act) return;
    if (act.closest('#altara-demo-panel') || act.id === 'altara-demo-gear') return;
    if (act.classList.contains('active') && (act.classList.contains('side-item') || act.closest('.demo-strip'))) { e.preventDefault(); return; }
    var href = act.getAttribute('href');
    if (href && href !== '#' && href.slice(0, 11) !== 'javascript:') return;
    e.preventDefault();
    toast(messageFor(act));
  }, false);

  document.addEventListener('change', function (e) { if (e.target.classList && e.target.classList.contains('vselect')) applyTeamFilters(); }, false);

  document.addEventListener('input', function (e) {
    var t = e.target; if (!t.tagName) return;
    var ph = (t.getAttribute && (t.getAttribute('placeholder') || '')).toLowerCase();
    if (t.closest('.catalog-search')) filterCards('.uc', t.value, '.uc-create');
    else if (ph.indexOf('workflow') >= 0) filterCards('.grid-3 .card', t.value);
    else if (t.closest('.vsearch-wrap') || (t.classList && t.classList.contains('vsearch'))) applyTeamFilters();
  }, false);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.closest && e.target.closest('.chat-input') && !e.shiftKey) { e.preventDefault(); chatSendInput(); }
  }, false);

  personalize();
  injectGear();
  setupChat();
  injectCase();
})();
